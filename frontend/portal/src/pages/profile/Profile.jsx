import { useEffect, useState } from 'react';
import { Form, Input, Button, Card, Row, Col, message, Spin, Avatar, Divider } from 'antd';
import { SaveOutlined, UserOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';

export default function Profile() {
  const navigate = useNavigate();
  const { owner, logout, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (owner) {
      form.setFieldsValue(owner);
    }
  }, [owner]);

  const onFinish = async (values) => {
    setSubmitting(true);
    try {
      const res = await api.put('/profile', values);
      if (res.success) {
        message.success('保存成功');
        await refreshProfile();
      } else {
        message.error(res.message || '保存失败');
      }
    } catch (err) {
      message.error('保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div>
      <h2 style={{ marginBottom: 24 }}>个人中心</h2>

      <Card style={{ borderRadius: 12, marginBottom: 16, textAlign: 'center' }}>
        <Avatar size={72} icon={<UserOutlined />} style={{ marginBottom: 12 }} />
        <div style={{ fontSize: 18, fontWeight: 'bold' }}>{owner?.name || '主人'}</div>
        <div style={{ color: '#999' }}>📱 {owner?.phone || '-'}</div>
      </Card>

      <Spin spinning={loading}>
        <Card title="基本信息" style={{ borderRadius: 12, maxWidth: 720 }}>
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
          >
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
                  <Input placeholder="请输入姓名" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="phone" label="手机号">
                  <Input disabled placeholder="手机号" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="email" label="邮箱">
                  <Input placeholder="请输入邮箱" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="address" label="地址">
                  <Input placeholder="请输入地址" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item style={{ marginTop: 16, marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={submitting} icon={<SaveOutlined />} size="large">
                保存修改
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </Spin>

      <Divider />

      <Card style={{ borderRadius: 12, maxWidth: 720 }}>
        <Button danger icon={<LogoutOutlined />} onClick={handleLogout} block size="large">
          退出登录
        </Button>
      </Card>
    </div>
  );
}
