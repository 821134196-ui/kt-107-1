import { useEffect, useState } from 'react';
import { Descriptions, Button, Card, Divider, Empty, Spin, message, Typography } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api';
import { formatDateTime } from '../../utils/format';

const { Title, Paragraph, Text } = Typography;

export default function RecordDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [record, setRecord] = useState(null);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/records/${id}`);
      if (res.success) setRecord(res.data);
    } catch (err) {
      console.error(err);
      message.error('获取病历详情失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDetail(); }, [id]);

  if (loading) return <Spin spinning style={{ display: 'flex', justifyContent: 'center', padding: 100 }} />;
  if (!record) return null;

  const SoapItem = ({ label, color, content }) => (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
        <div style={{ width: 4, height: 20, background: color, marginRight: 8, borderRadius: 2 }} />
        <Text strong style={{ fontSize: 15 }}>{label}</Text>
      </div>
      <div style={{ padding: 12, background: '#fafafa', borderRadius: 8, marginLeft: 12, lineHeight: 1.8 }}>
        {content || '暂无记录'}
      </div>
    </div>
  );

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        返回
      </Button>

      <Card title="就诊信息" style={{ borderRadius: 12, marginBottom: 16 }}>
        <Descriptions column={{ xs: 1, sm: 2 }} size="middle">
          <Descriptions.Item label="就诊宠物">🐾 {record.pet?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="接诊医生">👨‍⚕️ {record.doctor?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="就诊时间">🕐 {formatDateTime(record.visit_date || record.created_at)}</Descriptions.Item>
          <Descriptions.Item label="主诉">{record.chief_complaint || '-'}</Descriptions.Item>
          {record.diagnosis && <Descriptions.Item label="诊断" span={2}>{record.diagnosis}</Descriptions.Item>}
        </Descriptions>
      </Card>

      <Card title="病历详情 (SOAP)" style={{ borderRadius: 12, marginBottom: 16 }}>
        <SoapItem label="S - 主观资料 (Subjective)" color="#1890ff" content={record.subjective} />
        <SoapItem label="O - 客观资料 (Objective)" color="#52c41a" content={record.objective} />
        <SoapItem label="A - 评估 (Assessment)" color="#faad14" content={record.assessment} />
        <SoapItem label="P - 计划 (Plan)" color="#722ed1" content={record.plan} />
      </Card>

      {record.treatment && (
        <Card title="治疗方案" style={{ borderRadius: 12 }}>
          <Paragraph style={{ margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
            {record.treatment}
          </Paragraph>
        </Card>
      )}
    </div>
  );
}
