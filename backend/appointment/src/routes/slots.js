const express = require('express');
const { response, models, database } = require('@pet-hospital/common');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { schedule_id, date, doctor_id } = req.query;
    const db = await database.getDb();
    
    let sql = `
      SELECT s.*, sch.date, sch.doctor_id
      FROM slots s
      LEFT JOIN schedules sch ON s.schedule_id = sch.id
      WHERE 1=1
    `;
    const params = [];
    
    if (schedule_id) {
      sql += ' AND s.schedule_id = ?';
      params.push(schedule_id);
    }
    if (date) {
      sql += ' AND sch.date = ?';
      params.push(date);
    }
    if (doctor_id) {
      sql += ' AND sch.doctor_id = ?';
      params.push(doctor_id);
    }
    
    sql += ' ORDER BY sch.date, s.start_time';
    
    const slots = db.prepare(sql).all(...params);
    const result = slots.map(slot => ({
      id: slot.id,
      schedule_id: slot.schedule_id,
      start_time: slot.start_time,
      end_time: slot.end_time,
      total: slot.total,
      remaining: slot.remaining,
      status: slot.status,
      date: slot.date,
      doctor_id: slot.doctor_id,
    }));
    
    res.json(response.success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const slot = await models.slots.getById(req.params.id);
    if (!slot) {
      return res.status(404).json(response.error('号源不存在', 404));
    }
    res.json(response.success(slot));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
