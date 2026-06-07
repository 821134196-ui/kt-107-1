import dayjs from 'dayjs'

export const formatDate = (date, format = 'YYYY-MM-DD') => {
  if (!date) return ''
  return dayjs(date).format(format)
}

export const formatDateTime = (date, format = 'YYYY-MM-DD HH:mm') => {
  if (!date) return ''
  return dayjs(date).format(format)
}

export const formatTime = (date, format = 'HH:mm') => {
  if (!date) return ''
  return dayjs(date).format(format)
}

export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '¥0.00'
  return `¥${Number(amount).toFixed(2)}`
}

export const formatStatus = (status) => {
  const statusMap = {
    pending: '待就诊',
    confirmed: '已确认',
    checked_in: '已签到',
    in_progress: '就诊中',
    completed: '已完成',
    cancelled: '已取消',
    missed: '已过号',
    paid: '已支付',
    unpaid: '待支付',
  }
  return statusMap[status] || status
}

export const formatStatusColor = (status) => {
  const colorMap = {
    pending: 'default',
    confirmed: 'blue',
    checked_in: 'cyan',
    in_progress: 'processing',
    completed: 'success',
    cancelled: 'default',
    missed: 'warning',
    paid: 'success',
    unpaid: 'warning',
  }
  return colorMap[status] || 'default'
}
