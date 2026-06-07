import { useEffect, useState } from 'react';
import { Steps, Card, Button, List, Form, Select, DatePicker, Radio, message, Spin, Result, Row, Col, Descriptions } from 'antd';
import { ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../../api';
import { formatDate, formatTime } from '../../utils/format';

const { Step } = Steps;
const { Option } = Select;
const { RangePicker } = DatePicker;

export default function BookAppointment() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rescheduleId = searchParams.get('appointmentId');

  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [pets, setPets] = useState([]);

  const [form] = Form.useForm();
  const [selectedDate, setSelectedDate] = useState(dayjs());

  const [formData, setFormData] = useState({
    departmentId: null,
    doctorId: null,
    slotId: null,
    petId: null,
    date: dayjs(),
  });
  const [successData, setSuccessData] = useState(null);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const [deptRes, petsRes] = await Promise.all([
          api.get('/departments'),
          api.get('/pets'),
        ]);
        if (deptRes.success) setDepartments(deptRes.data || []);
        if (petsRes.success) setPets(petsRes.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const loadDoctors = async (deptId) => {
    try {
      const res = await api.get(`/doctors?department_id=${deptId}`);
      if (res.success) setDoctors(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSlots = async (doctorId, date) => {
    if (!doctorId || !date) return;
    try {
      const res = await api.get(`/slots/available?doctor_id=${doctorId}&date=${date.format('YYYY-MM-DD')}`);
      if (res.success) setSlots(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const next = () => {
    if (current === 0 && !formData.departmentId) { message.warning('请选择科室'); return; }
    if (current === 1 && !formData.doctorId) { message.warning('请选择医生'); return; }
    if (current === 2 && !formData.slotId) { message.warning('请选择号源'); return; }
    if (current === 3 && !formData.petId) { message.warning('请选择宠物'); return; }
    setCurrent(current + 1);
  };

  const prev = () => setCurrent(current - 1);

  const selectDepartment = (dept) => {
    setFormData({ ...formData, departmentId: dept.id, doctorId: null, slotId: null });
    loadDoctors(dept.id);
    setDoctors([]);
    setSlots([]);
  };

  const selectDoctor = (doctor) => {
    setFormData({ ...formData, doctorId: doctor.id, slotId: null });
    loadSlots(doctor.id, selectedDate);
    setSlots([]);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setFormData({ ...formData, date, slotId: null });
    loadSlots(formData.doctorId, date);
  };

  const selectSlot = (slot) => {
    setFormData({ ...formData, slotId: slot.id });
  };

  const selectPet = (e) => {
    setFormData({ ...formData, petId: e.target.value });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      let res;
      if (rescheduleId) {
        res = await api.put(`/appointments/${rescheduleId}/reschedule`, { new_slot_id: formData.slotId });
      } else {
        res = await api.post('/appointments', { pet_id: formData.petId, slot_id: formData.slotId });
      }
      if (res.success) {
        setSuccessData(res.data);
        setCurrent(5);
        message.success(rescheduleId ? '改约成功' : '预约成功');
      } else {
        message.error(res.message || '操作失败');
      }
    } catch (err) {
      message.error('操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { title: '选择科室' },
    { title: '选择医生' },
    { title: '选择号源' },
    { title: '选择宠物' },
    { title: '确认预约' },
  ];

  if (successData && current === 5) {
    const selectedDoctor = doctors.find(d => d.id === formData.doctorId);
    const selectedDept = departments.find(d => d.id === formData.departmentId);
    const selectedSlot = slots.find(s => s.id === formData.slotId);
    const selectedPet = pets.find(p => p.id === formData.petId);
    return (
      <Result
        status="success"
        title={rescheduleId ? '改约成功！' : '预约成功！'}
        subTitle="以下是您的预约信息"
        extra={[
          <Button type="primary" key="list" onClick={() => navigate('/appointments')}>查看预约</Button>,
          <Button key="home" onClick={() => navigate('/')}>返回首页</Button>,
        ]}
      >
        <Descriptions column={1} size="small">
          <Descriptions.Item label="预约号">A{String(successData.id).padStart(6, '0')}</Descriptions.Item>
          <Descriptions.Item label="科室">{selectedDept?.name}</Descriptions.Item>
          <Descriptions.Item label="医生">{selectedDoctor?.name}</Descriptions.Item>
          <Descriptions.Item label="日期">{formatDate(formData.date)}</Descriptions.Item>
          <Descriptions.Item label="时间">{formatTime(selectedSlot?.start_time)}</Descriptions.Item>
          <Descriptions.Item label="宠物">{selectedPet?.name}</Descriptions.Item>
          {successData.queue_number && <Descriptions.Item label="排队号">第 {successData.queue_number} 号</Descriptions.Item>}
        </Descriptions>
      </Result>
    );
  }

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        返回
      </Button>
      <h2 style={{ marginBottom: 24 }}>{rescheduleId ? '改约' : '预约挂号'}</h2>

      <Card style={{ borderRadius: 12, marginBottom: 24 }}>
        <Steps current={current} size="small" items={steps} />
      </Card>

      <Spin spinning={loading}>
        {current === 0 && (
          <Card title="请选择科室" style={{ borderRadius: 12 }}>
            <Row gutter={[12, 12]}>
              {departments.map(dept => (
                <Col xs={12} sm={8} md={6} key={dept.id}>
                  <Card
                    hoverable
                    onClick={() => selectDepartment(dept)}
                    style={{
                      textAlign: 'center',
                      cursor: 'pointer',
                      borderColor: formData.departmentId === dept.id ? '#1890ff' : undefined,
                      background: formData.departmentId === dept.id ? '#e6f7ff' : undefined,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{dept.name}</div>
                    {formData.departmentId === dept.id && <CheckOutlined style={{ color: '#1890ff', marginTop: 4 }} />}
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        {current === 1 && (
          <Card title="请选择医生" style={{ borderRadius: 12 }}>
            <List
              dataSource={doctors}
              locale={{ emptyText: '该科室暂无医生' }}
              renderItem={(doctor) => (
                <List.Item
                  key={doctor.id}
                  onClick={() => selectDoctor(doctor)}
                  style={{
                    cursor: 'pointer',
                    padding: 16,
                    marginBottom: 12,
                    background: formData.doctorId === doctor.id ? '#e6f7ff' : '#fafafa',
                    border: formData.doctorId === doctor.id ? '1px solid #1890ff' : '1px solid #f0f0f0',
                    borderRadius: 8,
                  }}
                >
                  <List.Item.Meta
                    avatar={<div style={{ width: 48, height: 48, borderRadius: 24, background: '#1890ff', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
                      {doctor.name?.charAt(0)}
                    </div>}
                    title={<span style={{ fontWeight: 500 }}>{doctor.name}</span>}
                    description={
                      <div>
                        <div>🏥 {doctor.department?.name}</div>
                        {doctor.title && <div>🎓 {doctor.title}</div>}
                      </div>
                    }
                  />
                  {formData.doctorId === doctor.id && <CheckOutlined style={{ color: '#1890ff', fontSize: 20 }} />}
                </List.Item>
              )}
            />
          </Card>
        )}

        {current === 2 && (
          <Card title="请选择号源" style={{ borderRadius: 12 }}>
            <div style={{ marginBottom: 16 }}>
              <DatePicker
                value={selectedDate}
                onChange={handleDateChange}
                disabledDate={(current) => current && current < dayjs().startOf('day')}
                style={{ width: 200 }}
              />
            </div>
            <Row gutter={[8, 8]}>
              {slots.length === 0 ? (
                <Col span={24} style={{ textAlign: 'center', padding: 40, color: '#999' }}>当日暂无号源</Col>
              ) : slots.map(slot => (
                <Col xs={8} sm={6} md={4} key={slot.id}>
                  <Card
                    hoverable
                    size="small"
                    onClick={() => selectSlot(slot)}
                    style={{
                      textAlign: 'center',
                      cursor: 'pointer',
                      borderColor: formData.slotId === slot.id ? '#1890ff' : undefined,
                      background: formData.slotId === slot.id ? '#e6f7ff' : undefined,
                    }}
                  >
                    <div style={{ fontWeight: 500 }}>{formatTime(slot.start_time)}</div>
                    <div style={{ fontSize: 12, color: '#999' }}>余{slot.remaining}号</div>
                  </Card>
                </Col>
              ))}
            </Row>
          </Card>
        )}

        {current === 3 && (
          <Card title="请选择就诊宠物" style={{ borderRadius: 12 }}>
            {pets.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40 }}>
                <p style={{ color: '#999', marginBottom: 16 }}>您还没有添加宠物</p>
                <Button type="primary" onClick={() => navigate('/pets/new')}>添加宠物</Button>
              </div>
            ) : (
              <Radio.Group onChange={selectPet} value={formData.petId}>
                <Space direction="vertical" style={{ width: '100%' }}>
                  {pets.map(pet => (
                    <Radio key={pet.id} value={pet.id} style={{ display: 'block', padding: 12, border: '1px solid #f0f0f0', borderRadius: 8, marginBottom: 8 }}>
                      <div style={{ marginLeft: 8 }}>
                        <div style={{ fontWeight: 500 }}>🐾 {pet.name}</div>
                        <div style={{ fontSize: 12, color: '#999' }}>
                          {pet.species === 'dog' ? '🐶 狗' : pet.species === 'cat' ? '🐱 猫' : pet.species || '其他'}
                          {pet.breed ? ` · ${pet.breed}` : ''}
                          {pet.gender ? ` · ${pet.gender === 'male' ? '公' : '母'}` : ''}
                        </div>
                      </div>
                    </Radio>
                  ))}
                </Space>
              </Radio.Group>
            )}
          </Card>
        )}

        {current === 4 && (() => {
          const selectedDept = departments.find(d => d.id === formData.departmentId);
          const selectedDoctor = doctors.find(d => d.id === formData.doctorId);
          const selectedSlot = slots.find(s => s.id === formData.slotId);
          const selectedPet = pets.find(p => p.id === formData.petId);
          return (
            <Card title="确认预约信息" style={{ borderRadius: 12 }}>
              <Descriptions column={1} size="middle">
                <Descriptions.Item label="科室">{selectedDept?.name}</Descriptions.Item>
                <Descriptions.Item label="医生">{selectedDoctor?.name}</Descriptions.Item>
                <Descriptions.Item label="日期">{formatDate(formData.date)}</Descriptions.Item>
                <Descriptions.Item label="时间">{formatTime(selectedSlot?.start_time)}</Descriptions.Item>
                <Descriptions.Item label="宠物">{selectedPet?.name}</Descriptions.Item>
              </Descriptions>
            </Card>
          );
        })()}

        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between' }}>
          <Button disabled={current === 0} icon={<ArrowLeftOutlined />} onClick={prev}>
            上一步
          </Button>
          {current < 4 ? (
            <Button type="primary" icon={<ArrowRightOutlined />} onClick={next}>
              下一步
            </Button>
          ) : (
            <Button type="primary" icon={<CheckOutlined />} onClick={handleSubmit} loading={submitting}>
              确认{rescheduleId ? '改约' : '预约'}
            </Button>
          )}
        </div>
      </Spin>
    </div>
  );
}
