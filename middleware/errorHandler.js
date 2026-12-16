/**
 * 404 handler: runs when no route matched the URL.
 */
function notFound(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ error: 'Endpoint not found' });
  }
  return res.status(404).render('pages/404', { title: 'Page not found' });
}

/**
 * Central error handler (Express recognises it by the 4 arguments).
 * Every error passed to next(err) or thrown in an async controller ends up here,
 * so the server answers with a friendly page instead of crashing.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong';

  // An invalid id in the URL, e.g. /workouts/123 -> treat as "not found", not as a crash.
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    status = 404;
    message = 'This item does not exist.';
  }

  // Lost connection to MongoDB, timeouts, etc.
  if (err.name === 'MongooseServerSelectionError' || err.name === 'MongoNetworkError') {
    status = 503;
    message = 'The database is not available right now. Please try again later.';
  }

  if (status >= 500) console.error(err); // full details only in the server console

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(status).json({ error: status >= 500 ? 'Server error' : message });
  }

  if (status === 404) {
    return res.status(404).render('pages/404', { title: 'Page not found', message });
  }

  return res.status(status).render('pages/error', {
    title: 'Error',
    status,
    // Hide internal details of 500 errors from users.
    message: status >= 500 ? 'Something went wrong on our side. Please try again.' : message,
  });
}

module.exports = { notFound, errorHandler };
