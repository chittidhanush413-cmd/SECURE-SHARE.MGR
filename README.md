# Secure Share – End-to-End Encrypted File Transfer

A laptop-ready starter project with:
- React + Vite frontend
- Node.js + Express backend
- MongoDB user and file metadata storage
- JWT login and registration
- Browser-side AES-GCM file encryption before upload
- Browser-side decryption after download

## Requirements
- Node.js 18+
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## 1. Start the backend
Open a terminal in `backend`:

```bash
npm install
```

Copy `.env.example` to `.env` and update the values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/secure_share
JWT_SECRET=replace_this_with_a_long_random_secret
```

Then run:

```bash
npm run dev
```

Backend: `http://localhost:5000`

## 2. Start the frontend
Open a second terminal in `frontend`:

```bash
npm install
npm run dev
```

Open the URL shown by Vite (normally `http://localhost:5173`).

## How encryption works
The browser generates a random AES-256-GCM key and encrypts the file before sending it to the backend. The backend stores only encrypted bytes. The encryption key is placed in the share URL fragment (`#key=...`), which browsers do not send to the server. The recipient needs the full share URL to decrypt the file.

## Important
This is a learning/demo project starter, not a production security audit. Use HTTPS in deployment, strong secrets, rate limiting, malware scanning, access controls, backups, and independent security review before real-world use. Keep the share URL private: anyone who has it can download and decrypt that file.


## Dark UI update
The frontend now uses a dark login and dashboard theme inspired by the supplied screenshots. Existing authentication, browser-side AES-GCM encryption, upload, and share-link download flows are retained. The dashboard lists files through the existing `/api/my-files` endpoint. The current backend upload limit is 100 MB; this UI displays that actual limit. Chunked transfer, server-side file deletion, and SHA-256 integrity verification are not implemented in this starter and are not represented as working features.
