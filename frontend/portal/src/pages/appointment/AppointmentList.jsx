import { useEffect, useState } from 'react';
import { Tabs, List, Tag, Empty, Spin, Button, Card } from 'antd';
import { CalendarOutlined, RightOutlined, PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import dayjs from 'dayjs';
import { formatDate, formatTime, getAppointmentStatusText, getAppointmentStatusColor } from '../../utils/format';

export default function AppointmentList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [allAppointments, setAllAppointments] = useState([]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/appointments');
      if (res.success) setAllAppointments(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAppointments(); }, []);

  const now = dayjs();
  const upcoming = allAppointments
    .filter(a => a.status !== 'cancelled' && a.status !== 'completed' && a.status !== 'no_show')
    .sort((a, b) => new Date(a.appointment_date + ' ' + a.appointment_time) - new Date(b.appointment_date + ' ' + b.appointment_time));
  const history = allAppointments
    .filter(a => a.status === 'cancelled' || a.status === 'completed' || a.status === 'no_show' || dayjs(a.appointment_date).isBefore(now, 'day'))
    .sort((a, b) => new Date(b.appointment_date + ' ' + b.appointment_time) - new Date(a.appointment_date + ' ' + a.appointment_time));

  const renderList = (data) => (
    <Spin spinning={loading}>
      {data.length === 0 ? (
        <Empty description="暂无预约记录" style={{ padding: '60px 0' }} />
      ) : (
        <List
          dataSource={data}
          renderItem={(item) => (
            <List.Item
              key={item.id}
              onClick={() => navigate(`/appointments/${item.id}`)}
              style={{ cursor: 'pointer', padding: 16, marginBottom: 12, background: '#fafafa', borderRadius: 8 }}
            >
              <List.Item.Meta
                avatar={<CalendarOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                title={
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 500 }}>
                      {item.department?.name || '-'} · {item.doctor?.name || '医生'}
                    </span>
                    <Tag color={getAppointmentStatusColor(item.status)}>{getAppointmentStatusText(item.status)}</Tag>
                  </div>
                }
                description={
                  <div>
                    <div>🐾 {item.pet?.name || '宠物'}</div>
                    <div>📅 {formatDate(item.appointment_date)} {formatTime(item.appointment_time)} {item.queue_number ? `· 号${item.queue_number}` : ''}</div>
                  </div>
                }
              />
              <RightOutlined style={{ color: '#ccc' }} />
            </List.Item>
          )}
        />
      )}
    </Spin>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>我的预约</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/book')}>
          新建预约
        </Button>
      </div>
      <Card style={{ borderRadius: 12 }}>
        <Tabs
          defaultActiveKey="upcoming"
          items={[
            { key: 'upcoming', label: `即将到来 (${upcoming.length})`, children: renderList(upcoming) },
            { key: 'history', label: `历史记录 (${history.length})`, children: renderList(history) },
          ]}
        />
      </Card>
    </div>
  );
}
