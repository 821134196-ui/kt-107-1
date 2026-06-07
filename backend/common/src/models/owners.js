const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO owners (id, name, phone, email, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.name, data.phone, data.email, data.created_at || now());
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM owners WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM owners ORDER BY created_at DESC').all();
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  if (data.name !== undefined) { fields.push('name = ?'); values.push(data.name); }
  if (data.phone !== undefined) { fields.push('phone = ?'); values.push(data.phone); }
  if (data.email !== undefined) { fields.push('email = ?'); values.push(data.email); }
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE owners SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM owners WHERE id = ?').run(id);
}

async function findByPhone(phone) {
  const db = await getDb();
  return db.prepare('SELECT * FROM owners WHERE phone = ?').get(phone);
}

module.exports = {
  create,
  getById,
  getAll,
  update,
  remove,
  findByPhone,
};
