import { Layout, Menu, Avatar, Dropdown, Space } from 'antd'
import {
  DashboardOutlined,
  CalendarOutlined,
  SoundOutlined,
  FileTextOutlined,
  DollarOutlined,
  TeamOutlined,
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'

const { Header, Sider, Content } = Layout

const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '仪表盘',
  },
  {
    key: '/appointment',
    icon: <CalendarOutlined />,
    label: '预约管理',
    children: [
      { key: '/appointment', label: '预约列表' },
      { key: '/appointment/schedule', label: '排班管理' },
    ],
  },
  {
    key: '/calling',
    icon: <SoundOutlined />,
    label: '候诊叫号',
    children: [
      { key: '/calling/checkin', label: '前台签到' },
      { key: '/calling/queue', label: '大屏叫号' },
      { key: '/calling/doctor', label: '医生叫号' },
    ],
  },
  {
    key: '/medical',
    icon: <FileTextOutlined />,
    label: '电子病历',
  },
  {
    key: '/billing',
    icon: <DollarOutlined />,
    label: '收费结算',
    children: [
      { key: '/billing/price', label: '价目管理' },
      { key: '/billing', label: '账单列表' },
    ],
  },
  {
    key: '/owners',
    icon: <TeamOutlined />,
    label: '档案管理',
    children: [
      { key: '/owners', label: '主人列表' },
      { key: '/owners/department', label: '科室与医生' },
    ],
  },
]

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()

  const getSelectedKey = () => {
    const path = location.pathname
    if (path.startsWith('/appointment/schedule')) return '/appointment/schedule'
    if (path.startsWith('/appointment')) return '/appointment'
    if (path.startsWith('/calling/checkin')) return '/calling/checkin'
    if (path.startsWith('/calling/queue')) return '/calling/queue'
    if (path.startsWith('/calling/doctor')) return '/calling/doctor'
    if (path.startsWith('/medical')) return '/medical'
    if (path.startsWith('/billing/price')) return '/billing/price'
    if (path.startsWith('/billing')) return '/billing'
    if (path.startsWith('/owners/department')) return '/owners/department'
    if (path.startsWith('/owners')) return '/owners'
    return '/dashboard'
  }

  const getOpenKey = () => {
    const path = location.pathname
    if (path.startsWith('/appointment')) return ['/appointment']
    if (path.startsWith('/calling')) return ['/calling']
    if (path.startsWith('/billing')) return ['/billing']
    if (path.startsWith('/owners')) return ['/owners']
    return []
  }

  const userMenu = {
    items: [
      { key: 'profile', icon: <UserOutlined />, label: '个人中心' },
      { key: 'settings', icon: <SettingOutlined />, label: '系统设置' },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录' },
    ],
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="dark">
        <div
          style={{
            height: 64,
            margin: 16,
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: 18,
            fontWeight: 'bold',
          }}
        >
          宠物医院管理系统
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          defaultOpenKeys={getOpenKey()}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            boxShadow: '0 1px 4px rgba(0, 21, 41, 0.08)',
          }}
        >
          <Dropdown menu={userMenu}>
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} />
              <span>管理员</span>
            </Space>
          </Dropdown>
        </Header>
        <Content
          style={{
            margin: '24px',
            padding: 24,
            background: '#fff',
            borderRadius: 8,
            minHeight: 280,
          }}
        >
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}

export default AppLayout
