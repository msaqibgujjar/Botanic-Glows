const express = require('express');
const router = express.Router();
const { login, register, changePassword, getMe, listAdmins, updateAdmin, deleteAdmin, loginValidation, registerValidation, passwordValidation } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');

router.post('/login', loginLimiter, loginValidation, validate, login);
router.post('/register', protect, authorize('SuperAdmin'), registerValidation, validate, register);
router.put('/password', protect, passwordValidation, validate, changePassword);
router.get('/me', protect, getMe);

// Admin management (SuperAdmin only)
router.get('/admins', protect, authorize('SuperAdmin'), listAdmins);
router.put('/admins/:id', protect, authorize('SuperAdmin'), updateAdmin);
router.delete('/admins/:id', protect, authorize('SuperAdmin'), deleteAdmin);

module.exports = router;
