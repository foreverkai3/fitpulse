const User = require('../models/User');
const { formatMongooseErrors } = require('../utils/helpers');

// GET /register
exports.registerForm = (req, res) => {
  res.render('pages/auth/register', { title: 'Create account', values: {}, errors: {} });
};

// POST /register
exports.register = async (req, res, next) => {
  const { name, email, password, confirmPassword, heightCm, weightKg } = req.body || {};
  // Never take "role" from the form — otherwise anyone could register as admin.
  const values = { name, email, heightCm, weightKg };

  const errors = {};
  if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';

  try {
    const user = new User({
      ...values,
      password,
      heightCm: heightCm || undefined,
      weightKg: weightKg || undefined,
    });
    // validate() first so that password and schema errors are shown together.
    await user.validate().catch((err) => {
      Object.assign(errors, formatMongooseErrors(err) || {});
    });
    if (Object.keys(errors).length) {
      return res.status(400).render('pages/auth/register', { title: 'Create account', values, errors });
    }
    await user.save();
    // Regenerate the session id after login to prevent session fixation.
    return req.session.regenerate((err) => {
      if (err) return next(err); // errors inside callbacks must be passed to next()
      req.session.userId = user._id.toString();
      req.session.flash = { type: 'success', text: `Welcome to FitPulse, ${user.name}!` };
      return res.redirect('/workouts');
    });
  } catch (err) {
    const dbErrors = formatMongooseErrors(err); // e.g. duplicate email (unique index)
    if (!dbErrors) throw err;
    return res
      .status(400)
      .render('pages/auth/register', { title: 'Create account', values, errors: { ...errors, ...dbErrors } });
  }
};

// GET /login
exports.loginForm = (req, res) => {
  res.render('pages/auth/login', { title: 'Log in', values: {}, error: null });
};

// POST /login
exports.login = async (req, res, next) => {
  const { email = '', password = '' } = req.body || {};
  const user = await User.findOne({ email: String(email).toLowerCase().trim() });

  // Same message for "no such user" and "wrong password", so attackers
  // cannot find out which emails are registered.
  if (!user || !(await user.comparePassword(String(password)))) {
    return res.status(401).render('pages/auth/login', {
      title: 'Log in',
      values: { email },
      error: 'Wrong email or password',
    });
  }

  const returnTo = req.session.returnTo || '/workouts';
  return req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.userId = user._id.toString();
    req.session.flash = { type: 'success', text: `Welcome back, ${user.name}!` };
    return res.redirect(returnTo);
  });
};

// POST /logout
exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('fitpulse.sid');
    return res.redirect('/');
  });
};
