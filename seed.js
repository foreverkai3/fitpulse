/**
 * Fills the database with realistic sample data so the app can be demonstrated at once.
 * Run with:  node seed.js   (WARNING: deletes existing users, exercises and workouts)
 *
 * Creates 3 users, 20 exercises and 18 workouts (41 documents in total).
 * All people and data are invented.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Exercise = require('./models/Exercise');
const Workout = require('./models/Workout');

// Test accounts (also listed in README.md)
const USERS = [
  { name: 'Admin', email: 'admin@fitpulse.kz', password: 'admin123', role: 'admin' },
  { name: 'Dana Seitkali', email: 'dana@fitpulse.kz', password: 'dana1234', heightCm: 168, weightKg: 60 },
  { name: 'Arman Bekov', email: 'arman@fitpulse.kz', password: 'arman1234', heightCm: 182, weightKg: 84 },
];

const EXERCISES = [
  ['Barbell Bench Press', 'chest', 'strength', 'intermediate', 'Lie on a flat bench, lower the bar to the middle of the chest and press it back up. Keep your feet flat and shoulder blades squeezed together.'],
  ['Incline Dumbbell Press', 'chest', 'strength', 'intermediate', 'On a bench set to 30–45°, press two dumbbells up from shoulder level until the arms are straight.'],
  ['Push-up', 'chest', 'strength', 'beginner', 'Hands slightly wider than shoulders, body in a straight line. Lower the chest to the floor and push back up.'],
  ['Deadlift', 'back', 'strength', 'advanced', 'Stand with the bar over mid-foot, hinge at the hips, grip the bar and stand up with a neutral spine. Lower it under control.'],
  ['Pull-up', 'back', 'strength', 'intermediate', 'Hang from a bar with an overhand grip and pull until the chin is above the bar.'],
  ['Seated Cable Row', 'back', 'strength', 'beginner', 'Pull the handle to your stomach while keeping the back straight, then slowly return.'],
  ['Lat Pulldown', 'back', 'strength', 'beginner', 'Pull the wide bar down to the upper chest, squeezing the shoulder blades.'],
  ['Back Squat', 'legs', 'strength', 'intermediate', 'Bar on the upper back, feet shoulder-width apart. Sit down until the thighs are parallel to the floor and stand up.'],
  ['Romanian Deadlift', 'legs', 'strength', 'intermediate', 'With slightly bent knees, hinge at the hips and lower the bar along the legs until you feel a stretch in the hamstrings.'],
  ['Walking Lunge', 'legs', 'strength', 'beginner', 'Step forward and lower the back knee towards the floor, then step through with the other leg.'],
  ['Leg Press', 'legs', 'strength', 'beginner', 'Push the platform away with the whole foot until the legs are almost straight. Do not lock the knees.'],
  ['Overhead Press', 'shoulders', 'strength', 'intermediate', 'Press the bar from the front of the shoulders to overhead while keeping the core tight.'],
  ['Lateral Raise', 'shoulders', 'strength', 'beginner', 'Raise light dumbbells to the sides up to shoulder height with slightly bent elbows.'],
  ['Barbell Curl', 'arms', 'strength', 'beginner', 'Curl the bar up while keeping the elbows close to the body, then lower it slowly.'],
  ['Triceps Dip', 'arms', 'strength', 'intermediate', 'On parallel bars, lower the body by bending the elbows to about 90° and push back up.'],
  ['Plank', 'core', 'mobility', 'beginner', 'Hold the body in a straight line on the forearms and toes. Count reps as 10-second holds.'],
  ['Hanging Leg Raise', 'core', 'strength', 'advanced', 'Hang from a bar and raise straight legs to hip height without swinging.'],
  ['Treadmill Run', 'cardio', 'cardio', 'beginner', 'Steady run on the treadmill. Log one set; reps = minutes.'],
  ['Rowing Machine', 'cardio', 'cardio', 'beginner', 'Push with the legs first, then pull the handle to the lower ribs. Reps = minutes.'],
  ['Kettlebell Swing', 'full body', 'strength', 'intermediate', 'Hinge at the hips and swing the kettlebell to chest height using the power of the hips.'],
];

// Workout templates: [title, minutes, mood, notes, [[exerciseName, sets, reps, kg], ...]]
const TEMPLATES = [
  ['Push day', 65, 'great', 'New bench press feeling — bar moved fast.', [['Barbell Bench Press', 4, 8, 60], ['Incline Dumbbell Press', 3, 10, 22], ['Overhead Press', 3, 8, 35], ['Lateral Raise', 3, 15, 8]]],
  ['Pull day', 60, 'good', 'Grip got tired on the last set of rows.', [['Deadlift', 3, 5, 100], ['Pull-up', 4, 8, 0], ['Seated Cable Row', 3, 12, 50], ['Barbell Curl', 3, 10, 25]]],
  ['Leg day', 70, 'tired', 'Slept badly, kept the weights moderate.', [['Back Squat', 4, 6, 80], ['Romanian Deadlift', 3, 10, 60], ['Walking Lunge', 3, 12, 14], ['Leg Press', 3, 12, 120]]],
  ['Full body', 50, 'good', '', [['Kettlebell Swing', 4, 15, 16], ['Push-up', 3, 20, 0], ['Lat Pulldown', 3, 12, 45], ['Plank', 3, 6, 0]]],
  ['Cardio & core', 45, 'ok', 'Easy recovery session.', [['Treadmill Run', 1, 25, 0], ['Hanging Leg Raise', 3, 10, 0], ['Plank', 3, 6, 0]]],
  ['Upper body', 55, 'great', 'Dips felt much easier than last week.', [['Barbell Bench Press', 3, 10, 55], ['Triceps Dip', 3, 10, 0], ['Lat Pulldown', 4, 10, 50], ['Barbell Curl', 3, 12, 22.5]]],
];

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected. Clearing old data…');
  await Promise.all([User.deleteMany({}), Exercise.deleteMany({}), Workout.deleteMany({})]);

  // create() (not insertMany) so the pre('save') hook hashes every password.
  const users = [];
  for (const u of USERS) users.push(await User.create(u));
  const [admin, dana, arman] = users;

  const exercises = await Exercise.create(
    EXERCISES.map(([name, muscleGroup, type, difficulty, description], i) => ({
      name, muscleGroup, type, difficulty, description,
      createdBy: i % 4 === 0 ? dana._id : admin._id,
    }))
  );
  const byName = Object.fromEntries(exercises.map((e) => [e.name, e._id]));

  // 18 workouts over the last ~6 weeks; weights grow a little to show progress.
  const workouts = [];
  for (let i = 0; i < 18; i++) {
    const [title, durationMin, mood, notes, rows] = TEMPLATES[i % TEMPLATES.length];
    const owner = i % 3 === 2 ? arman : dana; // Dana has 12 workouts, Arman has 6
    const progress = 1 - Math.floor(i / 6) * 0.05; // older workouts (bigger i) were a bit lighter
    workouts.push({
      title: `${title} #${Math.floor(i / TEMPLATES.length) + 1}`,
      date: daysAgo(i * 2 + 1),
      durationMin,
      mood,
      notes,
      user: owner._id,
      entries: rows.map(([name, sets, reps, kg]) => ({
        exercise: byName[name],
        sets,
        reps,
        weightKg: Math.round(kg * progress * 2) / 2, // round to 0.5 kg
      })),
    });
  }
  // create() again, so the pre('save') hook calculates totalVolume.
  await Workout.create(workouts);

  console.log(`Seeded ${users.length} users, ${exercises.length} exercises, ${workouts.length} workouts.`);
  console.log('Log in as admin@fitpulse.kz / admin123 or dana@fitpulse.kz / dana1234');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('Seeding failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
