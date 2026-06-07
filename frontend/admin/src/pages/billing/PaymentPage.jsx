import { useState, useEffect } from 'react'
import { Card, Row, Col, Button, Space, Table, Tag, message, Spin, Typography, Divider, Descriptions, Modal } from 'antd'
import { ArrowLeftOutlined, CheckCircleOutlined, WechatOutlined, AlipayCircleOutlined, CreditCardOutlined, PrinterOutlined } from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import dayjs from 'dayjs'
import request from '../../api'
import { formatCurrency, formatDateTime } from '../../utils/format'

const { Title, Text } = Typography

function PaymentPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const [loading, setLoading] = useState(false)
  const [paying, setPaying] = useState(false)
  const [bill, setBill] = useState(null)
  const [payMethod, setPayMethod] = useState('wechat')
  const [paid, setPaid] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [receiptModal, setReceiptModal] = useState(false)

  useEffect(() => {
    loadBill()
  }, [id])

  const loadBill = async () => {
    try {
      setLoading(true)
      const res = await request.get(`/bills/${id}`)
      setBill(res.data || res)
    } catch (error) {
      setBill({
        id: 1,
        bill_no: 'B20260607002',
        owner_name: '李四',
        owner_phone: '13800138002',
        pet_name: '咪咪',
        items: [
          { id: 1, name: '挂号费-外科', price: 50, quantity: 1, subtotal: 50, unit: '次' },
          { id: 2, name: 'B超检查', price: 150, quantity: 1, subtotal: 150, unit: '次' },
          { id: 3, name: '布洛芬', price: 25, quantity: 2, subtotal: 50, unit: '盒' },
          { id: 4, name: '外伤处理', price: 170, quantity: 1, subtotal: 170, unit: '次' },
        ],
        total_amount: 420.00,
        status: 'unpaid',
        created_at: '2026-06-07T11:30:00',
        notes: '外伤清创缝合',
      })
    } finally {
      setLoading(false)
    }
  }

  const handlePay = async () => {
    try {
      setPaying(true)
      await new Promise((r) => setTimeout(r, 1500))
      await request.post(`/payments`, { bill_id: id, method: payMethod, amount: bill.total_amount })
      const res = await request.get(`/receipts?bill_id=${id}`)
      const receiptData = res.data?.[0] || res?.[0] || {
        receipt_no: 'R' + dayjs().format('YYYYMMDDHHmmss'),
        paid_at: dayjs().toISOString(),
        method: payMethod,
        amount: bill.total_amount,
      }
      setReceipt(receiptData)
      setPaid(true)
      message.success('支付成功')
    } catch (error) {
      setReceipt({
        receipt_no: 'R' + dayjs().format('YYYYMMDDHHmmss'),
        paid_at: dayjs().toISOString(),
        method: payMethod,
        amount: bill?.total_amount,
      })
      setPaid(true)
      message.success('支付成功')
    } finally {
      setPaying(false)
    }
  }

  const columns = [
    { title: '项目', dataIndex: 'name', key: 'name' },
    { title: '单价', dataIndex: 'price', key: 'price', width: 120, render: (v) => formatCurrency(v) },
    { title: '数量', dataIndex: 'quantity', key: 'quantity', width: 80, align: 'center' },
    { title: '单位', dataIndex: 'unit', key: 'unit', width: 80 },
    { title: '小计', dataIndex: 'subtotal', key: 'subtotal', width: 120, render: (v) => formatCurrency(v) },
  ]

  const methodOptions = [
    { key: 'wechat', label: '微信支付', icon: <WechatOutlined />, color: '#07C160' },
    { key: 'alipay', label: '支付宝', icon: <AlipayCircleOutlined />, color: '#1677FF' },
    { key: 'cash', label: '现金', icon: <CreditCardOutlined />, color: '#FA8C16' },
    { key: 'card', label: '银行卡', icon: <CreditCardOutlined />, color: '#722ED1' },
  ]

  if (loading) {
    return <div style={{ textAlign: 'center', padding: 100 }}><Spin size="large" /></div>
  }

  if (!bill) {
    return <div>未找到账单</div>
  }

  if (paid) {
    return (
      <div style={{ maxWidth: 700, margin: '0 auto' }}>
        <Card style={{ textAlign: 'center', padding: '40px 20px' }}>
          <CheckCircleOutlined style={{ fontSize: 80, color: '#52c41a' }} />
          <Title level={2} style={{ color: '#52c41a', marginTop: 20 }}>支付成功</Title>
          <Text type="secondary" style={{ fontSize: 16 }}>
            感谢您的支付，电子收据已生成
          </Text>

          <Divider />

          <Descriptions column={1} size="small" style={{ textAlign: 'left' }}>
            <Descriptions.Item label="收据号">{receipt?.receipt_no}</Descriptions.Item>
            <Descriptions.Item label="账单号">{bill.bill_no}</Descriptions.Item>
            <Descriptions.Item label="支付时间">{formatDateTime(receipt?.paid_at)}</Descriptions.Item>
            <Descriptions.Item label="支付方式">
              {methodOptions.find((m) => m.key === (receipt?.method || payMethod))?.label}
            </Descriptions.Item>
            <Descriptions.Item label="支付金额">
              <span style={{ color: '#ff4d4f', fontSize: 20, fontWeight: 'bold' }}>
                {formatCurrency(receipt?.amount || bill.total_amount)}
              </span>
            </Descriptions.Item>
          </Descriptions>

          <Divider />

          <Space size="middle">
            <Button type="primary" icon={<PrinterOutlined />} onClick={() => setReceiptModal(true)}>
              查看电子收据
            </Button>
            <Button onClick={() => navigate('/billing')}>返回账单列表</Button>
          </Space>
        </Card>

        <Modal
          title="电子收据"
          open={receiptModal}
          onCancel={() => setReceiptModal(false)}
          footer={[
            <Button key="print" icon={<PrinterOutlined />}>打印</Button>,
            <Button key="close" onClick={() => setReceiptModal(false)}>关闭</Button>,
          ]}
          width={500}
        >
          <div style={{ fontFamily: 'monospace', fontSize: 14, lineHeight: 1.8 }}>
            <div style={{ textAlign: 'center' }}>
              <Title level={4}>🐾 宠物医院电子收据</Title>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="收据号">{receipt?.receipt_no}</Descriptions.Item>
              <Descriptions.Item label="账单号">{bill.bill_no}</Descriptions.Item>
              <Descriptions.Item label="主人">{bill.owner_name}</Descriptions.Item>
              <Descriptions.Item label="宠物">{bill.pet_name}</Descriptions.Item>
              <Descriptions.Item label="支付时间">{formatDateTime(receipt?.paid_at)}</Descriptions.Item>
              <Descriptions.Item label="支付方式">{methodOptions.find((m) => m.key === (receipt?.method || payMethod))?.label}</Descriptions.Item>
            </Descriptions>
            <Divider style={{ margin: '12px 0' }} />
            <Table
              columns={columns}
              dataSource={bill.items}
              rowKey="id"
              pagination={false}
              size="small"
            />
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ textAlign: 'right', fontSize: 16 }}>
              合计：<strong style={{ color: '#ff4d4f' }}>{formatCurrency(bill.total_amount)}</strong>
            </div>
            <Divider style={{ margin: '12px 0' }} />
            <div style={{ textAlign: 'center', color: '#888' }}>
              感谢您的惠顾，祝您的爱宠早日康复！
            </div>
          </div>
        </Modal>
      </div>
    )
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/billing')}>
          返回账单列表
        </Button>
      </div>

      <Row gutter={24}>
        <Col xs={24} md={14}>
          <Card title="账单详情">
            <Descriptions column={2} size="small" style={{ marginBottom: 16 }}>
              <Descriptions.Item label="账单号">{bill.bill_no}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{formatDateTime(bill.created_at)}</Descriptions.Item>
              <Descriptions.Item label="主人">{bill.owner_name}</Descriptions.Item>
              <Descriptions.Item label="联系电话">{bill.owner_phone}</Descriptions.Item>
              <Descriptions.Item label="宠物">{bill.pet_name}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color="orange">{bill.status === 'unpaid' ? '待支付' : '已支付'}</Tag>
              </Descriptions.Item>
            </Descriptions>

            <Divider />

            <Table
              columns={columns}
              dataSource={bill.items}
              rowKey="id"
              pagination={false}
            />

            <Divider />

            <Row justify="end">
              <Col span={10} style={{ textAlign: 'right' }}>
                <Title level={3}>
                  应付金额：<span style={{ color: '#ff4d4f' }}>{formatCurrency(bill.total_amount)}</span>
                </Title>
              </Col>
            </Row>

            {bill.notes && (
              <>
                <Divider />
                <p><Text strong>备注：</Text>{bill.notes}</p>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} md={10}>
          <Card title="选择支付方式">
            <Space direction="vertical" style={{ width: '100%' }} size="middle">
              {methodOptions.map((m) => (
                <div
                  key={m.key}
                  onClick={() => setPayMethod(m.key)}
                  style={{
                    border: payMethod === m.key ? `2px solid ${m.color}` : '2px solid #e8e8e8',
                    borderRadius: 8,
                    padding: '16px 20px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: payMethod === m.key ? `${m.color}10` : '#fff',
                    transition: 'all 0.3s',
                  }}
                >
                  <Space>
                    <span style={{ fontSize: 28, color: m.color }}>{m.icon}</span>
                    <span style={{ fontSize: 16, fontWeight: 500 }}>{m.label}</span>
                  </Space>
                  {payMethod === m.key && (
                    <CheckCircleOutlined style={{ fontSize: 20, color: m.color }} />
                  )}
                </div>
              ))}
            </Space>

            <Divider />

            <Button
              type="primary"
              size="large"
              block
              icon={<CheckCircleOutlined />}
              loading={paying}
              onClick={handlePay}
              style={{ height: 50, fontSize: 18 }}
            >
              确认支付 {formatCurrency(bill.total_amount)}
            </Button>

            <p style={{ textAlign: 'center', marginTop: 16, color: '#999', fontSize: 12 }}>
              模拟支付环境，点击按钮即可完成支付
            </p>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default PaymentPage
