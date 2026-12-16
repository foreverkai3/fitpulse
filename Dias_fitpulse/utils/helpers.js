/**
 * Small helpers shared by several controllers.
 */

/** Error with an HTTP status, so the error middleware knows which page to show. */
class AppError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

/**
 * Escapes characters that have a special meaning in regular expressions.
 * Without this, a search for "(" or ".*" would break the query or match everything.
 */
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Turns a Mongoose error into { fieldName: 'message' } for the form.
 * Handles:
 *  - ValidationError (required, min/max, enum, match, custom validators)
 *  - CastError inside a document (e.g. "abc" typed into a number field)
 *  - duplicate key error 11000 from a `unique` index (it is NOT a ValidationError)
 * Returns null for any other error, so the caller can pass it to the error middleware.
 */
function formatMongooseErrors(err) {
  if (err && err.name === 'ValidationError') {
    const errors = {};
    for (const [path, e] of Object.entries(err.errors)) {
      // "entries.0.sets" -> keep the full path so the form can show it on the right row
      errors[path] = e.kind === 'Number' || e.name === 'CastError'
        ? `${prettyField(path)} must be a number`
        : e.message;
    }
    return errors;
  }
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || err.keyPattern || { field: 1 })[0];
    return { [field]: `This ${prettyField(field)} is already taken` };
  }
  return null;
}

// Human-friendly names for fields used in error messages.
const FIELD_LABELS = {
  durationMin: 'Duration',
  weightKg: 'Weight',
  heightCm: 'Height',
  sets: 'Sets',
  reps: 'Reps',
  date: 'Date',
  email: 'email',
  name: 'name',
};

function prettyField(path) {
  const last = path.split('.').pop();
  return FIELD_LABELS[last] || last;
}

/**
 * Builds a query string that keeps the current search/sort/filter
 * and only changes the page number. Used by the pagination partial.
 */
function pageUrl(basePath, query, page) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (key !== 'page' && value !== undefined && value !== '') params.set(key, value);
  }
  params.set('page', page);
  return `${basePath}?${params.toString()}`;
}

/** Reads ?page= safely: any garbage becomes 1. */
function parsePage(value) {
  const page = parseInt(value, 10);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

module.exports = { AppError, escapeRegex, formatMongooseErrors, pageUrl, parsePage };
