const http = require('http');
const { app, SERVICES } = require('./app');

const PORT = 3000;

app.get('/health', (req, res) => {
  const services = {};
  Object.entries(SERVICES).forEach(([name, config]) => {
    services[name] = {
      target: config.target,
      routes: config.routes,
    };
  });
  res.json({
    status: 'ok',
    services,
  });
});

const server = http.createServer(app);

server.listen(PORT, () => {
  console.log('========================================');
  console.log('  宠物医院系统 API 网关已启动');
  console.log('========================================');
  console.log('');
  console.log(`  网关服务:   http://localhost:${PORT}`);
  console.log('');
  console.log('  后端服务地址:');
  console.log(`    - 预约服务:   ${SERVICES.appointment.target}`);
  console.log(`    - 叫号服务:   ${SERVICES.calling.target}`);
  console.log(`    - 病历服务:   ${SERVICES.record.target}`);
  console.log(`    - 收费服务:   ${SERVICES.billing.target}`);
  console.log(`    - 门户服务:   ${SERVICES.portal.target}`);
  console.log('');
  console.log('  健康检查:');
  console.log(`    - GET http://localhost:${PORT}/health`);
  console.log('');
  console.log('========================================');
});
