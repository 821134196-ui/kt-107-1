const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/records/:recordId/lab-orders', async (req, res) => {
  try {
    const { recordId } = req.params;
    const { test_name, notes, status } = req.body;

    if (!test_name) {
      return res.json(response.error('test_name 为必填项'));
    }

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const labOrder = await models.labOrders.create({
      record_id: recordId,
      test_name,
      notes: notes || '',
      status: status || 'pending',
      test_result: null,
    });

    res.json(response.success(labOrder));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/records/:recordId/lab-orders', async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const labOrders = await models.labOrders.getByRecordId(recordId);
    res.json(response.success(labOrders));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.put('/lab-orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { test_name, test_result, status, notes } = req.body;

    const existing = await models.labOrders.getById(id);
    if (!existing) {
      return res.json(response.error('检查单不存在'));
    }

    const updateData = {};
    if (test_name !== undefined) updateData.test_name = test_name;
    if (test_result !== undefined) updateData.test_result = test_result;
    if (status !== undefined) updateData.status = status;
    else if (test_result !== undefined) updateData.status = 'completed';
    if (notes !== undefined) updateData.notes = notes;

    const updated = await models.labOrders.update(id, updateData);
    res.json(response.success(updated));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.delete('/lab-orders/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await models.labOrders.getById(id);
    if (!existing) {
      return res.json(response.error('检查单不存在'));
    }

    await models.labOrders.remove(id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

module.exports = router;
