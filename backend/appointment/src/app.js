const express = require('express');
const cors = require('cors');
const { response } = require('@pet-hospital/common');

const departmentsRouter = require('./routes/departments');
const doctorsRouter = require('./routes/doctors');
const schedulesRouter = require('./routes/schedules');
const slotsRouter = require('./routes/slots');
const appointmentsRouter = require('./routes/appointments');
const ownersRouter = require('./routes/owners');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/departments', departmentsRouter);
app.use('/api/doctors', doctorsRouter);
app.use('/api/schedules', schedulesRouter);
app.use('/api/slots', slotsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api', ownersRouter);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json(response.error(err.message || '服务器内部错误', 500));
});

module.exports = app;
