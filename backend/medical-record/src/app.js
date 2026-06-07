const express = require('express');
const cors = require('cors');

const recordsRouter = require('./routes/records');
const prescriptionsRouter = require('./routes/prescriptions');
const labOrdersRouter = require('./routes/lab-orders');
const followUpsRouter = require('./routes/follow-ups');
const reportsRouter = require('./routes/reports');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'medical-record' });
});

app.use('/api', recordsRouter);
app.use('/api', prescriptionsRouter);
app.use('/api', labOrdersRouter);
app.use('/api', followUpsRouter);
app.use('/api', reportsRouter);

module.exports = app;
