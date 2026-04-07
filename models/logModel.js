function logEvent(eventType, username, details = '') {
  const { getDb } = require('./db');
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.run(
      'INSERT INTO logs (event_type, username, details) VALUES (?, ?, ?)',
      [eventType, username, details],
      function (err) {
        db.close();
        if (err) return reject(err);
        resolve(this.lastID);
      }
    );
  });
}

function fetchLogs() {
  const { getDb } = require('./db');
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.all('SELECT id, event_type, username, details, created_at FROM logs ORDER BY created_at DESC LIMIT 500', [], (err, rows) => {
      db.close();
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

function getTotalLogs() {
  const { getDb } = require('./db');
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get('SELECT COUNT(*) as count FROM logs', [], (err, row) => {
      db.close();
      if (err) return reject(err);
      resolve(row?.count || 0);
    });
  });
}

function getLogsByType(eventType) {
  const { getDb } = require('./db');
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.all('SELECT id, event_type, username, details, created_at FROM logs WHERE event_type = ? ORDER BY created_at DESC LIMIT 200', [eventType], (err, rows) => {
      db.close();
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

module.exports = {
  logEvent,
  fetchLogs,
  getTotalLogs,
  getLogsByType,
};
