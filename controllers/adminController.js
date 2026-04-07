const bcrypt = require('bcrypt');
const { findUserByUsername, updateLastLogin, getAllUsers, getTotalUsers, getActiveUsers, getLockedUsers } = require('../models/userModel');
const { fetchLogs, getTotalLogs, logEvent } = require('../models/logModel');

async function showAdminLogin(req, res) {
  return res.render('adminLogin', { title: 'Admin Login', error: null });
}

async function postAdminLogin(req, res) {
  const { username, password } = req.body;
  const admin = await findUserByUsername(username);
  if (!admin || admin.role !== 'admin') {
    await logEvent('admin-login-failed', username, 'Invalid admin credentials');
    return res.render('adminLogin', { title: 'Admin Login', error: 'Invalid credentials.' });
  }

  if (!(await bcrypt.compare(password, admin.password_hash))) {
    await logEvent('admin-login-failed', username, 'Invalid admin password');
    return res.render('adminLogin', { title: 'Admin Login', error: 'Invalid credentials.' });
  }

  req.session.user = { username: admin.username, role: 'admin' };
  req.session.isVerified = true;
  await updateLastLogin(admin.username);
  await logEvent('admin-login-success', admin.username, 'Admin panel access granted');
  return res.redirect('/admin/dashboard');
}

async function showDashboard(req, res) {
  const users = await getAllUsers();
  const logs = await fetchLogs();
  const totalUsers = await getTotalUsers();
  const activeUsers = await getActiveUsers();
  const lockedUsers = await getLockedUsers();
  const totalLogs = await getTotalLogs();
  
  const stats = {
    totalUsers,
    activeUsers,
    lockedUsers,
    totalLogs,
    admins: users.filter(u => u.role === 'admin').length,
    regularUsers: users.filter(u => u.role === 'user').length,
  };
  
  return res.render('adminDashboard', { title: 'Admin Dashboard', users, logs, stats });
}

async function lockUser(req, res) {
  const { username } = req.params;
  const lockUntil = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  await require('../models/userModel').setAccountStatus(username, lockUntil);
  await logEvent('admin-lock', req.session.user.username, `Locked user ${username}`);
  return res.redirect('/admin/dashboard');
}

async function unlockUser(req, res) {
  const { username } = req.params;
  await require('../models/userModel').setAccountStatus(username, null);
  await logEvent('admin-unlock', req.session.user.username, `Unlocked user ${username}`);
  return res.redirect('/admin/dashboard');
}

function escapeCsvCell(value) {
  if (value == null) return '';
  return `"${String(value).replace(/"/g, '""')}"`;
}

async function exportLogs(req, res) {
  const logs = await fetchLogs();
  const csvRows = [
    ['timestamp', 'event_type', 'username', 'details'].join(','),
    ...logs.map((log) => [
      escapeCsvCell(log.created_at),
      escapeCsvCell(log.event_type),
      escapeCsvCell(log.username),
      escapeCsvCell(log.details),
    ].join(',')),
  ];

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
  return res.send(csvRows.join('\n'));
}

module.exports = {
  showAdminLogin,
  postAdminLogin,
  showDashboard,
  lockUser,
  unlockUser,
  exportLogs,
};
