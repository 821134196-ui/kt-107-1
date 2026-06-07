const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/records', async (req, res) => {
  try {
    const { appointment_id, pet_id, doctor_id, subjective, objective, assessment, plan } = req.body;

    if (!pet_id || !doctor_id) {
      return res.json(response.error('pet_id 和 doctor_id 为必填项'));
    }

    const soap_json = JSON.stringify({
      subjective: subjective || '',
      objective: objective || '',
      assessment: assessment || '',
      plan: plan || '',
    });

    const record = await models.medicalRecords.create({
      appointment_id,
      pet_id,
      doctor_id,
      subjective: subjective || '',
      objective: objective || '',
      assessment: assessment || '',
      plan: plan || '',
      soap_json,
    });

    res.json(response.success(record));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/records', async (req, res) => {
  try {
    const { pet_id, doctor_id, date } = req.query;
    let records = await models.medicalRecords.getAll();

    if (pet_id) {
      records = records.filter(r => r.pet_id === pet_id);
    }
    if (doctor_id) {
      records = records.filter(r => r.doctor_id === doctor_id);
    }
    if (date) {
      records = records.filter(r => r.created_at && r.created_at.startsWith(date));
    }

    res.json(response.success(records));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const record = await models.medicalRecords.getById(id);

    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const prescriptions = await models.prescriptions.getByRecordId(id);
    const labOrders = await models.labOrders.getByRecordId(id);
    const followUps = await models.followUps.getByRecordId(id);

    const result = {
      ...record,
      prescriptions,
      lab_orders: labOrders,
      follow_ups: followUps,
    };

    res.json(response.success(result));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.put('/records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { appointment_id, pet_id, doctor_id, subjective, objective, assessment, plan } = req.body;

    const existing = await models.medicalRecords.getById(id);
    if (!existing) {
      return res.json(response.error('病历不存在'));
    }

    const updateData = {};
    if (appointment_id !== undefined) updateData.appointment_id = appointment_id;
    if (pet_id !== undefined) updateData.pet_id = pet_id;
    if (doctor_id !== undefined) updateData.doctor_id = doctor_id;
    if (subjective !== undefined) updateData.subjective = subjective;
    if (objective !== undefined) updateData.objective = objective;
    if (assessment !== undefined) updateData.assessment = assessment;
    if (plan !== undefined) updateData.plan = plan;

    const hasSoapFields = subjective !== undefined || objective !== undefined || assessment !== undefined || plan !== undefined;
    if (hasSoapFields) {
      updateData.soap_json = JSON.stringify({
        subjective: subjective !== undefined ? subjective : existing.subjective,
        objective: objective !== undefined ? objective : existing.objective,
        assessment: assessment !== undefined ? assessment : existing.assessment,
        plan: plan !== undefined ? plan : existing.plan,
      });
    }

    const updated = await models.medicalRecords.update(id, updateData);
    res.json(response.success(updated));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.delete('/records/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await models.medicalRecords.getById(id);
    if (!existing) {
      return res.json(response.error('病历不存在'));
    }

    await models.medicalRecords.remove(id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/pets/:petId/records', async (req, res) => {
  try {
    const { petId } = req.params;
    const records = await models.medicalRecords.getByPetId(petId);
    res.json(response.success(records));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

module.exports = router;
