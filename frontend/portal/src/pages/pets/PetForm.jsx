import { useEffect, useState } from 'react';
import { Form, Input, Select, DatePicker, InputNumber, Radio, Button, Card, Row, Col, message, Spin } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import api from '../../api';

const { Option } = Select;
const { TextArea } = Input;

export default function PetForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id && id !== 'new';
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    if (isEdit) {
      const fetchPet = async () => {
        setLoading(true);
        try {
          const res = await api.get(`/pets/${id}`);
          if (res.success) {
            const data = res.data;
            form.setFieldsValue({
              ...data,
              birthday: data.birthday ? dayjs(data.birthday) : undefined,
              is_neutered: data.is_neutered ? 1 : 0,
            });
          }
        } catch (err) {
          console.error(err);
          message.error('获取宠物信息失败');
        } finally {
          setLoading(false);
        }
      };
      fetchPet();
    }
  }, [id]);

  const onFinish = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        ...values,
        birthday: values.birthday ? values.birthday.format('YYYY-MM-DD') : null,
        is_neutered: values.is_neutered === 1 ? 1 : 0,
      };
      let res;
      if (isEdit) {
        res = await api.put(`/pets/${id}`, payload);
      } else {
        res = await api.post('/pets', payload);
      }
      if (res.success) {
        message.success(isEdit ? '更新成功' : '添加成功');
        navigate(isEdit ? `/pets/${id}` : '/pets');
      } else {
        message.error(res.message || '操作失败');
      }
    } catch (err) {
      message.error('操作失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        返回
      </Button>
      <h2 style={{ marginBottom: 24 }}>{isEdit ? '编辑宠物' : '添加宠物'}</h2>

      <Spin spinning={loading}>
        <Card style={{ borderRadius: 12, maxWidth: 720 }}>
          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            initialValues={{ species: 'dog', gender: 'male', is_neutered: 0 }}
          >
            <Row gutter={16}>
              <Col xs={24} sm={12}>
                <Form.Item name="name" label="宠物名字" rules={[{ required: true, message: '请输入宠物名字' }]}>
                  <Input placeholder="请输入宠物名字" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="species" label="物种" rules={[{ required: true, message: '请选择物种' }]}>
                  <Select>
                    <Option value="dog">🐶 狗</Option>
                    <Option value="cat">🐱 猫</Option>
                    <Option value="other">🐾 其他</Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="breed" label="品种">
                  <Input placeholder="例如：金毛、英短" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="gender" label="性别">
                  <Radio.Group>
                    <Radio value="male">公</Radio>
                    <Radio value="female">母</Radio>
                    <Radio value="unknown">未知</Radio>
                  </Radio.Group>
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="birthday" label="生日">
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="weight" label="体重 (kg)">
                  <InputNumber min={0} step={0.1} style={{ width: '100%' }} placeholder="请输入体重" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="color" label="毛色">
                  <Input placeholder="例如：黄色、黑白" />
                </Form.Item>
              </Col>
              <Col xs={24} sm={12}>
                <Form.Item name="is_neutered" label="是否绝育">
                  <Radio.Group>
                    <Radio value={1}>是</Radio>
                    <Radio value={0}>否</Radio>
                  </Radio.Group>
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="allergies" label="过敏史">
                  <TextArea rows={2} placeholder="请描述过敏史，没有请填无" />
                </Form.Item>
              </Col>
              <Col xs={24}>
                <Form.Item name="notes" label="备注">
                  <TextArea rows={3} placeholder="其他需要说明的信息" />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item style={{ marginTop: 16, marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={submitting} icon={<SaveOutlined />} size="large">
                {isEdit ? '保存修改' : '添加宠物'}
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </Spin>
    </div>
  );
}
