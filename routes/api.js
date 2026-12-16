const express = require('express');
const api = require('../controllers/apiController');

const router = express.Router();

// REST API — read-only JSON endpoints.
router.get('/stats', api.stats);
router.get('/exercises', api.listExercises);
router.get('/exercises/:id', api.getExercise);
router.get('/workouts', api.listWorkouts); // uses the session cookie, 401 if not logged in

module.exports = router;
