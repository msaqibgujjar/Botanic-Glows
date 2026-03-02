const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const Admin = require('../models/Admin');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE || '7d',
    });
};

// Validation rules
exports.loginValidation = [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').notEmpty().withMessage('Password is required'),
];

exports.registerValidation = [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['SuperAdmin', 'Admin', 'Staff']).withMessage('Invalid role'),
];

exports.passwordValidation = [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
];

// POST /api/admin/auth/login
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const admin = await Admin.findOne({ email }).select('+password');
        if (!admin) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (!admin.isActive) {
            return res.status(401).json({ success: false, message: 'Account is deactivated' });
        }

        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        // Update last login
        admin.lastLogin = new Date();
        await admin.save({ validateBeforeSave: false });

        const token = generateToken(admin._id);

        res.status(200).json({
            success: true,
            token,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

// POST /api/admin/auth/register (SuperAdmin only)
exports.register = async (req, res, next) => {
    try {
        const { name, email, password, role, permissions } = req.body;

        const existingAdmin = await Admin.findOne({ email });
        if (existingAdmin) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        const createData = { name, email, password, role: role || 'Admin' };
        if (permissions && permissions.length) createData.permissions = permissions;

        const admin = await Admin.create(createData);

        res.status(201).json({
            success: true,
            message: 'Admin created successfully',
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
            },
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/admin/auth/password
exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;

        const admin = await Admin.findById(req.admin._id).select('+password');
        const isMatch = await admin.comparePassword(currentPassword);

        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Current password is incorrect' });
        }

        admin.password = newPassword;
        await admin.save();

        const token = generateToken(admin._id);

        res.status(200).json({
            success: true,
            message: 'Password changed successfully',
            token,
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/admin/auth/me
exports.getMe = async (req, res, next) => {
    try {
        const admin = await Admin.findById(req.admin._id);
        res.status(200).json({
            success: true,
            admin: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
                lastLogin: admin.lastLogin,
            },
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/admin/auth/admins (SuperAdmin only)
exports.listAdmins = async (req, res, next) => {
    try {
        const admins = await Admin.find().select('-__v').sort({ createdAt: -1 });
        res.status(200).json({
            success: true,
            data: admins.map(a => ({
                id: a._id,
                name: a.name,
                email: a.email,
                role: a.role,
                permissions: a.permissions,
                isActive: a.isActive,
                lastLogin: a.lastLogin,
                createdAt: a.createdAt,
            })),
        });
    } catch (error) {
        next(error);
    }
};

// PUT /api/admin/auth/admins/:id (SuperAdmin only)
exports.updateAdmin = async (req, res, next) => {
    try {
        const { role, permissions, isActive } = req.body;
        const admin = await Admin.findById(req.params.id);

        if (!admin) {
            return res.status(404).json({ success: false, message: 'Admin not found' });
        }

        // Prevent SuperAdmin from demoting themselves
        if (admin._id.toString() === req.admin._id.toString() && role && role !== 'SuperAdmin') {
            return res.status(400).json({ success: false, message: 'Cannot change your own role' });
        }

        if (role) admin.role = role;
        if (permissions) admin.permissions = permissions;
        if (typeof isActive === 'boolean') admin.isActive = isActive;

        await admin.save({ validateBeforeSave: true });

        res.status(200).json({
            success: true,
            message: 'Admin updated successfully',
            data: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                permissions: admin.permissions,
                isActive: admin.isActive,
                lastLogin: admin.lastLogin,
                createdAt: admin.createdAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

// DELETE /api/admin/auth/admins/:id (SuperAdmin only)
exports.deleteAdmin = async (req, res, next) => {
    try {
        const admin = await Admin.findById(req.params.id);

        if (!admin) {
            return res.status(404).json({ success: false, message: 'Admin not found' });
        }

        // Prevent self-deletion
        if (admin._id.toString() === req.admin._id.toString()) {
            return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
        }

        // Prevent deleting the last SuperAdmin
        if (admin.role === 'SuperAdmin') {
            const superAdminCount = await Admin.countDocuments({ role: 'SuperAdmin' });
            if (superAdminCount <= 1) {
                return res.status(400).json({ success: false, message: 'Cannot delete the last SuperAdmin' });
            }
        }

        await Admin.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Admin deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};
