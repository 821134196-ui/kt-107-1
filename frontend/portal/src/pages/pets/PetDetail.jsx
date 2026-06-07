import { useEffect, useState } from 'react';
import { Tabs, Descriptions, Button, Card, Avatar, Empty, Spin, Timeline, Tag, List, message } from 'antd';
import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api';
import { formatDate, formatDateTime, getGenderText, getPetSpeciesText } from '../../utils/format';

export default function PetDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [pet, setPet] = useState(null);
  const [records, setRecords] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [petRes, recordsRes] = await Promise.all([
        api.get(`/pets/${id}`),
        api.get(`/pets/${id}/records`),
      ]);
      if (petRes.success) setPet(petRes.data);
      if (recordsRes.success) setRecords(recordsRes.data || []);
    } catch (err) {
      console.error(err);
      message.error('获取宠物信息失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [id]);

  if (loading) return <Spin spinning style={{ display: 'flex', justifyContent: 'center', padding: 100 }} />;
  if (!pet) return null;

  const getAvatar = (pet) => {
    if (pet.species === 'dog') return '🐶';
    if (pet.species === 'cat') return '🐱';
    return '🐾';
  };

  const infoTab = (
    <Card style={{ borderRadius: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
        <Avatar size={80} style={{ fontSize: 40, background: pet.species === 'cat' ? '#f759ab' : '#1890ff' }}>
          {getAvatar(pet)}
        </Avatar>
        <div style={{ marginLeft: 20 }}>
          <div style={{ fontSize: 24, fontWeight: 'bold' }}>{pet.name}</div>
          <div style={{ color: '#999', marginTop: 4 }}>
            {getPetSpeciesText(pet.species)}
            {pet.breed ? ` · ${pet.breed}` : ''}
          </div>
        </div>
      </div>
      <Descriptions column={1} size="middle">
        <Descriptions.Item label="性别">{getGenderText(pet.gender)}</Descriptions.Item>
        <Descriptions.Item label="生日">{pet.birthday ? formatDate(pet.birthday) : '-'}</Descriptions.Item>
        <Descriptions.Item label="品种">{pet.breed || '-'}</Descriptions.Item>
        <Descriptions.Item label="毛色">{pet.color || '-'}</Descriptions.Item>
        <Descriptions.Item label="体重">{pet.weight ? `${pet.weight} kg` : '-'}</Descriptions.Item>
        <Descriptions.Item label="是否绝育">{pet.is_neutered ? '是' : '否'}</Descriptions.Item>
        <Descriptions.Item label="过敏史">{pet.allergies || '无'}</Descriptions.Item>
        <Descriptions.Item label="备注">{pet.notes || '-'}</Descriptions.Item>
      </Descriptions>
    </Card>
  );

  const vaccineTab = (
    <Card style={{ borderRadius: 12 }}>
      {!pet.vaccines || pet.vaccines.length === 0 ? (
        <Empty description="暂无疫苗记录" />
      ) : (
        <List
          dataSource={pet.vaccines}
          renderItem={(v) => (
            <List.Item key={v.id}>
              <List.Item.Meta
                title={v.vaccine_name}
                description={
                  <div>
                    <div>📅 接种日期：{formatDate(v.vaccine_date)}</div>
                    {v.next_date && <div>⏰ 下次接种：{formatDate(v.next_date)}</div>}
                    {v.manufacturer && <div>🏭 生产厂家：{v.manufacturer}</div>}
                    {v.batch_no && <div>📦 批号：{v.batch_no}</div>}
                  </div>
                }
              />
              <Tag color="green">已接种</Tag>
            </List.Item>
          )}
        />
      )}
    </Card>
  );

  const recordsTab = (
    <Card style={{ borderRadius: 12 }}>
      {records.length === 0 ? (
        <Empty description="暂无就诊记录" />
      ) : (
        <Timeline
          mode="left"
          items={records.map(r => ({
            color: 'blue',
            label: formatDate(r.visit_date || r.created_at),
            children: (
              <Card size="small" style={{ cursor: 'pointer', marginBottom: 8 }} onClick={() => navigate(`/records/${r.id}`)}>
                <div style={{ fontWeight: 500, marginBottom: 4 }}>
                  🏥 {r.diagnosis || '就诊记录'}
                </div>
                <div style={{ fontSize: 12, color: '#666' }}>
                  医生：{r.doctor?.name || '-'}
                  {r.appointment?.department_name ? ` · ${r.appointment.department_name}` : ''}
                </div>
                <div style={{ fontSize: 12, color: '#1890ff', marginTop: 4 }}>查看详情 →</div>
              </Card>
            ),
          }))}
        />
      )}
    </Card>
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          返回
        </Button>
        <Button type="primary" icon={<EditOutlined />} onClick={() => navigate(`/pets/${id}/edit`)}>
          编辑信息
        </Button>
      </div>

      <Card style={{ borderRadius: 12, padding: 0 }}>
        <Tabs
          defaultActiveKey="info"
          style={{ padding: '0 16px' }}
          items={[
            { key: 'info', label: '基本信息', children: infoTab },
            { key: 'vaccine', label: '疫苗记录', children: vaccineTab },
            { key: 'records', label: '就诊历史', children: recordsTab },
          ]}
        />
      </Card>
    </div>
  );
}
