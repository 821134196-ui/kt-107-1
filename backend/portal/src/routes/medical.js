const express = require('express');
const { response, models } = require('@pet-hospital/common');
const auth = require('../middleware/auth');

const router = express.Router();

async function verifyPetOwnership(petId, ownerId) {
  const pet = await models.pets.getById(petId);
  if (!pet) return null;
  if (pet.owner_id !== ownerId) return false;
  return pet;
}

router.get('/pets/:petId/records', auth, async (req, res, next) => {
  try {
    const pet = await verifyPetOwnership(req.params.petId, req.ownerId);
    if (!pet) {
      return res.status(pet === null ? 404 : 403).json(
        response.error(pet === null ? '宠物不存在' : '无权访问', pet === null ? 404 : 403)
      );
    }
    const records = await models.medicalRecords.getByPetId(pet.id);
    const enriched = [];
    for (const record of records) {
      const doctor = await models.doctors.getById(record.doctor_id);
      const appointment = await models.appointments.getById(record.appointment_id);
      enriched.push({
        ...record,
        doctor,
        appointment,
      });
    }
    res.json(response.success(enriched));
  } catch (err) {
    next(err);
  }
});

router.get('/records/:id', auth, async (req, res, next) => {
  try {
    const record = await models.medicalRecords.getById(req.params.id);
    if (!record) {
      return res.status(404).json(response.error('病历不存在', 404));
    }
    const pet = await models.pets.getById(record.pet_id);
    if (!pet || pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const doctor = await models.doctors.getById(record.doctor_id);
    const appointment = await models.appointments.getById(record.appointment_id);
    res.json(response.success({
      ...record,
      pet,
      doctor,
      appointment,
    }));
  } catch (err) {
    next(err);
  }
});

router.get('/pets/:petId/reports', auth, async (req, res, next) => {
  try {
    const pet = await verifyPetOwnership(req.params.petId, req.ownerId);
    if (!pet) {
      return res.status(pet === null ? 404 : 403).json(
        response.error(pet === null ? '宠物不存在' : '无权访问', pet === null ? 404 : 403)
      );
    }
    const reports = await models.reports.getByPetId(pet.id);
    res.json(response.success(reports));
  } catch (err) {
    next(err);
  }
});

router.get('/reports/:id/download', auth, async (req, res, next) => {
  try {
    const report = await models.reports.getById(req.params.id);
    if (!report) {
      return res.status(404).json(response.error('报告不存在', 404));
    }
    const pet = await models.pets.getById(report.pet_id);
    if (!pet || pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const content = `报告ID: ${report.id}\n报告类型: ${report.report_type}\n宠物ID: ${report.pet_id}\n文件名: ${report.file_name}\n创建时间: ${report.created_at}\n\n（这是占位数据，实际项目中返回真实文件内容）`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${report.file_name || 'report.txt'}"`);
    res.send(content);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
