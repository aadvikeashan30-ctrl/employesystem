const express = require('express');
const router = express.Router();
const { getHolidays, createHoliday, deleteHoliday } = require('../controllers/holidayController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getHolidays);
router.post('/', authenticate, authorize('admin', 'hr'), createHoliday);
router.delete('/:id', authenticate, authorize('admin', 'hr'), deleteHoliday);

module.exports = router;
