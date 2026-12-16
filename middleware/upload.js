const path = require('path');
const fs = require('fs');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_MB = 2;

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Timestamp + cleaned original name, so two uploads never overwrite each other
  // and the file name cannot contain "../" or spaces.
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-z0-9]+/gi, '-')
      .slice(0, 40);
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const multerUpload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    // Rejecting with an error lets us show a message instead of silently ignoring the file.
    return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'image'));
  },
}).single('image');

/**
 * Wraps multer so that an upload problem (too big, wrong type) does NOT
 * jump to the error page. Instead the message is stored in req.uploadError
 * and the controller re-renders the form with it, keeping the other values.
 */
function uploadImage(req, res, next) {
  multerUpload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      req.uploadError =
        err.code === 'LIMIT_FILE_SIZE'
          ? `Image must be smaller than ${MAX_SIZE_MB} MB`
          : 'Only JPG, PNG, WEBP or GIF images are allowed';
      return next();
    }
    return next(err); // unexpected error -> central error handler
  });
}

/** Deletes an uploaded file (used when a document is deleted or its image replaced). */
function removeUpload(imagePath) {
  if (!imagePath || !imagePath.startsWith('/uploads/')) return;
  const full = path.join(UPLOAD_DIR, path.basename(imagePath));
  fs.unlink(full, () => {}); // ignore "file not found"
}

module.exports = { uploadImage, removeUpload };
