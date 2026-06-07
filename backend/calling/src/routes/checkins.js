const express = require('express');
const { database, response, date, models } = require('@pet-hospital/common');

const router = express.Router();

async function getCheckinDetail(checkinId) {
  const db = await database.getDb();
  return db.prepare(`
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
}

router.post('/', async (req, res, next) => {
  try {
    const { appointment_id } = req.body;

    if (!appointment_id) {
      return res.json(response.error('缺少 appointment_id 参数', 400));
    }

    const appointment = await models.appointments.getById(appointment_id);
    if (!appointment) {
      return res.json(response.error('预约不存在', 404));
    }

    if (appointment.status !== 'confirmed') {
      return res.json(response.error('预约状态未确认，无法签到', 400));
    }

    const existingCheckin = await models.checkins.getByAppointmentId(appointment_id);
    if (existingCheckin) {
      const detail = await getCheckinDetail(existingCheckin.id);
      return res.json(response.success(detail, '已签到'));
    }

    const checkin = await models.checkins.create({
      appointment_id,
      checkin_time: date.now(),
      status: 'waiting',
      miss_count: 0,
    });

    const detail = await getCheckinDetail(checkin.id);
    res.json(response.success(detail, '签到成功'));
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { date: queryDate, department_id, status } = req.query;

    const db = await database.getDb();
    let sql = `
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
      WHERE 1=1
    `;
    const params = [];

    if (queryDate) {
      sql += ' AND DATE(c.checkin_time) = ?';
      params.push(queryDate);
    }

    if (department_id) {
      sql += ' AND a.department_id = ?';
      params.push(department_id);
    }

    if (status) {
      sql += ' AND c.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY c.checkin_time DESC';

    const checkins = db.prepare(sql).all(...params);
    res.json(response.success(checkins));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const detail = await getCheckinDetail(id);

    if (!detail) {
      return res.json(response.error('签到记录不存在', 404));
    }

    res.json(response.success(detail));
  } catch (err) {
    next(err);
  }
});

router.get('/appointment/:appointmentId', async (req, res, next) => {
  try {
    const { appointmentId } = req.params;
    const checkin = await models.checkins.getByAppointmentId(appointmentId);

    if (!checkin) {
      return res.json(response.error('未找到签到记录', 404));
    }

    const detail = await getCheckinDetail(checkin.id);
    res.json(response.success(detail));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
