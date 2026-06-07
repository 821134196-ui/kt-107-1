const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO reports (id, record_id, pet_id, report_type, file_name, file_path, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.record_id,
    data.pet_id,
    data.report_type,
    data.file_name,
    data.file_path,
    data.created_at || now()
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM reports ORDER BY created_at DESC').all();
}

async function getByRecordId(recordId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM reports WHERE record_id = ? ORDER BY created_at DESC').all(recordId);
}

async function getByPetId(petId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM reports WHERE pet_id = ? ORDER BY created_at DESC').all(petId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['record_id', 'pet_id', 'report_type', 'file_name', 'file_path'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE reports SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM reports WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByRecordId,
  getByPetId,
  update,
  remove,
};
