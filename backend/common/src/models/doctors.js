const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO doctors (id, name, department_id, title, phone) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.name, data.department_id, data.title, data.phone);
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM doctors WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM doctors ORDER BY name').all();
}

async function getByDepartmentId(departmentId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM doctors WHERE department_id = ? ORDER BY name').all(departmentId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['name', 'department_id', 'title', 'phone'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE doctors SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM doctors WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByDepartmentId,
  update,
  remove,
};
