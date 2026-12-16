const express = require('express');
const home = require('../controllers/homeController');
const auth = require('../controllers/authController');
const workouts = require('../controllers/workoutController');
const { requireGuest, requireLogin } = require('../middleware/auth');

const router = express.Router();

// Routes only connect URLs to controller functions — no database code here.
router.get('/', home.home);

router.get('/register', requireGuest, auth.registerForm);
router.post('/register', requireGuest, auth.register);
router.get('/login', requireGuest, auth.loginForm);
router.post('/login', requireGuest, auth.login);
router.post('/logout', auth.logout);

router.get('/progress', requireLogin, workouts.progress);

module.exports = router;
