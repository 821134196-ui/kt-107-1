import { useEffect, useState } from 'react';
import { Descriptions, Button, Tag, Space, Modal, message, Spin, Card, Row, Col } from 'antd';
import { ArrowLeftOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api';
import { formatDate, formatTime, getAppointmentStatusText, getAppointmentStatusColor } from '../../utils/format';

export default function AppointmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [appointment, setAppointment] = useState(null);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/appointments/${id}`);
      if (res.success) setAppointment(res.data);
    } catch (err) {
      console.error(err);
      message.error('获取预约详情失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDetail(); }, [id]);

  const canCancel = appointment && appointment.status !== 'cancelled' && appointment.status !== 'completed';
  const canReschedule = appointment && appointment.status !== 'cancelled' && appointment.status !== 'completed';

  const handleCancel = () => {
    Modal.confirm({
      title: '确认取消预约？',
      content: '取消后号源将被释放，确认要取消吗？',
      okText: '确认取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await api.post(`/appointments/${id}/cancel`);
          if (res.success) {
            message.success('取消成功');
            fetchDetail();
          } else {
            message.error(res.message || '取消失败');
          }
        } catch (err) {
          message.error('取消失败');
        }
      },
    });
  };

  const handleReschedule = () => {
    navigate(`/book?appointmentId=${id}`);
  };

  if (loading) return <Spin spinning style={{ display: 'flex', justifyContent: 'center', padding: 100 }} />;
  if (!appointment) return null;

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        返回
      </Button>

      <Card title="预约信息" style={{ borderRadius: 12, marginBottom: 16 }}>
        <Row gutter={[16, 16]}>
          <Col span={24}>
            <div style={{ textAlign: 'center', padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 8 }}>
                {appointment.department?.name || '-'}
              </div>
              <Tag color={getAppointmentStatusColor(appointment.status)} style={{ fontSize: 14, padding: '4px 12px' }}>
                {getAppointmentStatusText(appointment.status)}
              </Tag>
            </div>
          </Col>
        </Row>
        <Descriptions column={1} style={{ marginTop: 16 }} size="middle">
          <Descriptions.Item label="就诊医生">{appointment.doctor?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="预约日期">{formatDate(appointment.appointment_date)}</Descriptions.Item>
          <Descriptions.Item label="预约时间">{formatTime(appointment.appointment_time)}</Descriptions.Item>
          {appointment.queue_number && (
            <Descriptions.Item label="排队号">第 {appointment.queue_number} 号</Descriptions.Item>
          )}
          <Descriptions.Item label="就诊宠物">{appointment.pet?.name || '-'}</Descriptions.Item>
          {appointment.is_emergency ? (
            <Descriptions.Item label="是否急诊"><Tag color="red">是</Tag></Descriptions.Item>
          ) : null}
          <Descriptions.Item label="备注">{appointment.notes || '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Card style={{ borderRadius: 12 }}>
        <Space wrap>
          {canReschedule && (
            <Button type="primary" icon={<EditOutlined />} onClick={handleReschedule}>
              改约
            </Button>
          )}
          {canCancel && (
            <Button danger icon={<DeleteOutlined />} onClick={handleCancel}>
              取消预约
            </Button>
          )}
        </Space>
      </Card>
    </div>
  );
}
