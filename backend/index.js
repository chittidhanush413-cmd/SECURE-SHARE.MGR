
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// ======================================
// CORS CONFIGURATION
// ======================================

const allowedOrigins = [
    'http://localhost:3000',
    ...(process.env.FRONTEND_URL || '')
        .split(',')
        .map(url => url.trim().replace(/\/$/, ''))
        .filter(Boolean)
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error('Not allowed by CORS: ' + origin)
        );
    },
    credentials: true,
    methods: [
        'GET',
        'POST',
        'PUT',
        'PATCH',
        'DELETE',
        'OPTIONS'
    ],
    allowedHeaders: [
        'Content-Type',
        'Authorization'
    ]
}));

// ======================================
// MIDDLEWARE
// ======================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({
    extended: true,
    limit: '10mb'
}));

// ======================================
// HEALTH CHECK
// ======================================

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Secure Share backend is running'
    });
});

// ======================================
// AUTHENTICATION ROUTES
// ======================================

const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// ======================================
// FILE ROUTES
// ======================================

const fileRoutes = require('./routes/files');
app.use('/files', fileRoutes);

// ======================================
// CHUNK UPLOAD ROUTES
// ======================================

const chunkRoutes = require('./routes/chunks');
app.use('/chunks', chunkRoutes);

// ======================================
// SHARE ROUTES
// ======================================

const shareRoutes = require('./routes/share');
app.use('/share', shareRoutes);

// ======================================
// 404 HANDLER
// ======================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found'
    });
});

// ======================================
// ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {
    console.error('Server error:', err.message);

    if (err.message && err.message.startsWith('Not allowed by CORS:')) {
        return res.status(403).json({
            success: false,
            message: 'Origin not allowed by CORS'
        });
    }

    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error'
    });
});

// ======================================
// SERVER START
// ======================================

const PORT = process.env.PORT || 3001;

async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing');
        }

        if (!process.env.JWT_SECRET) {
            throw new Error('JWT_SECRET is missing');
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log('MongoDB connected successfully');

        app.listen(PORT, '0.0.0.0', () => {
            console.log(
                `Secure Share backend running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error(
            'Backend startup failed:',
            error.message
        );

        process.exit(1);
    }
}

startServer();
