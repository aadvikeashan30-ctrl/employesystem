const express = require('express');
const router = express.Router();
const { getLeaveReport, getAttendanceReport, getDepartmentStats } = require('../controllers/reportController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/leaves', authenticate, authorize('admin', 'hr', 'manager'), getLeaveReport);
router.get('/attendance', authenticate, authorize('admin', 'hr', 'manager'), getAttendanceReport);
router.get('/departments', authenticate, authorize('admin', 'hr', 'manager'), getDepartmentStats);

module.exports = router;
