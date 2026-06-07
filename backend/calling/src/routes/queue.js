const express = require('express');
const { database, response, date, models } = require('@pet-hospital/common');

const router = express.Router();

function formatQueueNumber(appointment) {
  if (appointment.is_emergency) {
    return `EMG${String(appointment.queue_number || '').padStart(3, '0')}`;
  }
  return String(appointment.queue_number || '').padStart(3, '0');
}

async function getDepartmentQueue(db, departmentId, statusList = ['waiting']) {
  const placeholders = statusList.map(() => '?').join(',');
  const sql = `
    SELECT 
      c.*,
      a.pet_id, a.owner_id, a.doctor_id, a.department_id, a.appointment_date, a.appointment_time,
      a.status as appointment_status, a.is_emergency, a.queue_number,
      p.name as pet_name, p.species, p.breed,
      o.name as owner_name, o.phone,
      d.name as department_name,
      doc.name as doctor_name
    FROM checkins c
    LEFT JOIN appointments a ON c.appointment_id = a.id
    LEFT JOIN pets p ON a.pet_id = p.id
    LEFT JOIN owners o ON a.owner_id = o.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN doctors doc ON a.doctor_id = doc.id
    WHERE a.department_id = ? AND c.status IN (${placeholders})
    ORDER BY 
      a.is_emergency DESC,
      CASE WHEN a.is_emergency = 1 THEN c.checkin_time END ASC,
      CASE WHEN a.is_emergency = 0 THEN a.queue_number END ASC
  `;
  const params = [departmentId, ...statusList];
  const rows = db.prepare(sql).all(...params);
  return rows.map(r => ({ ...r, queue_number_display: formatQueueNumber(r) }));
}

async function getCheckinDetail(db, checkinId) {
  const row = db.prepare(`
    SELECT 
      c.*,
      a.pet_id, a.owner_id, a.doctor_id, a.department_id, a.appointment_date, a.appointment_time,
      a.status as appointment_status, a.is_emergency, a.queue_number,
      p.name as pet_name, p.species, p.breed,
      o.name as owner_name, o.phone,
      d.name as department_name,
      doc.name as doctor_name
    FROM checkins c
    LEFT JOIN appointments a ON c.appointment_id = a.id
    LEFT JOIN pets p ON a.pet_id = p.id
    LEFT JOIN owners o ON a.owner_id = o.id
    LEFT JOIN departments d ON a.department_id = d.id
    LEFT JOIN doctors doc ON a.doctor_id = doc.id
    WHERE c.id = ?
  `).get(checkinId);
  if (row) {
    row.queue_number_display = formatQueueNumber(row);
  }
  return row;
}

router.get('/display', async (req, res, next) => {
  try {
    const db = await database.getDb();
    const departments = await models.departments.getAll();
    const today = date.nowDate();

    const result = [];
    for (const dept of departments) {
      const allToday = db.prepare(`
        SELECT c.*, a.is_emergency, a.queue_number, p.name as pet_name, o.name as owner_name
        FROM checkins c
        LEFT JOIN appointments a ON c.appointment_id = a.id
        LEFT JOIN pets p ON a.pet_id = p.id
        LEFT JOIN owners o ON a.owner_id = o.id
        WHERE a.department_id = ? AND DATE(c.checkin_time) = ?
      `).all(dept.id, today);

      const waiting = allToday.filter(c => c.status === 'waiting');
      const called = allToday.filter(c => c.status === 'called' || c.status === 'visiting');
      const completed = allToday.filter(c => c.status === 'completed');

      const emergencyCalled = called.filter(c => c.is_emergency).sort((a, b) => b.called_time?.localeCompare(a.called_time || ''))[0];
      const normalCalled = called.filter(c => !c.is_emergency).sort((a, b) => b.called_time?.localeCompare(a.called_time || ''))[0];

      let currentCall = null;
      if (emergencyCalled) {
        currentCall = {
          checkin_id: emergencyCalled.id,
          queue_number: formatQueueNumber(emergencyCalled),
          pet_name: emergencyCalled.pet_name,
          owner_name: emergencyCalled.owner_name,
          is_emergency: true,
          called_time: emergencyCalled.called_time,
        };
      } else if (normalCalled) {
        currentCall = {
          checkin_id: normalCalled.id,
          queue_number: formatQueueNumber(normalCalled),
          pet_name: normalCalled.pet_name,
          owner_name: normalCalled.owner_name,
          is_emergency: false,
          called_time: normalCalled.called_time,
        };
      }

      result.push({
        department_id: dept.id,
        department_name: dept.name,
        current_call: currentCall,
        waiting_count: waiting.length,
        completed_count: completed.length,
      });
    }

    res.json(response.success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/:departmentId', async (req, res, next) => {
  try {
    const { departmentId } = req.params;
    const db = await database.getDb();
    const queue = await getDepartmentQueue(db, departmentId, ['waiting']);
    res.json(response.success(queue));
  } catch (err) {
    next(err);
  }
});

router.post('/call', async (req, res, next) => {
  try {
    const { department_id, checkin_id } = req.body;

    if (!department_id) {
      return res.json(response.error('缺少 department_id 参数', 400));
    }

    const db = await database.getDb();
    const queue = await getDepartmentQueue(db, department_id, ['waiting']);

    if (queue.length === 0) {
      return res.json(response.error('没有等待的候诊者', 400));
    }

    let targetCheckin = null;
    if (checkin_id) {
      targetCheckin = queue.find(q => q.id === checkin_id);
      if (!targetCheckin) {
        return res.json(response.error('指定的签到记录不在等待队列中', 400));
      }
    } else {
      targetCheckin = queue[0];
    }

    const updated = await models.checkins.update(targetCheckin.id, {
      status: 'called',
      called_time: date.now(),
    });

    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success({
      checkin_id: detail.id,
      queue_number: detail.queue_number_display,
      pet_name: detail.pet_name,
      owner_name: detail.owner_name,
      is_emergency: !!detail.is_emergency,
      called_time: detail.called_time,
    }, '叫号成功'));
  } catch (err) {
    next(err);
  }
});

router.post('/next', async (req, res, next) => {
  try {
    const { department_id } = req.body;

    if (!department_id) {
      return res.json(response.error('缺少 department_id 参数', 400));
    }

    const db = await database.getDb();
    const queue = await getDepartmentQueue(db, department_id, ['waiting']);

    if (queue.length === 0) {
      return res.json(response.error('没有等待的候诊者', 400));
    }

    const nextCheckin = queue[0];
    const updated = await models.checkins.update(nextCheckin.id, {
      status: 'called',
      called_time: date.now(),
    });

    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success({
      checkin_id: detail.id,
      queue_number: detail.queue_number_display,
      pet_name: detail.pet_name,
      owner_name: detail.owner_name,
      is_emergency: !!detail.is_emergency,
      called_time: detail.called_time,
    }, '叫号成功'));
  } catch (err) {
    next(err);
  }
});

