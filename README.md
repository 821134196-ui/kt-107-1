# 宠物医院预约与电子病历系统

全栈演示应用，采用前后端分离架构，包含预约、候诊叫号、电子病历、收费、主人门户等模块。

## 目录结构

```
pet-hospital-system/
├── backend/
│   ├── common/          # 公共模块：数据模型、数据库、工具类
│   ├── appointment/     # 预约服务：号源、排班、预约管理
│   ├── calling/         # 候诊叫号服务：签到、叫号、过号
│   ├── medical-record/  # 病历服务：SOAP、处方、检查单、随访
│   ├── billing/         # 收费服务：价目、结算、电子收据
│   ├── portal/          # 门户服务：主人端API
│   └── gateway/         # API 网关：统一入口、路由转发
├── frontend/
│   ├── admin/           # 医院管理端（React）
│   └── portal/          # 主人门户端（React）
└── docs/
    └── architecture.md  # 架构说明与号源并发扣减机制
```

## 快速开始

```bash
# 1. 安装依赖
npm run install:all

# 2. 初始化数据库
npm run init:db

# 3. 启动后端（网关 + 所有服务）
npm run dev:backend

# 4. 启动管理端（新开终端）
npm run dev:admin

# 5. 启动门户端（新开终端）
npm run dev:portal
```

## 服务端口

| 服务 | 端口 |
|------|------|
| API 网关 | 3000 |
| 预约服务 | 3001 |
| 叫号服务 | 3002 |
| 病历服务 | 3003 |
| 收费服务 | 3004 |
| 门户服务 | 3005 |
| 管理端前端 | 5173 |
| 门户端前端 | 5174 |
