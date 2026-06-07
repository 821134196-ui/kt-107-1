const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { response } = require('@pet-hospital/common');
const { models } = require('@pet-hospital/common');

const router = express.Router();

const locks = new Map();
async function acquireLock(key) {
  while (locks.has(key)) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  locks.set(key, true);
  return () => locks.delete(key);
}

async function getBillWithItems(billId) {
  const bill = await models.bills.getById(billId);
  if (!bill) return null;
  const items = await models.billItems.getByBillId(billId);
  return { ...bill, items };
}

async function calculateBillAmounts(items, discount = 0) {
  let totalAmount = 0;
  const processedItems = [];

  for (const item of items) {
    if (!item.price_item_id || !item.quantity) {
      throw new Error('每个账单项目需要 price_item_id 和 quantity');
    }
    if (typeof item.quantity !== 'number' || item.quantity <= 0) {
      throw new Error('quantity 必须为正整数');
    }
    const priceItem = await models.priceItems.getById(item.price_item_id);
    if (!priceItem) {
      throw new Error(`价目不存在: ${item.price_item_id}`);
    }
    const subtotal = Number((priceItem.price * item.quantity).toFixed(2));
    totalAmount = Number((totalAmount + subtotal).toFixed(2));
    processedItems.push({
      price_item_id: item.price_item_id,
      item_name: priceItem.name,
      quantity: item.quantity,
      unit_price: priceItem.price,
      subtotal,
    });
  }

  const discountAmount = typeof discount === 'number' && discount > 0 ? discount : 0;
  const finalAmount = Number((totalAmount - discountAmount).toFixed(2));
  if (finalAmount < 0) {
    throw new Error('折扣金额不能大于总金额');
  }

  return { totalAmount, discountAmount, finalAmount, processedItems };
}

router.get('/', async (req, res) => {
  try {
    const { owner_id, appointment_id, status } = req.query;
    let bills = await models.bills.getAll();

    if (owner_id) {
      bills = bills.filter(b => b.owner_id === owner_id);
    }
    if (appointment_id) {
      bills = bills.filter(b => b.appointment_id === appointment_id);
    }
    if (status) {
      bills = bills.filter(b => b.status === status);
    }

    res.json(response.success(bills));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/:id', async (req, res) => {
  try {
    const bill = await getBillWithItems(req.params.id);
    if (!bill) {
      return res.status(404).json(response.error('账单不存在', 404));
    }
    res.json(response.success(bill));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.post('/', async (req, res) => {
  try {
    const { appointment_id, owner_id, items, discount } = req.body;

    if (!owner_id || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json(response.error('缺少必要参数: owner_id, items(数组)', 400));
    }

    const release = await acquireLock(`bill_create_${owner_id}`);
    try {
      const { totalAmount, discountAmount, finalAmount, processedItems } = await calculateBillAmounts(items, discount);

      const billId = uuidv4();
      const bill = await models.bills.create({
        id: billId,
        appointment_id,
        owner_id,
        total_amount: totalAmount,
        discount: discountAmount,
        final_amount: finalAmount,
        status: 'pending',
      });

      for (const item of processedItems) {
        await models.billItems.create({
          id: uuidv4(),
          bill_id: billId,
          price_item_id: item.price_item_id,
          item_name: item.item_name,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
        });
      }

      const result = await getBillWithItems(billId);
      res.status(201).json(response.success(result));
    } finally {
      release();
    }
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.put('/:id', async (req, res) => {
  try {
    const bill = await models.bills.getById(req.params.id);
    if (!bill) {
      return res.status(404).json(response.error('账单不存在', 404));
    }
    if (bill.status !== 'pending') {
      return res.status(400).json(response.error('仅 pending 状态的账单可修改', 400));
    }

    const { appointment_id, owner_id, items, discount } = req.body;

    const release = await acquireLock(`bill_update_${req.params.id}`);
    try {
      if (items || discount !== undefined) {
        const existingItems = await models.billItems.getByBillId(req.params.id);
        let finalItems = existingItems;

        if (items && Array.isArray(items) && items.length > 0) {
          const { totalAmount, discountAmount, finalAmount, processedItems } = await calculateBillAmounts(items, discount !== undefined ? discount : bill.discount);

          for (const oldItem of existingItems) {
            await models.billItems.remove(oldItem.id);
          }

          for (const item of processedItems) {
            await models.billItems.create({
              id: uuidv4(),
              bill_id: req.params.id,
              price_item_id: item.price_item_id,
              item_name: item.item_name,
              quantity: item.quantity,
              unit_price: item.unit_price,
              subtotal: item.subtotal,
            });
          }

          await models.bills.update(req.params.id, {
            appointment_id: appointment_id !== undefined ? appointment_id : bill.appointment_id,
            owner_id: owner_id !== undefined ? owner_id : bill.owner_id,
            total_amount: totalAmount,
            discount: discountAmount,
            final_amount: finalAmount,
          });
        } else if (discount !== undefined) {
          const discountAmount = typeof discount === 'number' && discount > 0 ? discount : 0;
          const finalAmount = Number((bill.total_amount - discountAmount).toFixed(2));
          if (finalAmount < 0) {
            return res.status(400).json(response.error('折扣金额不能大于总金额', 400));
          }
          await models.bills.update(req.params.id, {
            appointment_id: appointment_id !== undefined ? appointment_id : bill.appointment_id,
            owner_id: owner_id !== undefined ? owner_id : bill.owner_id,
            discount: discountAmount,
            final_amount: finalAmount,
          });
        } else {
          await models.bills.update(req.params.id, {
            appointment_id: appointment_id !== undefined ? appointment_id : bill.appointment_id,
            owner_id: owner_id !== undefined ? owner_id : bill.owner_id,
          });
        }
      } else {
        await models.bills.update(req.params.id, {
          appointment_id: appointment_id !== undefined ? appointment_id : bill.appointment_id,
          owner_id: owner_id !== undefined ? owner_id : bill.owner_id,
        });
      }

      const result = await getBillWithItems(req.params.id);
      res.json(response.success(result));
    } finally {
      release();
    }
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const bill = await models.bills.getById(req.params.id);
    if (!bill) {
      return res.status(404).json(response.error('账单不存在', 404));
    }
    if (bill.status !== 'pending') {
      return res.status(400).json(response.error('仅 pending 状态的账单可删除', 400));
    }

    const items = await models.billItems.getByBillId(req.params.id);
    for (const item of items) {
      await models.billItems.remove(item.id);
    }
    await models.bills.remove(req.params.id);

    res.json(response.success(null, '删除成功'));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

module.exports = router;
