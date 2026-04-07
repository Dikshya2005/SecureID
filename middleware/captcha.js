const { logEvent } = require('../models/logModel');

function createCaptcha() {
  const chars = 'ABCEFGHJKMNPQRSTUVWXYZ23456789';
  let value = '';
  for (let i = 0; i < 6; i += 1) {
    value += chars[Math.floor(Math.random() * chars.length)];
  }
  return value;
}

function generateCaptcha(req, res, next) {
  const captcha = createCaptcha();
  req.session.captcha = captcha;
  req.session.captchaExpires = Date.now() + 2 * 60 * 1000;
  next();
}

function verifyCaptcha(req, res, next) {
  const { captcha } = req.body;
  const storedCaptcha = req.session.captcha;
  const expiry = req.session.captchaExpires;

  if (!storedCaptcha || !expiry || Date.now() > expiry) {
    logEvent('captcha-expired', req.body.username || 'unknown', 'Expired CAPTCHA');
    return res.render('login', { error: 'CAPTCHA expired. Please refresh.', values: {}, title: 'Login' });
  }
  if (captcha !== storedCaptcha) {
    logEvent('captcha-failed', req.body.username || 'unknown', 'Incorrect CAPTCHA');
    return res.render('login', { error: 'CAPTCHA did not match.', values: {}, title: 'Login' });
  }
  next();
}

module.exports = {
  createCaptcha,
  generateCaptcha,
  verifyCaptcha,
};
