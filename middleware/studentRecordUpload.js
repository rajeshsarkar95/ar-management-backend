const multer = require('multer');

const single = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const accepted = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!accepted.includes(file.mimetype)) {
      const error = new Error('Only PDF, JPEG, PNG, and WebP files are supported.');
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
}).single('file');

module.exports = (req, res, next) => {
  single(req, res, (error) => {
    if (error) {
      if (!error.statusCode) error.statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return next(error);
    }
    next();
  });
};
