const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/records/:recordId/reports', async (req, res) => {
  try {
    const { recordId } = req.params;
    const { report_type, file_name } = req.body;

    if (!report_type || !file_name) {
      return res.json(response.error('report_type 和 file_name 为必填项'));
    }

    const record = await models.medicalRecords.getById(recordId);
    if (!record) {
      return res.json(response.error('病历不存在'));
    }

    const file_path = `/uploads/reports/${recordId}/${file_name}`;

    const report = await models.reports.create({
      record_id: recordId,
      pet_id: record.pet_id,
      report_type,
      file_name,
      file_path,
    });

    res.json(response.success(report));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/pets/:petId/reports', async (req, res) => {
  try {
    const { petId } = req.params;
    const reports = await models.reports.getByPetId(petId);
    res.json(response.success(reports));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

router.get('/reports/:id/download', async (req, res) => {
  try {
    const { id } = req.params;
    const report = await models.reports.getById(id);

    if (!report) {
      return res.json(response.error('报告不存在'));
    }

    const placeholderData = {
      message: '这是演示占位数据',
      report_id: report.id,
      report_type: report.report_type,
      file_name: report.file_name,
      file_path: report.file_path,
      content: '报告文件内容占位符',
    };

    res.json(response.success(placeholderData));
  } catch (err) {
    res.json(response.error(err.message));
  }
});

module.exports = router;
