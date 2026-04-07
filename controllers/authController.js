const bcrypt = require('bcrypt');
const nodemailer = require('nodemailer');
const { validationResult } = require('express-validator');
const { findUserByUsername, findUserByEmail, createUser, updateLastLogin, incrementFailedAttempts, updatePassword } = require('../models/userModel');
const { logEvent } = require('../models/logModel');
const { saveOtp, findValidOtp, deleteOtp } = require('../models/otpModel');
const { saveResetOtp, findValidResetOtp, deleteResetOtp } = require('../models/resetModel');

const COMMON_PASSWORDS = [
  '123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234', '111111', '1234567', 'dragon',
  'baseball', 'abc123', 'football', 'monkey', 'letmein', '696969', 'shadow', 'master', '666666', 'qwertyuiop',
  '123321', 'mustang', '1234567890', 'michael', '654321', 'superman', '1qaz2wsx', '7777777', 'fuckyou', '121212',
  '000000', 'qazwsx', '123qwe', 'killer', 'trustno1', 'jordan', 'jennifer', 'zxcvbnm', 'asdfgh', 'hunter',
  'buster', 'soccer', 'harley', 'batman', 'andrew', 'tigger', 'sunshine', 'iloveyou', 'fuckme', '2000',
  'charlie', 'robert', 'thomas', 'hockey', 'ranger', 'daniel', 'starwars', 'klaster', '112233', 'george',
  'asshole', 'computer', 'michelle', 'jessica', 'pepper', '1111', 'zxcvbn', '555555', '11111111', '131313',
  'freedom', '777777', 'pass', 'maggie', '159753', 'aaaaaa', 'ginger', 'princess', 'joshua', 'cheese',
  'amanda', 'summer', 'love', 'ashley', '6969', 'nicole', 'chelsea', 'biteme', 'matthew', 'access',
  'yankees', '987654321', 'dallas', 'austin', 'thunder', 'taylor', 'matrix', 'mobile', 'mommy', 'monitor',
  'mother', 'tiffany', 'orange', 'merlin', 'vicodin', 'pokemon', 'peanut', 'charlie', 'cookie', 'snoopy',
  'ranger', 'morgan', 'matrix', 'mickey', 'lovely', 'letmein1', 'hannah', 'arthur', 'america', 'soccer1',
  'maverick', 'monkey1', 'bubbles', 'shadow1', 'iloveyou1', 'sunshine1', 'thomas1', 'tigger1', 'welcome', 'welcome1',
];

function isCommonPassword(password) {
  return COMMON_PASSWORDS.includes(password.toLowerCase());
}

function passwordPolicy(password) {
  const minLength = 8;
  const strongLength = 12;
  const checks = {
    length: password.length >= minLength,
    strongLength: password.length >= strongLength,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    numeric: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    common: !isCommonPassword(password),
    repeated: !/(.)\1{2,}/.test(password),
    sequential: !/(?:012|123|234|345|456|567|678|789|abc|bcd|cde|def|efg|fgh|ghi)/i.test(password),
  };
  const score = Object.values(checks).reduce((count, valid) => count + (valid ? 1 : 0), 0);
  return { checks, score };
}

function generateMathCaptcha(req) {
  const operators = ['+', '-', '*'];
  const a = Math.floor(Math.random() * 10) + 2;
  const b = Math.floor(Math.random() * 10) + 2;
  const operator = operators[Math.floor(Math.random() * operators.length)];
  const question = `${a} ${operator} ${b} = ?`;
  let answer;

  switch (operator) {
    case '+':
      answer = a + b;
      break;
    case '-':
      answer = a - b;
      break;
    default:
      answer = a * b;
  }

  req.session.captchaQuestion = question;
  req.session.captchaAnswer = answer.toString();
  req.session.captchaExpires = Date.now() + 2 * 60 * 1000;
}

