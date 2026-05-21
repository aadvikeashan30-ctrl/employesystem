const express = require('express');
const router = express.Router();
const { checkIn, checkOut, getMyAttendance, getAllAttendance, getTodayStatus } = require('../controllers/attendanceController');
const { authenticate, authorize } = require('../middleware/auth');

router.post('/check-in', authenticate, checkIn);
router.post('/check-out', authenticate, checkOut);
router.get('/my-attendance', authenticate, getMyAttendance);
router.get('/today-status', authenticate, getTodayStatus);
router.get('/all', authenticate, authorize('admin', 'hr', 'manager'), getAllAttendance);

module.exports = router;
