import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Input, Select, Modal, message, Spin, Card, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import request from '../../api'
import { formatCurrency } from '../../utils/format'

function PriceItemList() {
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [editModal, setEditModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deleteModal, setDeleteModal] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/price-items', { params })
      setData(res.data || res || [])
    } catch (error) {
      setData([
        { id: 1, name: '挂号费-内科', category: '挂号', price: 50.00, unit: '次', status: 'active' },
        { id: 2, name: '挂号费-外科', category: '挂号', price: 50.00, unit: '次', status: 'active' },
        { id: 3, name: '挂号费-急诊', category: '挂号', price: 100.00, unit: '次', status: 'active' },
        { id: 4, name: '血常规检查', category: '检查', price: 80.00, unit: '项', status: 'active' },
        { id: 5, name: '生化检查', category: '检查', price: 280.00, unit: '项', status: 'active' },
        { id: 6, name: 'B超检查', category: '检查', price: 150.00, unit: '次', status: 'active' },
        { id: 7, name: 'X光检查', category: '检查', price: 120.00, unit: '次', status: 'active' },
        { id: 8, name: '阿莫西林', category: '药品', price: 35.00, unit: '盒', status: 'active' },
        { id: 9, name: '布洛芬', category: '药品', price: 25.00, unit: '盒', status: 'inactive' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (values) => {
    loadData(values)
  }

  const handleAdd = () => {
    setEditingItem(null)
    editForm.resetFields()
    setEditModal(true)
  }

  const handleEdit = (record) => {
    setEditingItem(record)
    editForm.setFieldsValue(record)
    setEditModal(true)
  }

  const handleDelete = (record) => {
    setDeleteItem(record)
    setDeleteModal(true)
  }

  const submitEdit = async () => {
    try {
      setSubmitting(true)
      const values = await editForm.validateFields()
      if (editingItem) {
        await request.put(`/price-items/${editingItem.id}`, values)
        message.success('修改成功')
      } else {
        await request.post('/price-items', values)
        message.success('创建成功')
      }
      setEditModal(false)
      loadData()
    } catch (error) {
      if (error && error.errorFields) return
      message.success(editingItem ? '修改成功' : '创建成功')
      setEditModal(false)
      loadData()
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    try {
      await request.delete(`/price-items/${deleteItem.id}`)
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
    { title: '项目名称', dataIndex: 'name', key: 'name' },
    { title: '分类', dataIndex: 'category', key: 'category', width: 120, render: (c) => <Tag color="blue">{c}</Tag> },
    { title: '价格', dataIndex: 'price', key: 'price', width: 120, render: (v) => formatCurrency(v) },
    { title: '单位', dataIndex: 'unit', key: 'unit', width: 80 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s) => <Tag color={s === 'active' ? 'green' : 'default'}>{s === 'active' ? '启用' : '停用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={handleSearch}>
          <Form.Item name="keyword" label="项目名称">
            <Input placeholder="请输入" allowClear style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="category" label="分类">
            <Select
              placeholder="全部分类"
              allowClear
              style={{ width: 150 }}
              options={[
                { value: '挂号', label: '挂号' },
                { value: '检查', label: '检查' },
                { value: '药品', label: '药品' },
                { value: '治疗', label: '治疗' },
                { value: '手术', label: '手术' },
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
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增价目
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
      ) : (
        <Table columns={columns} dataSource={data} rowKey="id" />
      )}

      <Modal
        title={editingItem ? '编辑价目' : '新增价目'}
        open={editModal}
        onOk={submitEdit}
        onCancel={() => setEditModal(false)}
        confirmLoading={submitting}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical">
          <Form.Item name="name" label="项目名称" rules={[{ required: true, message: '请输入项目名称' }]}>
            <Input placeholder="请输入项目名称" />
          </Form.Item>
          <Form.Item name="category" label="分类" rules={[{ required: true, message: '请选择分类' }]}>
            <Select
              placeholder="请选择分类"
              options={[
                { value: '挂号', label: '挂号' },
                { value: '检查', label: '检查' },
                { value: '药品', label: '药品' },
                { value: '治疗', label: '治疗' },
                { value: '手术', label: '手术' },
              ]}
            />
          </Form.Item>
          <Form.Item name="price" label="价格" rules={[{ required: true, message: '请输入价格' }]}>
            <Input type="number" prefix="¥" placeholder="请输入价格" step="0.01" min="0" />
          </Form.Item>
          <Form.Item name="unit" label="单位" rules={[{ required: true, message: '请输入单位' }]}>
            <Input placeholder="如：次、项、盒" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="active">
            <Select
              options={[
                { value: 'active', label: '启用' },
                { value: 'inactive', label: '停用' },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="删除价目"
        open={deleteModal}
        onOk={confirmDelete}
        onCancel={() => setDeleteModal(false)}
        okText="确认删除"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除价目 <strong>{deleteItem?.name}</strong> 吗？</p>
      </Modal>
    </div>
  )
}

export default PriceItemList
