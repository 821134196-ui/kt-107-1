# 宠物医院系统架构说明

## 一、整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                            前端层                                 │
│  ┌──────────────────┐              ┌──────────────────┐        │
│  │  医院管理端 (Admin)│              │  主人门户 (Portal) │        │
│  │   Port: 5173      │              │   Port: 5174      │        │
│  └────────┬─────────┘              └────────┬─────────┘        │
└───────────┼─────────────────────────────────┼───────────────────┘
            │                                 │
            └────────────────┬────────────────┘
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                        API 网关 (3000)                            │
│              路由转发 / 日志 / CORS / 限流                         │
└───────┬──────────┬──────────┬──────────┬──────────┬──────────────┘
        │          │          │          │          │
   ┌────▼───┐ ┌───▼────┐ ┌───▼────┐ ┌──▼─────┐ ┌──▼─────┐
   │预约服务 │ │叫号服务 │ │病历服务 │ │收费服务 │ │门户服务 │
   │ (3001) │ │ (3002) │ │ (3003) │ │ (3004) │ │ (3005) │
   └────┬───┘ └───┬────┘ └───┬────┘ └──┬─────┘ └──┬─────┘
        │         │          │         │          │
        └─────────┴──────────┼─────────┴──────────┘
                             │
                    ┌────────▼────────┐
                    │  SQLite 数据库  │
                    │  (共享单文件)    │
                    └─────────────────┘
```

### 模块职责划分

| 模块 | 职责范围 | 核心数据表 |
|------|---------|-----------|
| **预约服务** | 科室/医生/排班/号源/预约CRUD/主人宠物档案 | departments, doctors, schedules, slots, appointments, owners, pets, vaccines |
| **叫号服务** | 前台签到/大屏叫号/过号处理/医生叫号工作台 | checkins（关联 appointments） |
| **病历服务** | SOAP结构化病历/处方/检查单/随访/报告 | medical_records, prescriptions, lab_orders, follow_ups, reports |
| **收费服务** | 价目管理/账单/沙箱支付/电子收据 | price_items, bills, bill_items, receipts |
| **门户服务** | 主人登录/我的预约/宠物档案/病历报告查看 | 复用上述表（通过 owner_id 数据隔离） |

---

## 二、号源并发扣减机制

### 2.1 问题场景

当多个用户同时预约同一号源时段时，若不做并发控制，会出现**超卖**问题：
- 号源剩余 `remaining = 1`
- 用户 A 和 B 同时读取到 `remaining = 1`
- 两人都判断有号，各自扣减
- 最终 `remaining = -1`，实际卖出 2 个号

### 2.2 解决方案：基于版本号的乐观锁

#### 数据表设计

号源表 `slots` 关键字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| schedule_id | INTEGER | 关联排班 |
| start_time | TEXT | 开始时间 |
| end_time | TEXT | 结束时间 |
| total | INTEGER | 总号数 |
| remaining | INTEGER | 剩余号数 |
| status | TEXT | 状态(available/full/closed) |
| **version** | INTEGER | **版本号（乐观锁核心）** |

#### 扣减算法（原子性 CAS）

位置：`backend/common/src/utils/lock.js`

```javascript
async function decrementSlotWithOptimisticLock(slotId) {
  // 1. 读取当前号源信息（含 version）
  const slot = await models.slots.getById(slotId);
  if (!slot) throw new Error('号源不存在');
  if (slot.remaining <= 0) throw new Error('号源已满');

  // 2. 条件更新：只有 version 匹配时才执行扣减
  const result = await db.run(`
    UPDATE slots
    SET remaining = remaining - 1,
        version = version + 1,
        status = CASE WHEN remaining - 1 = 0 THEN 'full' ELSE status END
    WHERE id = ? AND version = ? AND remaining > 0
  `, [slotId, slot.version]);

  // 3. 检查更新行数，判断是否成功
  if (result.changes === 0) {
    // 有其他并发请求先修改了，返回失败，上层可重试
    throw new Error('号源被抢占，请重试');
  }

  // 4. 返回更新后的号源信息
  return await models.slots.getById(slotId);
}
```

#### 为什么用 UPDATE ... WHERE version = ? 是原子的？

SQLite 的单条 DML 语句是**原子操作**，内部通过 `BEGIN IMMEDIATE` 锁表保证：
1. 获取写锁
2. 读取当前行 version，判断是否匹配
3. 执行更新
4. 释放锁

整个过程在同一个事务内完成，多个并发请求必然只有一个能成功，其他请求 `changes = 0`。

### 2.3 预约创建完整流程

位置：`backend/appointment/src/routes/appointments.js`

```
用户请求预约
    │
    ▼
