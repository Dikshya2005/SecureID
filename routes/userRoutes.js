const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { ensureAuthenticated } = require('../middleware/security');

router.get('/dashboard', ensureAuthenticated, userController.showUserDashboard);

module.exports = router;
