const app = require('./app');

const PORT = 3005;

app.listen(PORT, () => {
  console.log(`Portal service listening on port ${PORT}`);
});
