const express = require('express');
const { response } = require('@pet-hospital/common');
const { models } = require('@pet-hospital/common');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    let result;
    if (category) {
      result = await models.priceItems.getByCategory(category);
    } else {
      result = await models.priceItems.getAll();
    }
    res.json(response.success(result));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/:id', async (req, res) => {
  try {
    const result = await models.priceItems.getById(req.params.id);
    if (!result) {
      return res.status(404).json(response.error('价目不存在', 404));
    }
    res.json(response.success(result));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, category, price, description } = req.body;
    if (!name || !category || price === undefined || price === null) {
      return res.status(400).json(response.error('缺少必要参数: name, category, price', 400));
    }
    if (typeof price !== 'number' || price < 0) {
      return res.status(400).json(response.error('price 必须为非负数字', 400));
    }
    const result = await models.priceItems.create({ name, category, price, description });
    res.status(201).json(response.success(result));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.put('/:id', async (req, res) => {
  try {
    const existing = await models.priceItems.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('价目不存在', 404));
    }
    const { name, category, price, description } = req.body;
    if (price !== undefined && price !== null && (typeof price !== 'number' || price < 0)) {
      return res.status(400).json(response.error('price 必须为非负数字', 400));
    }
    const result = await models.priceItems.update(req.params.id, { name, category, price, description });
    res.json(response.success(result));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const existing = await models.priceItems.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('价目不存在', 404));
    }
    await models.priceItems.remove(req.params.id);
    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

module.exports = router;
