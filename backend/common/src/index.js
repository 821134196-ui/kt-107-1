const database = require('./database');
const response = require('./utils/response');
const date = require('./utils/date');
const lock = require('./utils/lock');

const owners = require('./models/owners');
const pets = require('./models/pets');
const vaccines = require('./models/vaccines');
const departments = require('./models/departments');
const doctors = require('./models/doctors');
const schedules = require('./models/schedules');
const slots = require('./models/slots');
const appointments = require('./models/appointments');
const checkins = require('./models/checkins');
const medicalRecords = require('./models/medical_records');
const prescriptions = require('./models/prescriptions');
const labOrders = require('./models/lab_orders');
const followUps = require('./models/follow_ups');
const priceItems = require('./models/price_items');
const bills = require('./models/bills');
const billItems = require('./models/bill_items');
const receipts = require('./models/receipts');
const reports = require('./models/reports');

module.exports = {
  database,
  response,
  date,
  lock,
  models: {
    owners,
    pets,
    vaccines,
    departments,
    doctors,
    schedules,
    slots,
    appointments,
    checkins,
    medicalRecords,
    prescriptions,
    labOrders,
    followUps,
    priceItems,
    bills,
    billItems,
    receipts,
    reports,
  },
};
