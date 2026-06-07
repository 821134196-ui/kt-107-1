const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO price_items (id, name, category, price, description) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.name, data.category, data.price, data.description);
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM price_items WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM price_items ORDER BY category, name').all();
}

async function getByCategory(category) {
  const db = await getDb();
  return db.prepare('SELECT * FROM price_items WHERE category = ? ORDER BY name').all(category);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['name', 'category', 'price', 'description'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE price_items SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM price_items WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByCategory,
  update,
  remove,
};
