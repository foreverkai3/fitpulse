const mongoose = require('mongoose');

// Allowed values are exported so controllers and views use the same lists.
const MUSCLE_GROUPS = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'full body'];
const TYPES = ['strength', 'cardio', 'mobility'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

const exerciseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Exercise name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    muscleGroup: {
      type: String,
      required: [true, 'Muscle group is required'],
      enum: { values: MUSCLE_GROUPS, message: '"{VALUE}" is not a valid muscle group' },
    },
    type: {
      type: String,
      required: [true, 'Exercise type is required'],
      enum: { values: TYPES, message: '"{VALUE}" is not a valid type' },
    },
    difficulty: {
      type: String,
      enum: { values: DIFFICULTIES, message: '"{VALUE}" is not a valid difficulty' },
      default: 'beginner',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be at most 1000 characters'],
      default: '',
    },
    // Path of an uploaded picture, e.g. "/uploads/1700000000-squat.jpg"
    image: { type: String, default: '' },
    // Where the exercise came from: typed by a user or imported from the wger API
    source: { type: String, enum: ['manual', 'wger'], default: 'manual' },
    // Reference to the user who added it (read with populate('createdBy'))
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Exercise', exerciseSchema);
module.exports.MUSCLE_GROUPS = MUSCLE_GROUPS;
module.exports.TYPES = TYPES;
module.exports.DIFFICULTIES = DIFFICULTIES;
