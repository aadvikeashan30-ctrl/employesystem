const express = require('express');
const router = express.Router();
const { getEmployeeDashboard, getHRDashboard } = require('../controllers/dashboardController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/employee', authenticate, getEmployeeDashboard);
router.get('/hr', authenticate, authorize('admin', 'hr', 'manager'), getHRDashboard);

module.exports = router;
