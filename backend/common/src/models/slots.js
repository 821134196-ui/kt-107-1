const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO slots (id, schedule_id, start_time, end_time, total, remaining, status, version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)'
  );
  stmt.run(
    id,
    data.schedule_id,
    data.start_time,
    data.end_time,
    data.total,
    data.remaining !== undefined ? data.remaining : data.total,
    data.status || 'available',
    data.created_at || now()
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM slots WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM slots ORDER BY created_at DESC').all();
}

async function getByScheduleId(scheduleId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM slots WHERE schedule_id = ? ORDER BY start_time').all(scheduleId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['schedule_id', 'start_time', 'end_time', 'total', 'remaining', 'status', 'version'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE slots SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM slots WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByScheduleId,
  update,
  remove,
};
