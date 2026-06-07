import { useEffect, useState } from 'react';
import { Row, Col, Card, Button, Empty, Spin, Tag, Avatar } from 'antd';
import { PlusOutlined, RightOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { formatDate, getGenderText, getPetSpeciesText } from '../../utils/format';

export default function PetList() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [pets, setPets] = useState([]);

  const fetchPets = async () => {
    setLoading(true);
    try {
      const res = await api.get('/pets');
      if (res.success) setPets(res.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPets(); }, []);

  const getAvatar = (pet) => {
    if (pet.species === 'dog') return '🐶';
    if (pet.species === 'cat') return '🐱';
    return '🐾';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>我的宠物</h2>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/pets/new')}>
          添加宠物
        </Button>
      </div>

      <Spin spinning={loading}>
        {pets.length === 0 ? (
          <Empty description="暂无宠物" style={{ padding: '80px 0' }}>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/pets/new')}>
              立即添加
            </Button>
          </Empty>
        ) : (
          <Row gutter={[16, 16]}>
            {pets.map(pet => (
              <Col xs={24} sm={12} md={8} key={pet.id}>
                <Card
                  hoverable
                  onClick={() => navigate(`/pets/${pet.id}`)}
                  style={{ cursor: 'pointer', borderRadius: 12 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', marginBottom: 12 }}>
                    <Avatar size={56} style={{ fontSize: 28, background: pet.species === 'cat' ? '#f759ab' : '#1890ff' }}>
                      {getAvatar(pet)}
                    </Avatar>
                    <div style={{ marginLeft: 12 }}>
                      <div style={{ fontSize: 18, fontWeight: 'bold' }}>{pet.name}</div>
                      <div style={{ color: '#999', fontSize: 13 }}>
                        {getPetSpeciesText(pet.species)}
                        {pet.breed ? ` · ${pet.breed}` : ''}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Tag color="blue">{getGenderText(pet.gender)}</Tag>
                    {pet.birthday && <Tag color="green">{formatDate(pet.birthday)}</Tag>}
                  </div>
                  <div style={{ textAlign: 'right', marginTop: 8, color: '#1890ff' }}>
                    查看详情 <RightOutlined />
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Spin>
    </div>
  );
}
