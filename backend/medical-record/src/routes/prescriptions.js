const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/records/:recordId/prescriptions', async (req, res) => {
  try {
    const { recordId } = req.params;
    const { medicine_name, dosage, frequency, duration, notes } = req.body;

    if (!medicine_name) {
      return res.json(response.error('medicine_name 为必填项'));
    }

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const prescription = await models.prescriptions.create({
      record_id: recordId,
      medicine_name,
      dosage: dosage || '',
      frequency: frequency || '',
      duration: duration || '',
      notes: notes || '',
    });

    res.json(response.success(prescription));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/records/:recordId/prescriptions', async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const prescriptions = await models.prescriptions.getByRecordId(recordId);
    res.json(response.success(prescriptions));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.put('/prescriptions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { medicine_name, dosage, frequency, duration, notes } = req.body;

    const existing = await models.prescriptions.getById(id);
    if (!existing) {
      return res.json(response.error('处方不存在'));
    }

    const updateData = {};
    if (medicine_name !== undefined) updateData.medicine_name = medicine_name;
    if (dosage !== undefined) updateData.dosage = dosage;
    if (frequency !== undefined) updateData.frequency = frequency;
    if (duration !== undefined) updateData.duration = duration;
    if (notes !== undefined) updateData.notes = notes;

    const updated = await models.prescriptions.update(id, updateData);
    res.json(response.success(updated));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.delete('/prescriptions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await models.prescriptions.getById(id);
    if (!existing) {
      return res.json(response.error('处方不存在'));
    }

    await models.prescriptions.remove(id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

module.exports = router;
