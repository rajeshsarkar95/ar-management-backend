const express = require('express');
const router  = express.Router();
const {getTimetable,getAllTimetables,createTimetable,deleteTimetable} = require('../controllers/otherControllers');
const {protect,authorize} = require('../middleware/auth');
router.use(protect);
router.get('/',getAllTimetables);
router.post('/',authorize('admin','teacher'),createTimetable);
router.get('/:classId',getTimetable);
router.delete('/:id',authorize('admin','teacher'),deleteTimetable);

module.exports = router;
