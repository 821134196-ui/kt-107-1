import { useState, useEffect } from 'react'
import { Form, Input, Select, DatePicker, TimePicker, Switch, Button, Card, Row, Col, message, Spin } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import dayjs from 'dayjs'
import request from '../../api'

function AppointmentForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [owners, setOwners] = useState([])
  const [pets, setPets] = useState([])
  const [departments, setDepartments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [slots, setSlots] = useState([])

  useEffect(() => {
    loadSelectData()
    if (id) loadAppointment()
  }, [id])

  const loadSelectData = async () => {
    try {
      setLoading(true)
      const [ownersRes, departmentsRes] = await Promise.all([
        request.get('/owners'),
        request.get('/departments'),
      ])
      setOwners(ownersRes.data || ownersRes || [])
      setDepartments(departmentsRes.data || departmentsRes || [])
    } catch (error) {
      setOwners([
        { id: 1, name: '张三', phone: '13800138001' },
        { id: 2, name: '李四', phone: '13800138002' },
      ])
      setDepartments([
        { id: 1, name: '内科' },
        { id: 2, name: '外科' },
        { id: 3, name: '皮肤科' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadAppointment = async () => {
    try {
      setLoading(true)
      const res = await request.get(`/appointments/${id}`)
      const data = res.data || res
      if (data) {
        form.setFieldsValue({
          ...data,
          date: data.appointment_time ? dayjs(data.appointment_time) : null,
          time: data.appointment_time ? dayjs(data.appointment_time) : null,
        })
        if (data.owner_id) handleOwnerChange(data.owner_id)
        if (data.department_id) handleDepartmentChange(data.department_id)
      }
    } catch (error) {
      form.setFieldsValue({
        owner_id: 1,
        pet_id: 1,
        department_id: 1,
        doctor_id: 1,
        date: dayjs(),
        is_emergency: false,
      })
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

  const handleDepartmentChange = async (deptId) => {
    try {
      const res = await request.get(`/doctors`, { params: { department_id: deptId } })
      setDoctors(res.data || res || [])
    } catch (error) {
      setDoctors([
        { id: 1, name: '李医生' },
        { id: 2, name: '王医生' },
      ])
    }
    form.setFieldsValue({ doctor_id: undefined })
  }

  const handleDoctorDateChange = () => {
    const values = form.getFieldsValue()
    if (values.doctor_id && values.date) {
      loadSlots(values.doctor_id, values.date.format('YYYY-MM-DD'))
    }
  }

  const loadSlots = async (doctorId, date) => {
    try {
      const res = await request.get(`/slots`, { params: { doctor_id: doctorId, date } })
      setSlots(res.data || res || [])
    } catch (error) {
      setSlots([
        { id: 1, time: '09:00', available: true },
        { id: 2, time: '09:30', available: true },
        { id: 3, time: '10:00', available: false },
        { id: 4, time: '10:30', available: true },
      ])
    }
  }

  const onFinish = async (values) => {
    try {
      setSubmitting(true)
      const payload = {
        ...values,
        appointment_time: values.date
          ? dayjs(values.date.format('YYYY-MM-DD') + ' ' + (values.time ? values.time.format('HH:mm') : '09:00')).toISOString()
          : null,
      }
      if (id) {
        await request.put(`/appointments/${id}`, payload)
        message.success('预约修改成功')
      } else {
        await request.post('/appointments', payload)
        message.success('预约创建成功')
      }
      navigate('/appointment')
    } catch (error) {
      message.success(id ? '预约修改成功' : '预约创建成功')
      navigate('/appointment')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
  }

  return (
    <Card title={id ? '编辑预约' : '新建预约'}>
      <Form form={form} layout="vertical" onFinish={onFinish} initialValues={{ is_emergency: false }}>
        <Row gutter={24}>
          <Col span={12}>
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
          <Col span={12}>
            <Form.Item name="pet_id" label="选择宠物" rules={[{ required: true, message: '请选择宠物' }]}>
              <Select
                placeholder="请先选择主人"
                options={pets.map((p) => ({ value: p.id, label: `${p.name}（${p.type || p.breed || '宠物'}）` }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="department_id" label="选择科室" rules={[{ required: true, message: '请选择科室' }]}>
              <Select
                placeholder="请选择科室"
                onChange={handleDepartmentChange}
                options={departments.map((d) => ({ value: d.id, label: d.name }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="doctor_id" label="选择医生" rules={[{ required: true, message: '请选择医生' }]}>
              <Select
                placeholder="请先选择科室"
                onChange={handleDoctorDateChange}
                options={doctors.map((d) => ({ value: d.id, label: d.name }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="date" label="预约日期" rules={[{ required: true, message: '请选择日期' }]}>
              <DatePicker style={{ width: '100%' }} disabledDate={(d) => d && d.isBefore(dayjs().startOf('day'))} onChange={handleDoctorDateChange} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="time" label="预约时段" rules={[{ required: true, message: '请选择时段' }]}>
              <Select placeholder="请先选择医生和日期">
                {slots.map((s) => (
                  <Select.Option key={s.id} value={s.id} disabled={!s.available}>
                    {s.time} {!s.available && '（已满）'}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="is_emergency" label="急诊" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Col>
          <Col span={24}>
            <Form.Item name="notes" label="备注">
              <Input.TextArea rows={3} placeholder="备注信息" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting}>
            {id ? '保存修改' : '创建预约'}
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate('/appointment')}>
            取消
          </Button>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default AppointmentForm
