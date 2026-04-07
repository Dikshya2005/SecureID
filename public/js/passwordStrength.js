const passwordField = document.getElementById('password');
const meterBar = document.getElementById('meterBar');
const tips = document.getElementById('passwordTips');

if (passwordField) {
  passwordField.addEventListener('input', () => {
    const value = passwordField.value;
    const score = calculateStrength(value);
    meterBar.style.width = `${score}%`;
    meterBar.style.background = getColor(score);
    tips.textContent = getFeedback(value, score);
  });
}

function calculateStrength(password) {
  let score = 0;
  const patterns = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/];
  patterns.forEach((pattern) => { if (pattern.test(password)) score += 20; });
  if (password.length >= 12) score += 20;
  if (/12345|abcde|password|qwerty/i.test(password)) score = Math.min(score, 40);
  if (/(.)\1{2,}/.test(password)) score = Math.min(score, 50);
  return Math.min(Math.max(score, 10), 100);
}

function getColor(score) {
  if (score < 45) return '#f87171';
  if (score < 75) return '#facc15';
  return '#34d399';
}

function getFeedback(password, score) {
  if (!password) return 'Start typing a secure password.';
  if (password.length < 8) return 'Increase password length to at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Add an uppercase character.';
  if (!/[a-z]/.test(password)) return 'Add a lowercase character.';
  if (!/[0-9]/.test(password)) return 'Add a number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Add a symbol.';
  if (/12345|abcde|password|qwerty/i.test(password)) return 'Too common password. Choose a unique passphrase.';
  if (/(.)\1{2,}/.test(password)) return 'Avoid repeated patterns like aaa or 111.';
  return score < 75 ? 'Almost there — increase complexity and length.' : 'Strong password! Ready to secure your account.';
}
