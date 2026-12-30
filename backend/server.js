require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const crypto = require('crypto');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true }
}, { timestamps: true }));

const File = mongoose.model('File', new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, default: 'application/octet-stream' },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true },
  shareId: { type: String, required: true, unique: true }
}, { timestamps: true }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 * 100 } });

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Please sign in.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Session expired. Please sign in again.' });
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'Secure Share API' }));

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 8)
      return res.status(400).json({ message: 'Enter name, email and a password with at least 8 characters.' });
    const normalizedEmail = email.trim().toLowerCase();
    if (await User.findOne({ email: normalizedEmail }))
      return res.status(409).json({ message: 'An account with this email already exists.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.status(201).json({ token, user: { name: user.name, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: 'Could not create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: String(req.body.email || '').trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(req.body.password || '', user.passwordHash)))
      return res.status(401).json({ message: 'Invalid email or password.' });
    const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1d' });
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch {
    res.status(500).json({ message: 'Login failed.' });
  }
});

app.post('/api/files', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Choose a file first.' });
    const shareId = crypto.randomBytes(18).toString('hex');
    const saved = await File.create({
      ownerId: req.user.id,
      originalName: req.body.originalName || 'encrypted-file',
      mimeType: req.body.mimeType || 'application/octet-stream',
      size: Number(req.body.originalSize || req.file.size),
      data: req.file.buffer,
      shareId
    });
    res.status(201).json({ shareId: saved.shareId });
  } catch {
    res.status(500).json({ message: 'Upload failed.' });
  }
});

app.get('/api/files/:shareId', async (req, res) => {
  try {
    const file = await File.findOne({ shareId: req.params.shareId }).select('+data');
    if (!file) return res.status(404).json({ message: 'Shared file not found.' });
    res.set('Content-Type', 'application/octet-stream');
    res.set('Content-Disposition', 'attachment; filename="encrypted-file.bin"');
    res.send(file.data);
  } catch {
    res.status(500).json({ message: 'Download failed.' });
  }
});

app.get('/api/my-files', auth, async (req, res) => {
  const files = await File.find({ ownerId: req.user.id }).select('-data').sort({ createdAt: -1 });
  res.json(files.map(f => ({ shareId: f.shareId, originalName: f.originalName, size: f.size, createdAt: f.createdAt })));
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/secure_share')
  .then(() => app.listen(port, () => console.log(`Secure Share API running on http://localhost:${port}`)))
  .catch(err => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
