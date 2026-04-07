document.addEventListener('DOMContentLoaded', () => {
  const refreshButton = document.getElementById('refreshCaptcha');
  if (refreshButton) {
    refreshButton.addEventListener('click', () => window.location.reload());
  }
});
