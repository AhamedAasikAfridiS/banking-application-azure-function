import express from 'express';
import multer from 'multer';
import * as authController from '../controllers/authController.js';
import * as kycController from '../controllers/kycController.js';
import { authenticateUser } from '../middleware/auth.js';

const router = express.Router();

// File upload middleware - limit to 10MB
const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'image/jpeg',
      'image/png',
      'application/pdf',
      'image/webp',
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, PDF, WebP allowed'));
    }
  },
});

// Profile routes (protected)
router.get('/profile', authenticateUser, authController.getProfile);
router.put('/profile', authenticateUser, authController.updateProfile);

// KYC routes (protected)
router.post(
  '/kyc/upload',
  authenticateUser,
  upload.single('document'),
  kycController.uploadKycDocument
);

router.get('/kyc', authenticateUser, kycController.getMyKycRecords);
router.get('/kyc/:id', authenticateUser, kycController.getKycRecord);
router.delete('/kyc/:id', authenticateUser, kycController.deleteKycRecord);

// Admin routes
router.get('/kyc-admin/all', authenticateUser, kycController.getAllKycRecords);

export default router;
