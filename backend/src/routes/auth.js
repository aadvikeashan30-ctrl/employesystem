const express = require('express');
const router = express.Router();
const { login, changePassword, getProfile, resetPassword } = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/login', login);
router.get('/profile', authenticate, getProfile);
router.put('/change-password', authenticate, changePassword);
router.post('/reset-password', authenticate, authorize('admin', 'hr'), resetPassword);

module.exports = router;
