const express = require('express');
const cors = require('cors');

const priceItemsRouter = require('./routes/price-items');
const billsRouter = require('./routes/bills');
const paymentsRouter = require('./routes/payments');
const receiptsRouter = require('./routes/receipts');

const { response } = require('@pet-hospital/common');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/price-items', priceItemsRouter);
app.use('/api/bills', billsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/receipts', receiptsRouter);

app.use((req, res) => {
  res.status(404).json(response.error('Not Found', 404));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json(response.error(err.message || 'Internal Server Error', 500));
});

module.exports = app;
