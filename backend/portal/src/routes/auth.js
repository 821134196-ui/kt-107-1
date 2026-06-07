const express = require('express');
const { response, models } = require('@pet-hospital/common');

const router = express.Router();

router.post('/login', async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json(response.error('手机号不能为空', 400));
    }

    let owner = await models.owners.findByPhone(phone);
    if (!owner) {
      owner = await models.owners.create({
        name: '临时用户',
        phone,
        email: null,
      });
    }

    res.json(response.success({
      token: owner.id,
      owner,
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