router.post('/start-visit', async (req, res, next) => {
  try {
    const { checkin_id } = req.body;

    if (!checkin_id) {
      return res.json(response.error('缺少 checkin_id 参数', 400));
    }

    const checkin = await models.checkins.getById(checkin_id);
    if (!checkin) {
      return res.json(response.error('签到记录不存在', 404));
    }

    if (checkin.status !== 'called') {
      return res.json(response.error('当前状态不允许开始就诊', 400));
    }

    const updated = await models.checkins.update(checkin_id, {
      status: 'visiting',
      visit_start_time: date.now(),
    });

    const db = await database.getDb();
    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success(detail, '开始就诊'));
  } catch (err) {
    next(err);
  }
});

router.post('/complete-visit', async (req, res, next) => {
  try {
    const { checkin_id } = req.body;

    if (!checkin_id) {
      return res.json(response.error('缺少 checkin_id 参数', 400));
    }

    const checkin = await models.checkins.getById(checkin_id);
    if (!checkin) {
      return res.json(response.error('签到记录不存在', 404));
    }

    if (checkin.status !== 'visiting') {
      return res.json(response.error('当前状态不允许完成就诊', 400));
    }

    const updated = await models.checkins.update(checkin_id, {
      status: 'completed',
      visit_end_time: date.now(),
    });

    if (updated.appointment_id) {
      await models.appointments.update(updated.appointment_id, {
        status: 'completed',
      });
    }

    const db = await database.getDb();
    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success(detail, '就诊完成'));
  } catch (err) {
    next(err);
  }
});

router.post('/miss', async (req, res, next) => {
  try {
    const { checkin_id, requeue } = req.body;

    if (!checkin_id) {
      return res.json(response.error('缺少 checkin_id 参数', 400));
    }

    const checkin = await models.checkins.getById(checkin_id);
    if (!checkin) {
      return res.json(response.error('签到记录不存在', 404));
    }

    if (!['called', 'waiting'].includes(checkin.status)) {
      return res.json(response.error('当前状态不允许过号', 400));
    }

    const newMissCount = (checkin.miss_count || 0) + 1;

    if (newMissCount >= 3 || requeue === false) {
      const updated = await models.checkins.update(checkin_id, {
        status: 'missed',
        miss_count: newMissCount,
      });
      const db = await database.getDb();
      const detail = await getCheckinDetail(db, updated.id);
      return res.json(response.success(detail, '已标记为过号'));
    }

    if (requeue === true) {
      const updated = await models.checkins.update(checkin_id, {
        status: 'waiting',
        miss_count: newMissCount,
        checkin_time: date.now(),
      });
      const db = await database.getDb();
      const detail = await getCheckinDetail(db, updated.id);
      return res.json(response.success(detail, '已重新排到队尾'));
    }

    const updated = await models.checkins.update(checkin_id, {
      status: 'waiting',
      miss_count: newMissCount,
      checkin_time: date.now(),
    });
    const db = await database.getDb();
    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success(detail, `过号 ${newMissCount}/3 次，已排到队尾`));
  } catch (err) {
    next(err);
  }
});

router.post('/requeue', async (req, res, next) => {
  try {
    const { checkin_id } = req.body;

    if (!checkin_id) {
      return res.json(response.error('缺少 checkin_id 参数', 400));
    }

    const checkin = await models.checkins.getById(checkin_id);
    if (!checkin) {
      return res.json(response.error('签到记录不存在', 404));
    }

    if (checkin.status !== 'missed') {
      return res.json(response.error('只有过号状态可以重排', 400));
    }

    const updated = await models.checkins.update(checkin_id, {
      status: 'waiting',
      checkin_time: date.now(),
      miss_count: 0,
    });

    const db = await database.getDb();
    const detail = await getCheckinDetail(db, updated.id);
    res.json(response.success(detail, '已重新排入队列'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
