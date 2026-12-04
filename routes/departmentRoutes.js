const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/departmentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.list);
router.post('/', authorize('admin','teacher'), ctrl.create);
router.put('/:id', authorize('admin','teacher'), ctrl.update);
router.delete('/:id', authorize('admin','teacher'), ctrl.remove);

module.exports = router;
