const express = require('express');
const router = express.Router();
const { getAllEmployees, getEmployeeById, createEmployee, updateEmployee, deleteEmployee } = require('../controllers/employeeController');
const { authenticate, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', authenticate, authorize('admin', 'hr', 'manager'), getAllEmployees);
router.get('/:id', authenticate, getEmployeeById);
router.post('/', authenticate, authorize('admin', 'hr'), upload.single('profile_photo'), createEmployee);
router.put('/:id', authenticate, authorize('admin', 'hr'), upload.single('profile_photo'), updateEmployee);
router.delete('/:id', authenticate, authorize('admin', 'hr'), deleteEmployee);

module.exports = router;
