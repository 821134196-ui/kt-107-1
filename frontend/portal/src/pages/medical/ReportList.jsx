import { useEffect, useState } from 'react';
import { List, Card, Empty, Spin, Tag, Button, message, Avatar } from 'antd';
import { DownloadOutlined, FilePdfOutlined, FileTextOutlined } from '@ant-design/icons';
import api from '../../api';
import { formatDateTime } from '../../utils/format';

const reportTypeMap = {
  lab: '化验报告',
  imaging: '影像报告',
  other: '其他报告',
};

const reportTypeColor = {
  lab: 'blue',
  imaging: 'purple',
  other: 'default',
};

export default function ReportList() {
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState([]);
  const [downloading, setDownloading] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const petsRes = await api.get('/pets');
      if (!petsRes.success) return;
      const pets = petsRes.data || [];
      const allReports = [];
      for (const pet of pets) {
        try {
          const res = await api.get(`/pets/${pet.id}/reports`);
          if (res.success) {
            (res.data || []).forEach(r => allReports.push({ ...r, pet }));
          }
        } catch (e) { /* ignore */ }
      }
      allReports.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setReports(allReports);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleDownload = async (report) => {
    message.info('演示版：下载功能暂未开放');
    return;
    setDownloading(report.id);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:3000/api/portal/reports/${report.id}/download`, {
        headers: { 'x-owner-id': token || '' },
      });
      if (!res.ok) throw new Error('下载失败');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = report.file_name || `report-${report.id}.txt`;
      a.click();
      window.URL.revokeObjectURL(url);
      message.success('下载成功');
    } catch (err) {
      message.error('下载失败');
    } finally {
      setDownloading(null);
    }
  };

  const getIcon = (type) => {
    if (type === 'imaging') return <FileTextOutlined />;
    return <FilePdfOutlined />;
  };

  const getIconColor = (type) => {
    if (type === 'lab') return '#1890ff';
    if (type === 'imaging') return '#722ed1';
    return '#52c41a';
  };

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>检查报告</h2>
      <Spin spinning={loading}>
        <Card style={{ borderRadius: 12 }}>
          {reports.length === 0 ? (
            <Empty description="暂无检查报告" style={{ padding: '60px 0' }} />
          ) : (
            <List
              dataSource={reports}
              renderItem={(item) => (
                <List.Item
                  key={item.id}
                  style={{ padding: 16, marginBottom: 12, background: '#fafafa', borderRadius: 8 }}
                  actions={[
                    <Button
                      key="download"
                      type="primary"
                      icon={<DownloadOutlined />}
                      loading={downloading === item.id}
                      onClick={() => handleDownload(item)}
                    >
                      下载
                    </Button>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar icon={getIcon(item.report_type)} style={{ background: getIconColor(item.report_type) }} />
                    }
                    title={
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontWeight: 500 }}>{item.file_name || item.title || '检查报告'}</span>
                        <Tag color={reportTypeColor[item.report_type] || 'default'}>
                          {reportTypeMap[item.report_type] || item.report_type || '报告'}
                        </Tag>
                      </div>
                    }
                    description={
                      <div>
                        <div>🐾 {item.pet?.name || '宠物'}</div>
                        <div>🕐 {formatDateTime(item.created_at)}</div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      </Spin>
    </div>
  );
}
