const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO bills (id, appointment_id, owner_id, total_amount, discount, final_amount, status, paid_time, payment_method, transaction_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.appointment_id,
    data.owner_id,
    data.total_amount,
    data.discount || 0,
    data.final_amount,
    data.status || 'pending',
    data.paid_time,
    data.payment_method,
    data.transaction_id
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM bills WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM bills ORDER BY id DESC').all();
}

async function getByOwnerId(ownerId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM bills WHERE owner_id = ? ORDER BY id DESC').all(ownerId);
}

async function getByAppointmentId(appointmentId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM bills WHERE appointment_id = ?').get(appointmentId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['appointment_id', 'owner_id', 'total_amount', 'discount', 'final_amount', 'status', 'paid_time', 'payment_method', 'transaction_id'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE bills SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM bills WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByOwnerId,
  getByAppointmentId,
  update,
  remove,
};
