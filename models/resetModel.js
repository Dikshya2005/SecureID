const { getDb, runAsync } = require('./db');

function saveResetOtp(username, otpCode, expiresAt) {
  return runAsync(getDb(), 'INSERT INTO password_resets (username, otp_code, expires_at) VALUES (?, ?, ?)', [username, otpCode, expiresAt]);
}

function findValidResetOtp(username, otpCode) {
  const db = getDb();
  return new Promise((resolve, reject) => {
    db.get(
      'SELECT * FROM password_resets WHERE username = ? AND otp_code = ? AND expires_at > CURRENT_TIMESTAMP',
      [username, otpCode],
      (err, row) => {
        db.close();
        if (err) return reject(err);
        resolve(row);
      }
    );
  });
}

function deleteResetOtp(username) {
  return runAsync(getDb(), 'DELETE FROM password_resets WHERE username = ?', [username]);
}

module.exports = {
  saveResetOtp,
  findValidResetOtp,
  deleteResetOtp,
};