function validateCaptcha(req, userInput, username = 'unknown') {
  const storedAnswer = req.session.captchaAnswer;
  const expiry = req.session.captchaExpires;

  if (!storedAnswer || !expiry || Date.now() > expiry) {
    generateMathCaptcha(req);
    logEvent('captcha-expired', username, 'Math CAPTCHA expired');
    return { valid: false, message: 'CAPTCHA expired. Refresh and try again.' };
  }

  if (String(userInput).trim() !== storedAnswer) {
    logEvent('captcha-failed', username, 'Incorrect CAPTCHA answer');
    return { valid: false, message: 'Incorrect CAPTCHA answer. Try again.' };
  }

  return { valid: true };
}

async function showRegister(req, res) {
  generateMathCaptcha(req);
  return res.render('register', { title: 'Register', error: null, values: {}, captchaQuestion: req.session.captchaQuestion });
}

async function postRegister(req, res) {
  const errors = validationResult(req);
  const { username, email, password, captcha } = req.body;

  if (!errors.isEmpty()) {
    generateMathCaptcha(req);
    return res.render('register', { title: 'Register', error: errors.array()[0].msg, values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }

  const captchaResult = validateCaptcha(req, captcha, username);
  if (!captchaResult.valid) {
    return res.render('register', { title: 'Register', error: captchaResult.message, values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }

  const policy = passwordPolicy(password);
  if (!policy.checks.length || !policy.checks.upper || !policy.checks.lower || !policy.checks.numeric || !policy.checks.special || !policy.checks.common) {
    generateMathCaptcha(req);
    return res.render('register', { title: 'Register', error: 'Password does not meet the security requirements.', values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }
  if (username.match(/^(admin|root|test)$/i)) {
    generateMathCaptcha(req);
    return res.render('register', { title: 'Register', error: 'This username is not permitted.', values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }

  const existing = await findUserByUsername(username);
  if (existing) {
    generateMathCaptcha(req);
    return res.render('register', { title: 'Register', error: 'Username is already taken.', values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }

  const existingEmail = await findUserByEmail(email);
  if (existingEmail) {
    generateMathCaptcha(req);
    return res.render('register', { title: 'Register', error: 'Email is already registered.', values: { username, email }, captchaQuestion: req.session.captchaQuestion });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await createUser(username, email, passwordHash);
  await logEvent('user-registered', username, 'New user registration completed');

  generateMathCaptcha(req);
  return res.render('login', { title: 'Login', error: null, success: 'Registration successful! Please sign in.', values: { username }, captchaQuestion: req.session.captchaQuestion });
}

async function showVerifyRegistration(req, res) {
  if (!req.session.pendingRegistration) {
    return res.redirect('/register');
  }
  return res.render('verifyRegistration', { title: 'Verify Registration', error: null, values: {} });
}

async function postVerifyRegistration(req, res) {
  const { otp } = req.body;
  const pending = req.session.pendingRegistration;
  if (!pending) {
    return res.redirect('/register');
  }

  const validOtp = await findValidOtp(pending.username, otp);
  if (!validOtp) {
    await logEvent('registration-otp-failed', pending.username, 'Invalid or expired registration OTP');
    return res.render('verifyRegistration', { title: 'Verify Registration', error: 'Incorrect or expired OTP.', values: {} });
  }
  if (validOtp.attempts >= 3) {
    await deleteOtp(pending.username);
    await logEvent('registration-otp-failed', pending.username, 'Registration OTP attempt limit exceeded');
    return res.render('verifyRegistration', { title: 'Verify Registration', error: 'OTP attempt limit exceeded. Please register again.', values: {} });
  }

  await deleteOtp(pending.username);
  await logEvent('registration-verified', pending.username, 'Registration OTP successfully verified');
  await updateLastLogin(pending.username);

  req.session.user = { username: pending.username, role: 'user' };
  req.session.isVerified = true;
  req.session.pendingRegistration = null;

  return res.redirect('/user/dashboard');
}

async function showLogin(req, res) {
  generateMathCaptcha(req);
  return res.render('login', { title: 'Login', error: null, values: {}, captchaQuestion: req.session.captchaQuestion });
}

async function postLogin(req, res) {
  const { username, password, captcha } = req.body;
  const user = await findUserByUsername(username);

  if (!user) {
    await logEvent('login-failed', username, 'Unknown username');
    generateMathCaptcha(req);
    return res.render('login', { title: 'Login', error: 'Invalid credentials.', values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  if (user.lock_until && new Date(user.lock_until) > new Date()) {
    await logEvent('account-locked', username, 'Attempted login while account locked');
    generateMathCaptcha(req);
    return res.render('login', { title: 'Login', error: 'Account is temporarily locked. Try again later.', values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  const captchaResult = validateCaptcha(req, captcha, username);
  if (!captchaResult.valid) {
    generateMathCaptcha(req);
    return res.render('login', { title: 'Login', error: captchaResult.message, values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    const failedAttempts = (user?.failed_attempts || 0) + 1;
    const lockUntil = failedAttempts >= 5 ? new Date(Date.now() + 20 * 60 * 1000).toISOString() : null;
    await incrementFailedAttempts(username, failedAttempts, lockUntil);
    await logEvent('login-failed', username, 'Invalid password');
    generateMathCaptcha(req);
    return res.render('login', { title: 'Login', error: 'Invalid credentials.', values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  req.session.pendingUser = { username: user.username, role: user.role };

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + ((process.env.OTP_EXPIRE_SECONDS || 120) * 1000)).toISOString();
  await saveOtp(user.username, otp, expiresAt);

  const transport = nodemailer.createTransport({ jsonTransport: true });
  await transport.sendMail({
    from: 'no-reply@secureapp.local',
    to: user.email || `${user.username}@example.com`,
    subject: 'Login OTP',
    text: `Your login OTP is ${otp}. It expires in ${process.env.OTP_EXPIRE_SECONDS || 120} seconds.`,
  });

  await logEvent('otp-generated', user.username, 'Login OTP generated');
  return res.redirect('/verify');
}

async function showResetRequest(req, res) {
  generateMathCaptcha(req);
  return res.render('resetRequest', { title: 'Password Reset', error: null, values: {}, captchaQuestion: req.session.captchaQuestion });
}

async function postResetRequest(req, res) {
  const errors = validationResult(req);
  const { username, captcha } = req.body;

  if (!errors.isEmpty()) {
    generateMathCaptcha(req);
    return res.render('resetRequest', { title: 'Password Reset', error: errors.array()[0].msg, values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  const captchaResult = validateCaptcha(req, captcha, username);
  if (!captchaResult.valid) {
    generateMathCaptcha(req);
    return res.render('resetRequest', { title: 'Password Reset', error: captchaResult.message, values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  const user = await findUserByUsername(username);
  if (!user) {
    generateMathCaptcha(req);
    await logEvent('reset-request-failed', username, 'Unknown username for password reset');
    return res.render('resetRequest', { title: 'Password Reset', error: 'If this account exists, an OTP has been sent.', values: { username }, captchaQuestion: req.session.captchaQuestion });
  }

  req.session.resetUser = username;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = new Date(Date.now() + ((process.env.OTP_EXPIRE_SECONDS || 120) * 1000)).toISOString();
  await saveResetOtp(username, otp, expiresAt);

  const transport = nodemailer.createTransport({ jsonTransport: true });
  await transport.sendMail({
    from: 'no-reply@secureapp.local',
    to: user.email || `${username}@example.com`,
    subject: 'Password Reset OTP',
    text: `Your password reset OTP is ${otp}. It expires in ${process.env.OTP_EXPIRE_SECONDS || 120} seconds.`,
  });

  await logEvent('reset-request', username, 'Password reset OTP generated');
  return res.redirect('/reset/verify');
}

async function showResetVerify(req, res) {
  if (!req.session.resetUser) {
    return res.redirect('/reset');
  }
  return res.render('resetVerify', { title: 'Verify Reset OTP', error: null, values: {} });
}

async function postResetVerify(req, res) {
  const errors = validationResult(req);
  const { otp, password } = req.body;
  const username = req.session.resetUser;

  if (!username) {
    return res.redirect('/reset');
  }

  if (!errors.isEmpty()) {
    return res.render('resetVerify', { title: 'Verify Reset OTP', error: errors.array()[0].msg, values: {} });
  }

  const validOtp = await findValidResetOtp(username, otp);
  if (!validOtp) {
    await logEvent('reset-otp-failed', username, 'Invalid or expired reset OTP');
    return res.render('resetVerify', { title: 'Verify Reset OTP', error: 'Incorrect or expired OTP.', values: {} });
  }

  const user = await findUserByUsername(username);
  if (!user) {
    return res.redirect('/reset');
  }

  const policy = passwordPolicy(password);
  if (!policy.checks.length || !policy.checks.upper || !policy.checks.lower || !policy.checks.numeric || !policy.checks.special || !policy.checks.common) {
    return res.render('resetVerify', { title: 'Verify Reset OTP', error: 'Password does not meet the security requirements.', values: {} });
  }

  const reuseCurrent = await bcrypt.compare(password, user.password_hash);
  const reusePrevious = user.previous_password_hash ? await bcrypt.compare(password, user.previous_password_hash) : false;
  if (reuseCurrent || reusePrevious) {
    return res.render('resetVerify', { title: 'Verify Reset OTP', error: 'You cannot reuse a recent password.', values: {} });
  }

  const newHash = await bcrypt.hash(password, 12);
  await updatePassword(username, newHash);
  await deleteResetOtp(username);
  req.session.resetUser = null;

  await logEvent('password-reset-success', username, 'Password reset completed successfully');
  return res.render('login', { title: 'Login', error: 'Password reset successful. Please sign in.', values: { username }, captchaQuestion: null });
}

async function showVerify(req, res) {
  if (!req.session.pendingUser) {
    return res.redirect('/login');
  }
  return res.render('verify', { title: 'OTP Verification', error: null, values: {} });
}

async function postVerify(req, res) {
  const { otp } = req.body;
  const pending = req.session.pendingUser;
  if (!pending) {
    return res.redirect('/login');
  }

  const validOtp = await findValidOtp(pending.username, otp);
  if (!validOtp) {
    await logEvent('otp-failed', pending.username, 'Invalid or expired OTP');
    return res.render('verify', { title: 'OTP Verification', error: 'Incorrect or expired OTP.', values: {} });
  }
  if (validOtp.attempts >= 3) {
    await deleteOtp(pending.username);
    await logEvent('otp-failed', pending.username, 'OTP attempt limit exceeded');
    return res.render('verify', { title: 'OTP Verification', error: 'OTP attempt limit exceeded. Please login again.', values: {} });
  }

  await deleteOtp(pending.username);
  await logEvent('otp-verified', pending.username, 'OTP successfully verified');
  await updateLastLogin(pending.username);

  req.session.user = pending;
  req.session.isVerified = true;
  req.session.pendingUser = null;

  if (pending.role === 'admin') {
    return res.redirect('/admin/dashboard');
  }
  return res.redirect('/user/dashboard');
}

async function logout(req, res) {
  const username = req.session.user?.username;
  req.session.destroy(() => { });
  if (username) {
    await logEvent('logout', username, 'User logged out');
  }
  return res.redirect('/login');
}

module.exports = {
  showRegister,
  postRegister,
  showLogin,
  postLogin,
  showResetRequest,
  postResetRequest,
  showResetVerify,
  postResetVerify,
  logout,
  showVerify,
  postVerify,
  passwordPolicy,
  COMMON_PASSWORDS,
};
