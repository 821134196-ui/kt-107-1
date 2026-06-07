const express = require('express');
const { response, models, lock, database } = require('@pet-hospital/common');

const router = express.Router();

async function generateQueueNumber(doctorId, appointmentDate, isEmergency) {
  if (isEmergency) {
    const db = await database.getDb();
    const emgCount = db.prepare(
      'SELECT COUNT(*) as count FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND is_emergency = 1'
    ).get(doctorId, appointmentDate);
    const num = (emgCount?.count || 0) + 1;
    return `EMG-${String(num).padStart(3, '0')}`;
  }
  
  const db = await database.getDb();
  const normalCount = db.prepare(
    'SELECT COUNT(*) as count FROM appointments WHERE doctor_id = ? AND appointment_date = ? AND is_emergency = 0'
  ).get(doctorId, appointmentDate);
  return String((normalCount?.count || 0) + 1).padStart(3, '0');
}

router.get('/', async (req, res, next) => {
  try {
    const { owner_id, pet_id, doctor_id, date, status } = req.query;
    const db = await database.getDb();
    
    let sql = 'SELECT * FROM appointments WHERE 1=1';
    const params = [];
    
    if (owner_id) {
      sql += ' AND owner_id = ?';
      params.push(owner_id);
    }
    if (pet_id) {
      sql += ' AND pet_id = ?';
      params.push(pet_id);
    }
    if (doctor_id) {
      sql += ' AND doctor_id = ?';
      params.push(doctor_id);
    }
    if (date) {
      sql += ' AND appointment_date = ?';
      params.push(date);
    }
    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    
    sql += ' ORDER BY is_emergency DESC, appointment_date, appointment_time, queue_number';
    
    const appointments = db.prepare(sql).all(...params);
    res.json(response.success(appointments));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const appointment = await models.appointments.getById(req.params.id);
    if (!appointment) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    
    const owner = appointment.owner_id ? await models.owners.getById(appointment.owner_id) : null;
    const pet = appointment.pet_id ? await models.pets.getById(appointment.pet_id) : null;
    const doctor = appointment.doctor_id ? await models.doctors.getById(appointment.doctor_id) : null;
    
    res.json(response.success({
      ...appointment,
      owner,
      pet,
      doctor,
    }));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { pet_id, owner_id, slot_id, doctor_id, department_id, appointment_date, appointment_time, is_emergency } = req.body;
    
    if (!owner_id || !pet_id || !doctor_id || !appointment_date || !appointment_time) {
      return res.status(400).json(response.error('主人ID、宠物ID、医生ID、预约日期和时间不能为空', 400));
    }
    
    const isEmergency = is_emergency === true || is_emergency === 1 || is_emergency === 'true' || is_emergency === '1';
    
    if (!isEmergency && !slot_id) {
      return res.status(400).json(response.error('普通预约必须选择号源时段', 400));
    }
    
    if (!isEmergency) {
      try {
        await lock.decrementSlotWithOptimisticLock(slot_id);
      } catch (lockErr) {
        return res.status(400).json(response.error(lockErr.message, 400));
      }
    }
    
    const queueNumber = await generateQueueNumber(doctor_id, appointment_date, isEmergency);
    
    const appointment = await models.appointments.create({
      pet_id,
      owner_id,
      slot_id: isEmergency ? null : slot_id,
      doctor_id,
      department_id,
      appointment_date,
      appointment_time,
      status: 'confirmed',
      is_emergency: isEmergency ? 1 : 0,
      queue_number: queueNumber,
    });
    
    res.status(201).json(response.success(appointment, isEmergency ? '急诊预约成功' : '预约成功'));
  } catch (err) {
    if (err.message && (err.message.includes('号源') || err.message.includes('乐观锁'))) {
      return res.status(400).json(response.error(err.message, 400));
    }
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await models.appointments.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    
    const { slot_id: newSlotId, appointment_date, appointment_time, doctor_id } = req.body;
    
    if (existing.slot_id && (newSlotId || appointment_date || appointment_time)) {
      try {
        await lock.incrementSlotWithOptimisticLock(existing.slot_id);
      } catch (lockErr) {
        return res.status(400).json(response.error('释放旧号源失败: ' + lockErr.message, 400));
      }
    }
    
    let finalSlotId = existing.slot_id;
    const isEmergency = existing.is_emergency === 1;
    
    if (!isEmergency && newSlotId && newSlotId !== existing.slot_id) {
      try {
        await lock.decrementSlotWithOptimisticLock(newSlotId);
        finalSlotId = newSlotId;
      } catch (lockErr) {
        if (existing.slot_id) {
          await lock.decrementSlotWithOptimisticLock(existing.slot_id);
        }
        return res.status(400).json(response.error(lockErr.message, 400));
      }
    }
    
    const finalDoctorId = doctor_id || existing.doctor_id;
    const finalDate = appointment_date || existing.appointment_date;
    
    const queueNumber = await generateQueueNumber(finalDoctorId, finalDate, isEmergency);
    
    const updateData = {
      ...req.body,
      slot_id: finalSlotId,
      queue_number: queueNumber,
    };
    
    const appointment = await models.appointments.update(req.params.id, updateData);
    res.json(response.success(appointment, '改约成功'));
  } catch (err) {
    if (err.message && err.message.includes('号源')) {
      return res.status(400).json(response.error(err.message, 400));
    }
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await models.appointments.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    
    if (existing.slot_id && existing.is_emergency !== 1) {
      try {
        await lock.incrementSlotWithOptimisticLock(existing.slot_id);
      } catch (lockErr) {
        console.warn('释放号源警告:', lockErr.message);
      }
    }
    
    await models.appointments.update(req.params.id, { status: 'cancelled' });
    res.json(response.success(null, '取消成功'));
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const existing = await models.appointments.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    
    if (existing.slot_id && existing.is_emergency !== 1) {
      try {
        await lock.incrementSlotWithOptimisticLock(existing.slot_id);
      } catch (lockErr) {
        console.warn('释放号源警告:', lockErr.message);
      }
    }
    
    await models.appointments.update(req.params.id, { status: 'cancelled' });
    res.json(response.success(null, '取消成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
