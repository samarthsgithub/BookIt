import multer from 'multer';
import { AppError } from '../utils/AppError';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Files stay in memory (max 5 MB) and are streamed straight to Cloudinary; nothing touches the disk. */
export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(AppError.badRequest('Only JPG, PNG, WEBP or GIF images are allowed'));
  },
});
