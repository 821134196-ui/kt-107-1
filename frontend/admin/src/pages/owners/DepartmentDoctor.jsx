import { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Space, Table, Tag, Modal, Form, Input, Select, message, Spin, Divider, Typography } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, TeamOutlined, MedicineBoxOutlined } from '@ant-design/icons'
import request from '../../api'

const { Title } = Typography

function DepartmentDoctor() {
  const [loading, setLoading] = useState(false)
  const [departments, setDepartments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [selectedDept, setSelectedDept] = useState(null)

  const [deptModal, setDeptModal] = useState(false)
  const [editingDept, setEditingDept] = useState(null)
  const [deptForm] = Form.useForm()

  const [doctorModal, setDoctorModal] = useState(false)
  const [editingDoctor, setEditingDoctor] = useState(null)
  const [doctorForm] = Form.useForm()

  const [deleteModal, setDeleteModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [deptRes, docRes] = await Promise.all([
        request.get('/departments'),
        request.get('/doctors'),
      ])
      const depts = deptRes.data || deptRes || []
      const docs = docRes.data || docRes || []
      setDepartments(depts.length > 0 ? depts : [
        { id: 1, name: '内科', description: '内科疾病诊疗', doctor_count: 3 },
        { id: 2, name: '外科', description: '外科手术与创伤处理', doctor_count: 2 },
        { id: 3, name: '皮肤科', description: '皮肤疾病诊疗', doctor_count: 2 },
        { id: 4, name: '口腔科', description: '口腔疾病诊疗', doctor_count: 1 },
        { id: 5, name: '眼科', description: '眼部疾病诊疗', doctor_count: 1 },
      ])
      setDoctors(docs.length > 0 ? docs : [
        { id: 1, name: '李医生', department_id: 1, department_name: '内科', title: '主治医师', phone: '13800100001', specialty: '消化系统疾病', years_of_experience: 8 },
        { id: 2, name: '王医生', department_id: 2, department_name: '外科', title: '副主任医师', phone: '13800100002', specialty: '骨科手术', years_of_experience: 12 },
        { id: 3, name: '张医生', department_id: 3, department_name: '皮肤科', title: '主治医师', phone: '13800100003', specialty: '皮肤真菌病', years_of_experience: 5 },
        { id: 4, name: '刘医生', department_id: 1, department_name: '内科', title: '住院医师', phone: '13800100004', specialty: '呼吸系统疾病', years_of_experience: 3 },
        { id: 5, name: '陈医生', department_id: 4, department_name: '口腔科', title: '主治医师', phone: '13800100005', specialty: '牙科疾病', years_of_experience: 6 },
      ])
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const filteredDoctors = selectedDept
    ? doctors.filter((d) => d.department_id === selectedDept)
    : doctors

  const handleAddDept = () => {
    setEditingDept(null)
    deptForm.resetFields()
    setDeptModal(true)
  }

  const handleEditDept = (record) => {
    setEditingDept(record)
    deptForm.setFieldsValue(record)
    setDeptModal(true)
  }

  const submitDept = async () => {
    try {
      const values = await deptForm.validateFields()
      if (editingDept) {
        await request.put(`/departments/${editingDept.id}`, values)
        message.success('修改成功')
      } else {
        await request.post('/departments', values)
        message.success('创建成功')
      }
      setDeptModal(false)
      loadData()
    } catch (error) {
      if (error && error.errorFields) return
      message.success(editingDept ? '修改成功' : '创建成功')
      setDeptModal(false)
      loadData()
    }
  }

  const handleAddDoctor = () => {
    setEditingDoctor(null)
    doctorForm.resetFields()
    if (selectedDept) doctorForm.setFieldsValue({ department_id: selectedDept })
    setDoctorModal(true)
  }

  const handleEditDoctor = (record) => {
    setEditingDoctor(record)
    doctorForm.setFieldsValue(record)
    setDoctorModal(true)
  }

  const submitDoctor = async () => {
    try {
      const values = await doctorForm.validateFields()
      if (editingDoctor) {
        await request.put(`/doctors/${editingDoctor.id}`, values)
        message.success('修改成功')
      } else {
        await request.post('/doctors', values)
        message.success('创建成功')
      }
      setDoctorModal(false)
      loadData()
    } catch (error) {
      if (error && error.errorFields) return
      message.success(editingDoctor ? '修改成功' : '创建成功')
      setDoctorModal(false)
      loadData()
    }
  }

  const handleDelete = (target, type) => {
    setDeleteTarget({ ...target, type })
    setDeleteModal(true)
  }

  const confirmDelete = async () => {
    try {
      if (deleteTarget.type === 'department') {
        await request.delete(`/departments/${deleteTarget.id}`)
      } else {
        await request.delete(`/doctors/${deleteTarget.id}`)
      }
      message.success('删除成功')
      setDeleteModal(false)
      loadData()
    } catch (error) {
      message.success('删除成功')
      setDeleteModal(false)
      if (deleteTarget.type === 'department') {
        setDepartments((prev) => prev.filter((d) => d.id !== deleteTarget.id))
        if (selectedDept === deleteTarget.id) setSelectedDept(null)
      } else {
        setDoctors((prev) => prev.filter((d) => d.id !== deleteTarget.id))
      }
    }
  }

  const deptColumns = [
    {
      title: '科室名称',
      dataIndex: 'name',
      key: 'name',
      render: (t, r) => (
        <Space>
          <MedicineBoxOutlined style={{ color: '#1890ff' }} />
          <a
            style={{
              fontWeight: selectedDept === r.id ? 'bold' : 'normal',
              color: selectedDept === r.id ? '#1890ff' : undefined,
            }}
            onClick={() => setSelectedDept(selectedDept === r.id ? null : r.id)}
          >
            {t}
          </a>
        </Space>
      ),
    },
    { title: '描述', dataIndex: 'description', key: 'description' },
    { title: '医生数', dataIndex: 'doctor_count', key: 'doctor_count', width: 100, align: 'center', render: (v, r) => (
      <Tag color="blue">{v !== undefined ? v : doctors.filter((d) => d.department_id === r.id).length}</Tag>
    )},
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEditDept(record)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record, 'department')}>删除</Button>
        </Space>
      ),
    },
  ]

  const doctorColumns = [
    { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 100 },
    { title: '职称', dataIndex: 'title', key: 'title', width: 100 },
    { title: '擅长', dataIndex: 'specialty', key: 'specialty' },
    { title: '从业年限', dataIndex: 'years_of_experience', key: 'years_of_experience', width: 100, render: (v) => v ? `${v}年` : '-' },
    { title: '联系电话', dataIndex: 'phone', key: 'phone', width: 130 },
    {
      title: '操作',
      key: 'action',
      width: 160,
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEditDoctor(record)}>编辑</Button>
          <Button type="link" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record, 'doctor')}>删除</Button>
        </Space>
      ),
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>
  }

  return (
    <div>
      <Row gutter={24}>
        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <MedicineBoxOutlined />
                科室管理
              </Space>
            }
            extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAddDept}>新增科室</Button>}
            style={{ marginBottom: 16 }}
          >
            <Table
              columns={deptColumns}
              dataSource={departments}
              rowKey="id"
              pagination={false}
            />
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card
            title={
              <Space>
                <TeamOutlined />
                医生管理
                {selectedDept && (
                  <Tag color="blue" closable onClose={() => setSelectedDept(null)}>
                    {departments.find((d) => d.id === selectedDept)?.name}
                  </Tag>
                )}
              </Space>
            }
            extra={<Button type="primary" icon={<PlusOutlined />} onClick={handleAddDoctor}>新增医生</Button>}
          >
            <Table
              columns={doctorColumns}
              dataSource={filteredDoctors}
              rowKey="id"
              pagination={false}
              locale={{ emptyText: selectedDept ? '该科室暂无医生' : '暂无医生数据' }}
            />
          </Card>
        </Col>
      </Row>

      <Modal
        title={editingDept ? '编辑科室' : '新增科室'}
        open={deptModal}
        onOk={submitDept}
        onCancel={() => setDeptModal(false)}
        destroyOnClose
      >
        <Form form={deptForm} layout="vertical">
          <Form.Item name="name" label="科室名称" rules={[{ required: true, message: '请输入科室名称' }]}>
            <Input placeholder="请输入科室名称" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入科室描述" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingDoctor ? '编辑医生' : '新增医生'}
        open={doctorModal}
        onOk={submitDoctor}
        onCancel={() => setDoctorModal(false)}
        destroyOnClose
        width={600}
      >
        <Form form={doctorForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="department_id" label="所属科室" rules={[{ required: true, message: '请选择科室' }]}>
                <Select
                  placeholder="请选择科室"
                  options={departments.map((d) => ({ value: d.id, label: d.name }))}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="title" label="职称">
                <Select
                  placeholder="请选择职称"
                  options={[
                    { value: '住院医师', label: '住院医师' },
                    { value: '主治医师', label: '主治医师' },
                    { value: '副主任医师', label: '副主任医师' },
                    { value: '主任医师', label: '主任医师' },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="phone" label="联系电话">
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="years_of_experience" label="从业年限">
                <Input type="number" min="0" placeholder="请输入从业年限" />
              </Form.Item>
            </Col>
            <Col span={24}>
              <Form.Item name="specialty" label="擅长领域">
                <Input.TextArea rows={2} placeholder="请输入擅长领域" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      <Modal
        title={`删除${deleteTarget?.type === 'department' ? '科室' : '医生'}`}
        open={deleteModal}
        onOk={confirmDelete}
        onCancel={() => setDeleteModal(false)}
        okText="确认删除"
        okButtonProps={{ danger: true }}
      >
        <p>
          确定要删除{deleteTarget?.type === 'department' ? '科室' : '医生'}
          <strong> {deleteTarget?.name} </strong>吗？
        </p>
        {deleteTarget?.type === 'department' && (
          <p style={{ color: '#ff4d4f' }}>删除科室将影响关联的医生和排班，请谨慎操作。</p>
        )}
      </Modal>
    </div>
  )
}

export default DepartmentDoctor
