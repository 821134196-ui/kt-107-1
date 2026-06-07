const express = require('express');
const cors = require('cors');
const { response } = require('@pet-hospital/common');

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const appointmentRoutes = require('./routes/appointments');
const medicalRoutes = require('./routes/medical');
const publicRoutes = require('./routes/public');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/portal', authRoutes);
app.use('/api/portal', profileRoutes);
app.use('/api/portal', appointmentRoutes);
app.use('/api/portal', medicalRoutes);
app.use('/api/portal', publicRoutes);

app.use((req, res) => {
  res.status(404).json(response.error('Not Found', 404));
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json(response.error('Internal Server Error', 500));
});

module.exports = app;
