import dayjs from 'dayjs';

export function formatDate(date, fmt = 'YYYY-MM-DD') {
  if (!date) return '';
  return dayjs(date).format(fmt);
}

export function formatDateTime(date, fmt = 'YYYY-MM-DD HH:mm') {
  if (!date) return '';
  return dayjs(date).format(fmt);
}

export function formatTime(time, fmt = 'HH:mm') {
  if (!time) return '';
  return dayjs(time, 'HH:mm:ss').isValid() ? dayjs(time, 'HH:mm:ss').format(fmt) : time;
}

export function getAppointmentStatusText(status) {
  const map = {
    pending: '待就诊',
    confirmed: '已确认',
    cancelled: '已取消',
    completed: '已完成',
    no_show: '未到诊',
  };
  return map[status] || status;
}

export function getAppointmentStatusColor(status) {
  const map = {
    pending: 'gold',
    confirmed: 'blue',
    cancelled: 'default',
    completed: 'green',
    no_show: 'red',
  };
  return map[status] || 'default';
}

export function getGenderText(gender) {
  const map = { male: '公', female: '母', unknown: '未知' };
  return map[gender] || gender || '-';
}

export function getPetSpeciesText(species) {
  const map = { dog: '狗', cat: '猫', other: '其他' };
  return map[species] || species || '-';
}