┌─────────────────────┐
│ 1. 参数校验          │  校验主人、宠物、号源、医生是否存在
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 2. 急诊判断          │  is_emergency = true?
└──────────┬──────────┘
     ┌─────┴─────┐
     │是         │否
     ▼           ▼
┌─────────┐  ┌─────────────────────┐
│跳过扣减 │  │ 3. 乐观锁扣减号源    │  最多重试 3 次
│号源     │  │    (decrementSlot)   │
└────┬────┘  └──────────┬──────────┘
     │                  │ 失败：号源不足/并发冲突
     │                  ▼
     │           ┌─────────────┐
     │           │返回错误提示  │
     │           └─────────────┘
     │
     └──────────┬───────────────┘
                │
                ▼
┌────────────────────────────────┐
│ 4. 创建预约记录                 │
│    - 生成排队号                 │
│    - 急诊: EMG-xxx 前缀         │
│    - 普通: A001, A002...        │
└───────────────┬────────────────┘
                │
                ▼
┌────────────────────────────────┐
│ 5. 返回预约成功信息              │
└────────────────────────────────┘
```

### 2.4 取消预约（释放号源）

取消预约同样需要并发控制：

```javascript
async function incrementSlot(slotId) {
  const result = await db.run(`
    UPDATE slots
    SET remaining = remaining + 1,
        version = version + 1,
        status = 'available'
    WHERE id = ? AND remaining < total
  `, [slotId]);

  if (result.changes === 0) {
    throw new Error('号源释放失败');
  }
}
```

### 2.5 改约流程

改约 = 取消旧预约 + 创建新预约，需要用事务保证：

```javascript
// 伪代码
const transaction = await db.transaction(async () => {
  // 1. 释放旧号源
  await incrementSlot(oldSlotId);
  // 2. 更新旧预约状态
  await models.appointments.update(oldAppointmentId, { status: 'cancelled' });
  // 3. 扣减新号源
  const newSlot = await decrementSlotWithOptimisticLock(newSlotId);
  // 4. 更新预约信息
  return await models.appointments.update(oldAppointmentId, {
    slot_id: newSlotId,
    appointment_date: newSlot.date,
    appointment_time: newSlot.start_time,
    status: 'confirmed'
  });
});
```

### 2.6 冲突重试策略

上层调用时遇到并发冲突，可采用**指数退避重试**：

```javascript
async function createAppointmentWithRetry(data, maxRetries = 3) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await createAppointment(data);
    } catch (err) {
      if (err.message.includes('号源被抢占') && attempt < maxRetries) {
        // 等待 100ms, 200ms, 400ms...
        await sleep(100 * Math.pow(2, attempt - 1));
        continue;
      }
      throw err;
    }
  }
}
```

---

## 三、叫号队列排序规则

位置：`backend/calling/src/routes/queue.js`

### 3.1 队列优先级

```
高优先级 ◄─────────────────────────────────────────────────► 低优先级
┌──────────────┬──────────────────────────────────────────┐
│  急诊号 (EMG) │              普通号                       │
│ 按签到时间升序│         按排队号升序 (A001, A002...)      │
└──────────────┴──────────────────────────────────────────┘
```

SQL 查询：
```sql
SELECT c.*, a.queue_number, a.is_emergency, p.name as pet_name, o.name as owner_name
FROM checkins c
JOIN appointments a ON c.appointment_id = a.id
JOIN pets p ON a.pet_id = p.id
JOIN owners o ON a.owner_id = o.id
WHERE c.status = 'waiting' AND a.department_id = ?
ORDER BY
  a.is_emergency DESC,            -- 急诊优先
  CASE WHEN a.is_emergency = 1
    THEN c.checkin_time           -- 急诊按签到时间
    ELSE a.queue_number           -- 普通按排队号
  END ASC
