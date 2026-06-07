const app = require('./app');

const PORT = process.env.PORT || 3002;

app.listen(PORT, () => {
  console.log(`候诊叫号服务已启动，端口: ${PORT}`);
});
