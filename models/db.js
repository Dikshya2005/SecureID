const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const path = require('path');
const { logEvent } = require('./logModel');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

function getDb() {
  return new sqlite3.Database(DB_PATH);
}

async function runAsync(db, sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

async function initDatabase() {
  const db = getDb();
  await runAsync(db, `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    failed_attempts INTEGER DEFAULT 0,
    lock_until DATETIME,
    previous_password_hash TEXT
  )`);

  await runAsync(db, `CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    username TEXT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await runAsync(db, `CREATE TABLE IF NOT EXISTS otps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    otp_code TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    attempts INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  await runAsync(db, `CREATE TABLE IF NOT EXISTS password_resets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    otp_code TEXT NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Add email column if it doesn't exist (without UNIQUE constraint to avoid conflicts)
  try {
    await runAsync(db, `ALTER TABLE users ADD COLUMN email TEXT;`);
  } catch (e) {
    // Column might already exist, ignore error
  }

  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@1234';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const existingAdmin = await new Promise((resolve, reject) => {
    db.get('SELECT id FROM users WHERE username = ?', [adminUsername], (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });

  if (!existingAdmin) {
    await runAsync(db, `INSERT INTO users (username, email, password_hash, role, previous_password_hash) VALUES (?, ?, ?, 'admin', ?);`, [adminUsername, `${adminUsername}@example.com`, passwordHash, passwordHash]);
    await logEvent('admin-seeded', adminUsername, 'Admin account created during initialization');
  }

  db.close();
}

module.exports = {
  getDb,
  runAsync,
  initDatabase,
};
