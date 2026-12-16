require('dotenv').config();

const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const methodOverride = require('method-override');

const connectDB = require('./config/db');
const { loadUser } = require('./middleware/auth');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- View engine: EJS with one shared layout ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// ---------- Middleware ----------
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true })); // form data, incl. nested entries[0][sets]
app.use(express.json());
// HTML forms only support GET/POST. "?_method=PUT" / "?_method=DELETE" in the form
// action turns a POST into PUT/DELETE (query string, so it also works with file uploads).
app.use(methodOverride('_method'));

app.use(
  session({
    name: 'fitpulse.sid',
    secret: process.env.SESSION_SECRET || 'dev-only-secret',
    resave: false,
    saveUninitialized: false,
    // Sessions are stored in MongoDB, so users stay logged in after a server restart.
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 days
  })
);

app.use(loadUser); // req.user + res.locals.currentUser + flash messages

// Values every view can use.
app.use((req, res, next) => {
  res.locals.currentPath = req.path;
  res.locals.formatDate = (d) =>
    d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  next();
});

// ---------- Routes ----------
app.use('/', require('./routes/index'));
app.use('/exercises', require('./routes/exercises'));
app.use('/workouts', require('./routes/workouts'));
app.use('/api', require('./routes/api'));

// ---------- Errors (must be last) ----------
app.use(notFound);
app.use(errorHandler);

// Start only after the database is connected.
connectDB().then(() => {
  app.listen(PORT, () => console.log(`FitPulse running on http://localhost:${PORT}`));
});

// Last line of defence: log unexpected errors instead of silently dying.
process.on('unhandledRejection', (reason) => console.error('Unhandled rejection:', reason));

module.exports = app;
