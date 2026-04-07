const { getDb, runAsync } = require('./db');

function saveOtp(username, otpCode, expiresAt) {
  return runAsync(getDb(), 'INSERT INTO otps (username, otp_code, expires_at) VALUES (?, ?, ?)', [username, otpCode, expiresAt]);
}

function findValidOtp(username, otpCode) {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM otps WHERE username = ? AND otp_code = ? AND expires_at > CURRENT_TIMESTAMP',
      [username, otpCode],
      (err, row) => {
        db.close();
        if (err) return reject(err);
        resolve(row);
      }
    );
  });
}

function incrementOtpAttempts(id) {
  return runAsync(getDb(), 'UPDATE otps SET attempts = attempts + 1 WHERE id = ?', [id]);
}

function deleteOtp(username) {
  return runAsync(getDb(), 'DELETE FROM otps WHERE username = ?', [username]);
}

module.exports = {
  saveOtp,
  findValidOtp,
  incrementOtpAttempts,
  deleteOtp,
};
