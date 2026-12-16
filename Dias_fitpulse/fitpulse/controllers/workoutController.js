const mongoose = require('mongoose');
const Workout = require('../models/Workout');
const Exercise = require('../models/Exercise');
const { canModify } = require('../middleware/auth');
const { AppError, escapeRegex, formatMongooseErrors, pageUrl, parsePage } = require('../utils/helpers');

const PER_PAGE = 10;

const SORTS = {
  newest: { label: 'Newest first', value: { date: -1, createdAt: -1 } },
  oldest: { label: 'Oldest first', value: { date: 1, createdAt: 1 } },
  longest: { label: 'Longest duration', value: { durationMin: -1 } },
  volume: { label: 'Biggest volume', value: { totalVolume: -1 } },
  title: { label: 'Title A–Z', value: { title: 1 } },
};

/**
 * The form sends rows as entries[0][exercise], entries[0][sets] ...
 * express.urlencoded({ extended: true }) turns them into an array (or an object
 * with numeric keys when there are many rows), so Object.values() handles both.
 * Completely empty rows are ignored, so the user can leave spare rows blank.
 */
function parseEntries(raw) {
  if (!raw) return [];
  return Object.values(raw)
    .map((row) => ({
      exercise: row.exercise || undefined,
      sets: row.sets,
      reps: row.reps,
      weightKg: row.weightKg === '' ? 0 : row.weightKg,
    }))
    .filter((row) => row.exercise || row.sets || row.reps);
}

function pickFields(body = {}) {
  return {
    title: body.title,
    date: body.date,
    durationMin: body.durationMin,
    mood: body.mood,
    notes: body.notes,
    entries: parseEntries(body.entries),
  };
}

/** Exercises for the <select> in the form, sorted by name. */
function loadExerciseOptions() {
  return Exercise.find().select('name muscleGroup').sort({ name: 1 });
}

async function findWorkoutOr404(id) {
  const workout = await Workout.findById(id)
    .populate('user', 'name email')
    .populate('entries.exercise', 'name muscleGroup type image');
  if (!workout) throw new AppError('Workout not found', 404);
  return workout;
}

/** Workouts are private: only the owner (or an admin) can see or change them. */
function checkOwner(req, workout) {
  if (!canModify(req.user, workout.user)) {
    throw new AppError('This workout belongs to another user.', 403);
  }
}

function renderForm(res, { title, workout, errors = {}, isEdit, exercises, status = 200 }) {
  return res.status(status).render('pages/workouts/form', {
    title,
    workout,
    errors,
    isEdit,
    exercises,
    moods: Workout.MOODS,
  });
}

// GET /workouts — the main list: search, filter, sort, paginate (all in MongoDB)
exports.index = async (req, res) => {
  const { q = '', mood = '' } = req.query;
  const sortKey = SORTS[req.query.sort] ? req.query.sort : 'newest';
  const page = parsePage(req.query.page);

  // Users see only their own workouts; admins see everyone's.
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: regex }, { notes: regex }];
  }
  if (Workout.MOODS.includes(mood)) filter.mood = mood;

  const [total, workouts] = await Promise.all([
    Workout.countDocuments(filter),
    Workout.find(filter)
      .sort(SORTS[sortKey].value)
      .skip((page - 1) * PER_PAGE)
      .limit(PER_PAGE)
      .populate('user', 'name')
      .populate('entries.exercise', 'name'),
  ]);

  res.render('pages/workouts/index', {
    title: 'My workouts',
    workouts,
    total,
    query: { q, mood, sort: sortKey },
    sorts: SORTS,
    moods: Workout.MOODS,
    pagination: {
      page,
      totalPages: Math.max(1, Math.ceil(total / PER_PAGE)),
      url: (p) => pageUrl('/workouts', req.query, p),
    },
  });
};

// GET /workouts/new
exports.newForm = async (req, res) => {
  const exercises = await loadExerciseOptions();
  // "Log with this exercise" button on an exercise page sends ?exercise=<id>.
  const preselected = mongoose.isValidObjectId(req.query.exercise)
    ? [{ exercise: req.query.exercise, sets: 3, reps: 10 }, {}, {}]
    : [];
  renderForm(res, {
    title: 'Log a workout',
    workout: { date: new Date(), durationMin: 60, mood: 'good', entries: preselected },
    isEdit: false,
    exercises,
  });
};

