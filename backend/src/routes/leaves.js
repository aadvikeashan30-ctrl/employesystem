const express = require('express');
const router = express.Router();
const { 
  applyLeave, getMyLeaves, getMyLeaveBalance, getAllLeaveRequests,
  approveLeave, rejectLeave, cancelLeave, getLeavePolicies 
} = require('../controllers/leaveController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Employee routes
router.post('/apply', authenticate, upload.single('supporting_document'), applyLeave);
router.get('/my-leaves', authenticate, getMyLeaves);
router.get('/my-balance', authenticate, getMyLeaveBalance);
router.put('/cancel/:id', authenticate, cancelLeave);

// Policy
router.get('/policies', authenticate, getLeavePolicies);

// HR/Admin routes
router.get('/all', authenticate, authorize('admin', 'hr', 'manager'), getAllLeaveRequests);
router.put('/approve/:id', authenticate, authorize('admin', 'hr', 'manager'), approveLeave);
router.put('/reject/:id', authenticate, authorize('admin', 'hr', 'manager'), rejectLeave);

module.exports = router;
