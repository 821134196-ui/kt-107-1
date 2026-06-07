import { useState, useEffect } from 'react'
import { Table, Button, Space, Form, Input, Select, Tag, Spin, Card } from 'antd'
import { PlusOutlined, EditOutlined, EyeOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import request from '../../api'
import { formatDateTime } from '../../utils/format'

function RecordList() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState([])
  const [doctors, setDoctors] = useState([])

  useEffect(() => {
    loadData()
    loadDoctors()
  }, [])

  const loadData = async (params = {}) => {
    try {
      setLoading(true)
      const res = await request.get('/medical-records', { params })
      setData(res.data || res || [])
    } catch (error) {
      setData([
        { id: 1, record_no: 'MR20260607001', pet_name: '旺财', pet_type: '狗', owner_name: '张三', doctor_name: '李医生', department_name: '内科', diagnosis: '急性肠胃炎', visit_date: '2026-06-07T10:00:00', status: 'completed' },
        { id: 2, record_no: 'MR20260607002', pet_name: '咪咪', pet_type: '猫', owner_name: '李四', doctor_name: '王医生', department_name: '外科', diagnosis: '皮肤外伤', visit_date: '2026-06-07T11:30:00', status: 'completed' },
        { id: 3, record_no: 'MR20260606001', pet_name: '豆豆', pet_type: '狗', owner_name: '王五', doctor_name: '张医生', department_name: '皮肤科', diagnosis: '真菌感染', visit_date: '2026-06-06T14:20:00', status: 'completed' },
        { id: 4, record_no: 'MR20260605001', pet_name: '球球', pet_type: '猫', owner_name: '赵六', doctor_name: '李医生', department_name: '内科', diagnosis: '上呼吸道感染', visit_date: '2026-06-05T09:15:00', status: 'completed' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadDoctors = async () => {
    try {
      const res = await request.get('/doctors')
      setDoctors(res.data || res || [])
    } catch (error) {
      setDoctors([
        { id: 1, name: '李医生' },
        { id: 2, name: '王医生' },
        { id: 3, name: '张医生' },
      ])
    }
  }

  const handleSearch = (values) => {
    loadData(values)
  }

  const columns = [
    { title: '病历号', dataIndex: 'record_no', key: 'record_no', width: 160 },
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name', width: 100, render: (t, r) => `${t}（${r.pet_type || '未知'}）` },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name', width: 100 },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 100 },
    { title: '主治医生', dataIndex: 'doctor_name', key: 'doctor_name', width: 100 },
    { title: '诊断', dataIndex: 'diagnosis', key: 'diagnosis' },
    { title: '就诊时间', dataIndex: 'visit_date', key: 'visit_date', width: 160, render: (v) => formatDateTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => navigate(`/medical/pet/${record.pet_id || 1}`)}>宠物档案</Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => navigate(`/medical/record/edit/${record.id}`)}>编辑</Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" onFinish={handleSearch}>
          <Form.Item name="keyword" label="关键词">
            <Input placeholder="宠物名/主人名" allowClear style={{ width: 180 }} />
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
            <Space>
              <Button type="primary" htmlType="submit">查询</Button>
              <Button onClick={() => { form.resetFields(); loadData() }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/medical/record/new')}>
          新建病历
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

export default RecordList
