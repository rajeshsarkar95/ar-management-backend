// const express  = require('express');
// const router   = express.Router();
// const ctrl     = require('../controllers/studentController');
// const {protect,authorize} = require('../middleware/auth');
// const upload   = require('../middleware/upload');

// router.use(protect);

// router.get('/stats',ctrl.getStats);
// router.get('/class/:classId',ctrl.getStudentsByClass);
// router.get('/',ctrl.getStudents);
// router.post('/',authorize('admin'),upload.single('photo'),ctrl.createStudent);
// router.get('/:id',ctrl.getStudent);
// router.put('/:id',authorize('admin'),upload.single('photo'),ctrl.updateStudent);
// router.delete('/:id',authorize('admin'),ctrl.deleteStudent);

// module.exports = router;

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/studentController');
const { protect, authorize } = require('../middleware/auth');
const uploadStudentRecord = require('../middleware/studentRecordUpload');

router.use(protect);

router.get('/stats', ctrl.getStats);
router.get('/class/:classId', ctrl.getStudentsByClass);
router.get('/', ctrl.getStudents);
router.post('/', authorize('admin'), ctrl.createStudent);
router.get('/records', ctrl.getAllStudentRecords);
router.post('/promote', authorize('admin'), ctrl.promoteStudents);
router.get('/records/:recordId/file', ctrl.getStudentDocument);
router.put('/records/:recordId/document', authorize('admin'), uploadStudentRecord, ctrl.replaceStudentDocument);
router.post('/:id/records/document', authorize('admin'), uploadStudentRecord, ctrl.uploadStudentDocument);
router.get('/:id/records', ctrl.getStudentRecords);
router.post('/:id/records', authorize('admin'), ctrl.createStudentRecord);
router.patch('/:id/transfer', authorize('admin'), ctrl.transferStudent);
router.put('/records/:recordId', authorize('admin'), ctrl.updateStudentRecord);
router.delete('/records/:recordId', authorize('admin'), ctrl.deleteStudentRecord);
router.get('/:id', ctrl.getStudent);
router.put('/:id', authorize('admin'), ctrl.updateStudent);
router.delete('/:id', authorize('admin'), ctrl.deleteStudent);

module.exports = router;





