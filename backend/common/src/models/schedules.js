const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO schedules (id, doctor_id, date, start_time, end_time, capacity, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.doctor_id, data.date, data.start_time, data.end_time, data.capacity, data.created_at || now());
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM schedules WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM schedules ORDER BY date, start_time').all();
}

async function getByDoctorId(doctorId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM schedules WHERE doctor_id = ? ORDER BY date, start_time').all(doctorId);
}

async function getByDoctorAndDate(doctorId, date) {
  const db = await getDb();
  return db.prepare('SELECT * FROM schedules WHERE doctor_id = ? AND date = ? ORDER BY start_time').all(doctorId, date);
}

async function getByDateRange(startDate, endDate) {
  const db = await getDb();
  return db.prepare('SELECT * FROM schedules WHERE date BETWEEN ? AND ? ORDER BY date, start_time').all(startDate, endDate);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['doctor_id', 'date', 'start_time', 'end_time', 'capacity'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE schedules SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM schedules WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByDoctorId,
  getByDoctorAndDate,
  getByDateRange,
  update,
  remove,
};
