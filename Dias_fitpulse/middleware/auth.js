const User = require('../models/User');

/**
 * Runs on every request: loads the logged-in user (if any) from the session
 * and makes it available to all EJS views as `currentUser`.
 * Also moves one-time "flash" messages from the session into the view.
 */
async function loadUser(req, res, next) {
  res.locals.currentUser = null;
  if (req.session.userId) {
    const user = await User.findById(req.session.userId).select('name email role');
    if (user) {
      req.user = user;
      res.locals.currentUser = user;
    } else {
      // The user was deleted from the database — forget the stale session.
      delete req.session.userId;
    }
  }

  // Flash message: shown once on the next page, then removed.
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  next();
}

/** Only logged-in users may continue; others are sent to the login page. */
function requireLogin(req, res, next) {
  if (req.user) return next();
  req.session.flash = { type: 'error', text: 'Please log in first.' };
  req.session.returnTo = req.originalUrl;
  return res.redirect('/login');
}

/** Only admins may continue. */
function requireAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  const err = new Error('Only an admin can do this.');
  err.status = 403;
  return next(err);
}

/** Only guests (not logged in) — used for the login and register pages. */
function requireGuest(req, res, next) {
  if (!req.user) return next();
  return res.redirect('/workouts');
}

/**
 * True if `user` may edit/delete a document created by `ownerId`.
 * Admins can change everything, users only their own documents.
 */
function canModify(user, ownerId) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const id = ownerId && ownerId._id ? ownerId._id : ownerId; // works with populated and plain ids
  return String(id) === String(user._id);
}

module.exports = { loadUser, requireLogin, requireAdmin, requireGuest, canModify };
