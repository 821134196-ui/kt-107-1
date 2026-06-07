const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO pets (id, owner_id, name, species, breed, gender, birthday, weight, allergies, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.owner_id,
    data.name,
    data.species,
    data.breed,
    data.gender,
    data.birthday,
    data.weight,
    data.allergies,
    data.created_at || now()
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM pets WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM pets ORDER BY created_at DESC').all();
}

async function getByOwnerId(ownerId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM pets WHERE owner_id = ? ORDER BY created_at DESC').all(ownerId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['owner_id', 'name', 'species', 'breed', 'gender', 'birthday', 'weight', 'allergies'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE pets SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM pets WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByOwnerId,
  update,
  remove,
};
