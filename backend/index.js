
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('./db');

const app = express();

// Directory Setup
const uploadDir = path.join(__dirname, 'uploads');
const logsDir = path.join(__dirname, 'logs');
const chunkDir = path.join(uploadDir, 'chunks');

[uploadDir, logsDir, chunkDir].forEach((dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// CORS
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: [
        'X-File-Name',
        'X-File-IV',
        'X-File-Hash',
        'X-File-Size'
    ],
}));

app.use(express.json());

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/files', require('./routes/files'));
app.use('/share', require('./routes/share'));
app.use('/chunks', require('./routes/chunks'));

// Health Check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        db: mongoose.connection.readyState === 1
            ? 'connected'
            : 'disconnected',
        timestamp: new Date().toISOString(),
        features: [
            'aes-256-encryption',
            'chunked-transfer',
            'integrity-verification',
            'password-protected-links',
            'activity-logging',
            'mongodb'
        ],
    });
});

// Activity Logs
app.get('/admin/logs', async (req, res) => {
    try {
        const ActivityLog = require('./models/ActivityLog');
        const logs = await ActivityLog.find()
            .sort({ created_at: -1 })
            .limit(100);

        res.json(logs);
    } catch (err) {
        console.error('Failed to retrieve logs:', err.message);
        res.status(500).json({
            error: 'Failed to retrieve logs'
        });
    }
});

// Start Server After Database Connection
const PORT = process.env.PORT || 3001;

connectDB()
    .then(() => {
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Secure Share backend running on port ${PORT}`);
            console.log(`Database: ${mongoose.connection.host}`);
        });
    })
    .catch((error) => {
        console.error('Backend startup failed:', error.message);
        process.exit(1);
    });
