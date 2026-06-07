const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO checkins (id, appointment_id, checkin_time, status, called_time, visit_start_time, visit_end_time, miss_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.appointment_id,
    data.checkin_time,
    data.status || 'waiting',
    data.called_time,
    data.visit_start_time,
    data.visit_end_time,
    data.miss_count || 0
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM checkins WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM checkins ORDER BY checkin_time DESC').all();
}

async function getByAppointmentId(appointmentId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM checkins WHERE appointment_id = ?').get(appointmentId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['appointment_id', 'checkin_time', 'status', 'called_time', 'visit_start_time', 'visit_end_time', 'miss_count'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE checkins SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM checkins WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByAppointmentId,
  update,
  remove,
};
