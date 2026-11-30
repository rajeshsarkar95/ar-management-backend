const { randomBytes } = require("crypto");
const multer = require("multer");
const { MAX_FILE_SIZE, ACCEPTED_IMAGE_TYPES, ACCEPTED_DOC_TYPES } = require("../utils/admissionConstants");
const { uploadBuffer } = require("../utils/cloudinary");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, cb) {
    if (!/^APP-\d{4}-\d{4,}$/.test(req.params.id)) {
      return cb(new Error("Invalid application ID"));
    }
    const allowed = req.params.key === "photo" ? ACCEPTED_IMAGE_TYPES : ACCEPTED_DOC_TYPES;
    if (!allowed.includes(file.mimetype)) {
      const err = new Error(`Unsupported file type. Allowed: ${allowed.map((t) => t.split("/")[1]).join(", ")}`);
      err.code = "UNSUPPORTED_TYPE";
      return cb(err);
    }
    cb(null, true);
  },
});

const single = upload.single("file");
module.exports = (req, res, next) => {
  single(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return next();

    try {
      const result = await uploadBuffer(req.file.buffer, {
        folder: `admissions/${req.params.id}`,
        public_id: randomBytes(12).toString("hex"),
        resource_type: "image",
        type: "authenticated",
        allowed_formats: req.params.key === "photo" ? ["jpg", "png", "webp"] : ["pdf", "jpg", "png", "webp"],
      });

      req.file.publicId = result.public_id;
      req.file.format = result.format;
      delete req.file.buffer;
      next();
    } catch (uploadErr) {
      next(uploadErr);
    }
  });
};