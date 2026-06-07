const { response } = require('@pet-hospital/common');

async function auth(req, res, next) {
  const ownerId = req.header('x-owner-id');
  if (!ownerId) {
    return res.status(401).json(response.error('未授权', 401));
  }
  req.ownerId = ownerId;
  next();
}

module.exports = auth;
