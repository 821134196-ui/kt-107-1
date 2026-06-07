import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Select, DatePicker, Tag, Spin, Card, Input } from 'antd'
import { PlusOutlined, EyeOutlined, DollarOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../../api'
import { formatDateTime, formatCurrency, formatStatus, formatStatusColor } from '../../utils/format'

function BillList() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/bills', { params })
      setData(res.data || res || [])
    } catch (error) {
      setData([
        { id: 1, bill_no: 'B20260607001', owner_name: '张三', pet_name: '旺财', items_count: 5, total_amount: 685.00, status: 'paid', created_at: '2026-06-07T10:30:00', paid_at: '2026-06-07T10:45:00' },
        { id: 2, bill_no: 'B20260607002', owner_name: '李四', pet_name: '咪咪', items_count: 3, total_amount: 420.00, status: 'unpaid', created_at: '2026-06-07T11:30:00' },
        { id: 3, bill_no: 'B20260607003', owner_name: '王五', pet_name: '豆豆', items_count: 8, total_amount: 1250.00, status: 'paid', created_at: '2026-06-07T14:20:00', paid_at: '2026-06-07T14:35:00' },
        { id: 4, bill_no: 'B20260606001', owner_name: '赵六', pet_name: '球球', items_count: 4, total_amount: 580.00, status: 'paid', created_at: '2026-06-06T15:00:00', paid_at: '2026-06-06T15:15:00' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (values) => {
    const params = {}
    if (values.date) params.date = values.date.format('YYYY-MM-DD')
    if (values.status) params.status = values.status
    loadData(params)
  }

  const columns = [
    { title: '账单号', dataIndex: 'bill_no', key: 'bill_no', width: 160 },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name', width: 100 },
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name', width: 100 },
    { title: '项目数', dataIndex: 'items_count', key: 'items_count', width: 90, align: 'center' },
    { title: '金额', dataIndex: 'total_amount', key: 'total_amount', width: 120, render: (v) => formatCurrency(v) },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s) => <Tag color={formatStatusColor(s)}>{formatStatus(s)}</Tag>,
    },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', width: 160, render: (v) => formatDateTime(v) },
    { title: '支付时间', dataIndex: 'paid_at', key: 'paid_at', width: 160, render: (v) => v ? formatDateTime(v) : '-' },
    {
      title: '操作',
      key: 'action',
      width: 200,
      render: (_, record) => (
        <Space>
          {record.status === 'unpaid' && (
            <Button type="primary" size="small" icon={<DollarOutlined />} onClick={() => navigate(`/billing/payment/${record.id}`)}>去支付</Button>
          )}
          <Button type="link" size="small" icon={<EyeOutlined />}>查看</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={handleSearch}>
          <Form.Item name="keyword" label="关键词">
            <Input placeholder="账单号/主人名" allowClear style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="date" label="日期">
            <DatePicker />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select
              placeholder="全部状态"
              allowClear
              style={{ width: 150 }}
              options={[
                { value: 'unpaid', label: '待支付' },
                { value: 'paid', label: '已支付' },
              ]}
            />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">查询</Button>
              <Button onClick={() => { form.resetFields(); loadData() }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/billing/new')}>
          创建账单
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
      ) : (
        <Table columns={columns} dataSource={data} rowKey="id" />
      )}
    </div>
  )
}

export default BillList
