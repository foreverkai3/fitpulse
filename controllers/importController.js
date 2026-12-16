const axios = require('axios');
const Exercise = require('../models/Exercise');
const { formatMongooseErrors, parsePage } = require('../utils/helpers');

const PER_PAGE = 12;
const ENGLISH = 2; // wger language id for English

// Axios client for the public wger API (https://wger.de/api/v2/) — no key needed.
const wger = axios.create({
  baseURL: process.env.WGER_API_URL || 'https://wger.de/api/v2',
  timeout: 8000, // do not let a slow external API hang our page
});

// wger categories -> our muscleGroup enum
const CATEGORY_MAP = {
  abs: 'core',
  arms: 'arms',
  back: 'back',
  calves: 'legs',
  cardio: 'cardio',
  chest: 'chest',
  legs: 'legs',
  shoulders: 'shoulders',
};

/** wger descriptions contain HTML (<p>, <ul> ...). We store plain text only. */
function stripHtml(html = '') {
  return html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Converts one wger "exerciseinfo" object into the fields our Exercise model uses.
 * The English name/description live in the `translations` array.
 */
function mapWgerExercise(item) {
  const translation =
    (item.translations || []).find((t) => t.language === ENGLISH) || (item.translations || [])[0] || {};
  const category = (item.category && item.category.name ? item.category.name : '').toLowerCase();
  return {
    wgerId: item.id,
    name: (translation.name || item.name || '').trim().slice(0, 60),
    description: stripHtml(translation.description || item.description || '').slice(0, 1000),
    muscleGroup: CATEGORY_MAP[category] || 'full body',
    type: category === 'cardio' ? 'cardio' : 'strength',
    category: category || 'other',
  };
}

// GET /exercises/import — browse the wger catalog page by page
exports.browse = async (req, res) => {
  const page = parsePage(req.query.page);
  let items = [];
  let apiError = null;
  let totalPages = 1;

  try {
    const { data } = await wger.get('/exerciseinfo/', {
      params: { language: ENGLISH, limit: PER_PAGE, offset: (page - 1) * PER_PAGE },
    });
    items = (data.results || []).map(mapWgerExercise).filter((e) => e.name);
    totalPages = Math.max(1, Math.ceil((data.count || 0) / PER_PAGE));
  } catch (err) {
    // Network problem, timeout or wger is down: show a message, do not crash.
    console.error('wger API error:', err.message);
    apiError = 'The wger exercise database is not reachable right now. Please try again later.';
  }

  // Mark exercises that already exist in our catalog (case-insensitive by name).
  const existing = await Exercise.find({ name: { $in: items.map((i) => i.name) } })
    .collation({ locale: 'en', strength: 2 })
    .select('name');
  const existingNames = new Set(existing.map((e) => e.name.toLowerCase()));
  items.forEach((i) => { i.alreadyImported = existingNames.has(i.name.toLowerCase()); });

  res.render('pages/exercises/import', {
    title: 'Import from wger',
    items,
    apiError,
    pagination: { page, totalPages, url: (p) => `/exercises/import?page=${p}` },
  });
};

// POST /exercises/import — save one wger exercise into our database
exports.importOne = async (req, res) => {
  const { name, description, muscleGroup, type, page } = req.body || {};
  try {
    const exercise = await Exercise.create({
      name,
      description,
      muscleGroup,
      type,
      difficulty: 'intermediate',
      source: 'wger',
      createdBy: req.user._id,
    });
    req.session.flash = { type: 'success', text: `"${exercise.name}" was imported from wger.` };
  } catch (err) {
    const errors = formatMongooseErrors(err);
    if (!errors) throw err;
    req.session.flash = { type: 'error', text: `Could not import: ${Object.values(errors).join(', ')}` };
  }
  res.redirect(`/exercises/import?page=${parsePage(page)}`);
};
