const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO appointments (id, pet_id, owner_id, slot_id, doctor_id, department_id, appointment_date, appointment_time, status, is_emergency, queue_number, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const createdAt = data.created_at || now();
  stmt.run(
    id,
    data.pet_id,
    data.owner_id,
    data.slot_id,
    data.doctor_id,
    data.department_id,
    data.appointment_date,
    data.appointment_time,
    data.status || 'pending',
    data.is_emergency || 0,
    data.queue_number,
    createdAt,
    data.updated_at || createdAt
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments ORDER BY created_at DESC').all();
}

async function getByOwnerId(ownerId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments WHERE owner_id = ? ORDER BY appointment_date DESC, appointment_time DESC').all(ownerId);
}

async function getByDoctorId(doctorId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments WHERE doctor_id = ? ORDER BY appointment_date DESC, appointment_time DESC').all(doctorId);
}

async function getByDoctorAndDate(doctorId, date) {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments WHERE doctor_id = ? AND appointment_date = ? ORDER BY appointment_time').all(doctorId, date);
}

async function getByPetId(petId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM appointments WHERE pet_id = ? ORDER BY appointment_date DESC, appointment_time DESC').all(petId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['pet_id', 'owner_id', 'slot_id', 'doctor_id', 'department_id', 'appointment_date', 'appointment_time', 'status', 'is_emergency', 'queue_number'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  fields.push('updated_at = ?');
  values.push(now());
  values.push(id);
  db.prepare(`UPDATE appointments SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByOwnerId,
  getByDoctorId,
  getByDoctorAndDate,
  getByPetId,
  update,
  remove,
};
