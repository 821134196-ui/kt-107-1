import { useState, useEffect } from 'react'
import { Row, Col, Spin, Typography, List, Tag } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import request from '../../api'
import dayjs from 'dayjs'

const { Title, Text } = Typography

function QueueDisplay() {
  const [loading, setLoading] = useState(false)
  const [currentTime, setCurrentTime] = useState(dayjs())
  const [queueData, setQueueData] = useState({
    current: {
     内科: { appointment_no: 'A001', pet_name: '旺财', owner_name: '张三' },
      外科: { appointment_no: 'A002', pet_name: '咪咪', owner_name: '李四' },
    },
    waiting: {
      内科: [
        { appointment_no: 'A004', pet_name: '球球', owner_name: '赵六', is_emergency: false },
        { appointment_no: 'A006', pet_name: '小白', owner_name: '陈七', is_emergency: true },
      ],
      外科: [
        { appointment_no: 'A005', pet_name: '豆豆', owner_name: '王五', is_emergency: false },
      ],
      皮肤科: [
        { appointment_no: 'A007', pet_name: '花花', owner_name: '周八', is_emergency: false },
      ],
    },
  })

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(dayjs())
    }, 1000)
    loadQueue()
    const refreshTimer = setInterval(loadQueue, 10000)
    return () => {
      clearInterval(timer)
      clearInterval(refreshTimer)
    }
  }, [])

  const loadQueue = async () => {
    try {
      setLoading(true)
      const res = await request.get('/queue/display')
      if (res && res.data) {
        setQueueData(res.data)
      }
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }

  const pageStyle = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #001529 0%, #002140 100%)',
    padding: '40px',
    color: '#fff',
    margin: '-24px -24px -24px -24px',
  }

  const headerStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '40px',
    paddingBottom: '20px',
    borderBottom: '2px solid #1890ff',
  }

  const currentCardStyle = {
    background: 'rgba(24, 144, 255, 0.15)',
    border: '2px solid #1890ff',
    borderRadius: '16px',
    padding: '30px',
    textAlign: 'center',
  }

  const waitingCardStyle = {
    background: 'rgba(255, 255, 255, 0.05)',
    borderRadius: '12px',
    padding: '20px',
    marginTop: '16px',
  }

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <Title style={{ color: '#fff', margin: 0, fontSize: '42px' }}>
          🐾 宠物医院叫号大屏
        </Title>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '36px', fontWeight: 'bold', color: '#1890ff' }}>
            {currentTime.format('HH:mm:ss')}
          </div>
          <div style={{ fontSize: '18px', color: '#8c8c8c' }}>
            {currentTime.format('YYYY年MM月DD日 dddd')}
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px' }}>
          <Spin size="large" tip="加载中..." />
        </div>
      ) : (
        <Row gutter={[24, 24]}>
          {Object.entries(queueData.current || {}).map(([dept, current]) => (
            <Col xs={24} md={12} lg={8} key={dept}>
              <div style={currentCardStyle}>
                <Title level={3} style={{ color: '#1890ff', margin: '0 0 20px 0' }}>
                  {dept} - 当前就诊
                </Title>
                <div style={{ fontSize: '72px', fontWeight: 'bold', color: '#ff4d4f', margin: '20px 0' }}>
                  {current?.appointment_no || '--'}
                </div>
                <div style={{ fontSize: '28px', color: '#fff', marginTop: '16px' }}>
                  {current?.pet_name || '--'}（{current?.owner_name || '--'}）
                </div>
              </div>

              <div style={waitingCardStyle}>
                <Title level={4} style={{ color: '#fff', margin: '0 0 16px 0' }}>
                  <ReloadOutlined spin style={{ marginRight: '8px' }} />
                  候诊队列
                </Title>
                <List
                  dataSource={queueData.waiting?.[dept] || []}
                  locale={{ emptyText: <Text style={{ color: '#8c8c8c' }}>暂无候诊</Text> }}
                  renderItem={(item, index) => (
                    <List.Item
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.1)',
                        padding: '12px 0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{
                          fontSize: '24px',
                          fontWeight: 'bold',
                          color: item.is_emergency ? '#ff4d4f' : '#52c41a',
                          minWidth: '80px',
                        }}>
                          {item.appointment_no}
                        </span>
                        {item.is_emergency && <Tag color="red" style={{ fontSize: '14px', padding: '4px 12px' }}>急诊</Tag>}
                      </div>
                      <span style={{ fontSize: '20px', color: '#d9d9d9' }}>
                        {item.pet_name} - {item.owner_name}
                      </span>
                      <span style={{ fontSize: '16px', color: '#8c8c8c' }}>
                        #{index + 1}
                      </span>
                    </List.Item>
                  )}
                />
              </div>
            </Col>
          ))}
        </Row>
      )}

      <div style={{
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        color: '#8c8c8c',
        fontSize: '14px',
      }}>
        数据每10秒自动刷新
      </div>
    </div>
  )
}

export default QueueDisplay
