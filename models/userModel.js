const { getDb, runAsync } = require('./db');

function findUserByUsername(username) {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE username = ?', [username], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function findUserByEmail(email) {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function createUser(username, email, passwordHash) {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO users (username, email, password_hash, previous_password_hash) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, passwordHash],
      function (err) {
        db.close();
        if (err) return reject(err);
        resolve({ id: this.lastID, username, email });
      }
    );
  });
}

function updateLastLogin(username) {
  return runAsync(getDb(), 'UPDATE users SET last_login = CURRENT_TIMESTAMP, failed_attempts = 0, lock_until = NULL WHERE username = ?', [username]);
}

function incrementFailedAttempts(username, attempts, lockUntil = null) {
  return runAsync(getDb(), 'UPDATE users SET failed_attempts = ?, lock_until = ? WHERE username = ?', [attempts, lockUntil, username]);
}

function lockAccount(username, lockUntil) {
  return runAsync(getDb(), 'UPDATE users SET failed_attempts = failed_attempts + 1, lock_until = ? WHERE username = ?', [lockUntil, username]);
}

function updatePassword(username, passwordHash) {
  return runAsync(getDb(), 'UPDATE users SET previous_password_hash = password_hash, password_hash = ? WHERE username = ?', [passwordHash, username]);
}

function getAllUsers() {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.all('SELECT id, username, email, role, created_at, last_login, failed_attempts, lock_until FROM users ORDER BY created_at DESC', [], (err, rows) => {
      db.close();
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function getTotalUsers() {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) as count FROM users', [], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row?.count || 0);
    });
  });
}

function getActiveUsers() {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get("SELECT COUNT(*) as count FROM users WHERE (lock_until IS NULL OR lock_until < datetime('now'))", [], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row?.count || 0);
    });
  });
}

function getLockedUsers() {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get("SELECT COUNT(*) as count FROM users WHERE lock_until > datetime('now')", [], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row?.count || 0);
    });
  });
}

function setAccountStatus(username, lockUntil) {
  return runAsync(getDb(), 'UPDATE users SET lock_until = ? WHERE username = ?', [lockUntil, username]);
}

module.exports = {
  findUserByUsername,
  findUserByEmail,
  createUser,
  updateLastLogin,
  incrementFailedAttempts,
  lockAccount,
  updatePassword,
  getAllUsers,
  getTotalUsers,
  getActiveUsers,
  getLockedUsers,
  setAccountStatus,
};
