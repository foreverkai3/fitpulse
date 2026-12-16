const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name must be at most 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index; duplicates are reported by utils/formatErrors.js
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
    },
    role: {
      type: String,
      enum: { values: ['user', 'admin'], message: 'Role must be user or admin' },
      default: 'user',
    },
    heightCm: {
      type: Number,
      min: [100, 'Height must be at least 100 cm'],
      max: [250, 'Height must be at most 250 cm'],
    },
    weightKg: {
      type: Number,
      min: [30, 'Weight must be at least 30 kg'],
      max: [300, 'Weight must be at most 300 kg'],
    },
  },
  { timestamps: true }
);

/**
 * Hash the password before saving.
 * Runs only when the password field was changed, so updating
 * the name or weight does not hash an already hashed password again.
 * Note: this hook runs on save()/create(), NOT on findByIdAndUpdate().
 */
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

/** Compares a plain-text password from the login form with the stored hash. */
userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

/** Never send the password hash to the browser or the JSON API. */
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