// POST /workouts
exports.create = async (req, res) => {
  const data = pickFields(req.body);
  try {
    const workout = await Workout.create({ ...data, user: req.user._id });
    req.session.flash = { type: 'success', text: 'Workout saved. Nice work!' };
    return res.redirect(`/workouts/${workout._id}`);
  } catch (err) {
    const errors = formatMongooseErrors(err);
    if (!errors) throw err;
    return renderForm(res, {
      title: 'Log a workout',
      workout: data,
      errors,
      isEdit: false,
      exercises: await loadExerciseOptions(),
      status: 400,
    });
  }
};

// GET /workouts/:id
exports.show = async (req, res) => {
  const workout = await findWorkoutOr404(req.params.id);
  checkOwner(req, workout);
  res.render('pages/workouts/show', { title: workout.title, workout });
};

// GET /workouts/:id/edit
exports.editForm = async (req, res) => {
  const workout = await findWorkoutOr404(req.params.id);
  checkOwner(req, workout);
  // The form needs plain ids in entries, not populated objects.
  const plain = workout.toObject();
  plain.entries = plain.entries.map((e) => ({ ...e, exercise: e.exercise ? e.exercise._id : '' }));
  renderForm(res, {
    title: `Edit ${workout.title}`,
    workout: plain,
    isEdit: true,
    exercises: await loadExerciseOptions(),
  });
};

// PUT /workouts/:id
exports.update = async (req, res) => {
  const workout = await Workout.findById(req.params.id);
  if (!workout) throw new AppError('Workout not found', 404);
  checkOwner(req, workout);

  const data = pickFields(req.body);
  try {
    // set() + save() instead of findByIdAndUpdate(), so that validators
    // and the pre('save') hook that recalculates totalVolume both run.
    workout.set(data);
    await workout.save();
    req.session.flash = { type: 'success', text: 'Workout updated.' };
    return res.redirect(`/workouts/${workout._id}`);
  } catch (err) {
    const errors = formatMongooseErrors(err);
    if (!errors) throw err;
    return renderForm(res, {
      title: 'Edit workout',
      workout: { ...data, _id: workout._id },
      errors,
      isEdit: true,
      exercises: await loadExerciseOptions(),
      status: 400,
    });
  }
};

// GET /workouts/:id/delete — confirmation page
exports.confirmDelete = async (req, res) => {
  const workout = await findWorkoutOr404(req.params.id);
  checkOwner(req, workout);
  res.render('pages/workouts/delete', { title: 'Delete workout', workout });
};

// DELETE /workouts/:id
exports.destroy = async (req, res) => {
  const workout = await Workout.findById(req.params.id);
  if (!workout) throw new AppError('Workout not found', 404);
  checkOwner(req, workout);
  await workout.deleteOne();
  req.session.flash = { type: 'success', text: `"${workout.title}" was deleted.` };
  res.redirect('/workouts');
};

// GET /progress — personal records and totals, calculated by MongoDB aggregation
exports.progress = async (req, res) => {
  // aggregate() does not cast types automatically, so the id must be an ObjectId.
  const userId = new mongoose.Types.ObjectId(String(req.user._id));

  const [records, totals] = await Promise.all([
    Workout.aggregate([
      { $match: { user: userId } },
      { $unwind: '$entries' }, // one document per exercise line
      { $sort: { 'entries.weightKg': -1, date: -1 } },
      {
        $group: {
          _id: '$entries.exercise',
          bestWeight: { $max: '$entries.weightKg' },
          bestDate: { $first: '$date' }, // date of the heaviest set (thanks to the sort above)
          timesDone: { $sum: 1 },
          totalReps: { $sum: { $multiply: ['$entries.sets', '$entries.reps'] } },
        },
      },
      { $lookup: { from: 'exercises', localField: '_id', foreignField: '_id', as: 'exercise' } },
      { $unwind: '$exercise' },
      { $sort: { bestWeight: -1, 'exercise.name': 1 } },
    ]),
    Workout.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: null,
          workouts: { $sum: 1 },
          minutes: { $sum: '$durationMin' },
          volume: { $sum: '$totalVolume' },
        },
      },
    ]),
  ]);

  res.render('pages/progress', {
    title: 'My progress',
    records,
    totals: totals[0] || { workouts: 0, minutes: 0, volume: 0 },
  });
};
