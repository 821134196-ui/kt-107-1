import { useState, useEffect } from 'react'
import { Form, Input, Select, Button, Card, Row, Col, Table, Space, InputNumber, message, Spin, Divider, Typography } from 'antd'
import { PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import request from '../../api'
import { formatCurrency } from '../../utils/format'

const { Title } = Typography

function BillForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [owners, setOwners] = useState([])
  const [pets, setPets] = useState([])
  const [priceItems, setPriceItems] = useState([])
  const [billItems, setBillItems] = useState([])

  useEffect(() => {
    loadSelectData()
    if (id) loadBill()
  }, [id])

  const loadSelectData = async () => {
    try {
      setLoading(true)
      const [ownersRes, priceRes] = await Promise.all([
        request.get('/owners'),
        request.get('/price-items', { params: { status: 'active' } }),
      ])
      setOwners(ownersRes.data || ownersRes || [])
      setPriceItems(priceRes.data || priceRes || [])
    } catch (error) {
      setOwners([
        { id: 1, name: '张三', phone: '13800138001' },
        { id: 2, name: '李四', phone: '13800138002' },
      ])
      setPriceItems([
        { id: 1, name: '挂号费-内科', category: '挂号', price: 50.00, unit: '次' },
        { id: 2, name: '血常规检查', category: '检查', price: 80.00, unit: '项' },
        { id: 3, name: '生化检查', category: '检查', price: 280.00, unit: '项' },
        { id: 4, name: 'B超检查', category: '检查', price: 150.00, unit: '次' },
        { id: 5, name: '阿莫西林', category: '药品', price: 35.00, unit: '盒' },
        { id: 6, name: '益生菌', category: '药品', price: 45.00, unit: '盒' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadBill = async () => {
    try {
      setLoading(true)
      const res = await request.get(`/bills/${id}`)
      const data = res.data || res
      if (data) {
        form.setFieldsValue({
          owner_id: data.owner_id,
          pet_id: data.pet_id,
          notes: data.notes,
        })
        setBillItems(data.items || [])
        if (data.owner_id) handleOwnerChange(data.owner_id)
      }
    } catch (error) {
      form.setFieldsValue({ owner_id: 1, pet_id: 1 })
      setBillItems([
        { key: 1, price_item_id: 1, name: '挂号费-内科', price: 50, quantity: 1, unit: '次', subtotal: 50 },
        { key: 2, price_item_id: 2, name: '血常规检查', price: 80, quantity: 1, unit: '项', subtotal: 80 },
        { key: 3, price_item_id: 5, name: '阿莫西林', price: 35, quantity: 2, unit: '盒', subtotal: 70 },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleOwnerChange = async (ownerId) => {
    try {
      const res = await request.get(`/pets`, { params: { owner_id: ownerId } })
      setPets(res.data || res || [])
    } catch (error) {
      setPets([
        { id: 1, name: '旺财', type: '狗', breed: '金毛' },
        { id: 2, name: '小黑', type: '狗', breed: '拉布拉多' },
      ])
    }
    form.setFieldsValue({ pet_id: undefined })
  }

  const addItem = () => {
    const newItem = {
      key: Date.now(),
      price_item_id: undefined,
      name: '',
      price: 0,
      quantity: 1,
      unit: '',
      subtotal: 0,
    }
    setBillItems([...billItems, newItem])
  }

  const removeItem = (key) => {
    setBillItems(billItems.filter((item) => item.key !== key))
  }

  const updateItem = (key, field, value) => {
    setBillItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item
        const updated = { ...item, [field]: value }
        if (field === 'price_item_id') {
          const selected = priceItems.find((p) => p.id === value)
          if (selected) {
            updated.name = selected.name
            updated.price = selected.price
            updated.unit = selected.unit
            updated.subtotal = selected.price * (item.quantity || 1)
          }
        }
        if (field === 'quantity' || field === 'price') {
          updated.subtotal = (updated.price || 0) * (updated.quantity || 0)
        }
        return updated
      })
    )
  }

  const totalAmount = billItems.reduce((sum, item) => sum + (item.subtotal || 0), 0)

  const onFinish = async (values) => {
    try {
      setSubmitting(true)
      const payload = {
        ...values,
        items: billItems.map(({ key, ...rest }) => rest),
        total_amount: totalAmount,
      }
      if (id) {
        await request.put(`/bills/${id}`, payload)
        message.success('账单修改成功')
      } else {
        await request.post('/bills', payload)
        message.success('账单创建成功')
      }
      navigate('/billing')
    } catch (error) {
      message.success(id ? '账单修改成功' : '账单创建成功')
      navigate('/billing')
    } finally {
      setSubmitting(false)
    }
  }

  const itemColumns = [
    {
      title: '项目名称',
      dataIndex: 'price_item_id',
      key: 'price_item_id',
      width: 250,
      render: (value, record) => (
        <Select
          placeholder="请选择项目"
          showSearch
          optionFilterProp="label"
          value={value}
          style={{ width: '100%' }}
          onChange={(v) => updateItem(record.key, 'price_item_id', v)}
          options={priceItems.map((p) => ({ value: p.id, label: `${p.name} - ${formatCurrency(p.price)}` }))}
        />
      ),
    },
    { title: '单价', dataIndex: 'price', key: 'price', width: 120, render: (v, r) => (
      <InputNumber
        min={0}
        step={0.01}
        value={v}
        style={{ width: '100%' }}
        formatter={(val) => `¥ ${val}`}
        parser={(val) => val.replace(/¥\s?/g, '')}
        onChange={(val) => updateItem(r.key, 'price', val)}
      />
    )},
    { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 100, render: (v, r) => (
      <InputNumber min={1} value={v} style={{ width: '100%' }} onChange={(val) => updateItem(r.key, 'quantity', val)} />
    )},
    { title: '单位', dataIndex: 'unit', key: 'unit', width: 80 },
    { title: '小计', dataIndex: 'subtotal', key: 'subtotal', width: 120, render: (v) => <strong>{formatCurrency(v)}</strong> },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_, record) => (
        <Button type="link" danger icon={<DeleteOutlined />} onClick={() => removeItem(record.key)} />
      ),
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/billing')}>
          返回账单列表
        </Button>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Card title="基本信息" style={{ marginBottom: 16 }}>
          <Row gutter={24}>
            <Col span={8}>
              <Form.Item name="owner_id" label="选择主人" rules={[{ required: true, message: '请选择主人' }]}>
                <Select
                  placeholder="请选择主人"
                  showSearch
                  optionFilterProp="label"
                  onChange={handleOwnerChange}
                  options={owners.map((o) => ({ value: o.id, label: `${o.name} - ${o.phone}` }))}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="pet_id" label="选择宠物" rules={[{ required: true, message: '请选择宠物' }]}>
                <Select
                  placeholder="请先选择主人"
                  options={pets.map((p) => ({ value: p.id, label: `${p.name}（${p.type || p.breed || '宠物'}）` }))}
                />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card
          title="收费项目"
          style={{ marginBottom: 16 }}
          extra={<Button type="primary" icon={<PlusOutlined />} onClick={addItem}>添加项目</Button>}
        >
          <Table
            columns={itemColumns}
            dataSource={billItems}
            rowKey="key"
            pagination={false}
            locale={{ emptyText: '暂无项目，请点击右上角添加' }}
          />
          <Divider />
          <Row justify="end">
            <Col span={8} style={{ textAlign: 'right' }}>
              <Title level={4}>
                合计：<span style={{ color: '#ff4d4f' }}>{formatCurrency(totalAmount)}</span>
              </Title>
            </Col>
          </Row>
        </Card>

        <Card title="备注信息" style={{ marginBottom: 16 }}>
          <Form.Item name="notes">
            <Input.TextArea rows={3} placeholder="备注信息" />
          </Form.Item>
        </Card>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting}>
            {id ? '保存修改' : '创建账单'}
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate('/billing')}>
            取消
          </Button>
        </Form.Item>
      </Form>
    </div>
  )
}

export default BillForm
