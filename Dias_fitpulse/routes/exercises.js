const express = require('express');
const exercises = require('../controllers/exerciseController');
const importer = require('../controllers/importController');
const { requireLogin } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

// Anyone can browse the catalog; changing it requires an account.
router.get('/', exercises.index);
router.get('/new', requireLogin, exercises.newForm);
router.post('/', requireLogin, uploadImage, exercises.create);

// Public API integration (wger). Must be declared BEFORE "/:id",
// otherwise "import" would be treated as an exercise id.
router.get('/import', requireLogin, importer.browse);
router.post('/import', requireLogin, importer.importOne);

router.get('/:id', exercises.show);
router.get('/:id/edit', requireLogin, exercises.editForm);
router.put('/:id', requireLogin, uploadImage, exercises.update);
router.get('/:id/delete', requireLogin, exercises.confirmDelete);
router.delete('/:id', requireLogin, exercises.destroy);

module.exports = router;
