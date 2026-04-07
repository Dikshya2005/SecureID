const { findUserByUsername } = require('../models/userModel');

async function showUserDashboard(req, res) {
  const sessionUser = req.session.user;
  const user = await findUserByUsername(sessionUser.username);
  return res.render('userDashboard', { title: 'User Dashboard', user, success: 'Registration successful. Welcome to your profile.' });
}

module.exports = {
  showUserDashboard,
};
