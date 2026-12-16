const express = require('express');
const workouts = require('../controllers/workoutController');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();

// Workouts are personal, so every route needs a logged-in user.
router.use(requireLogin);

router.get('/', workouts.index);
router.get('/new', workouts.newForm);
router.post('/', workouts.create);
router.get('/:id', workouts.show);
router.get('/:id/edit', workouts.editForm);
router.put('/:id', workouts.update);
router.get('/:id/delete', workouts.confirmDelete);
router.delete('/:id', workouts.destroy);

module.exports = router;
