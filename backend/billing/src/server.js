const app = require('./app');

const PORT = 3004;

app.listen(PORT, () => {
  console.log(`Billing service running on port ${PORT}`);
});
