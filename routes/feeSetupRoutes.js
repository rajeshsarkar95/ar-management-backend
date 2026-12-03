const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/feeSetupController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/structures', ctrl.listStructures);
router.post('/structures', authorize('admin', 'teacher'), ctrl.createStructure);
router.put('/structures/:id', authorize('admin', 'teacher'), ctrl.updateStructure);
router.delete('/structures/:id', authorize('admin', 'teacher'), ctrl.deleteStructure);
router.post('/structures/:id/generate', authorize('admin', 'teacher'), ctrl.generateFees);
router.get('/categories', ctrl.listCategories);
router.post('/categories', authorize('admin', 'teacher'), ctrl.createCategory);
router.delete('/categories/:id', authorize('admin', 'teacher'), ctrl.deleteCategory);

module.exports = router;
