require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// 1. CORS configuration
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'https://secure-share-pi-rust.vercel.app'
];

app.use(cors({
    origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// 2. Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Authentication routes
app.use('/auth', require('./routes/auth'));

// 4. File routes
app.use('/files', require('./routes/files'));

// 5. Chunk upload routes
app.use('/chunks', require('./routes/chunks'));

// 6. Share routes
app.use('/share', require('./routes/share'));

// 7. Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'Secure Share backend is running',
        db: mongoose.connection.readyState === 1
            ? 'connected'
            : 'disconnected'
    });
});

// 8. MongoDB connection and server startup
const PORT = process.env.PORT || 3001;

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('MongoDB connected');

        app.listen(PORT, '0.0.0.0', () => {
            console.log(`Server running on port ${PORT}`);
        });
    })
    .catch((error) => {
        console.error('MongoDB connection failed:', error.message);
        process.exit(1);
    });
