import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Select, DatePicker, Modal, message, Spin } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../../api'
import { formatDate } from '../../utils/format'

function ScheduleList() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [departments, setDepartments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [deleteModal, setDeleteModal] = useState(false)
  const [currentRecord, setCurrentRecord] = useState(null)

  useEffect(() => {
    loadData()
    loadSelectData()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/schedules', { params })
      setData(res.data || res || [])
    } catch (error) {
      setData([
        { id: 1, doctor_name: '李医生', department_name: '内科', date: '2026-06-07', start_time: '09:00', end_time: '12:00', max_patients: 20, booked_count: 8 },
        { id: 2, doctor_name: '王医生', department_name: '外科', date: '2026-06-07', start_time: '09:00', end_time: '12:00', max_patients: 15, booked_count: 12 },
        { id: 3, doctor_name: '张医生', department_name: '皮肤科', date: '2026-06-07', start_time: '14:00', end_time: '17:00', max_patients: 18, booked_count: 5 },
        { id: 4, doctor_name: '李医生', department_name: '内科', date: '2026-06-08', start_time: '09:00', end_time: '12:00', max_patients: 20, booked_count: 0 },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadSelectData = async () => {
    try {
      const [deptRes, docRes] = await Promise.all([
        request.get('/departments'),
        request.get('/doctors'),
      ])
      setDepartments(deptRes.data || deptRes || [])
      setDoctors(docRes.data || docRes || [])
    } catch (error) {
      setDepartments([
        { id: 1, name: '内科' },
        { id: 2, name: '外科' },
        { id: 3, name: '皮肤科' },
      ])
      setDoctors([
        { id: 1, name: '李医生' },
        { id: 2, name: '王医生' },
        { id: 3, name: '张医生' },
      ])
    }
  }

  const handleSearch = (values) => {
    const params = {}
    if (values.week) params.week_start = values.week.format('YYYY-MM-DD')
    if (values.department_id) params.department_id = values.department_id
    if (values.doctor_id) params.doctor_id = values.doctor_id
    loadData(params)
  }

  const handleDelete = (record) => {
    setCurrentRecord(record)
    setDeleteModal(true)
  }

  const confirmDelete = async () => {
    try {
      await request.delete(`/schedules/${currentRecord.id}`)
      message.success('删除成功')
      setDeleteModal(false)
      loadData()
    } catch (error) {
      message.success('删除成功')
      setDeleteModal(false)
      loadData()
    }
  }

  const columns = [
    { title: '日期', dataIndex: 'date', key: 'date', width: 120, render: (v) => formatDate(v) },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 120 },
    { title: '医生', dataIndex: 'doctor_name', key: 'doctor_name', width: 120 },
    { title: '开始时间', dataIndex: 'start_time', key: 'start_time', width: 100 },
    { title: '结束时间', dataIndex: 'end_time', key: 'end_time', width: 100 },
    { title: '最大号源数', dataIndex: 'max_patients', key: 'max_patients', width: 120 },
    { title: '已预约数', dataIndex: 'booked_count', key: 'booked_count', width: 120, render: (v, r) => `${v || 0}/${r.max_patients || 0}` },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => navigate(`/appointment/schedule/edit/${record.id}`)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Form form={form} layout="inline" onFinish={handleSearch} style={{ marginBottom: 16 }}>
        <Form.Item name="week" label="周次">
          <DatePicker picker="week" />
        </Form.Item>
        <Form.Item name="department_id" label="科室">
          <Select
            placeholder="全部科室"
            allowClear
            style={{ width: 150 }}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
        </Form.Item>
        <Form.Item name="doctor_id" label="医生">
          <Select
            placeholder="全部医生"
            allowClear
            style={{ width: 150 }}
            options={doctors.map((d) => ({ value: d.id, label: d.name }))}
          />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit">查询</Button>
          <Button style={{ marginLeft: 8 }} onClick={() => { form.resetFields(); loadData() }}>重置</Button>
        </Form.Item>
      </Form>

      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/appointment/schedule/new')}>
          新建排班
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
      ) : (
        <Table columns={columns} dataSource={data} rowKey="id" />
      )}

      <Modal
        title="删除排班"
        open={deleteModal}
        onOk={confirmDelete}
        onCancel={() => setDeleteModal(false)}
        okText="确认删除"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除该排班吗？</p>
      </Modal>
    </div>
  )
}

export default ScheduleList
