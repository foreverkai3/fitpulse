const Exercise = require('../models/Exercise');
const Workout = require('../models/Workout');
const { canModify } = require('../middleware/auth');
const { removeUpload } = require('../middleware/upload');
const { AppError, escapeRegex, formatMongooseErrors, pageUrl, parsePage } = require('../utils/helpers');

const PER_PAGE = 9;

// Sort options shown in the dropdown -> real MongoDB sort objects.
// Only keys from this list are accepted, so users cannot sort by arbitrary fields.
const SORTS = {
  name: { label: 'Name A–Z', value: { name: 1 } },
  '-name': { label: 'Name Z–A', value: { name: -1 } },
  newest: { label: 'Newest first', value: { createdAt: -1 } },
  oldest: { label: 'Oldest first', value: { createdAt: 1 } },
};

/** Lists shared by the form and the filters. */
const options = {
  muscleGroups: Exercise.MUSCLE_GROUPS,
  types: Exercise.TYPES,
  difficulties: Exercise.DIFFICULTIES,
};

/** Picks only the fields a user is allowed to set from the form (no createdBy, no source). */
function pickFields(body = {}) {
  return {
    name: body.name,
    muscleGroup: body.muscleGroup,
    type: body.type,
    difficulty: body.difficulty,
    description: body.description,
  };
}

/** Loads one exercise or throws 404. */
async function findExerciseOr404(id) {
  const exercise = await Exercise.findById(id).populate('createdBy', 'name');
  if (!exercise) throw new AppError('Exercise not found', 404);
  return exercise;
}

/** Throws 403 if the current user may not change this exercise. */
function checkOwner(req, exercise) {
  if (!canModify(req.user, exercise.createdBy)) {
    throw new AppError('You can only change exercises you added.', 403);
  }
}

/** Renders the create/edit form; used for the empty form and for showing errors. */
function renderForm(res, { exercise, errors = {}, isEdit }) {
  const hasErrors = Object.keys(errors).length > 0;
  return res.status(hasErrors ? 400 : 200).render('pages/exercises/form', {
    title: isEdit ? 'Edit exercise' : 'New exercise',
    exercise,
    errors,
    isEdit,
    ...options,
  });
}

// GET /exercises — search, filter, sort and paginate in MongoDB
exports.index = async (req, res) => {
  const { q = '', muscle = '', type = '' } = req.query;
  const sortKey = SORTS[req.query.sort] ? req.query.sort : 'name';
  const page = parsePage(req.query.page);

  // Build the filter step by step; empty fields are simply not added.
  const filter = {};
  if (q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i'); // case-insensitive "contains"
    filter.$or = [{ name: regex }, { description: regex }];
  }
  if (options.muscleGroups.includes(muscle)) filter.muscleGroup = muscle;
  if (options.types.includes(type)) filter.type = type;

  // Count and fetch run in parallel; skip/limit do the pagination in the database.
  const [total, exercises] = await Promise.all([
    Exercise.countDocuments(filter),
    Exercise.find(filter)
      .sort(SORTS[sortKey].value)
      .skip((page - 1) * PER_PAGE)
      .limit(PER_PAGE)
      .populate('createdBy', 'name'),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  res.render('pages/exercises/index', {
    title: 'Exercises',
    exercises,
    total,
    query: { q, muscle, type, sort: sortKey },
    sorts: SORTS,
    ...options,
    pagination: { page, totalPages, url: (p) => pageUrl('/exercises', req.query, p) },
  });
};

// GET /exercises/new
exports.newForm = (req, res) => {
  renderForm(res, { exercise: { difficulty: 'beginner' }, isEdit: false });
};

// POST /exercises
exports.create = async (req, res) => {
  const data = pickFields(req.body);
  if (req.uploadError) {
    return renderForm(res, { exercise: data, errors: { image: req.uploadError }, isEdit: false });
  }
  if (req.file) data.image = `/uploads/${req.file.filename}`;

  try {
    const exercise = await Exercise.create({ ...data, createdBy: req.user._id });
    req.session.flash = { type: 'success', text: `"${exercise.name}" was added.` };
    return res.redirect(`/exercises/${exercise._id}`);
  } catch (err) {
    const errors = formatMongooseErrors(err);
    if (!errors) throw err; // not a validation problem -> central error middleware
    removeUpload(data.image); // do not keep the file of a failed submission
    delete data.image;
    return renderForm(res, { exercise: data, errors, isEdit: false });
  }
};

// GET /exercises/:id
exports.show = async (req, res) => {
  const exercise = await findExerciseOr404(req.params.id);
  // How often this exercise appears in workouts (uses the reference inside entries).
  const usedIn = await Workout.countDocuments({ 'entries.exercise': exercise._id });
  res.render('pages/exercises/show', {
    title: exercise.name,
    exercise,
    usedIn,
    canEdit: canModify(req.user, exercise.createdBy),
  });
};

// GET /exercises/:id/edit
exports.editForm = async (req, res) => {
  const exercise = await findExerciseOr404(req.params.id);
  checkOwner(req, exercise);
  renderForm(res, { exercise, isEdit: true });
};

// PUT /exercises/:id
exports.update = async (req, res) => {
  const exercise = await findExerciseOr404(req.params.id);
  checkOwner(req, exercise);

  const data = pickFields(req.body);
  const oldImage = exercise.image;
  // Values to show again if the form has errors (the old picture stays).
  const formValues = { ...data, _id: exercise._id, image: oldImage };

  if (req.uploadError) {
    return renderForm(res, { exercise: formValues, errors: { image: req.uploadError }, isEdit: true });
  }
  if (req.file) data.image = `/uploads/${req.file.filename}`;
  else if (req.body.removeImage === 'on') data.image = '';

  try {
    exercise.set(data);
    await exercise.save(); // save() runs all schema validators
    // The picture was replaced or removed -> delete the old file from disk.
    if (data.image !== undefined && oldImage !== data.image) removeUpload(oldImage);
    req.session.flash = { type: 'success', text: 'Exercise updated.' };
    return res.redirect(`/exercises/${exercise._id}`);
  } catch (err) {
    const errors = formatMongooseErrors(err);
    if (!errors) throw err;
    if (req.file) removeUpload(data.image);
    return renderForm(res, { exercise: formValues, errors, isEdit: true });
  }
};

// GET /exercises/:id/delete — confirmation page
exports.confirmDelete = async (req, res) => {
  const exercise = await findExerciseOr404(req.params.id);
  checkOwner(req, exercise);
  const usedIn = await Workout.countDocuments({ 'entries.exercise': exercise._id });
  res.render('pages/exercises/delete', { title: 'Delete exercise', exercise, usedIn });
};

// DELETE /exercises/:id
exports.destroy = async (req, res) => {
  const exercise = await findExerciseOr404(req.params.id);
  checkOwner(req, exercise);

  // Do not leave workouts pointing to a deleted exercise (broken reference).
  const usedIn = await Workout.countDocuments({ 'entries.exercise': exercise._id });
  if (usedIn > 0) {
    req.session.flash = {
      type: 'error',
      text: `"${exercise.name}" is used in ${usedIn} workout(s) and cannot be deleted.`,
    };
    return res.redirect(`/exercises/${exercise._id}`);
  }

  await exercise.deleteOne();
  removeUpload(exercise.image);
  req.session.flash = { type: 'success', text: `"${exercise.name}" was deleted.` };
  return res.redirect('/exercises');
};
