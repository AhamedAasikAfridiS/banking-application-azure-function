# 🌐 Minimal Banking App - Upload Example

This shows the minimal code needed to upload KYC documents to Azure Blob Storage.

---

## Project Structure for Demo

```
banking-app/
├── public/
│   └── index.html           # Login/Upload UI
├── server.js                # Express server
└── package.json
```

---

## 1. package.json

```json
{
  "name": "banking-kyc-demo",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "express-session": "^1.17.3",
    "multer": "^1.4.5",
    "@azure/storage-blob": "^12.17.0",
    "pg": "^8.11.0",
    "bcryptjs": "^2.4.3"
  }
}
```

---

## 2. server.js - Express Backend

```javascript
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const { BlobServiceClient } = require("@azure/storage-blob");
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DATABASE CONNECTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:      true
});

pool.on('error', (err) => console.error('DB Pool Error:', err));

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MIDDLEWARE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.use(express.static('public'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'demo-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 }
}));

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUTHENTICATION MIDDLEWARE
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const requireLogin = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Login required' });
  }
  next();
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ROUTES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// 1. REGISTER ENDPOINT
app.post('/api/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, first_name, last_name`,
      [email.toLowerCase(), hashedPassword, firstName, lastName]
    );

    const user = result.rows[0];
    req.session.userId = user.id;

    res.json({ success: true, message: 'Registration successful', user });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 2. LOGIN ENDPOINT
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email, password_hash, first_name, last_name FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create session
    req.session.userId = user.id;

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. GET PROFILE ENDPOINT
app.get('/api/profile', requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name FROM users WHERE id = $1',
      [req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. UPLOAD KYC DOCUMENT ENDPOINT ⭐
app.post('/api/upload-kyc', requireLogin, upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const userId = req.session.userId;
    const file = req.file;

    console.log(`\n📤 UPLOAD INITIATED`);
    console.log(`   User ID: ${userId}`);
    console.log(`   File: ${file.originalname}`);
    console.log(`   Size: ${file.size} bytes`);
    console.log(`   Type: ${file.mimetype}`);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // UPLOAD TO AZURE BLOB STORAGE
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    const blobServiceClient = BlobServiceClient.fromConnectionString(
      process.env.STORAGE_CONNECTION_STRING
    );

    const containerClient = blobServiceClient.getContainerClient('kyc-documents');

    // Create unique blob name: userId_timestamp_filename
    const blobName = `${userId}_${Date.now()}_${file.originalname}`;

    console.log(`☁️  Uploading to Blob Storage...`);
    console.log(`   Blob Name: ${blobName}`);

    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    await blockBlobClient.uploadData(file.buffer, {
      blobHTTPHeaders: {
        blobContentType: file.mimetype
      }
    });

    const blobUrl = blockBlobClient.url;
    console.log(`✅ Blob uploaded: ${blobUrl}`);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // SAVE TO DATABASE
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    console.log(`💾 Saving to database...`);

    const result = await pool.query(
      `INSERT INTO kyc_verifications
       (user_id, document_name, blob_url, status)
       VALUES ($1, $2, $3, $4)
       RETURNING id, status, created_at`,
      [userId, file.originalname, blobUrl, 'pending']
    );

    const kycRecord = result.rows[0];
    console.log(`✅ Database record created`);
    console.log(`   KYC ID: ${kycRecord.id}`);
    console.log(`   Status: ${kycRecord.status}`);

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // AZURE FUNCTION TRIGGER (automatic)
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    console.log(`\n⚡ Azure Function triggered automatically`);
    console.log(`   Monitor at: Function App → kycProcessor → Monitor`);
    console.log(`\n   Function will:`);
    console.log(`   1. Perform OCR on document`);
    console.log(`   2. Extract KYC data`);
    console.log(`   3. Update database with results`);
    console.log(`   4. Send notification via Service Bus\n`);

    res.json({
      success: true,
      message: 'Document uploaded! Azure Function processing has started.',
      kyc: {
        id: kycRecord.id,
        documentName: file.originalname,
        blobUrl: blobUrl,
        status: kycRecord.status,
        createdAt: kycRecord.created_at
      }
    });

  } catch (err) {
    console.error('❌ Upload error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 5. GET KYC RECORDS ENDPOINT
app.get('/api/kyc-records', requireLogin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, document_name, status, blob_url, first_name, last_name, 
              country, confidence, created_at, processed_at
       FROM kyc_verifications
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.session.userId]
    );

    res.json({
      count: result.rows.length,
      records: result.rows.map(row => ({
        id: row.id,
        documentName: row.document_name,
        status: row.status,
        blobUrl: row.blob_url,
        firstName: row.first_name,
        lastName: row.last_name,
        country: row.country,
        confidence: row.confidence ? (row.confidence * 100).toFixed(1) + '%' : null,
        createdAt: row.created_at,
        processedAt: row.processed_at
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. LOGOUT ENDPOINT
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, message: 'Logged out' });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SERVE STATIC FILES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// START SERVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════╗
║  🏦 Banking KYC App Started                    ║
║  Port: ${PORT}
║  Environment: ${process.env.NODE_ENV || 'development'}
╚════════════════════════════════════════════════╝
  `);
  console.log(`📊 Database: ${process.env.DB_HOST}`);
  console.log(`💾 Storage: ${process.env.STORAGE_CONNECTION_STRING ? '✓' : '✗'}`);
  console.log(`🔐 Session: ${process.env.SESSION_SECRET ? '✓' : '✗'}`);
  console.log(`\nAccess at: http://localhost:${PORT}\n`);
});

module.exports = app;
```

---

## 3. public/index.html - Frontend UI

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>🏦 Banking - KYC Verification</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 20px;
    }

    .container {
      background: white;
      border-radius: 10px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      width: 100%;
      max-width: 500px;
      padding: 40px;
    }

    h1 {
      color: #333;
      margin-bottom: 10px;
      text-align: center;
    }

    .subtitle {
      color: #666;
      text-align: center;
      margin-bottom: 30px;
      font-size: 14px;
    }

    .form-group {
      margin-bottom: 20px;
    }

    label {
      display: block;
      margin-bottom: 8px;
      color: #333;
      font-weight: 500;
      font-size: 14px;
    }

    input, textarea {
      width: 100%;
      padding: 12px;
      border: 1px solid #ddd;
      border-radius: 5px;
      font-size: 14px;
      font-family: inherit;
    }

    input:focus, textarea:focus {
      outline: none;
      border-color: #667eea;
      box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
    }

    button {
      width: 100%;
      padding: 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      border-radius: 5px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s;
    }

    button:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
    }

    button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .alert {
      padding: 12px;
      border-radius: 5px;
      margin-bottom: 20px;
      font-size: 14px;
    }

    .alert-error {
      background: #fee;
      color: #c33;
      border: 1px solid #fcc;
    }

    .alert-success {
      background: #efe;
      color: #3c3;
      border: 1px solid #cfc;
    }

    .alert-info {
      background: #eef;
      color: #33c;
      border: 1px solid #ccf;
    }

    .hidden {
      display: none;
    }

    .tab-buttons {
      display: flex;
      gap: 10px;
      margin-bottom: 20px;
    }

    .tab-button {
      flex: 1;
      padding: 10px;
      background: #f0f0f0;
      color: #333;
      border: 2px solid transparent;
      border-radius: 5px;
      cursor: pointer;
      font-weight: 500;
    }

    .tab-button.active {
      background: #667eea;
      color: white;
      border-color: #667eea;
    }

    .kyc-card {
      border: 1px solid #ddd;
      border-radius: 5px;
      padding: 15px;
      margin-bottom: 15px;
      background: #f9f9f9;
    }

    .kyc-card h3 {
      margin-bottom: 10px;
      color: #333;
    }

    .badge {
      display: inline-block;
      padding: 4px 8px;
      border-radius: 3px;
      font-size: 12px;
      font-weight: 600;
    }

    .badge-pending {
      background: #ffc107;
      color: #333;
    }

    .badge-verified {
      background: #28a745;
      color: white;
    }

    .badge-failed {
      background: #dc3545;
      color: white;
    }

    .user-info {
      background: #f0f0f0;
      padding: 15px;
      border-radius: 5px;
      margin-bottom: 20px;
      text-align: center;
    }

    .user-info p {
      color: #666;
      margin-bottom: 5px;
    }

    .user-info .email {
      font-weight: 600;
      color: #333;
    }

    .logout-btn {
      background: #dc3545;
      margin-top: 10px;
    }

    .logout-btn:hover {
      box-shadow: 0 10px 20px rgba(220, 53, 69, 0.3);
    }

    .file-input-label {
      display: block;
      padding: 20px;
      border: 2px dashed #667eea;
      border-radius: 5px;
      text-align: center;
      cursor: pointer;
      transition: all 0.3s;
      background: #f9f9f9;
    }

    .file-input-label:hover {
      background: #f0f5ff;
      border-color: #764ba2;
    }

    .file-input-label input {
      display: none;
    }

    .loading {
      text-align: center;
      color: #666;
      padding: 20px;
    }

    .spinner {
      display: inline-block;
      width: 20px;
      height: 20px;
      border: 3px solid #f3f3f3;
      border-top: 3px solid #667eea;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="container">
    <!-- LOGIN/REGISTER SECTION -->
    <div id="authSection" class="auth-section">
      <h1>🏦 Banking</h1>
      <p class="subtitle">KYC Verification</p>

      <div class="tab-buttons">
        <button class="tab-button active" onclick="showTab('login')">Login</button>
        <button class="tab-button" onclick="showTab('register')">Register</button>
      </div>

      <!-- LOGIN FORM -->
      <div id="loginTab">
        <div id="loginAlert"></div>
        <form onsubmit="handleLogin(event)">
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="loginEmail" required>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="loginPassword" required>
          </div>
          <button type="submit" id="loginBtn">Login</button>
        </form>
      </div>

      <!-- REGISTER FORM -->
      <div id="registerTab" class="hidden">
        <div id="registerAlert"></div>
        <form onsubmit="handleRegister(event)">
          <div class="form-group">
            <label>First Name</label>
            <input type="text" id="firstName" required>
          </div>
          <div class="form-group">
            <label>Last Name</label>
            <input type="text" id="lastName" required>
          </div>
          <div class="form-group">
            <label>Email</label>
            <input type="email" id="registerEmail" required>
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" id="registerPassword" required>
          </div>
          <button type="submit" id="registerBtn">Register</button>
        </form>
      </div>
    </div>

    <!-- DASHBOARD SECTION -->
    <div id="dashboardSection" class="hidden">
      <h1>🏦 Dashboard</h1>

      <div class="user-info">
        <p>Welcome,</p>
        <p class="email" id="userEmail">-</p>
        <button type="button" class="logout-btn" onclick="handleLogout()">Logout</button>
      </div>

      <div class="tab-buttons">
        <button class="tab-button active" onclick="showDashboardTab('upload')">Upload Document</button>
        <button class="tab-button" onclick="showDashboardTab('records')">My KYC Records</button>
      </div>

      <!-- UPLOAD TAB -->
      <div id="uploadTab">
        <div id="uploadAlert"></div>

        <div class="form-group">
          <label class="file-input-label">
            📄 Click to upload or drag & drop
            <input type="file" id="docFile" accept=".jpg,.jpeg,.png,.pdf" onchange="handleUpload(event)">
          </label>
          <small style="color: #666; display: block; margin-top: 10px;">
            Supported: JPEG, PNG, PDF (Max 10MB)
          </small>
        </div>

        <div id="uploadProgress" class="hidden loading">
          <div class="spinner"></div>
          <p>Uploading...</p>
        </div>

        <div id="uploadSuccess" class="hidden alert alert-success">
          ✅ Document uploaded! Azure Function is processing...
        </div>

        <div id="uploadStatus" class="hidden">
          <h3>Status:</h3>
          <p id="uploadStatusText"></p>
        </div>
      </div>

      <!-- RECORDS TAB -->
      <div id="recordsTab" class="hidden">
        <div id="recordsAlert"></div>

        <div id="recordsLoading" class="loading">
          <div class="spinner"></div>
          <p>Loading records...</p>
        </div>

        <div id="recordsList"></div>
      </div>
    </div>
  </div>

  <script>
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // UTILITY FUNCTIONS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    function showTab(tab) {
      document.getElementById('loginTab').classList.toggle('hidden', tab !== 'login');
      document.getElementById('registerTab').classList.toggle('hidden', tab !== 'register');
      document.querySelectorAll('.tab-button').forEach((btn, i) => {
        btn.classList.toggle('active', (i === 0 && tab === 'login') || (i === 1 && tab === 'register'));
      });
    }

    function showDashboardTab(tab) {
      document.getElementById('uploadTab').classList.toggle('hidden', tab !== 'upload');
      document.getElementById('recordsTab').classList.toggle('hidden', tab !== 'records');
      document.querySelectorAll('.tab-buttons .tab-button').forEach((btn, i) => {
        btn.classList.toggle('active', (i === 0 && tab === 'upload') || (i === 1 && tab === 'records'));
      });
      if (tab === 'records') {
        loadKycRecords();
      }
    }

    function showAlert(elementId, message, type = 'error') {
      const alertEl = document.getElementById(elementId);
      if (!alertEl) return;
      alertEl.className = `alert alert-${type}`;
      alertEl.textContent = (type === 'error' ? '❌ ' : '✅ ') + message;
      alertEl.style.display = 'block';
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // AUTHENTICATION
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    async function handleLogin(e) {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;

      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        document.getElementById('userEmail').textContent = data.user.email;
        document.getElementById('authSection').classList.add('hidden');
        document.getElementById('dashboardSection').classList.remove('hidden');
      } catch (err) {
        showAlert('loginAlert', err.message, 'error');
      }
    }

    async function handleRegister(e) {
      e.preventDefault();
      const firstName = document.getElementById('firstName').value;
      const lastName = document.getElementById('lastName').value;
      const email = document.getElementById('registerEmail').value;
      const password = document.getElementById('registerPassword').value;

      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, firstName, lastName })
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        document.getElementById('userEmail').textContent = data.user.email;
        document.getElementById('authSection').classList.add('hidden');
        document.getElementById('dashboardSection').classList.remove('hidden');
      } catch (err) {
        showAlert('registerAlert', err.message, 'error');
      }
    }

    async function handleLogout() {
      await fetch('/api/logout', { method: 'POST' });
      document.getElementById('authSection').classList.remove('hidden');
      document.getElementById('dashboardSection').classList.add('hidden');
      document.getElementById('loginEmail').value = '';
      document.getElementById('loginPassword').value = '';
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    // KYC UPLOAD & RECORDS
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

    async function handleUpload(e) {
      const file = e.target.files[0];
      if (!file) return;

      const formData = new FormData();
      formData.append('document', file);

      document.getElementById('uploadProgress').classList.remove('hidden');

      try {
        const res = await fetch('/api/upload-kyc', {
          method: 'POST',
          body: formData
        });

        const data = await res.json();

        if (!res.ok) throw new Error(data.error);

        document.getElementById('uploadProgress').classList.add('hidden');
        showAlert('uploadAlert', 'Document uploaded! Azure Function processing has started...', 'success');
        document.getElementById('uploadStatusText').textContent = `
          ✅ File: ${file.name}
          📊 Status: Pending
          ⏳ Processing: Azure Function extracting OCR data...
          
          Check your records in a few seconds!
        `;
        document.getElementById('uploadStatus').classList.remove('hidden');
        document.getElementById('docFile').value = '';

        setTimeout(loadKycRecords, 3000);
      } catch (err) {
        document.getElementById('uploadProgress').classList.add('hidden');
        showAlert('uploadAlert', err.message, 'error');
      }
    }

    async function loadKycRecords() {
      const recordsList = document.getElementById('recordsList');
      recordsList.innerHTML = '<div class="loading"><div class="spinner"></div><p>Loading...</p></div>';

      try {
        const res = await fetch('/api/kyc-records');
        const data = await res.json();

        if (data.count === 0) {
          recordsList.innerHTML = '<p style="text-align: center; color: #666;">No KYC records yet</p>';
          return;
        }

        recordsList.innerHTML = data.records.map(r => `
          <div class="kyc-card">
            <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
              <h3>${r.documentName}</h3>
              <span class="badge badge-${r.status}">${r.status.toUpperCase()}</span>
            </div>
            <p><strong>First Name:</strong> ${r.firstName || '(extracting...)'}</p>
            <p><strong>Last Name:</strong> ${r.lastName || '(extracting...)'}</p>
            <p><strong>Country:</strong> ${r.country || '(extracting...)'}</p>
            ${r.confidence ? `<p><strong>Confidence:</strong> ${r.confidence}</p>` : ''}
            <p style="font-size: 12px; color: #999;">
              Uploaded: ${new Date(r.createdAt).toLocaleString()}
            </p>
          </div>
        `).join('');
      } catch (err) {
        recordsList.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
      }
    }
  </script>
</body>
</html>
```

---

## Deployment Steps

### 1. Prepare Files

```
create folder: banking-app/
create folder: banking-app/public/

Files needed:
- banking-app/server.js (above code)
- banking-app/public/index.html (above code)
- banking-app/package.json (above code)
```

### 2. Install & Run Locally

```bash
cd banking-app
npm install
npm start
# Opens on http://localhost:5000
```

### 3. Deploy to Azure App Service

```bash
# Option A: ZIP Deploy
zip -r app.zip server.js public/ package.json
# Upload via Portal → App Service → Deployment Center

# Option B: GitHub
git add .
git commit -m "Initial commit"
git push origin main
# Configure GitHub Actions
```

---

## Flow Summary

```
1. User lands on app → Login/Register
2. User logs in → Dashboard loads
3. User selects document → File uploaded to App
4. App sends to Blob Storage with naming: userId_timestamp_filename
5. ⚡ Azure Function automatically triggered
6. Function performs OCR
7. Function updates database
8. Function sends Service Bus notification
9. User sees updated status on dashboard
```

---

**Application Ready! 🚀**
