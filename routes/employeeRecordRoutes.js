const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/employeeRecordController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', authorize('admin'), ctrl.list);
router.post('/payroll/run', authorize('admin'), ctrl.runPayroll);
router.post('/payroll/:id/pay', authorize('admin'), ctrl.markPayrollPaid);
router.post('/', authorize('admin'), ctrl.create);
router.put('/:id', authorize('admin'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;
