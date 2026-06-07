const { getDb } = require('../database');
const { v4: uuidv4 } = require('uuid');
const { now } = require('../utils/date');

async function create(data) {
  const db = await getDb();
  const id = data.id || uuidv4();
  const stmt = db.prepare(
    'INSERT INTO medical_records (id, appointment_id, pet_id, doctor_id, subjective, objective, assessment, plan, soap_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  stmt.run(
    id,
    data.appointment_id,
    data.pet_id,
    data.doctor_id,
    data.subjective,
    data.objective,
    data.assessment,
    data.plan,
    data.soap_json,
    data.created_at || now()
  );
  return getById(id);
}

async function getById(id) {
  const db = await getDb();
  return db.prepare('SELECT * FROM medical_records WHERE id = ?').get(id);
}

async function getAll() {
  const db = await getDb();
  return db.prepare('SELECT * FROM medical_records ORDER BY created_at DESC').all();
}

async function getByPetId(petId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM medical_records WHERE pet_id = ? ORDER BY created_at DESC').all(petId);
}

async function getByAppointmentId(appointmentId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM medical_records WHERE appointment_id = ?').get(appointmentId);
}

async function getByDoctorId(doctorId) {
  const db = await getDb();
  return db.prepare('SELECT * FROM medical_records WHERE doctor_id = ? ORDER BY created_at DESC').all(doctorId);
}

async function update(id, data) {
  const db = await getDb();
  const fields = [];
  const values = [];
  ['appointment_id', 'pet_id', 'doctor_id', 'subjective', 'objective', 'assessment', 'plan', 'soap_json'].forEach(key => {
    if (data[key] !== undefined) { fields.push(`${key} = ?`); values.push(data[key]); }
  });
  if (fields.length === 0) return getById(id);
  values.push(id);
  db.prepare(`UPDATE medical_records SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

async function remove(id) {
  const db = await getDb();
  return db.prepare('DELETE FROM medical_records WHERE id = ?').run(id);
}

module.exports = {
  create,
  getById,
  getAll,
  getByPetId,
  getByAppointmentId,
  getByDoctorId,
  update,
  remove,
};