```

### 3.2 过号规则

| 场景 | 处理方式 |
|------|---------|
| 叫号后未在指定时间（5分钟）内到达 | miss_count + 1 |
| miss_count >= 3 | 状态改为 `missed`（过号） |
| 过号后患者到达 | 执行重排，排到队列末尾 |
| 医生可以手动标记过号 | 立即变为 missed |

---

## 四、电子病历 SOAP 结构

位置：`backend/medical-record/src/routes/records.js`

### 4.1 SOAP 四要素

| 字段 | 含义 | 示例内容 |
|------|------|---------|
| **S**ubjective | 主观描述（主人陈述） | "狗狗最近3天呕吐，食欲下降" |
| **O**bjective | 客观检查（体征数据） | "T: 38.9℃, HR: 120次/分, 腹部触诊敏感" |
| **A**ssessment | 诊断评估 | "初步诊断：急性胃肠炎" |
| **P**lan | 治疗计划 | "1. 血常规+生化检查 2. 止吐+补液 3. 3天后复诊" |

### 4.2 存储结构

```javascript
// soap_json 字段存储完整结构化数据
{
  "subjective": "主诉内容...",
  "objective": {
    "temperature": 38.9,
    "heartRate": 120,
    "weight": "15kg",
    "physicalExam": "腹部触诊敏感"
  },
  "assessment": "急性胃肠炎",
  "plan": [
    { "type": "lab", "item": "血常规" },
    { "type": "medication", "item": "止吐针" },
    { "type": "followup", "item": "3天后复诊" }
  ]
}
```

---

## 五、沙箱支付流程

位置：`backend/billing/src/routes/payments.js`

```
用户点击支付
    │
    ▼
┌─────────────────────┐
│ 1. 校验账单状态      │  必须为 pending
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 2. 生成交易号        │  TXN + timestamp + random(6)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 3. 模拟支付延迟      │  setTimeout 100ms
└──────────┬──────────┘
           │
     ┌─────┴─────┐
  95%│成功   5% │失败
     ▼           ▼
┌─────────┐  ┌─────────────┐
│更新账单  │  │返回支付失败  │
│→ paid   │  │保留 pending │
│生成收据  │  └─────────────┘
└────┬────┘
     │
     ▼
┌─────────────────────┐
│ 4. 返回支付结果      │
│    { transactionId,  │
│      paidTime, ... } │
└─────────────────────┘
```

---

## 六、接口列表

### 预约服务 (3001)
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/departments` | 科室列表 |
| GET | `/api/doctors` | 医生列表（?department_id=） |
| GET | `/api/schedules` | 排班列表（?doctor_id=&date=） |
| POST | `/api/schedules` | 创建排班（自动生号源） |
| GET | `/api/slots` | 号源列表（剩余号数） |
| GET | `/api/appointments` | 预约列表 |
| POST | `/api/appointments` | 创建预约（乐观锁扣号） |
| POST | `/api/appointments/:id/cancel` | 取消预约（释放号源） |
| GET | `/api/owners` | 主人列表 |
| GET | `/api/pets/:id` | 宠物详情（疫苗+就诊史） |

### 叫号服务 (3002)
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/checkins` | 前台签到 |
| GET | `/api/queue/display` | 大屏叫号展示 |
| GET | `/api/queue/:deptId` | 科室候诊队列 |
| POST | `/api/queue/next` | 叫下一位 |
| POST | `/api/queue/start-visit` | 开始就诊 |
| POST | `/api/queue/complete-visit` | 完成就诊 |
| POST | `/api/queue/miss` | 过号处理 |
| POST | `/api/queue/requeue` | 过号重排 |

### 病历服务 (3003)
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/records` | 创建 SOAP 病历 |
| GET | `/api/pets/:petId/records` | 宠物就诊历史 |
| POST | `/api/records/:id/prescriptions` | 添加处方 |
| POST | `/api/records/:id/lab-orders` | 开立检查单 |
| PUT | `/api/lab-orders/:id` | 填写检查结果 |
| POST | `/api/records/:id/follow-ups` | 创建随访提醒 |

### 收费服务 (3004)
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/price-items` | 价目列表 |
| POST | `/api/bills` | 创建账单 |
| POST | `/api/payments/pay` | 沙箱支付 |
| POST | `/api/payments/refund` | 退款 |
| GET | `/api/receipts/:id/print` | 电子收据打印格式 |

### 门户服务 (3005)
| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/portal/login` | 主人登录 |
| GET | `/api/portal/appointments` | 我的预约 |
| POST | `/api/portal/appointments` | 创建预约 |
| GET | `/api/portal/pets` | 我的宠物 |
| GET | `/api/portal/pets/:id/records` | 宠物就诊记录 |
| GET | `/api/portal/slots/available` | 可预约号源 |

---

## 七、扩展建议（生产级优化）

1. **数据库**：SQLite → PostgreSQL / MySQL，使用连接池
2. **缓存**：号源库存写入 Redis，扣减走 Lua 脚本保证原子性
3. **消息队列**：叫号通知使用 WebSocket + Redis Pub/Sub 实时推送
4. **分布式锁**：多实例部署时使用 Redlock 替代数据库乐观锁
5. **服务发现**：Consul / Nacos 替代硬编码服务地址
6. **鉴权**：JWT + RBAC 替代演示版 Header 认证
7. **文件存储**：报告/收据使用 OSS/S3 替代本地占位
