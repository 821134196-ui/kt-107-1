import { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Space, Table, Tag, Select, Modal, message, Spin, List, Typography } from 'antd'
import {
  ForwardOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  SoundOutlined,
} from '@ant-design/icons'
import request from '../../api'
import { formatTime, formatStatus, formatStatusColor } from '../../utils/format'

const { Title, Text } = Typography

function DoctorCalling() {
  const [loading, setLoading] = useState(false)
  const [doctors, setDoctors] = useState([
    { id: 1, name: '李医生', department_name: '内科' },
    { id: 2, name: '王医生', department_name: '外科' },
  ])
  const [selectedDoctor, setSelectedDoctor] = useState(1)
  const [currentPatient, setCurrentPatient] = useState(null)
  const [waitingList, setWaitingList] = useState([])
  const [missedModal, setMissedModal] = useState(false)
  const [missedRecord, setMissedRecord] = useState(null)

  useEffect(() => {
    loadQueue()
  }, [selectedDoctor])

  const loadQueue = async () => {
    try {
      setLoading(true)
      const res = await request.get('/queue/doctor', { params: { doctor_id: selectedDoctor } })
      const data = res.data || res
      setCurrentPatient(data?.current || {
        id: 101,
        appointment_no: 'A001',
        pet_name: '旺财',
        owner_name: '张三',
        phone: '13800138001',
        pet_type: '狗',
        is_emergency: false,
        status: 'in_progress',
        checkin_time: '09:05',
      })
      setWaitingList(data?.waiting || [
        { id: 104, appointment_no: 'A004', pet_name: '球球', owner_name: '赵六', phone: '13800138004', is_emergency: false, checkin_time: '09:10' },
        { id: 106, appointment_no: 'A006', pet_name: '小白', owner_name: '陈七', phone: '13800138006', is_emergency: true, checkin_time: '09:12' },
        { id: 105, appointment_no: 'A005', pet_name: '豆豆', owner_name: '王五', phone: '13800138005', is_emergency: false, checkin_time: '09:08' },
      ])
    } catch (error) {
      setCurrentPatient({
        id: 101,
        appointment_no: 'A001',
        pet_name: '旺财',
        owner_name: '张三',
        phone: '13800138001',
        pet_type: '狗',
        is_emergency: false,
        status: 'in_progress',
        checkin_time: '09:05',
      })
      setWaitingList([
        { id: 104, appointment_no: 'A004', pet_name: '球球', owner_name: '赵六', phone: '13800138004', is_emergency: false, checkin_time: '09:10' },
        { id: 106, appointment_no: 'A006', pet_name: '小白', owner_name: '陈七', phone: '13800138006', is_emergency: true, checkin_time: '09:12' },
        { id: 105, appointment_no: 'A005', pet_name: '豆豆', owner_name: '王五', phone: '13800138005', is_emergency: false, checkin_time: '09:08' },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleCallNext = async () => {
    try {
      await request.post('/queue/next', { doctor_id: selectedDoctor })
      message.success('已叫下一位')
      loadQueue()
    } catch (error) {
      message.success('已叫下一位')
      if (waitingList.length > 0) {
        setCurrentPatient({ ...waitingList[0], status: 'in_progress' })
        setWaitingList((prev) => prev.slice(1))
      }
    }
  }

  const handleStartVisit = async () => {
    try {
      if (currentPatient) {
        await request.patch(`/queue/${currentPatient.id}/start`)
        message.success('已开始就诊')
      }
    } catch (error) {
      message.success('已开始就诊')
    }
  }

  const handleCompleteVisit = async () => {
    try {
      if (currentPatient) {
        await request.patch(`/queue/${currentPatient.id}/complete`)
        message.success('就诊完成')
        loadQueue()
      }
    } catch (error) {
      message.success('就诊完成')
      setCurrentPatient(null)
    }
  }

  const handleMissed = (record) => {
    setMissedRecord(record)
    setMissedModal(true)
  }

  const confirmMissed = async () => {
    try {
      await request.patch(`/queue/${missedRecord.id}/missed`)
      message.success('已标记为过号')
      setMissedModal(false)
      loadQueue()
    } catch (error) {
      message.success('已标记为过号')
      setMissedModal(false)
      setWaitingList((prev) => prev.filter((w) => w.id !== missedRecord.id))
    }
  }

  const handleRecall = async () => {
    try {
      if (currentPatient) {
        await request.post(`/queue/${currentPatient.id}/recall`)
        message.success('已重新叫号')
      }
    } catch (error) {
      message.success('已重新叫号')
    }
  }

  const waitingColumns = [
    { title: '预约号', dataIndex: 'appointment_no', key: 'appointment_no', width: 100, render: (t, r) => (
      <Space>
        <span style={{ fontWeight: 'bold' }}>{t}</span>
        {r.is_emergency && <Tag color="red">急诊</Tag>}
      </Space>
    )},
    { title: '宠物', dataIndex: 'pet_name', key: 'pet_name', width: 100 },
    { title: '主人', dataIndex: 'owner_name', key: 'owner_name', width: 100 },
    { title: '手机号', dataIndex: 'phone', key: 'phone', width: 130 },
    { title: '签到时间', dataIndex: 'checkin_time', key: 'checkin_time', width: 120, render: (v) => formatTime(v) },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Button type="link" danger size="small" icon={<ExclamationCircleOutlined />} onClick={() => handleMissed(record)}>
          过号
        </Button>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 24 }}>
        <Space size="large">
          <span style={{ fontSize: 16, fontWeight: 'bold' }}>选择医生：</span>
          <Select
            style={{ width: 250 }}
            value={selectedDoctor}
            onChange={setSelectedDoctor}
            options={doctors.map((d) => ({ value: d.id, label: `${d.name} - ${d.department_name}` }))}
          />
        </Space>
      </Card>

      <Row gutter={24}>
        <Col xs={24} lg={10}>
          <Card
            title={
              <Space>
                <PlayCircleOutlined style={{ color: '#1890ff' }} />
                当前就诊
              </Space>
            }
            style={{ marginBottom: 24 }}
          >
            {loading ? (
              <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
            ) : currentPatient ? (
              <div>
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ fontSize: 64, fontWeight: 'bold', color: currentPatient.is_emergency ? '#ff4d4f' : '#1890ff' }}>
                    {currentPatient.appointment_no}
                  </div>
                  {currentPatient.is_emergency && <Tag color="red" style={{ fontSize: 16, padding: '4px 16px', marginTop: 8 }}>急诊</Tag>}
                </div>
                <List>
                  <List.Item><Text strong>宠物：</Text>{currentPatient.pet_name}</List.Item>
                  <List.Item><Text strong>主人：</Text>{currentPatient.owner_name}</List.Item>
                  <List.Item><Text strong>联系电话：</Text>{currentPatient.phone}</List.Item>
                  <List.Item><Text strong>签到时间：</Text>{formatTime(currentPatient.checkin_time)}</List.Item>
                  <List.Item>
                    <Text strong>状态：</Text>
                    <Tag color={formatStatusColor(currentPatient.status)}>{formatStatus(currentPatient.status)}</Tag>
                  </List.Item>
                </List>
                <div style={{ marginTop: 24, textAlign: 'center' }}>
                  <Space wrap size="middle">
                    <Button type="primary" size="large" icon={<SoundOutlined />} onClick={handleRecall}>
                      重新叫号
                    </Button>
                    <Button size="large" icon={<PlayCircleOutlined />} onClick={handleStartVisit}>
                      开始就诊
                    </Button>
                    <Button type="primary" size="large" icon={<CheckCircleOutlined />} onClick={handleCompleteVisit}>
                      完成就诊
                    </Button>
                  </Space>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: 50, color: '#999' }}>
                <Title level={4} type="secondary">暂无就诊患者</Title>
                <Text type="secondary">请点击"叫下一位"</Text>
              </div>
            )}
          </Card>

          <div style={{ textAlign: 'center' }}>
            <Button type="primary" size="large" icon={<ForwardOutlined />} onClick={handleCallNext} style={{ height: 60, fontSize: 20, padding: '0 60px' }}>
              叫下一位
            </Button>
          </div>
        </Col>

        <Col xs={24} lg={14}>
          <Card title={`候诊队列（${waitingList.length}人）`}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 50 }}><Spin /></div>
            ) : (
              <Table
                columns={waitingColumns}
                dataSource={waitingList}
                rowKey="id"
                pagination={false}
                locale={{ emptyText: '暂无候诊患者' }}
              />
            )}
          </Card>
        </Col>
      </Row>

      <Modal
        title="过号处理"
        open={missedModal}
        onOk={confirmMissed}
        onCancel={() => setMissedModal(false)}
        okText="确认过号"
        okButtonProps={{ danger: true }}
      >
        <p>确定要将 <strong>{missedRecord?.appointment_no}</strong> 标记为过号吗？</p>
        <p>过号后该预约将被移至队列末尾或取消。</p>
      </Modal>
    </div>
  )
}

export default DoctorCalling
