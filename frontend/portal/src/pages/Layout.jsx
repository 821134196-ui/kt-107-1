import { Layout, Menu, Button, Dropdown, Avatar } from 'antd';
import {
  HomeOutlined,
  CalendarOutlined,
  HeartOutlined,
  FileTextOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

const { Header, Content, Sider } = Layout;

const menuItems = [
  { key: '/', icon: <HomeOutlined />, label: '首页' },
  { key: '/book', icon: <CalendarOutlined />, label: '预约挂号' },
  { key: '/appointments', icon: <CalendarOutlined />, label: '我的预约' },
  { key: '/pets', icon: <HeartOutlined />, label: '我的宠物' },
  { key: '/records', icon: <FileTextOutlined />, label: '就诊记录' },
  { key: '/reports', icon: <FileTextOutlined />, label: '检查报告' },
  { key: '/profile', icon: <UserOutlined />, label: '个人中心' },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { owner, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [selectedKey, setSelectedKey] = useState('/');

  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith('/appointments/')) setSelectedKey('/appointments');
    else if (path.startsWith('/pets/') && !path.startsWith('/pets/new')) setSelectedKey('/pets');
    else if (path.startsWith('/records/')) setSelectedKey('/records');
    else setSelectedKey(path);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const userMenu = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: '个人中心', onClick: () => navigate('/profile') },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout },
    ],
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        breakpoint="md"
        collapsedWidth="0"
        style={{ background: '#001529' }}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: collapsed ? 20 : 18, fontWeight: 'bold' }}>
          {collapsed ? '🐾' : '🐾 宠物医院'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 16px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,21,41,.08)' }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
            style={{ fontSize: 16 }}
          />
          <Dropdown menu={userMenu} placement="bottomRight">
            <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: 8 }}>
              <Avatar icon={<UserOutlined />} />
              <span style={{ display: 'inline' }}>{owner?.name || '用户'}</span>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: '#fff', borderRadius: 8, minHeight: 'calc(100vh - 112px)' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
