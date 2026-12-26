
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const User = require('../models/User');

const SALT_ROUNDS = 10;

// Email configuration
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

// REGISTER
const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                error: 'Username, email and password are required'
            });
        }

        const normalizedEmail = email.toLowerCase().trim();

        const existingEmail = await User.findOne({
            email: normalizedEmail
        });

        if (existingEmail) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        const existingUsername = await User.findOne({
            username: username.trim()
        });

        if (existingUsername) {
            return res.status(400).json({ error: 'Username already taken' });
        }

        const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

        const user = await User.create({
            username: username.trim(),
            email: normalizedEmail,
            password_hash
        });

        res.status(201).json({
            message: 'User created successfully',
            userId: user.id
        });
    } catch (error) {
        console.error('[auth/register]', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// LOGIN
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                error: 'Email and password are required'
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (!user) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!validPassword) {
            return res.status(400).json({ error: 'Invalid credentials' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            userId: user.id,
            email: user.email,
            username: user.username
        });
    } catch (error) {
        console.error('[auth/login]', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: 'Email is required' });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        // Same response whether the account exists or not
        if (!user) {
            return res.json({
                message: 'If the account exists, a reset link will be sent.'
            });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');

        user.resetPasswordToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const resetUrl =
            `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: 'Secure Share - Password Reset',
                text: `Use this link to reset your password. It expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, ignore this email.`
            });
        } catch (emailError) {
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;
            await user.save();
            throw emailError;
        }

        res.json({
            message: 'If the account exists, a reset link will be sent.'
        });
    } catch (error) {
        console.error('[auth/forgot-password]', error.message);
        res.status(500).json({ error: 'Unable to send reset email' });
    }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { password } = req.body;

        if (!password || password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters'
            });
        }

        const hashedToken = crypto
            .createHash('sha256')
            .update(req.params.token)
            .digest('hex');

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                error: 'Reset link is invalid or expired'
            });
        }

        user.password_hash = await bcrypt.hash(password, SALT_ROUNDS);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        res.json({ message: 'Password reset successfully' });
    } catch (error) {
        console.error('[auth/reset-password]', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    register,
    login,
    forgotPassword,
    resetPassword
};
