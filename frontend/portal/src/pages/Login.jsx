import { useState } from 'react';
import { Form, Input, Button, Card, message, Typography } from 'antd';
import { UserOutlined, PhoneOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const { Title, Paragraph } = Typography;

export default function Login() {
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await login(values.phone);
      if (res.success) {
        message.success('登录成功');
        navigate(from, { replace: true });
      } else {
        message.error(res.message || '登录失败');
      }
    } catch (err) {
      message.error('登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: 16,
    }}>
      <Card style={{ width: '100%', maxWidth: 400, borderRadius: 12, boxShadow: '0 10px 40px rgba(0,0,0,0.15)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🐾</div>
          <Title level={3} style={{ marginBottom: 4 }}>宠物医院主人端</Title>
          <Paragraph type="secondary" style={{ margin: 0 }}>请输入手机号登录</Paragraph>
        </div>
        <Form onFinish={onFinish} layout="vertical" size="large">
          <Form.Item
            name="phone"
            label="手机号"
            rules={[
              { required: true, message: '请输入手机号' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' },
            ]}
          >
            <Input prefix={<PhoneOutlined />} placeholder="请输入手机号" maxLength={11} />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block loading={loading} icon={<UserOutlined />}>
              登录
            </Button>
          </Form.Item>
        </Form>
        <Paragraph type="secondary" style={{ textAlign: 'center', marginTop: 24, fontSize: 12, marginBottom: 0 }}>
          提示：演示版，输入任意有效手机号即可登录
        </Paragraph>
      </Card>
    </div>
  );
}
