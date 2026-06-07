const express = require('express');
const { response, models } = require('@pet-hospital/common');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/profile', auth, async (req, res, next) => {
  try {
    const owner = await models.owners.getById(req.ownerId);
    if (!owner) {
      return res.status(404).json(response.error('用户不存在', 404));
    }
    res.json(response.success(owner));
  } catch (err) {
    next(err);
  }
});

router.put('/profile', auth, async (req, res, next) => {
  try {
    const owner = await models.owners.update(req.ownerId, req.body);
    res.json(response.success(owner));
  } catch (err) {
    next(err);
  }
});

router.get('/pets', auth, async (req, res, next) => {
  try {
    const pets = await models.pets.getByOwnerId(req.ownerId);
    res.json(response.success(pets));
  } catch (err) {
    next(err);
  }
});

router.post('/pets', auth, async (req, res, next) => {
  try {
    const pet = await models.pets.create({
      ...req.body,
      owner_id: req.ownerId,
    });
    res.json(response.success(pet));
  } catch (err) {
    next(err);
  }
});

router.get('/pets/:id', auth, async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    if (pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const vaccines = await models.vaccines.getByPetId(pet.id);
    res.json(response.success({
      ...pet,
      vaccines,
    }));
  } catch (err) {
    next(err);
  }
});

router.put('/pets/:id', auth, async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    if (pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const updated = await models.pets.update(req.params.id, req.body);
    res.json(response.success(updated));
  } catch (err) {
    next(err);
  }
});

router.post('/pets/:id/vaccines', auth, async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    if (pet.owner_id !== req.ownerId) {
      return res.status(403).json(response.error('无权访问', 403));
    }
    const vaccine = await models.vaccines.create({
      ...req.body,
      pet_id: pet.id,
    });
    res.json(response.success(vaccine));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
