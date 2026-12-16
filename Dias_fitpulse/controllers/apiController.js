const Exercise = require('../models/Exercise');
const Workout = require('../models/Workout');
const { AppError, escapeRegex, parsePage } = require('../utils/helpers');

/**
 * JSON REST API next to the EJS pages.
 * Errors thrown here go to the central error handler, which answers
 * with JSON (not HTML) for every URL that starts with /api/.
 */

// GET /api/exercises?q=&muscle=&page=&limit=
exports.listExercises = async (req, res) => {
  const page = parsePage(req.query.page);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50); // 1..50
  const filter = {};
  if (req.query.q) filter.name = new RegExp(escapeRegex(req.query.q), 'i');
  if (Exercise.MUSCLE_GROUPS.includes(req.query.muscle)) filter.muscleGroup = req.query.muscle;

  const [total, data] = await Promise.all([
    Exercise.countDocuments(filter),
    Exercise.find(filter)
      .sort({ name: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', 'name'),
  ]);

  res.json({ page, limit, total, totalPages: Math.ceil(total / limit), data });
};

// GET /api/exercises/:id
exports.getExercise = async (req, res) => {
  const exercise = await Exercise.findById(req.params.id).populate('createdBy', 'name');
  if (!exercise) throw new AppError('Exercise not found', 404);
  res.json(exercise);
};

// GET /api/workouts — the logged-in user's workouts
exports.listWorkouts = async (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Log in to see your workouts' });
  const workouts = await Workout.find({ user: req.user._id })
    .sort({ date: -1 })
    .limit(50)
    .populate('entries.exercise', 'name muscleGroup');
  return res.json({ total: workouts.length, data: workouts });
};

// GET /api/stats — public numbers for the home page or other apps
exports.stats = async (req, res) => {
  const [exercises, workouts, byMuscle] = await Promise.all([
    Exercise.countDocuments(),
    Workout.countDocuments(),
    Exercise.aggregate([{ $group: { _id: '$muscleGroup', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
  ]);
  res.json({ exercises, workouts, exercisesByMuscleGroup: byMuscle });
};
