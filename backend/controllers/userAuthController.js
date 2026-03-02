const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '15m',
    });
};

// Set HTTP-only cookie
const sendTokenCookie = (res, token) => {
    res.cookie('userToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
        maxAge: 15 * 60 * 1000, // 15 minutes
    });
};

// Validation rules
exports.registerValidation = [
    body('name').trim().notEmpty().withMessage('Name is required')
        .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
];

exports.loginValidation = [
    body('email').isEmail().withMessage('Please enter a valid email').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
];

exports.updateProfileValidation = [
    body('name').optional().trim().isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
    body('phone').optional().trim(),
];

exports.changePasswordValidation = [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
];

// POST /api/user/auth/register
exports.register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'An account with this email already exists' });
        }

        const user = await User.create({ name, email, password, role: 'customer' });
        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        user.lastLogin = new Date();
        await user.save({ validateBeforeSave: false });

        res.status(201).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/auth/login
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).select('+password');
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, message: 'Your account has been blocked' });
        }

        if (!user.password) {
            return res.status(401).json({ success: false, message: 'This account uses Google Sign-In. Please login with Google.' });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        user.lastLogin = new Date();
        await user.save({ validateBeforeSave: false });

        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/auth/google
exports.googleLogin = async (req, res, next) => {
    try {
        const { credential } = req.body;
        if (!credential) {
            return res.status(400).json({ success: false, message: 'Google credential is required' });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const { sub: googleId, email, name, picture } = payload;

        let user = await User.findOne({ $or: [{ googleId }, { email }] });

        if (user) {
            // Link Google ID if user exists by email but doesn't have googleId
            if (!user.googleId) {
                user.googleId = googleId;
            }
            user.lastLogin = new Date();
            await user.save({ validateBeforeSave: false });
        } else {
            // Create new user from Google data
            user = await User.create({
                name,
                email,
                googleId,
                role: 'customer',
                lastLogin: new Date(),
            });
        }

        if (user.isBlocked) {
            return res.status(403).json({ success: false, message: 'Your account has been blocked' });
        }

        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/auth/logout
exports.logout = async (req, res) => {
    res.cookie('userToken', '', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
        expires: new Date(0),
    });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// GET /api/user/auth/me
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user._id);
        res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                savedAddresses: user.savedAddresses,
                hasPassword: !!user.password || !user.googleId,
                createdAt: user.createdAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/user/auth/profile
exports.updateProfile = async (req, res, next) => {
    try {
        const { name, phone, savedAddresses } = req.body;
        const user = await User.findById(req.user._id);

        if (name) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (savedAddresses) user.savedAddresses = savedAddresses;

        await user.save();

        res.status(200).json({
            success: true,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                phone: user.phone,
                savedAddresses: user.savedAddresses,
            },
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/user/auth/password
exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await User.findById(req.user._id).select('+password');

        if (user.googleId && !user.password) {
            // Google-only user setting password for the first time
            user.password = newPassword;
            await user.save();

            const token = generateToken(user._id);
            sendTokenCookie(res, token);

            return res.status(200).json({ success: true, message: 'Password set successfully' });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Current password is incorrect' });
        }

        user.password = newPassword;
        await user.save();

        const token = generateToken(user._id);
        sendTokenCookie(res, token);

        res.status(200).json({ success: true, message: 'Password changed successfully' });
    } catch (error) {
        next(error);
    }
};

// POST /api/user/auth/refresh
exports.refreshToken = async (req, res, next) => {
    try {
        // If protectUser middleware passed, user is valid — issue a new token
        const token = generateToken(req.user._id);
        sendTokenCookie(res, token);

        res.status(200).json({
            success: true,
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};
