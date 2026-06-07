const dayjs = require('dayjs');

function formatDate(date, format = 'YYYY-MM-DD') {
  return dayjs(date).format(format);
}

function formatDateTime(date, format = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).format(format);
}

function formatTime(date, format = 'HH:mm:ss') {
  return dayjs(date).format(format);
}

function now() {
  return dayjs().format('YYYY-MM-DD HH:mm:ss');
}

function nowDate() {
  return dayjs().format('YYYY-MM-DD');
}

function parseDateTime(str) {
  return dayjs(str).toDate();
}

function addDays(date, days) {
  return dayjs(date).add(days, 'day').format('YYYY-MM-DD');
}

module.exports = {
  formatDate,
  formatDateTime,
  formatTime,
  now,
  nowDate,
  parseDateTime,
  addDays,
};
