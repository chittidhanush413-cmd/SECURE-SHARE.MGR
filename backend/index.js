
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// ======================================
// CONFIGURATION
// ======================================

const PORT = process.env.PORT || 3001;

if (!process.env.MONGODB_URI) {
    console.error('ERROR: MONGODB_URI is missing');
    process.exit(1);
}

if (!process.env.JWT_SECRET) {
    console.error('ERROR: JWT_SECRET is missing');
    process.exit(1);
}

// Add all permitted frontend origins in Render:
// FRONTEND_URL=https://your-vercel-domain.vercel.app

const allowedOrigins = [
    'http://localhost:3000',
    ...(process.env.FRONTEND_URL || '')
        .split(',')
        .map(url => url.trim().replace(/\/+$/, ''))
        .filter(Boolean)
];

// ======================================
// CORS
// ======================================

const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests without an Origin header.
        if (!origin) {
            return callback(null, true);
        }

        const normalizedOrigin = origin.replace(/\/+$/, '');

        if (allowedOrigins.includes(normalizedOrigin)) {
            return callback(null, true);
        }

        console.error('CORS blocked origin:', origin);
        return callback(new Error('Not allowed by CORS'));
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
    ],

    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));

// ======================================
// BODY PARSING
// ======================================

app.use(express.json({
    limit: '10mb'
}));

app.use(express.urlencoded({
    extended: true,
    limit: '10mb'
}));

// ======================================
// HEALTH CHECK
// ======================================

app.get('/health', (req, res) => {
    res.status(200).json({
        success: true,
        status: 'OK',
        message: 'Secure Share backend is running',
        database: mongoose.connection.readyState === 1
            ? 'Connected'
            : 'Disconnected'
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
// API NOT FOUND
// ======================================

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API route not found',
        path: req.originalUrl
    });
});

// ======================================
// GLOBAL ERROR HANDLER
// ======================================

app.use((err, req, res, next) => {
    console.error('Server error:', err.message);

    if (err.message === 'Not allowed by CORS') {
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
// DATABASE AND SERVER START
// ======================================

async function startServer() {
    try {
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
