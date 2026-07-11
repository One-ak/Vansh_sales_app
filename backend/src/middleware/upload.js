import multer from "multer";
import { AppError } from "../utils/AppError.js";

const storage = multer.memoryStorage();

const allowedMimeTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "application/pdf"
]);

export const upload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 8
  },
  fileFilter(_req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new AppError("Only image and PDF uploads are allowed", 400));
    }

    return callback(null, true);
  }
});
