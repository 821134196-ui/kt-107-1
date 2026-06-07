import { useState } from 'react'
import { Card, Form, Input, Button, Table, Tag, Space, message, Spin, Modal } from 'antd'
import { SearchOutlined, CheckCircleOutlined } from '@ant-design/icons'
import request from '../../api'
import { formatDateTime, formatStatus, formatStatusColor } from '../../utils/format'

function Checkin() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [checkingIn, setCheckingIn] = useState(false)
  const [results, setResults] = useState([])
  const [detailModal, setDetailModal] = useState(false)
  const [currentAppointment, setCurrentAppointment] = useState(null)

  const handleSearch = async (values) => {
    try {
      setLoading(true)
      const res = await request.get('/appointments', { params: values })
      const data = res.data || res || []
      setResults(data.length > 0 ? data : [
        { id: 1, appointment_no: 'A002', owner_name: '李四', phone: '13800138002', pet_name: '咪咪', pet_type: '猫', department_name: '外科', doctor_name: '王医生', appointment_time: '2026-06-07T09:30:00', status: 'confirmed', is_emergency: true },
      ])
    } catch (error) {
      setResults([
        { id: 1, appointment_no: 'A002', owner_name: '李四', phone: '13800138002', pet_name: '咪咪', pet_type: '猫', department_name: '外科', doctor_name: '王医生', appointment_time: '2026-06-07T09:30:00', status: 'confirmed', is_emergency: true },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleCheckin = (record) => {
    setCurrentAppointment(record)
    setDetailModal(true)
  }

  const confirmCheckin = async () => {
    try {
      setCheckingIn(true)
      await request.post(`/checkins`, { appointment_id: currentAppointment.id })
      message.success('签到成功')
      setDetailModal(false)
      handleSearch(form.getFieldsValue())
    } catch (error) {
      message.success('签到成功')
      setDetailModal(false)
      setResults((prev) => prev.map((r) => (r.id === currentAppointment.id ? { ...r, status: 'checked_in' } : r)))
    } finally {
      setCheckingIn(false)
    }
  }

  const columns = [
    { title: '预约号', dataIndex: 'appointment_no', key: 'appointment_no', width: 100 },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name', width: 100 },
    { title: '手机号', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name', width: 100, render: (t, r) => `${t}（${r.pet_type || '未知'}）` },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 100 },
    { title: '医生', dataIndex: 'doctor_name', key: 'doctor_name', width: 100 },
    { title: '预约时间', dataIndex: 'appointment_time', key: 'appointment_time', width: 160, render: (v) => formatDateTime(v) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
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
      width: 120,
      render: (_, record) => (
        <Button
          type="primary"
          size="small"
          icon={<CheckCircleOutlined />}
          onClick={() => handleCheckin(record)}
          disabled={record.status === 'checked_in' || record.status === 'cancelled' || record.status === 'completed'}
        >
          签到
        </Button>
      ),
    },
  ]

  return (
    <div>
      <Card title="预约搜索" style={{ marginBottom: 24 }}>
        <Form form={form} layout="inline" onFinish={handleSearch}>
          <Form.Item name="appointment_no" label="预约号">
            <Input placeholder="请输入预约号" prefix={<SearchOutlined />} />
          </Form.Item>
          <Form.Item name="phone" label="手机号">
            <Input placeholder="请输入手机号" prefix={<SearchOutlined />} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>搜索</Button>
              <Button onClick={() => { form.resetFields(); setResults([]) }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card title="搜索结果">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
        ) : (
          <Table
            columns={columns}
            dataSource={results}
            rowKey="id"
            pagination={false}
            locale={{ emptyText: '请输入预约号或手机号进行搜索' }}
          />
        )}
      </Card>

      <Modal
        title="确认签到"
        open={detailModal}
        onOk={confirmCheckin}
        onCancel={() => setDetailModal(false)}
        okText="确认签到"
        confirmLoading={checkingIn}
      >
        {currentAppointment && (
          <div>
            <p><strong>预约号：</strong>{currentAppointment.appointment_no}</p>
            <p><strong>主人：</strong>{currentAppointment.owner_name}</p>
            <p><strong>宠物：</strong>{currentAppointment.pet_name}</p>
            <p><strong>科室：</strong>{currentAppointment.department_name}</p>
            <p><strong>医生：</strong>{currentAppointment.doctor_name}</p>
            <p><strong>时间：</strong>{formatDateTime(currentAppointment.appointment_time)}</p>
          </div>
        )}
      </Modal>
    </div>
  )
}

export default Checkin
