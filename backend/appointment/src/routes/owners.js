const express = require('express');
const { response, models, database } = require('@pet-hospital/common');

const router = express.Router();

router.get('/owners', async (req, res, next) => {
  try {
    const { phone, name } = req.query;
    const db = await database.getDb();
    
    let sql = 'SELECT * FROM owners WHERE 1=1';
    const params = [];
    
    if (phone) {
      sql += ' AND phone LIKE ?';
      params.push(`%${phone}%`);
    }
    if (name) {
      sql += ' AND name LIKE ?';
      params.push(`%${name}%`);
    }
    
    sql += ' ORDER BY created_at DESC';
    
    const owners = db.prepare(sql).all(...params);
    res.json(response.success(owners));
  } catch (err) {
    next(err);
  }
});

router.get('/owners/:id', async (req, res, next) => {
  try {
    const owner = await models.owners.getById(req.params.id);
    if (!owner) {
      return res.status(404).json(response.error('主人不存在', 404));
    }
    
    const pets = await models.pets.getByOwnerId(req.params.id);
    
    res.json(response.success({
      ...owner,
      pets,
    }));
  } catch (err) {
    next(err);
  }
});

router.post('/owners', async (req, res, next) => {
  try {
    const { name, phone, email } = req.body;
    if (!name || !phone) {
      return res.status(400).json(response.error('姓名和手机号不能为空', 400));
    }
    const owner = await models.owners.create({ name, phone, email });
    res.status(201).json(response.success(owner, '创建成功'));
  } catch (err) {
    next(err);
  }
});

router.put('/owners/:id', async (req, res, next) => {
  try {
    const existing = await models.owners.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('主人不存在', 404));
    }
    const owner = await models.owners.update(req.params.id, req.body);
    res.json(response.success(owner, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.get('/owners/:id/pets', async (req, res, next) => {
  try {
    const owner = await models.owners.getById(req.params.id);
    if (!owner) {
      return res.status(404).json(response.error('主人不存在', 404));
    }
    const pets = await models.pets.getByOwnerId(req.params.id);
    res.json(response.success(pets));
  } catch (err) {
    next(err);
  }
});

router.post('/pets', async (req, res, next) => {
  try {
    const { owner_id, name, species, breed, gender, birthday, weight, allergies } = req.body;
    if (!owner_id || !name) {
      return res.status(400).json(response.error('主人ID和宠物名称不能为空', 400));
    }
    const pet = await models.pets.create({ owner_id, name, species, breed, gender, birthday, weight, allergies });
    res.status(201).json(response.success(pet, '创建成功'));
  } catch (err) {
    next(err);
  }
});

router.get('/pets/:id', async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    
    const vaccines = await models.vaccines.getByPetId(req.params.id);
    const appointments = await models.appointments.getByPetId(req.params.id);
    
    res.json(response.success({
      ...pet,
      vaccines,
      allergies: pet.allergies,
      visit_history: appointments,
    }));
  } catch (err) {
    next(err);
  }
});

router.put('/pets/:id', async (req, res, next) => {
  try {
    const existing = await models.pets.getById(req.params.id);
    if (!existing) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    const pet = await models.pets.update(req.params.id, req.body);
    res.json(response.success(pet, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.post('/pets/:id/vaccines', async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    const { vaccine_name, vaccine_date, next_date } = req.body;
    if (!vaccine_name || !vaccine_date) {
      return res.status(400).json(response.error('疫苗名称和接种日期不能为空', 400));
    }
    const vaccine = await models.vaccines.create({
      pet_id: req.params.id,
      vaccine_name,
      vaccine_date,
      next_date,
    });
    res.status(201).json(response.success(vaccine, '添加成功'));
  } catch (err) {
    next(err);
  }
});

router.get('/pets/:id/vaccines', async (req, res, next) => {
  try {
    const pet = await models.pets.getById(req.params.id);
    if (!pet) {
      return res.status(404).json(response.error('宠物不存在', 404));
    }
    const vaccines = await models.vaccines.getByPetId(req.params.id);
    res.json(response.success(vaccines));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
