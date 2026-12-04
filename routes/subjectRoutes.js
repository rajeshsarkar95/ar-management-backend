// const express = require('express');
// const router  = express.Router();
// const ctrl    = require('../controllers/subjectController');

// const { protect, authorize } = require('../middleware/auth');

// router.use(protect);

// router.get('/',ctrl.getSubjects);
// router.post('/',authorize('admin'),ctrl.createSubject);
// router.get('/:id',ctrl.getSubject);
// router.put('/:id',authorize('admin'),ctrl.updateSubject);
// router.delete('/:id',authorize('admin'),ctrl.deleteSubject);
// module.exports = router;

const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/subjectController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', ctrl.getSubjects);
router.post('/', authorize('admin','teacher'), ctrl.createSubject);
router.get('/:id', ctrl.getSubject);
router.put('/:id', authorize('admin','teacher'), ctrl.updateSubject);
router.delete('/:id', authorize('admin','teacher'), ctrl.deleteSubject);
module.exports = router;
