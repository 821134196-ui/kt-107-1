const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO follow_ups (id, record_id, follow_date, notes, status) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.record_id,
    data.follow_date,
    data.notes,
    data.status || 'pending'
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM follow_ups WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM follow_ups ORDER BY follow_date DESC').all();
}

async function getByRecordId(recordId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM follow_ups WHERE record_id = ? ORDER BY follow_date DESC').all(recordId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['record_id', 'follow_date', 'notes', 'status'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE follow_ups SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM follow_ups WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByRecordId,
  update,
  remove,
};
