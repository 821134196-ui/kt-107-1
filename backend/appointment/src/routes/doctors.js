const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const { department_id } = req.query;
    let doctors;
    if (department_id) {
      doctors = await models.doctors.getByDepartmentId(department_id);
    } else {
      doctors = await models.doctors.getAll();
    }
    res.json(response.success(doctors));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doctor = await models.doctors.getById(req.params.id);
    if (!doctor) {
      return res.status(404).json(response.error('医生不存在', 404));
    }
    res.json(response.success(doctor));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, department_id, title, phone } = req.body;
    if (!name) {
      return res.status(400).json(response.error('医生姓名不能为空', 400));
    }
    if (!department_id) {
      return res.status(400).json(response.error('科室ID不能为空', 400));
    }
    const doctor = await models.doctors.create({ name, department_id, title, phone });
    res.status(201).json(response.success(doctor, '创建成功'));
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await models.doctors.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('医生不存在', 404));
    }
    const doctor = await models.doctors.update(req.params.id, req.body);
    res.json(response.success(doctor, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await models.doctors.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('医生不存在', 404));
    }
    await models.doctors.remove(req.params.id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
