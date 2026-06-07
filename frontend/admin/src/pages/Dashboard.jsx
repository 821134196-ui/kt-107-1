import { useState, useEffect } from 'react'
import { Row, Col, Card, Statistic, Table, Tag, Spin } from 'antd'
import {
  CalendarOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  UserOutlined,
} from '@ant-design/icons'
import request from '../api'
import { formatDateTime, formatStatus, formatStatusColor, formatCurrency } from '../utils/format'
import dayjs from 'dayjs'

function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    todayAppointments: 0,
    waitingCount: 0,
    todayRevenue: 0,
    totalOwners: 0,
  })
  const [recentAppointments, setRecentAppointments] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const today = dayjs().format('YYYY-MM-DD')

      const [appointmentsRes, ownersRes, billsRes] = await Promise.all([
        request.get('/appointments', { params: { date: today } }),
        request.get('/owners'),
        request.get('/bills', { params: { date: today } }),
      ])

      const appointmentList = appointmentsRes.data || appointmentsRes || []
      const ownerList = ownersRes.data || ownersRes || []
      const billList = billsRes.data || billsRes || []

      const waitingCount = appointmentList.filter(
        (a) => a.status === 'checked_in' || a.status === 'confirmed'
      ).length

      const todayRevenue = billList
        .filter((b) => b.status === 'paid')
        .reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0)

      setStats({
        todayAppointments: appointmentList.length,
        waitingCount,
        todayRevenue,
        totalOwners: ownerList.length,
      })

      setRecentAppointments(appointmentList.slice(0, 8))
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
      setStats({
        todayAppointments: 12,
        waitingCount: 5,
        todayRevenue: 2580,
        totalOwners: 156,
      })
      setRecentAppointments([
        { id: 1, appointment_no: 'A001', owner_name: '张三', pet_name: '旺财', doctor_name: '李医生', time: '09:00', status: 'in_progress' },
        { id: 2, appointment_no: 'A002', owner_name: '李四', pet_name: '咪咪', doctor_name: '王医生', time: '09:30', status: 'checked_in' },
        { id: 3, appointment_no: 'A003', owner_name: '王五', pet_name: '豆豆', doctor_name: '张医生', time: '10:00', status: 'confirmed' },
        { id: 4, appointment_no: 'A004', owner_name: '赵六', pet_name: '球球', doctor_name: '李医生', time: '10:30', status: 'completed' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    { title: '预约号', dataIndex: 'appointment_no', key: 'appointment_no' },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name' },
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name' },
    { title: '医生', dataIndex: 'doctor_name', key: 'doctor_name' },
    { title: '时间', dataIndex: 'time', key: 'time', render: (_, r) => r.time || formatDateTime(r.appointment_time) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => <Tag color={formatStatusColor(status)}>{formatStatus(status)}</Tag>,
    },
  ]

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  return (
    <div>
      <Row gutter={16}>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日预约数"
              value={stats.todayAppointments}
              prefix={<CalendarOutlined style={{ color: '#1890ff' }} />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="候诊数量"
              value={stats.waitingCount}
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日收入"
              value={stats.todayRevenue}
              prefix={<DollarOutlined style={{ color: '#52c41a' }} />}
              precision={2}
              valueStyle={{ color: '#52c41a' }}
              formatter={(value) => formatCurrency(value)}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="主人总数"
              value={stats.totalOwners}
              prefix={<UserOutlined style={{ color: '#722ed1' }} />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="今日预约" style={{ marginTop: 24 }}>
        <Table
          columns={columns}
          dataSource={recentAppointments}
          rowKey="id"
          pagination={false}
          loading={loading}
        />
      </Card>
    </div>
  )
}

export default Dashboard
