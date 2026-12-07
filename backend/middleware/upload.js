import multer from 'multer';
import { ALLOWED_MIME_TYPES, MAX_IMAGE_BYTES } from '../utilities/imageValidation.js';
import { AppError } from '../utilities/AppError.js';
import { MESSAGE_CODES } from '../utilities/messageCodes.js';

const storage = multer.memoryStorage();

export const uploadFlowerImage = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(mime)) {
      return cb(
        new AppError('Invalid image format. Only JPG, JPEG, PNG, and WebP files are allowed.', {
          statusCode: 400,
          code: MESSAGE_CODES.INVALID_IMAGE_FILE,
        })
      );
    }
    return cb(null, true);
  },
});
