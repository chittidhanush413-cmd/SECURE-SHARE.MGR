
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// REGISTER
const register = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({
                error: 'All fields are required'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                error: 'Password must be at least 8 characters'
            });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const normalizedUsername = username.trim();

        const existingUser = await User.findOne({
            $or: [
                { email: normalizedEmail },
                { username: normalizedUsername }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                error: 'Email or username already exists'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            username: normalizedUsername,
            email: normalizedEmail,
            password_hash: passwordHash
        });

        return res.status(201).json({
            message: 'Registration successful',
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Register error:', error.message);

        if (error.code === 11000) {
            return res.status(409).json({
                error: 'Email or username already exists'
            });
        }

        return res.status(500).json({
            error: 'Registration failed'
        });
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

        const normalizedEmail = email.toLowerCase().trim();

        const user = await User.findOne({
            email: normalizedEmail
        });

        if (!user || !user.password_hash) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                error: 'Invalid email or password'
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is not configured');
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(200).json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            error: 'Login failed'
        });
    }
};

// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                error: 'Email is required'
            });
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        });

        const message =
            'If the account exists, password reset instructions have been sent.';

        if (!user) {
            return res.status(200).json({ message });
        }

        if (!process.env.FRONTEND_URL) {
            throw new Error('FRONTEND_URL is not configured');
        }

        if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            throw new Error('Email configuration is missing');
        }

        const resetToken = crypto.randomBytes(32).toString('hex');

        user.resetPasswordToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        user.resetPasswordExpires =
            new Date(Date.now() + 15 * 60 * 1000);

        await user.save();

        const resetUrl =
            `${process.env.FRONTEND_URL.replace(/\/$/, '')}/reset-password/${resetToken}`;

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: 'Secure Share - Password Reset',
                html: `
                    <h2>Secure Share Password Reset</h2>
                    <p>You requested a password reset.</p>
                    <p>
                        <a href="${resetUrl}">
                            Reset your password
                        </a>
                    </p>
                    <p>This link expires in 15 minutes.</p>
                `
            });

        } catch (emailError) {
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;

            await user.save();

            console.error('Email error:', emailError.message);

            return res.status(500).json({
                error: 'Unable to send reset email'
            });
        }

        return res.status(200).json({ message });

    } catch (error) {
        console.error('Forgot password error:', error.message);

        return res.status(500).json({
            error: 'Server error'
        });
    }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!token || !password || password.length < 8) {
            return res.status(400).json({
                error: 'Valid token and password of at least 8 characters are required'
            });
        }

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: new Date() }
        });

        if (!user) {
            return res.status(400).json({
                error: 'Invalid or expired reset link'
            });
        }

        user.password_hash = await bcrypt.hash(password, 12);
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        return res.status(200).json({
            message: 'Password reset successful. Please log in.'
        });

    } catch (error) {
        console.error('Reset password error:', error.message);

        return res.status(500).json({
            error: 'Password reset failed'
        });
    }
};

module.exports = {
    register,
    login,
    forgotPassword,
    resetPassword
};
