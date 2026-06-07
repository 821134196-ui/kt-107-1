const express = require('express');
const { response, models, date } = require('@pet-hospital/common');
const dayjs = require('dayjs');

const router = express.Router();

function generateTimeSlots(startTime, endTime, intervalMinutes = 30) {
  const slots = [];
  let current = dayjs(`2000-01-01 ${startTime}`);
  const end = dayjs(`2000-01-01 ${endTime}`);
  
  while (current.isBefore(end)) {
    const next = current.add(intervalMinutes, 'minute');
    if (next.isAfter(end)) break;
    slots.push({
      start_time: current.format('HH:mm:ss'),
      end_time: next.format('HH:mm:ss'),
    });
    current = next;
  }
  
  return slots;
}

router.get('/', async (req, res, next) => {
  try {
    const { doctor_id, date: scheduleDate } = req.query;
    let schedules;
    
    if (doctor_id && scheduleDate) {
      schedules = await models.schedules.getByDoctorAndDate(doctor_id, scheduleDate);
    } else if (doctor_id) {
      schedules = await models.schedules.getByDoctorId(doctor_id);
    } else {
      schedules = await models.schedules.getAll();
    }
    
    res.json(response.success(schedules));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { doctor_id, date, start_time, end_time, capacity } = req.body;
    
    if (!doctor_id || !date || !start_time || !end_time) {
      return res.status(400).json(response.error('医生ID、日期、开始时间和结束时间不能为空', 400));
    }
    
    const schedule = await models.schedules.create({
      doctor_id,
      date,
      start_time,
      end_time,
      capacity: capacity || 5,
    });
    
    const timeSlots = generateTimeSlots(start_time, end_time, 30);
    
    for (const ts of timeSlots) {
      await models.slots.create({
        schedule_id: schedule.id,
        start_time: ts.start_time,
        end_time: ts.end_time,
        total: 5,
        remaining: 5,
        status: 'available',
      });
    }
    
    const scheduleWithSlots = {
      ...schedule,
      slots: await models.slots.getByScheduleId(schedule.id),
    };
    
    res.status(201).json(response.success(scheduleWithSlots, '创建成功'));
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await models.schedules.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('排班不存在', 404));
    }
    const schedule = await models.schedules.update(req.params.id, req.body);
    res.json(response.success(schedule, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await models.schedules.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('排班不存在', 404));
    }
    await models.schedules.remove(req.params.id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
