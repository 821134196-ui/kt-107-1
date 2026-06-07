const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO receipts (id, bill_id, receipt_no, content_json, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  stmt.run(id, data.bill_id, data.receipt_no, data.content_json, data.created_at || now());
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM receipts WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM receipts ORDER BY created_at DESC').all();
}

async function getByBillId(billId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM receipts WHERE bill_id = ?').get(billId);
}

async function getByReceiptNo(receiptNo) {
  const db = await getDb();
  return db.prepare('SELECT * FROM receipts WHERE receipt_no = ?').get(receiptNo);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['bill_id', 'receipt_no', 'content_json'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE receipts SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM receipts WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByBillId,
  getByReceiptNo,
  update,
  remove,
};
