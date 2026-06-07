const app = require('./app');

const PORT = 3001;

app.listen(PORT, () => {
  console.log(`预约微服务启动成功，端口: ${PORT}`);
});
