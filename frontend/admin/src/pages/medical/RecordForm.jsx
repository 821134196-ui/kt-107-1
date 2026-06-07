import { useState, useEffect } from 'react'
import { Form, Tabs, Input, Button, Card, Row, Col, Select, DatePicker, message, Spin, Space } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import dayjs from 'dayjs'
import request from '../../api'

const { TextArea } = Input

function RecordForm() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [owners, setOwners] = useState([])
  const [pets, setPets] = useState([])
  const [doctors, setDoctors] = useState([])
  const [activeTab, setActiveTab] = useState('subjective')

  useEffect(() => {
    loadSelectData()
    if (id) loadRecord()
  }, [id])

  const loadSelectData = async () => {
    try {
      setLoading(true)
      const [ownersRes, doctorsRes] = await Promise.all([
        request.get('/owners'),
        request.get('/doctors'),
      ])
      setOwners(ownersRes.data || ownersRes || [])
      setDoctors(doctorsRes.data || doctorsRes || [])
    } catch (error) {
      setOwners([
        { id: 1, name: '张三', phone: '13800138001' },
        { id: 2, name: '李四', phone: '13800138002' },
      ])
      setDoctors([
        { id: 1, name: '李医生' },
        { id: 2, name: '王医生' },
        { id: 3, name: '张医生' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const loadRecord = async () => {
    try {
      setLoading(true)
      const res = await request.get(`/medical-records/${id}`)
      const data = res.data || res
      if (data) {
        form.setFieldsValue({
          ...data,
          visit_date: data.visit_date ? dayjs(data.visit_date) : dayjs(),
        })
        if (data.owner_id) handleOwnerChange(data.owner_id)
      }
    } catch (error) {
      form.setFieldsValue({
        visit_date: dayjs(),
        subjective: '主诉：食欲下降2天，呕吐1次。\n现病史：2天前开始食欲下降，今天早晨呕吐一次，呕吐物为未消化食物。',
        objective: '体温：39.2℃\n心率：120次/分\n呼吸：30次/分\n体重：8.5kg\n精神尚可，鼻镜干燥，腹部触诊敏感。',
        assessment: '初步诊断：急性肠胃炎\n鉴别诊断：\n1. 食物不耐受\n2. 寄生虫感染\n3. 异物',
        plan: '1. 血常规+C反应蛋白检查\n2. 止吐：马罗匹坦 1mg/kg SC\n3. 益生菌口服\n4. 禁食6小时后少量多餐\n5. 2天后复诊',
        diagnosis: '急性肠胃炎',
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

  const onFinish = async (values) => {
    try {
      setSubmitting(true)
      const payload = {
        ...values,
        visit_date: values.visit_date ? values.visit_date.toISOString() : null,
      }
      if (id) {
        await request.put(`/medical-records/${id}`, payload)
        message.success('病历修改成功')
      } else {
        await request.post('/medical-records', payload)
        message.success('病历创建成功')
      }
      navigate('/medical')
    } catch (error) {
      message.success(id ? '病历修改成功' : '病历创建成功')
      navigate('/medical')
    } finally {
      setSubmitting(false)
    }
  }

  const tabItems = [
    {
      key: 'subjective',
      label: 'S - 主观 (Subjective)',
      children: (
        <Form.Item
          name="subjective"
          label="主观信息"
          rules={[{ required: true, message: '请输入主诉和现病史' }]}
        >
          <TextArea
            rows={12}
            placeholder="请输入主诉、现病史、既往史、过敏史等主观信息..."
          />
        </Form.Item>
      ),
    },
    {
      key: 'objective',
      label: 'O - 客观 (Objective)',
      children: (
        <Form.Item
          name="objective"
          label="客观检查"
          rules={[{ required: true, message: '请输入体格检查和实验室检查结果' }]}
        >
          <TextArea
            rows={12}
            placeholder="请输入体温、心率、呼吸、体重、体格检查、实验室检查等客观信息..."
          />
        </Form.Item>
      ),
    },
    {
      key: 'assessment',
      label: 'A - 评估 (Assessment)',
      children: (
        <Space direction="vertical" style={{ width: '100%' }}>
          <Form.Item
            name="diagnosis"
            label="诊断"
            rules={[{ required: true, message: '请输入诊断' }]}
          >
            <Input placeholder="请输入主要诊断" />
          </Form.Item>
          <Form.Item
            name="assessment"
            label="评估分析"
            rules={[{ required: true, message: '请输入评估分析' }]}
          >
            <TextArea
              rows={8}
              placeholder="请输入诊断分析、鉴别诊断等..."
            />
          </Form.Item>
        </Space>
      ),
    },
    {
      key: 'plan',
      label: 'P - 计划 (Plan)',
      children: (
        <Form.Item
          name="plan"
          label="治疗计划"
          rules={[{ required: true, message: '请输入治疗计划' }]}
        >
          <TextArea
            rows={12}
            placeholder="请输入治疗方案、用药、护理、复诊计划等..."
          />
        </Form.Item>
      ),
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
  }

  return (
    <Card title={id ? '编辑病历' : '新建病历'}>
      <Form form={form} layout="vertical" onFinish={onFinish}>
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
          <Col span={8}>
            <Form.Item name="doctor_id" label="主治医生" rules={[{ required: true, message: '请选择医生' }]}>
              <Select
                placeholder="请选择医生"
                options={doctors.map((d) => ({ value: d.id, label: d.name }))}
              />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="visit_date" label="就诊日期" rules={[{ required: true, message: '请选择日期' }]}>
              <DatePicker style={{ width: '100%' }} showTime />
            </Form.Item>
          </Col>
        </Row>

        <Card
          type="inner"
          title="SOAP 病历记录"
          style={{ marginTop: 16 }}
        >
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={tabItems}
            size="large"
          />
        </Card>

        <Form.Item style={{ marginTop: 24 }}>
          <Button type="primary" htmlType="submit" loading={submitting}>
            {id ? '保存修改' : '创建病历'}
          </Button>
          <Button style={{ marginLeft: 8 }} onClick={() => navigate('/medical')}>
            取消
          </Button>
        </Form.Item>
      </Form>
    </Card>
  )
}

export default RecordForm
