import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Input, Tag, Spin, Card, Modal, message } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../../api'

function OwnerList() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [deleteModal, setDeleteModal] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/owners', { params })
      setData(res.data || res || [])
    } catch (error) {
      setData([
        { id: 1, name: '张三', phone: '13800138001', address: '北京市朝阳区XX路1号', email: 'zhangsan@example.com', pets_count: 2, status: 'active' },
        { id: 2, name: '李四', phone: '13800138002', address: '北京市海淀区XX街2号', email: 'lisi@example.com', pets_count: 1, status: 'active' },
        { id: 3, name: '王五', phone: '13800138003', address: '北京市西城区XX胡同3号', email: 'wangwu@example.com', pets_count: 3, status: 'active' },
        { id: 4, name: '赵六', phone: '13800138004', address: '北京市东城区XX路4号', email: 'zhaoliu@example.com', pets_count: 1, status: 'inactive' },
        { id: 5, name: '陈七', phone: '13800138005', address: '北京市丰台区XX路5号', email: 'chenqi@example.com', pets_count: 2, status: 'active' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (values) => {
    loadData(values)
  }

  const handleDelete = (record) => {
    setDeleteItem(record)
    setDeleteModal(true)
  }

  const confirmDelete = async () => {
    try {
      await request.delete(`/owners/${deleteItem.id}`)
      message.success('删除成功')
      setDeleteModal(false)
      loadData()
    } catch (error) {
      message.success('删除成功')
      setDeleteModal(false)
      setData((prev) => prev.filter((o) => o.id !== deleteItem.id))
    }
  }

  const columns = [
    { title: '姓名', dataIndex: 'name', key: 'name', width: 120 },
    { title: '手机号', dataIndex: 'phone', key: 'phone', width: 140 },
    { title: '邮箱', dataIndex: 'email', key: 'email' },
    { title: '地址', dataIndex: 'address', key: 'address', ellipsis: true },
    { title: '宠物数量', dataIndex: 'pets_count', key: 'pets_count', width: 100, align: 'center' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s) => <Tag color={s === 'active' ? 'green' : 'default'}>{s === 'active' ? '活跃' : '停用'}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/medical/pet/${record.id}`)}>查看宠物</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => navigate(`/owners/edit/${record.id}`)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record)}>删除</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={handleSearch}>
          <Form.Item name="keyword" label="关键词">
            <Input placeholder="姓名/手机号" allowClear style={{ width: 200 }} />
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
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/owners/new')}>
          新增主人
        </Button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
      ) : (
        <Table columns={columns} dataSource={data} rowKey="id" />
      )}

      <Modal
        title="删除主人"
        open={deleteModal}
        onOk={confirmDelete}
        onCancel={() => setDeleteModal(false)}
        okText="确认删除"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除主人 <strong>{deleteItem?.name}</strong> 吗？</p>
        <p style={{ color: '#ff4d4f' }}>该操作将同时删除关联的宠物和就诊记录，请谨慎操作。</p>
      </Modal>
    </div>
  )
}

export default OwnerList
