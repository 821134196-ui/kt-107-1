const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const departments = await models.departments.getAll();
    res.json(response.success(departments));
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const department = await models.departments.getById(req.params.id);
    if (!department) {
      return res.status(404).json(response.error('科室不存在', 404));
    }
    res.json(response.success(department));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) {
      return res.status(400).json(response.error('科室名称不能为空', 400));
    }
    const department = await models.departments.create({ name, description });
    res.status(201).json(response.success(department, '创建成功'));
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const existing = await models.departments.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('科室不存在', 404));
    }
    const department = await models.departments.update(req.params.id, req.body);
    res.json(response.success(department, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await models.departments.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('科室不存在', 404));
    }
    await models.departments.remove(req.params.id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
