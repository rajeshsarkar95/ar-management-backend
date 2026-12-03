// const express = require('express');
// const router  = express.Router();
// const ctrl    = require('../controllers/feeController');
// const { protect,authorize} = require('../middleware/auth');

// router.use(protect);

// router.get('/stats',ctrl.getFeeStats);
// router.post('/send-reminders',authorize('admin'),ctrl.sendFeeReminders);
// router.get('/',ctrl.getFees);
// router.post('/',authorize('admin'),ctrl.createFee);
// router.get('/:id',ctrl.getFee);
// router.post('/:id/pay',ctrl.recordPayment);
// router.delete('/:id',authorize('admin'),ctrl.deleteFee);
// module.exports = router;

const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/feeController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats',ctrl.getFeeStats);
router.post('/send-reminders',authorize('admin','teacher'),ctrl.sendFeeReminders);
router.get('/history',ctrl.getPaymentHistory);
router.get('/',ctrl.getFees);
router.post('/',authorize('admin','teacher'),ctrl.createFee);
router.put('/:id',authorize('admin','teacher'),ctrl.updateFee);
router.get('/:id',ctrl.getFee);
router.post('/:id/pay',authorize('admin','teacher'),ctrl.recordPayment);
router.delete('/:id',authorize('admin','teacher'),ctrl.deleteFee);

module.exports = router;