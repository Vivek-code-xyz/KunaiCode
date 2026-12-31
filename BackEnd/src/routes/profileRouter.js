import express from 'express';
import multer from 'multer';
import { getProfile, updateProfile, uploadAvatar, uploadBanner } from '../Controllers/profileController.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const profileRouter = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (req, file, cb) => {
        if (/image\/(jpeg|jpg|png|webp)/i.test(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Only JPEG, PNG, and WebP image formats are allowed"), false);
        }
    }
});

// All profile routes require an authenticated session
profileRouter.use(VarifyTokenMW);

profileRouter.get('/', getProfile);
profileRouter.patch('/', updateProfile);
profileRouter.post('/avatar', upload.single('avatar'), uploadAvatar);
profileRouter.post('/banner', upload.single('banner'), uploadBanner);

