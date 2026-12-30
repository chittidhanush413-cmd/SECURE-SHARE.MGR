import React, { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const toBase64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));

async function encryptFile(file) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = await file.arrayBuffer();
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  const rawKey = await crypto.subtle.exportKey('raw', key);
  return { encrypted, key: toBase64(rawKey), iv: toBase64(iv) };
}

async function decryptFile(data, keyText, ivText) {
  const key = await crypto.subtle.importKey('raw', fromBase64(keyText), 'AES-GCM', false, ['decrypt']);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(ivText) }, key, data);
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(value) {
  if (!value) return 'Just now';
  return new Date(value).toLocaleDateString();
}

export default function App() {
  const [mode, setMode] = useState('login');
  const [token, setToken] = useState(localStorage.getItem('ss_token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('ss_user') || 'null'));
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [file, setFile] = useState(null);
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [sharedFile, setSharedFile] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(location.hash.slice(1));
    const shareId = new URLSearchParams(location.search).get('share');
    const key = hash.get('key'), iv = hash.get('iv'), name = hash.get('name') || 'shared-file';
    if (shareId && key && iv) setSharedFile({ shareId, key, iv, name });
  }, []);

  useEffect(() => {
    if (token) loadFiles();
  }, [token]);

  const update = e => setForm({ ...form, [e.target.name]: e.target.value });

  async function loadFiles() {
    try {
      const response = await fetch(`${API}/my-files`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.ok) setFiles(await response.json());
    } catch {
      // Keep the dashboard usable if the file list cannot be refreshed.
    }
  }

  async function submitAuth(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      const endpoint = mode === 'login' ? 'login' : 'register';
      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Request failed');
      localStorage.setItem('ss_token', data.token);
      localStorage.setItem('ss_user', JSON.stringify(data.user));
      setToken(data.token);
      setUser(data.user);
      setMessage('Signed in successfully.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('ss_token');
    localStorage.removeItem('ss_user');
    setToken('');
    setUser(null);
    setFiles([]);
    setShareUrl('');
    setMessage('');
  }

  async function uploadFile(e) {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setMessage('Encrypting file in your browser...');
    try {
      const encrypted = await encryptFile(file);
      const body = new FormData();
      body.append('file', new Blob([encrypted.encrypted]), 'encrypted.bin');
      body.append('originalName', file.name);
      body.append('mimeType', file.type);
      body.append('originalSize', String(file.size));
      const response = await fetch(`${API}/files`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Upload failed');
      const url = `${location.origin}/?share=${data.shareId}#key=${encodeURIComponent(encrypted.key)}&iv=${encodeURIComponent(encrypted.iv)}&name=${encodeURIComponent(file.name)}`;
      setShareUrl(url);
      setMessage('Encrypted upload complete. Copy and share your private link.');
      setFile(null);
      const picker = document.getElementById('file-picker');
      if (picker) picker.value = '';
      await loadFiles();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function downloadShared() {
    setBusy(true);
    setMessage('Downloading and decrypting...');
    try {
      const response = await fetch(`${API}/files/${sharedFile.shareId}`);
      if (!response.ok) throw new Error('Could not download this shared file.');
      const encrypted = await response.arrayBuffer();
      const plain = await decryptFile(encrypted, sharedFile.key, sharedFile.iv);
      const blobUrl = URL.createObjectURL(new Blob([plain]));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = sharedFile.name;
      a.click();
      URL.revokeObjectURL(blobUrl);
      setMessage('File decrypted and downloaded.');
    } catch (err) {
      setMessage(`Download/decryption failed: ${err.message}`);
    } finally {
      setBusy(false);
    }
  }

  function chooseFile(selected) {
    if (selected) {
      setFile(selected);
      setShareUrl('');
      setMessage('');
    }
  }

  if (sharedFile) {
    return (
      <main className="center">
        <section className="auth-card shared-card">
          <div className="brand-mark">▣</div>
          <h1>Secure Share</h1>
          <p className="muted">A file has been shared with you.</p>
          <p className="shared-name">{sharedFile.name}</p>
          <button className="primary-button" onClick={downloadShared} disabled={busy}>
            {busy ? 'Please wait...' : 'Decrypt & Download'}
          </button>
          {message && <p className="message">{message}</p>}
        </section>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="center">
        <section className="auth-card">
          <h1>{mode === 'login' ? 'Sign in to your account' : 'Create your secure account'}</h1>
          <form onSubmit={submitAuth}>
            {mode === 'register' && (
              <label>Full name
                <input name="name" value={form.name} onChange={update} placeholder="Your name" required />
              </label>
            )}
            <label>Email address
              <input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" required />
            </label>
            <label>Password
              <input name="password" type="password" value={form.password} onChange={update} placeholder="At least 8 characters" minLength="8" required />
            </label>
            <button className="primary-button" disabled={busy}>
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <p className="switch">
            {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
            <button className="link-button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setMessage(''); }}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
          {message && <p className="message">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">♢</div>
            <strong>SecureShare</strong>
            <span className="security-pill">AES-256 · E2E</span>
          </div>
          <div className="account-area">
            <span>{user?.name || user?.email}</span>
            <button className="signout-button" onClick={logout}>↪ <span>Sign out</span></button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        <section className="stats-grid">
          <div className="stat-card"><span className="stat-icon blue">▱</span><div><small>FILES</small><strong>{files.length}</strong></div></div>
          <div className="stat-card"><span className="stat-icon purple">ϟ</span><div><small>ENCRYPTION</small><strong>AES-256-GCM</strong></div></div>
          <div className="stat-card"><span className="stat-icon blue">#</span><div><small>INTEGRITY</small><strong>Encrypted transfer</strong></div></div>
          <div className="stat-card"><span className="stat-icon blue">♙</span><div><small>AUTH</small><strong>JWT + bcrypt</strong></div></div>
        </section>

        <section className="surface upload-panel">
          <div className="section-heading">
            <h2>Secure Upload</h2>
            <span className="upload-note"><span className="live-dot"></span> Client-side encryption</span>
          </div>
          <form onSubmit={uploadFile}>
            <label
              className={`drop-zone ${dragging ? 'dragging' : ''}`}
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={e => { e.preventDefault(); setDragging(false); chooseFile(e.dataTransfer.files[0]); }}
            >
              <input id="file-picker" type="file" onChange={e => chooseFile(e.target.files[0])} />
              <span className="upload-symbol">⇧</span>
              <strong>{file ? file.name : 'Drop a file here or click to browse'}</strong>
              <small>{file ? `${formatSize(file.size)} · Ready to encrypt` : 'Encrypted client-side before upload · Up to 100 MB'}</small>
            </label>
            <div className="upload-actions">
              {file && <span className="selected-file">Selected: {formatSize(file.size)}</span>}
              <button className="primary-button upload-button" disabled={busy || !file}>
                {busy ? 'Working...' : 'Encrypt & Upload'}
              </button>
            </div>
          </form>
          {message && <p className="message dashboard-message">{message}</p>}
          {shareUrl && (
            <div className="share-result">
              <div><strong>Your private share link</strong><small>Keep this link private. Anyone with it can decrypt the file.</small></div>
              <input readOnly value={shareUrl} onFocus={e => e.target.select()} />
              <button className="secondary-button" onClick={() => navigator.clipboard.writeText(shareUrl)}>Copy link</button>
            </div>
          )}
        </section>

        <section className="surface files-panel">
          <div className="section-heading files-heading">
            <h2>Your Secured Files</h2>
            <span>{files.length} {files.length === 1 ? 'file' : 'files'}</span>
          </div>
          {files.length === 0 ? (
            <div className="empty-files">No files uploaded yet. Choose a file above to get started.</div>
          ) : (
            <div className="file-list">
              {files.map(item => (
                <div className="file-row" key={item.shareId}>
                  <div className="file-type-icon">▯</div>
                  <div className="file-details">
                    <strong title={item.originalName}>{item.originalName}</strong>
                    <small>{formatSize(item.size)} <span>·</span> Uploaded {formatDate(item.createdAt)}</small>
                    <em>● Stored as encrypted data</em>
                  </div>
                  <div className="file-actions">
                    <span className="file-status">Encrypted</span>
                    {shareUrl && files[0]?.shareId === item.shareId && (
                      <button className="secondary-button" onClick={() => navigator.clipboard.writeText(shareUrl)}>Copy share link</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="feature-grid">
          <article className="feature-card"><span className="feature-icon blue">♢</span><strong>End-to-End Encrypted</strong><p>Files are encrypted with AES-256-GCM in your browser. The server stores encrypted data only.</p></article>
          <article className="feature-card"><span className="feature-icon purple">▱</span><strong>Secure Transfer</strong><p>Your file is encrypted before upload and decrypted in the recipient's browser using the private link.</p></article>
          <article className="feature-card"><span className="feature-icon green">✓</span><strong>Private Share Links</strong><p>The decryption key is included in the link fragment and is not sent to the server.</p></article>
        </section>
      </div>
    </main>
  );
}
