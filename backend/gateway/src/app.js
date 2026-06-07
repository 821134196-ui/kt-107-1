const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');
const { response } = require('@pet-hospital/common');

const app = express();

app.use(cors({
  origin: true,
  credentials: true,
}));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

const SERVICES = {
  appointment: {
    target: 'http://localhost:3001',
    routes: [
      '/api/appointments',
      '/api/departments',
      '/api/doctors',
      '/api/schedules',
      '/api/slots',
      '/api/owners',
      '/api/pets',
    ],
  },
  calling: {
    target: 'http://localhost:3002',
    routes: [
      '/api/checkins',
      '/api/queue',
    ],
  },
  record: {
    target: 'http://localhost:3003',
    routes: [
      '/api/records',
      '/api/prescriptions',
      '/api/lab-orders',
      '/api/follow-ups',
      '/api/reports',
    ],
  },
  billing: {
    target: 'http://localhost:3004',
    routes: [
      '/api/price-items',
      '/api/bills',
      '/api/payments',
      '/api/receipts',
    ],
  },
  portal: {
    target: 'http://localhost:3005',
    routes: [
      '/api/portal',
    ],
  },
};

function createServiceProxy(serviceName, serviceConfig) {
  return createProxyMiddleware({
    target: serviceConfig.target,
    changeOrigin: true,
    pathRewrite: (path) => path,
    on: {
      error: (err, req, res) => {
        console.error(`[Proxy Error] ${serviceName}: ${err.message}`);
        if (!res.headersSent) {
          res.status(503).json(response.error(
            `${serviceName} 服务暂时不可用，请稍后重试`,
            503,
            { service: serviceName, target: serviceConfig.target }
          ));
        }
      },
      proxyReq: (proxyReq, req, res) => {
        proxyReq.setHeader('X-Forwarded-For', req.ip);
        proxyReq.setHeader('X-Forwarded-Proto', req.protocol);
        proxyReq.setHeader('X-Forwarded-Host', req.get('host'));
      },
    },
  });
}

Object.entries(SERVICES).forEach(([serviceName, serviceConfig]) => {
  const proxy = createServiceProxy(serviceName, serviceConfig);
  serviceConfig.routes.forEach((route) => {
    app.use(`${route}/**`, proxy);
  });
});

app.use((err, req, res, next) => {
  console.error(`[Unhandled Error] ${err.message}`);
  if (!res.headersSent) {
    res.status(500).json(response.error('网关内部错误', 500));
  }
});

module.exports = { app, SERVICES };
