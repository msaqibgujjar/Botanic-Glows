const express = require('express');
const router = express.Router();
const {
    register, login, googleLogin, logout, getMe,
    updateProfile, changePassword, refreshToken,
    registerValidation, loginValidation,
    updateProfileValidation, changePasswordValidation,
} = require('../controllers/userAuthController');
const { protectUser } = require('../middleware/auth');
const { userLoginLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');

// Public routes
router.post('/register', registerValidation, validate, register);
router.post('/login', userLoginLimiter, loginValidation, validate, login);
router.post('/google', googleLogin);
router.post('/logout', logout);

// Protected routes
router.get('/me', protectUser, getMe);
router.put('/profile', protectUser, updateProfileValidation, validate, updateProfile);
router.put('/password', protectUser, changePasswordValidation, validate, changePassword);
router.post('/refresh', protectUser, refreshToken);

module.exports = router;
