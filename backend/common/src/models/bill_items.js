const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO bill_items (id, bill_id, price_item_id, item_name, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.bill_id,
    data.price_item_id,
    data.item_name,
    data.quantity,
    data.unit_price,
    data.subtotal
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM bill_items WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM bill_items ORDER BY id').all();
}

async function getByBillId(billId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM bill_items WHERE bill_id = ? ORDER BY id').all(billId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['bill_id', 'price_item_id', 'item_name', 'quantity', 'unit_price', 'subtotal'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE bill_items SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM bill_items WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByBillId,
  update,
  remove,
};
