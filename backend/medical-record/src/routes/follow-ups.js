const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/records/:recordId/follow-ups', async (req, res) => {
  try {
    const { recordId } = req.params;
    const { follow_date, notes, status } = req.body;

    if (!follow_date) {
      return res.json(response.error('follow_date 为必填项'));
    }

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const followUp = await models.followUps.create({
      record_id: recordId,
      follow_date,
      notes: notes || '',
      status: status || 'pending',
    });

    res.json(response.success(followUp));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/follow-ups', async (req, res) => {
  try {
    const { status, date } = req.query;
    let followUps = await models.followUps.getAll();

    if (status) {
      followUps = followUps.filter(f => f.status === status);
    }
    if (date) {
      followUps = followUps.filter(f => f.follow_date && f.follow_date.startsWith(date));
    }

    res.json(response.success(followUps));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/records/:recordId/follow-ups', async (req, res) => {
  try {
    const { recordId } = req.params;

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const followUps = await models.followUps.getByRecordId(recordId);
    res.json(response.success(followUps));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.put('/follow-ups/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { follow_date, notes, status } = req.body;

    const existing = await models.followUps.getById(id);
    if (!existing) {
      return res.json(response.error('随访不存在'));
    }

    const updateData = {};
    if (follow_date !== undefined) updateData.follow_date = follow_date;
    if (notes !== undefined) updateData.notes = notes;
    if (status !== undefined) updateData.status = status;

    const updated = await models.followUps.update(id, updateData);
    res.json(response.success(updated));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.delete('/follow-ups/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await models.followUps.getById(id);
    if (!existing) {
      return res.json(response.error('随访不存在'));
    }

    await models.followUps.remove(id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

module.exports = router;
