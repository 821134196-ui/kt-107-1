const express = require('express');
const { response, models, date } = require('@pet-hospital/common');

const router = express.Router();

router.get('/departments', async (req, res, next) => {
  try {
    const departments = await models.departments.getAll();
    res.json(response.success(departments));
  } catch (err) {
    next(err);
  }
});

router.get('/doctors', async (req, res, next) => {
  try {
    const { department_id } = req.query;
    let doctors;
    if (department_id) {
      doctors = await models.doctors.getByDepartmentId(department_id);
    } else {
      doctors = await models.doctors.getAll();
    }
    const enriched = [];
    for (const doctor of doctors) {
      const department = await models.departments.getById(doctor.department_id);
      enriched.push({
        ...doctor,
        department,
      });
    }
    res.json(response.success(enriched));
  } catch (err) {
    next(err);
  }
});

router.get('/slots/available', async (req, res, next) => {
  try {
    const { doctor_id, date: queryDate } = req.query;
    if (!doctor_id || !queryDate) {
      return res.status(400).json(response.error('缺少参数 doctor_id 或 date', 400));
    }

    const schedules = await models.schedules.getByDoctorAndDate(doctor_id, queryDate);
    const slots = [];
    for (const schedule of schedules) {
      const scheduleSlots = await models.slots.getByScheduleId(schedule.id);
      for (const slot of scheduleSlots) {
        if (slot.status === 'available' && slot.remaining > 0) {
          slots.push({
            ...slot,
            schedule,
          });
        }
      }
    }
    res.json(response.success(slots));
  } catch (err) {
    next(err);
  }
});

router.get('/queue/display', async (req, res, next) => {
  try {
    const today = date.nowDate();
    const allCheckins = await models.checkins.getAll();
    const todayCheckins = allCheckins.filter(c => {
      return c.checkin_time && c.checkin_time.startsWith(today);
    });

    const result = [];
    for (const checkin of todayCheckins) {
      if (checkin.status !== 'waiting' && checkin.status !== 'calling' && checkin.status !== 'visiting') {
        continue;
      }
      const appointment = await models.appointments.getById(checkin.appointment_id);
      if (!appointment) continue;
      const doctor = await models.doctors.getById(appointment.doctor_id);
      const department = doctor ? await models.departments.getById(doctor.department_id) : null;
      const pet = await models.pets.getById(appointment.pet_id);
      result.push({
        checkin_id: checkin.id,
        appointment_id: appointment.id,
        queue_number: appointment.queue_number,
        status: checkin.status,
        pet_name: pet ? pet.name : null,
        doctor_name: doctor ? doctor.name : null,
        department_name: department ? department.name : null,
        appointment_time: appointment.appointment_time,
        called_time: checkin.called_time,
      });
    }

    result.sort((a, b) => {
      const statusOrder = { calling: 0, visiting: 1, waiting: 2 };
      if (statusOrder[a.status] !== statusOrder[b.status]) {
        return statusOrder[a.status] - statusOrder[b.status];
      }
      return (a.queue_number || 0) - (b.queue_number || 0);
    });

    res.json(response.success(result));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
