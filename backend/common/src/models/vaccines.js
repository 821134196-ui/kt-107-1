const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO vaccines (id, pet_id, vaccine_name, vaccine_date, next_date, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.pet_id, data.vaccine_name, data.vaccine_date, data.next_date, data.created_at || now());
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM vaccines WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM vaccines ORDER BY created_at DESC').all();
}

async function getByPetId(petId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM vaccines WHERE pet_id = ? ORDER BY vaccine_date DESC').all(petId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['pet_id', 'vaccine_name', 'vaccine_date', 'next_date'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE vaccines SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM vaccines WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByPetId,
  update,
  remove,
};
