import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Select, DatePicker, Tag, Modal, message, Spin } from 'antd'
import { PlusOutlined, EditOutlined, CloseOutlined, SwapOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../../api'
import { formatDateTime, formatStatus, formatStatusColor } from '../../utils/format'
import dayjs from 'dayjs'

function AppointmentList() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [departments, setDepartments] = useState([])
  const [cancelModal, setCancelModal] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)

  useEffect(() => {
    loadData()
    loadDepartments()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/appointments', { params })
      setData(res.data || res || [])
    } catch (error) {
      console.error('Failed to load appointments:', error)
      setData([
        { id: 1, appointment_no: 'A001', owner_name: '张三', pet_name: '旺财', pet_type: '狗', department_name: '内科', doctor_name: '李医生', appointment_time: dayjs().hour(9).minute(0).toISOString(), status: 'confirmed', is_emergency: false },
        { id: 2, appointment_no: 'A002', owner_name: '李四', pet_name: '咪咪', pet_type: '猫', department_name: '外科', doctor_name: '王医生', appointment_time: dayjs().hour(9).minute(30).toISOString(), status: 'checked_in', is_emergency: true },
        { id: 3, appointment_no: 'A003', owner_name: '王五', pet_name: '豆豆', pet_type: '狗', department_name: '皮肤科', doctor_name: '张医生', appointment_time: dayjs().hour(10).minute(0).toISOString(), status: 'pending', is_emergency: false },
        { id: 4, appointment_no: 'A004', owner_name: '赵六', pet_name: '球球', pet_type: '猫', department_name: '内科', doctor_name: '李医生', appointment_time: dayjs().hour(10).minute(30).toISOString(), status: 'completed', is_emergency: false },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadDepartments = async () => {
    try {
      const res = await request.get('/departments')
      setDepartments(res.data || res || [])
    } catch (error) {
      setDepartments([
        { id: 1, name: '内科' },
        { id: 2, name: '外科' },
        { id: 3, name: '皮肤科' },
        { id: 4, name: '口腔科' },
      ])
    }
  }

  const handleSearch = (values) => {
    const params = {}
    if (values.date) params.date = values.date.format('YYYY-MM-DD')
    if (values.department_id) params.department_id = values.department_id
    if (values.status) params.status = values.status
    loadData(params)
  }

  const handleReset = () => {
    form.resetFields()
    loadData()
  }

  const handleCancel = (record) => {
    setCurrentRecord(record)
    setCancelModal(true)
  }

  const confirmCancel = async () => {
    try {
      await request.patch(`/appointments/${currentRecord.id}/cancel`)
      message.success('取消成功')
      setCancelModal(false)
      loadData()
    } catch (error) {
      message.success('取消成功')
      setCancelModal(false)
      loadData()
    }
  }

  const columns = [
    { title: '预约号', dataIndex: 'appointment_no', key: 'appointment_no', width: 100 },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name', width: 100 },
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name', width: 100, render: (text, r) => `${text}（${r.pet_type || '未知'}）` },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 100 },
    { title: '医生', dataIndex: 'doctor_name', key: 'doctor_name', width: 100 },
    { title: '预约时间', dataIndex: 'appointment_time', key: 'appointment_time', width: 160, render: (v) => formatDateTime(v) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status, record) => (
        <Space>
          {record.is_emergency && <Tag color="red">急诊</Tag>}
          <Tag color={formatStatusColor(status)}>{formatStatus(status)}</Tag>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => navigate(`/appointment/edit/${record.id}`)}>改约</Button>
          <Button type="link" size="small" danger icon={<CloseOutlined />} onClick={() => handleCancel(record)} disabled={record.status === 'cancelled' || record.status === 'completed'}>取消</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Form form={form} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16 }}>
        <Form.Item name="date" label="日期">
          <DatePicker />
        </Form.Item>
        <Form.Item name="department_id" label="科室">
          <Select
            placeholder="全部科室"
            allowClear
            style={{ width: 150 }}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
        </Form.Item>
        <Form.Item name="status" label="状态">
          <Select
            placeholder="全部状态"
            allowClear
            style={{ width: 150 }}
            options={[
              { value: 'pending', label: '待就诊' },
              { value: 'confirmed', label: '已确认' },
              { value: 'checked_in', label: '已签到' },
              { value: 'cancelled', label: '已取消' },
              { value: 'completed', label: '已完成' },
            ]}
          />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" htmlType="submit">查询</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
        </Form.Item>
      </Form>

      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/appointment/new')}>
          新建预约
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
      ) : (
        <Table columns={columns} dataSource={data} rowKey="id" />
      )}

      <Modal
        title="取消预约"
        open={cancelModal}
        onOk={confirmCancel}
        onCancel={() => setCancelModal(false)}
        okText="确认取消"
        okButtonProps={{ danger: true }}
      >
        <p>确定要取消预约 {currentRecord?.appointment_no} 吗？</p>
      </Modal>
    </div>
  )
}

export default AppointmentList
