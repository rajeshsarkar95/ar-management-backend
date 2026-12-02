const express = require('express');
const router  = express.Router();
const {getStats,getRecentActivity} = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getStats);
router.get('/recent-activity', getRecentActivity);
module.exports = router;
