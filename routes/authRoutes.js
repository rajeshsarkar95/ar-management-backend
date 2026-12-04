const express = require('express');
const router  = express.Router();

const {register,login,getMe,changePassword,getAllUsers,toggleUserStatus} = require('../controllers/authController');

const {protect,authorize} = require('../middleware/auth');
router.post('/register',protect,authorize('admin','teacher'),register);
router.post('/login',login);
router.get('/me',protect,getMe);
router.put('/change-password',protect,changePassword);
router.get('/users',protect,authorize('admin','teacher'),getAllUsers);
router.put('/users/:id/toggle',protect,authorize('admin','teacher'),toggleUserStatus);

module.exports = router;