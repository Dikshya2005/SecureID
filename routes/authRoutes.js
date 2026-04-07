const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const authController = require('../controllers/authController');
const { loginLimiter, registerLimiter, resetLimiter } = require('../middleware/rateLimiter');

router.get('/register', authController.showRegister);
router.post(
  '/register',
  registerLimiter,
  body('username').trim().notEmpty().withMessage('Username is required.'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
  authController.postRegister
);

router.get('/login', authController.showLogin);
router.post(
  '/login',
  loginLimiter,
  body('username').trim().notEmpty().withMessage('Username is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
  authController.postLogin
);

router.get('/verify', authController.showVerify);
router.post(
  '/verify',
  body('otp').trim().notEmpty().withMessage('OTP is required.'),
  authController.postVerify
);

router.get('/reset', authController.showResetRequest);
router.post(
  '/reset',
  resetLimiter,
  body('username').trim().notEmpty().withMessage('Username is required.'),
  authController.postResetRequest
);

router.get('/reset/verify', authController.showResetVerify);
router.post(
  '/reset/verify',
  body('otp').trim().notEmpty().withMessage('OTP is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
  authController.postResetVerify
);

router.post('/logout', authController.logout);

module.exports = router;
