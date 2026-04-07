const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { ensureAdmin } = require('../middleware/security');

router.get('/login', adminController.showAdminLogin);
router.post('/login', adminController.postAdminLogin);
router.get('/dashboard', ensureAdmin, adminController.showDashboard);
router.get('/logs/export', ensureAdmin, adminController.exportLogs);
router.post('/user/:username/lock', ensureAdmin, adminController.lockUser);
router.post('/user/:username/unlock', ensureAdmin, adminController.unlockUser);

module.exports = router;
