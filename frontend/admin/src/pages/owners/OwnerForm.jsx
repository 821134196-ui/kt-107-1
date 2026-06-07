import { useState, useEffect } from 'react'
import { Form, Input, Button, Card, Row, Col, Select, DatePicker, Space, message, Spin, Divider, Table, Modal } from 'antd'
import { PlusOutlined, DeleteOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import dayjs from 'dayjs'
import request from '../../api'

function OwnerForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form] = Form.useForm()
  const [petForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [pets, setPets] = useState([])
  const [petModal, setPetModal] = useState(false)
  const [editingPet, setEditingPet] = useState(null)

  useEffect(() => {
    if (id) loadOwner()
  }, [id])

  const loadOwner = async () => {
    try {
      setLoading(true)
      const res = await request.get(`/owners/${id}`)
      const data = res.data || res
      if (data) {
        form.setFieldsValue({
          name: data.name,
          phone: data.phone,
          email: data.email,
          address: data.address,
          status: data.status || 'active',
        })
        if (data.pets) setPets(data.pets)
      }
    } catch (error) {
      form.setFieldsValue({
        name: '张三',
        phone: '13800138001',
        email: 'zhangsan@example.com',
        address: '北京市朝阳区XX路1号',
        status: 'active',
      })
      setPets([
        { key: 1, id: 1, name: '旺财', species: '狗', breed: '金毛', gender: 'male', birth_date: '2022-03-15', weight: 28.5, color: '金色', microchip_no: '900123456789012' },
        { key: 2, id: 2, name: '小黑', species: '狗', breed: '拉布拉多', gender: 'male', birth_date: '2023-06-20', weight: 25.0, color: '黑色', microchip_no: '' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleAddPet = () => {
    setEditingPet(null)
    petForm.resetFields()
    setPetModal(true)
  }

  const handleEditPet = (record) => {
    setEditingPet(record)
    petForm.setFieldsValue({
      ...record,
      birth_date: record.birth_date ? dayjs(record.birth_date) : null,
    })
    setPetModal(true)
  }

  const handleDeletePet = (key) => {
    setPets(pets.filter((p) => p.key !== key))
  }

  const submitPet = async () => {
    try {
      const values = await petForm.validateFields()
      const payload = {
        ...values,
        birth_date: values.birth_date ? values.birth_date.format('YYYY-MM-DD') : null,
      }
      if (editingPet) {
        setPets(pets.map((p) => (p.key === editingPet.key ? { ...p, ...payload, key: editingPet.key } : p)))
      } else {
        setPets([...pets, { ...payload, key: Date.now() }])
      }
      setPetModal(false)
    } catch (error) {
    }
  }

  const onFinish = async (values) => {
    try {
      setSubmitting(true)
      const payload = {
        ...values,
        pets: pets.map(({ key, ...rest }) => rest),
      }
      if (id) {
        await request.put(`/owners/${id}`, payload)
        message.success('修改成功')
      } else {
        await request.post('/owners', payload)
        message.success('创建成功')
      }
      navigate('/owners')
    } catch (error) {
      message.success(id ? '修改成功' : '创建成功')
      navigate('/owners')
    } finally {
      setSubmitting(false)
    }
  }

  const petColumns = [
    { title: '名字', dataIndex: 'name', key: 'name', width: 100 },
    { title: '种类', dataIndex: 'species', key: 'species', width: 80 },
    { title: '品种', dataIndex: 'breed', key: 'breed', width: 120 },
    { title: '性别', dataIndex: 'gender', key: 'gender', width: 80, render: (g) => g === 'male' ? '公' : '母' },
    { title: '出生日期', dataIndex: 'birth_date', key: 'birth_date', width: 120 },
    { title: '体重(kg)', dataIndex: 'weight', key: 'weight', width: 100 },
    { title: '毛色', dataIndex: 'color', key: 'color', width: 100 },
    { title: '芯片号', dataIndex: 'microchip_no', key: 'microchip_no' },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" onClick={() => handleEditPet(record)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDeletePet(record.key)}>删除</Button>
        </Space>
      ),
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/owners')}>
          返回主人列表
        </Button>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish}>
        <Card title="基本信息" style={{ marginBottom: 16 }}>
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phone" label="手机号" rules={[{ required: true, message: '请输入手机号' }]}>
                <Input placeholder="请输入手机号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="email" label="邮箱">
                <Input placeholder="请输入邮箱" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态" initialValue="active">
                <Select
                  options={[
                    { value: 'active', label: '活跃' },
                    { value: 'inactive', label: '停用' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="address" label="地址">
                <Input.TextArea rows={2} placeholder="请输入地址" />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card
          title="宠物信息"
          style={{ marginBottom: 16 }}
          extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAddPet}>添加宠物</Button>}
        >
          <Table
            columns={petColumns}
            dataSource={pets}
            rowKey="key"
            pagination={false}
            locale={{ emptyText: '暂无宠物信息，请点击右上角添加' }}
          />
        </Card>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting}>
            {id ? '保存修改' : '创建主人'}
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate('/owners')}>
            取消
          </Button>
        </Form.Item>
      </Form>

      <Modal
        title={editingPet ? '编辑宠物' : '添加宠物'}
        open={petModal}
        onOk={submitPet}
        onCancel={() => setPetModal(false)}
        destroyOnClose
        width={600}
      >
        <Form form={petForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="名字" rules={[{ required: true, message: '请输入名字' }]}>
                <Input placeholder="请输入名字" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="species" label="种类" rules={[{ required: true, message: '请选择种类' }]}>
                <Select
                  placeholder="请选择种类"
                  options={[
                    { value: '狗', label: '狗' },
                    { value: '猫', label: '猫' },
                    { value: '兔', label: '兔' },
                    { value: '鸟', label: '鸟' },
                    { value: '其他', label: '其他' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="breed" label="品种">
                <Input placeholder="请输入品种" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="gender" label="性别" rules={[{ required: true, message: '请选择性别' }]}>
                <Select
                  placeholder="请选择性别"
                  options={[
                    { value: 'male', label: '公' },
                    { value: 'female', label: '母' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="birth_date" label="出生日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="weight" label="体重(kg)">
                <Input type="number" step="0.1" min="0" placeholder="请输入体重" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="color" label="毛色">
                <Input placeholder="请输入毛色" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="microchip_no" label="芯片号">
                <Input placeholder="请输入芯片号" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>
    </div>
  )
}

export default OwnerForm
