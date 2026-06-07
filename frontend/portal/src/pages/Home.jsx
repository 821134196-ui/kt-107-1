import { useEffect, useState } from 'react';
import { Card, Row, Col, Typography, List, Tag, Button, Empty, Spin } from 'antd';
import {
  CalendarOutlined,
  HeartOutlined,
  FileTextOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTime, getAppointmentStatusText, getAppointmentStatusColor } from '../utils/format';

const { Title, Paragraph } = Typography;

export default function Home() {
  const navigate = useNavigate();
  const { owner } = useAuth();
  const [loading, setLoading] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [pets, setPets] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [apptRes, petsRes] = await Promise.all([
        api.get('/appointments'),
        api.get('/pets'),
      ]);
      if (apptRes.success) {
        const sorted = (apptRes.data || [])
          .filter(a => a.status !== 'cancelled' && a.status !== 'completed' && a.status !== 'no_show')
          .sort((a, b) => new Date(a.appointment_date + ' ' + a.appointment_time) - new Date(b.appointment_date + ' ' + b.appointment_time))
          .slice(0, 3);
        setAppointments(sorted);
      }
      if (petsRes.success) setPets(petsRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const quickActions = [
    { key: 'book', icon: <CalendarOutlined style={{ fontSize: 32, color: '#1890ff' }} />, title: '预约挂号', desc: '在线预约医生', onClick: () => navigate('/book') },
    { key: 'pets', icon: <HeartOutlined style={{ fontSize: 32, color: '#eb2f96' }} />, title: '我的宠物', desc: `共 ${pets.length} 只`, onClick: () => navigate('/pets') },
    { key: 'records', icon: <FileTextOutlined style={{ fontSize: 32, color: '#52c41a' }} />, title: '就诊记录', desc: '查看历史病历', onClick: () => navigate('/records') },
    { key: 'add-pet', icon: <PlusOutlined style={{ fontSize: 32, color: '#fa8c16' }} />, title: '添加宠物', desc: '添加新宠物档案', onClick: () => navigate('/pets/new') },
  ];

  return (
    <Spin spinning={loading}>
      <div style={{ marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4 }}>您好，{owner?.name || '主人'} 👋</Title>
        <Paragraph type="secondary" style={{ margin: 0 }}>欢迎回来，今天也要好好照顾毛孩子哦~</Paragraph>
      </div>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {quickActions.map(item => (
          <Col xs={12} sm={12} md={6} key={item.key}>
            <Card hoverable onClick={item.onClick} style={{ textAlign: 'center', cursor: 'pointer', borderRadius: 12 }}>
              <div style={{ marginBottom: 8 }}>{item.icon}</div>
              <div style={{ fontWeight: 'bold', marginBottom: 4 }}>{item.title}</div>
              <div style={{ fontSize: 12, color: '#999' }}>{item.desc}</div>
            </Card>
          </Col>
        ))}
      </Row>

      <Card
        title="近期预约"
        extra={<Button type="link" onClick={() => navigate('/appointments')}>查看全部 <RightOutlined /></Button>}
        style={{ borderRadius: 12 }}
      >
        {appointments.length === 0 ? (
          <Empty description="暂无预约" />
        ) : (
          <List
            dataSource={appointments}
            renderItem={(item) => (
              <List.Item
                key={item.id}
                onClick={() => navigate(`/appointments/${item.id}`)}
                style={{ cursor: 'pointer', padding: '12px 0' }}
              >
                <List.Item.Meta
                  title={
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>
                        {item.department?.name || '-'} · {item.doctor?.name || '医生'}
                      </span>
                      <Tag color={getAppointmentStatusColor(item.status)}>{getAppointmentStatusText(item.status)}</Tag>
                    </div>
                  }
                  description={
                    <div>
                      <div>🐾 {item.pet?.name || '宠物'}</div>
                      <div>📅 {formatDate(item.appointment_date)} {formatTime(item.appointment_time)}</div>
                    </div>
                  }
                />
                <RightOutlined style={{ color: '#ccc' }} />
              </List.Item>
            )}
          />
        )}
      </Card>
    </Spin>
  );
}
