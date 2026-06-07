const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { response, date } = require('@pet-hospital/common');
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

const PAYMENT_METHODS = ['wechat', 'alipay', 'cash', 'card'];

function generateReceiptNo() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
  return `RCP${yyyy}${mm}${dd}${random}`;
}

async function generateReceiptContent(bill, items) {
  return {
    receipt_no: generateReceiptNo(),
    hospital_name: '宠物医院',
    date: date.now(),
    items: items.map(item => ({
      name: item.item_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
    })),
    total_amount: bill.total_amount,
    discount: bill.discount || 0,
    final_amount: bill.final_amount,
    payment_method: bill.payment_method,
    transaction_id: bill.transaction_id,
    bill_id: bill.id,
  };
}

router.post('/pay', async (req, res) => {
  try {
    const { bill_id, payment_method } = req.body;

    if (!bill_id || !payment_method) {
      return res.status(400).json(response.error('缺少必要参数: bill_id, payment_method', 400));
    }
    if (!PAYMENT_METHODS.includes(payment_method)) {
      return res.status(400).json(response.error('不支持的支付方式，支持: wechat, alipay, cash, card', 400));
    }

    const release = await acquireLock(`payment_${bill_id}`);
    try {
      const bill = await models.bills.getById(bill_id);
      if (!bill) {
        return res.status(404).json(response.error('账单不存在', 404));
      }
      if (bill.status !== 'pending') {
        return res.status(400).json(response.error(`账单状态为 ${bill.status}，无法支付`, 400));
      }

      const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000000)}`;

      await new Promise(resolve => setTimeout(resolve, 100));

      const success = Math.random() < 0.95;

      if (!success) {
        return res.status(400).json(response.error('支付失败，请重试', 400));
      }

      await models.bills.update(bill_id, {
        status: 'paid',
        paid_time: date.now(),
        payment_method,
        transaction_id,
      });

      const updatedBill = await models.bills.getById(bill_id);
      const billItems = await models.billItems.getByBillId(bill_id);
      const receiptContent = await generateReceiptContent(updatedBill, billItems);

      await models.receipts.create({
        id: uuidv4(),
        bill_id,
        receipt_no: receiptContent.receipt_no,
        content_json: JSON.stringify(receiptContent),
      });

      const result = await models.bills.getById(bill_id);
      res.json(response.success(result, '支付成功'));
    } finally {
      release();
    }
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.post('/refund', async (req, res) => {
  try {
    const { bill_id, reason } = req.body;

    if (!bill_id) {
      return res.status(400).json(response.error('缺少必要参数: bill_id', 400));
    }

    const release = await acquireLock(`refund_${bill_id}`);
    try {
      const bill = await models.bills.getById(bill_id);
      if (!bill) {
        return res.status(404).json(response.error('账单不存在', 404));
      }
      if (bill.status !== 'paid') {
        return res.status(400).json(response.error(`账单状态为 ${bill.status}，无法退款`, 400));
      }

      await models.bills.update(bill_id, {
        status: 'refunded',
      });

      const result = await models.bills.getById(bill_id);
      res.json(response.success({ ...result, refund_reason: reason || '未填写' }, '退款成功'));
    } finally {
      release();
    }
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/:billId/status', async (req, res) => {
  try {
    const bill = await models.bills.getById(req.params.billId);
    if (!bill) {
      return res.status(404).json(response.error('账单不存在', 404));
    }
    res.json(response.success({
      bill_id: bill.id,
      status: bill.status,
      paid_time: bill.paid_time,
      payment_method: bill.payment_method,
      transaction_id: bill.transaction_id,
      total_amount: bill.total_amount,
      discount: bill.discount,
      final_amount: bill.final_amount,
    }));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

module.exports = router;
