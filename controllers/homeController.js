const Exercise = require('../models/Exercise');
const Workout = require('../models/Workout');
const User = require('../models/User');

// GET /
exports.home = async (req, res) => {
  const [exerciseCount, workoutCount, userCount, latestExercises] = await Promise.all([
    Exercise.countDocuments(),
    Workout.countDocuments(),
    User.countDocuments(),
    Exercise.find().sort({ createdAt: -1 }).limit(3),
  ]);

  // Logged-in users also see their last workouts.
  const recentWorkouts = req.user
    ? await Workout.find({ user: req.user._id }).sort({ date: -1 }).limit(3)
    : [];

  res.render('pages/home', {
    title: 'Home',
    stats: { exerciseCount, workoutCount, userCount },
    latestExercises,
    recentWorkouts,
  });
};
