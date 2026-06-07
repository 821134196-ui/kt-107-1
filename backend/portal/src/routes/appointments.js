const express = require('express');
const { response, models } = require('@pet-hospital/common');
const auth = require('../middleware/auth');

const router = express.Router();

async function enrichAppointment(appt) {
  const pet = await models.pets.getById(appt.pet_id);
  const doctor = await models.doctors.getById(appt.doctor_id);
  const department = doctor ? await models.departments.getById(doctor.department_id) : null;
  return {
    ...appt,
    pet,
    doctor,
    department,
  };
}

router.get('/appointments', auth, async (req, res, next) => {
  try {
    const { status, date } = req.query;
    let appointments = await models.appointments.getByOwnerId(req.ownerId);

    if (status) {
      appointments = appointments.filter(a => a.status === status);
    }
    if (date) {
      appointments = appointments.filter(a => a.appointment_date === date);
    }

    const enriched = [];
    for (const appt of appointments) {
      enriched.push(await enrichAppointment(appt));
    }

    res.json(response.success(enriched));
  } catch (err) {
    next(err);
  }
});

router.get('/appointments/:id', auth, async (req, res, next) => {
  try {
    const appt = await models.appointments.getById(req.params.id);
    if (!appt) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    if (appt.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const enriched = await enrichAppointment(appt);
    res.json(response.success(enriched));
  } catch (err) {
    next(err);
  }
});

router.post('/appointments', auth, async (req, res, next) => {
  try {
    const { pet_id, slot_id, is_emergency } = req.body;

    const pet = await models.pets.getById(pet_id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    if (pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权操作此宠物', 403));
    }

    const slot = await models.slots.getById(slot_id);
    if (!slot) {
      return res.status(404).json(response.error('号源不存在', 404));
    }
    if (slot.status !== 'available' || slot.remaining <= 0) {
      return res.status(400).json(response.error('号源不可用', 400));
    }

    const schedule = await models.schedules.getById(slot.schedule_id);
    if (!schedule) {
      return res.status(404).json(response.error('排班不存在', 404));
    }

    const doctor = await models.doctors.getById(schedule.doctor_id);
    if (!doctor) {
      return res.status(404).json(response.error('医生不存在', 404));
    }

    const appointment = await models.appointments.create({
      pet_id,
      owner_id: req.ownerId,
      slot_id,
      doctor_id: schedule.doctor_id,
      department_id: doctor.department_id,
      appointment_date: schedule.date,
      appointment_time: slot.start_time,
      status: 'pending',
      is_emergency: is_emergency ? 1 : 0,
      queue_number: slot.total - slot.remaining + 1,
    });

    await models.slots.update(slot_id, {
      remaining: slot.remaining - 1,
      status: slot.remaining - 1 <= 0 ? 'full' : 'available',
    });

    res.json(response.success(appointment));
  } catch (err) {
    next(err);
  }
});

router.post('/appointments/:id/cancel', auth, async (req, res, next) => {
  try {
    const appt = await models.appointments.getById(req.params.id);
    if (!appt) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    if (appt.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权操作', 403));
    }
    if (appt.status === 'cancelled' || appt.status === 'completed') {
      return res.status(400).json(response.error('当前状态不可取消', 400));
    }

    const updated = await models.appointments.update(req.params.id, { status: 'cancelled' });

    const slot = await models.slots.getById(appt.slot_id);
    if (slot) {
      await models.slots.update(appt.slot_id, {
        remaining: slot.remaining + 1,
        status: 'available',
      });
    }

    res.json(response.success(updated));
  } catch (err) {
    next(err);
  }
});

router.put('/appointments/:id/reschedule', auth, async (req, res, next) => {
  try {
    const { new_slot_id } = req.body;
    const appt = await models.appointments.getById(req.params.id);
    if (!appt) {
      return res.status(404).json(response.error('预约不存在', 404));
    }
    if (appt.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权操作', 403));
    }
    if (appt.status === 'cancelled' || appt.status === 'completed') {
      return res.status(400).json(response.error('当前状态不可改约', 400));
    }

    const newSlot = await models.slots.getById(new_slot_id);
    if (!newSlot) {
      return res.status(404).json(response.error('新号源不存在', 404));
    }
    if (newSlot.status !== 'available' || newSlot.remaining <= 0) {
      return res.status(400).json(response.error('新号源不可用', 400));
    }

    const newSchedule = await models.schedules.getById(newSlot.schedule_id);
    if (!newSchedule) {
      return res.status(404).json(response.error('新排班不存在', 404));
    }

    const oldSlot = await models.slots.getById(appt.slot_id);
    if (oldSlot) {
      await models.slots.update(appt.slot_id, {
        remaining: oldSlot.remaining + 1,
        status: 'available',
      });
    }

    const updated = await models.appointments.update(req.params.id, {
      slot_id: new_slot_id,
      doctor_id: newSchedule.doctor_id,
      appointment_date: newSchedule.date,
      appointment_time: newSlot.start_time,
      queue_number: newSlot.total - newSlot.remaining + 1,
    });

    await models.slots.update(new_slot_id, {
      remaining: newSlot.remaining - 1,
      status: newSlot.remaining - 1 <= 0 ? 'full' : 'available',
    });

    res.json(response.success(updated));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
