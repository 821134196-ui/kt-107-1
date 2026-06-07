const express = require('express');
const cors = require('cors');
const checkinsRoutes = require('./routes/checkins');
const queueRoutes = require('./routes/queue');
const { response } = require('@pet-hospital/common');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/checkins', checkinsRoutes);
app.use('/api/queue', queueRoutes);

app.get('/health', (req, res) => {
  res.json(response.success({ status: 'ok', service: 'calling' }));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json(response.error(err.message || '服务器内部错误', 500));
});

module.exports = app;
