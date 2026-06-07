const express = require('express');
const { response } = require('@pet-hospital/common');
const { models } = require('@pet-hospital/common');

const router = express.Router();

function parseReceiptContent(receipt) {
  if (!receipt) return receipt;
  const result = { ...receipt };
  if (result.content_json && typeof result.content_json === 'string') {
    try {
      result.content = JSON.parse(result.content_json);
    } catch (e) {
      result.content = null;
    }
  } else {
    result.content = result.content_json;
  }
  delete result.content_json;
  return result;
}

router.get('/', async (req, res) => {
  try {
    const receipts = await models.receipts.getAll();
    const result = receipts.map(parseReceiptContent);
    res.json(response.success(result));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/:id', async (req, res) => {
  try {
    const receipt = await models.receipts.getById(req.params.id);
    if (!receipt) {
      return res.status(404).json(response.error('收据不存在', 404));
    }
    res.json(response.success(parseReceiptContent(receipt)));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/bill/:billId', async (req, res) => {
  try {
    const receipt = await models.receipts.getByBillId(req.params.billId);
    if (!receipt) {
      return res.status(404).json(response.error('该账单无对应收据', 404));
    }
    res.json(response.success(parseReceiptContent(receipt)));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

router.get('/:id/print', async (req, res) => {
  try {
    const receipt = await models.receipts.getById(req.params.id);
    if (!receipt) {
      return res.status(404).json(response.error('收据不存在', 404));
    }
    const parsed = parseReceiptContent(receipt);
    if (!parsed.content) {
      return res.status(400).json(response.error('收据内容无效', 400));
    }
    res.json(response.success(parsed.content));
  } catch (err) {
    res.status(500).json(response.error(err.message));
  }
});

module.exports = router;
