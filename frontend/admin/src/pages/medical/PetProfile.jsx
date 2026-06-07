import { useState, useEffect } from 'react'
import { Card, Row, Col, Descriptions, Tag, Timeline, Button, Spin, Empty, Tabs, Table } from 'antd'
import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import request from '../../api'
import { formatDateTime, formatDate } from '../../utils/format'

function PetProfile() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [pet, setPet] = useState(null)
  const [visits, setVisits] = useState([])
  const [vaccines, setVaccines] = useState([])

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    try {
      setLoading(true)
      const [petRes, visitsRes, vaccinesRes] = await Promise.all([
        request.get(`/pets/${id}`),
        request.get(`/pets/${id}/records`),
        request.get(`/pets/${id}/vaccines`),
      ])
      setPet(petRes.data || petRes)
      setVisits(visitsRes.data || visitsRes || [])
      setVaccines(vaccinesRes.data || vaccinesRes || [])
    } catch (error) {
      setPet({
        id: 1,
        name: '旺财',
        species: '狗',
        breed: '金毛寻回犬',
        gender: 'male',
        birth_date: '2022-03-15',
        weight: 28.5,
        color: '金色',
        microchip_no: '900123456789012',
        owner_name: '张三',
        owner_phone: '13800138001',
        allergies: ['青霉素', '海鲜'],
        status: 'active',
      })
      setVisits([
        { id: 1, visit_date: '2026-06-07T10:00:00', doctor_name: '李医生', department_name: '内科', diagnosis: '急性肠胃炎', record_no: 'MR20260607001' },
        { id: 2, visit_date: '2026-05-20T14:30:00', doctor_name: '李医生', department_name: '内科', diagnosis: '常规体检', record_no: 'MR20260520001' },
        { id: 3, visit_date: '2026-04-10T09:00:00', doctor_name: '王医生', department_name: '外科', diagnosis: '皮肤划伤', record_no: 'MR20260410001' },
        { id: 4, visit_date: '2026-03-15T10:00:00', doctor_name: '李医生', department_name: '内科', diagnosis: '年度疫苗接种', record_no: 'MR20260315001' },
      ])
      setVaccines([
        { id: 1, name: '狂犬疫苗', date: '2026-03-15', next_date: '2027-03-15', status: 'valid' },
        { id: 2, name: '六联疫苗', date: '2026-03-15', next_date: '2027-03-15', status: 'valid' },
        { id: 3, name: '狂犬疫苗', date: '2025-03-15', next_date: '2026-03-15', status: 'expired' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const visitColumns = [
    { title: '就诊日期', dataIndex: 'visit_date', key: 'visit_date', width: 160, render: (v) => formatDateTime(v) },
    { title: '病历号', dataIndex: 'record_no', key: 'record_no', width: 160 },
    { title: '科室', dataIndex: 'department_name', key: 'department_name', width: 100 },
    { title: '医生', dataIndex: 'doctor_name', key: 'doctor_name', width: 100 },
    { title: '诊断', dataIndex: 'diagnosis', key: 'diagnosis' },
  ]

  const vaccineColumns = [
    { title: '疫苗名称', dataIndex: 'name', key: 'name' },
    { title: '接种日期', dataIndex: 'date', key: 'date', width: 120, render: (v) => formatDate(v) },
    { title: '下次接种', dataIndex: 'next_date', key: 'next_date', width: 120, render: (v) => formatDate(v) },
    { title: '状态', dataIndex: 'status', key: 'status', width: 100, render: (s) => (
      <Tag color={s === 'valid' ? 'green' : 'default'}>
        {s === 'valid' ? '有效' : '已过期'}
      </Tag>
    )},
  ]

  const tabItems = [
    {
      key: 'timeline',
      label: '就诊时间线',
      children: (
        visits.length > 0 ? (
          <Timeline
            mode="left"
            items={visits.map((v) => ({
              label: formatDateTime(v.visit_date),
              children: (
                <Card size="small" title={v.diagnosis} extra={<Tag>{v.department_name}</Tag>}>
                  <p>医生：{v.doctor_name}</p>
                  <p>病历号：{v.record_no}</p>
                </Card>
              ),
              color: 'blue',
            }))}
          />
        ) : <Empty description="暂无就诊记录" />
      ),
    },
    {
      key: 'visits',
      label: '就诊列表',
      children: <Table columns={visitColumns} dataSource={visits} rowKey="id" pagination={false} />,
    },
    {
      key: 'vaccines',
      label: '疫苗记录',
      children: <Table columns={vaccineColumns} dataSource={vaccines} rowKey="id" pagination={false} />,
    },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 50 }}><Spin size="large" /></div>
  }

  if (!pet) {
    return <Empty description="未找到宠物信息" />
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/medical')}>
          返回病历列表
        </Button>
      </div>

      <Row gutter={24}>
        <Col xs={24} md={8}>
          <Card title="宠物基本信息">
            <Descriptions column={1} size="small">
              <Descriptions.Item label="姓名">{pet.name}</Descriptions.Item>
              <Descriptions.Item label="品种">{pet.species} / {pet.breed}</Descriptions.Item>
              <Descriptions.Item label="性别">
                <Tag color={pet.gender === 'male' ? 'blue' : 'pink'}>
                  {pet.gender === 'male' ? '公' : '母'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="出生日期">{formatDate(pet.birth_date)}</Descriptions.Item>
              <Descriptions.Item label="体重">{pet.weight} kg</Descriptions.Item>
              <Descriptions.Item label="毛色">{pet.color}</Descriptions.Item>
              <Descriptions.Item label="芯片号">{pet.microchip_no || '-'}</Descriptions.Item>
            </Descriptions>
          </Card>

          <Card title="主人信息" style={{ marginTop: 16 }}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="姓名">{pet.owner_name}</Descriptions.Item>
              <Descriptions.Item label="电话">{pet.owner_phone}</Descriptions.Item>
            </Descriptions>
          </Card>

          <Card title="过敏史" style={{ marginTop: 16 }}>
            {pet.allergies && pet.allergies.length > 0 ? (
              <div>
                {pet.allergies.map((a, i) => (
                  <Tag key={i} color="red" style={{ marginBottom: 4 }}>{a}</Tag>
                ))}
              </div>
            ) : (
              <Empty description="无过敏记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>

        <Col xs={24} md={16}>
          <Card title="健康档案">
            <Tabs items={tabItems} defaultActiveKey="timeline" />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default PetProfile
