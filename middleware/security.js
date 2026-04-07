const csurf = require('csurf');

const csrfProtection = csurf({ cookie: false });

function sanitizeInputs(req, res, next) {
  const sanitize = (value) => {
    if (typeof value !== 'string') return value;
    return value.replace(/[<>"'`;%()&+]/g, '');
  };

  ['body', 'query', 'params'].forEach((source) => {
    if (req[source]) {
      Object.keys(req[source]).forEach((key) => {
        if (!key.toLowerCase().includes('password')) {
          req[source][key] = sanitize(req[source][key]);
        }
      });
    }
  });

  next();
}

function ensureAuthenticated(req, res, next) {
  if (req.session.user && req.session.isVerified) {
    return next();
  }
  return res.redirect('/login');
}

function ensureAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === 'admin' && req.session.isVerified) {
    return next();
  }
  return res.redirect('/admin/login');
}

module.exports = {
  sanitizeInputs,
  csrfProtection,
  ensureAuthenticated,
  ensureAdmin,
};
