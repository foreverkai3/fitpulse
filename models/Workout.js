const mongoose = require('mongoose');

const MOODS = ['great', 'good', 'ok', 'tired'];

/**
 * One line of a workout: which exercise, how many sets/reps and what weight.
 * Stored as a sub-document inside Workout (no own collection),
 * but `exercise` references the Exercise collection.
 */
const entrySchema = new mongoose.Schema(
  {
    exercise: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exercise',
      required: [true, 'Choose an exercise'],
    },
    sets: {
      type: Number,
      required: [true, 'Sets are required'],
      min: [1, 'Sets must be at least 1'],
      max: [20, 'Sets must be at most 20'],
    },
    reps: {
      type: Number,
      required: [true, 'Reps are required'],
      min: [1, 'Reps must be at least 1'],
      max: [100, 'Reps must be at most 100'],
    },
    weightKg: {
      type: Number,
      min: [0, 'Weight cannot be negative'],
      max: [500, 'Weight must be at most 500 kg'],
      default: 0,
    },
  },
  { _id: false }
);

const workoutSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [80, 'Title must be at most 80 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      validate: {
        // A workout cannot be logged in the future (1 day of slack for time zones).
        validator: (value) => value <= new Date(Date.now() + 24 * 60 * 60 * 1000),
        message: 'Date cannot be in the future',
      },
    },
    durationMin: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [600, 'Duration must be at most 600 minutes'],
    },
    mood: {
      type: String,
      enum: { values: MOODS, message: '"{VALUE}" is not a valid mood' },
      default: 'good',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be at most 500 characters'],
      default: '',
    },
    entries: {
      type: [entrySchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length >= 1,
        message: 'Add at least one exercise to the workout',
      },
    },
    // Total lifted weight = sum of sets * reps * weight. Calculated automatically below.
    totalVolume: { type: Number, default: 0 },
    // Owner of the workout (read with populate('user'))
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

/**
 * Keep totalVolume in sync with the entries before every save.
 * Because it is stored, the list page can SORT by volume in MongoDB.
 * Controllers therefore update workouts with doc.set() + save(),
 * because findByIdAndUpdate() would skip this hook.
 */
workoutSchema.pre('save', function calcVolume() {
  this.totalVolume = this.entries.reduce(
    (sum, e) => sum + (e.sets || 0) * (e.reps || 0) * (e.weightKg || 0),
    0
  );
});

module.exports = mongoose.model('Workout', workoutSchema);
module.exports.MOODS = MOODS;
