const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO lab_orders (id, record_id, test_name, test_result, status, notes) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.record_id,
    data.test_name,
    data.test_result,
    data.status || 'pending',
    data.notes
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM lab_orders WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM lab_orders ORDER BY id').all();
}

async function getByRecordId(recordId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM lab_orders WHERE record_id = ? ORDER BY id').all(recordId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['record_id', 'test_name', 'test_result', 'status', 'notes'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE lab_orders SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM lab_orders WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByRecordId,
  update,
  remove,
};
