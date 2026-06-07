import { useEffect, useState } from 'react';
import { List, Card, Empty, Spin, Tag, Avatar } from 'antd';
import { RightOutlined, FileTextOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { formatDateTime } from '../../utils/format';

export default function RecordList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const petsRes = await api.get('/pets');
      if (!petsRes.success) return;
      const pets = petsRes.data || [];
      const allRecords = [];
      for (const pet of pets) {
        try {
          const res = await api.get(`/pets/${pet.id}/records`);
          if (res.success) {
            (res.data || []).forEach(r => allRecords.push({ ...r, pet }));
          }
        } catch (e) { /* ignore */ }
      }
      allRecords.sort((a, b) => new Date(b.visit_date || b.created_at) - new Date(a.visit_date || a.created_at));
      setRecords(allRecords);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>就诊记录</h2>
      <Spin spinning={loading}>
        <Card style={{ borderRadius: 12 }}>
          {records.length === 0 ? (
            <Empty description="暂无就诊记录" style={{ padding: '60px 0' }} />
          ) : (
            <List
              dataSource={records}
              renderItem={(item) => (
                <List.Item
                  key={item.id}
                  onClick={() => navigate(`/records/${item.id}`)}
                  style={{ cursor: 'pointer', padding: 16, marginBottom: 12, background: '#fafafa', borderRadius: 8 }}
                >
                  <List.Item.Meta
                    avatar={<Avatar icon={<FileTextOutlined />} style={{ background: '#52c41a' }} />}
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 500 }}>{item.diagnosis || '就诊记录'}</span>
                        <Tag color="green">已完成</Tag>
                      </div>
                    }
                    description={
                      <div>
                        <div>🐾 {item.pet?.name || '宠物'}</div>
                        <div>👨‍⚕️ 医生：{item.doctor?.name || '-'}</div>
                        <div>🕐 {formatDateTime(item.visit_date || item.created_at)}</div>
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
    </div>
  );
}
