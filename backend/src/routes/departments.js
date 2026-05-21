const express = require('express');
const router = express.Router();
const { getAllDepartments, createDepartment, updateDepartment, deleteDepartment } = require('../controllers/departmentController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, getAllDepartments);
router.post('/', authenticate, authorize('admin', 'hr'), createDepartment);
router.put('/:id', authenticate, authorize('admin', 'hr'), updateDepartment);
router.delete('/:id', authenticate, authorize('admin'), deleteDepartment);

module.exports = router;
