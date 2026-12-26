
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

const allowedOrigins = [
    'http://localhost:3000',
    ...(process.env.FRONTEND_URL || '')
        .split(',')
        .map(url => url.trim())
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

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HEALTH CHECK
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Secure Share backend is running'
    });
});

// AUTHENTICATION ROUTES
const authRoutes = require('./routes/auth');
app.use('/auth', authRoutes);

// IMPORTANT:
// Restore your actual existing file, download and activity
// route mounts here. Do not deploy without restoring them
// if the dashboard and file-sharing features depend on them.
//
// Example only:
// app.use('/files', fileRoutes);
// app.use('/download', downloadRoutes);
// app.use('/activity', activityRoutes);
//
// The actual filenames and route prefixes must match
// your existing backend implementation.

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
