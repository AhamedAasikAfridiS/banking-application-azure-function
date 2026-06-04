import express from 'express';
import * as authController from '../controllers/authController.js';
import { validateRegister, validateLogin, handleValidationErrors } from '../middleware/validation.js';
import { notAuthenticated } from '../middleware/auth.js';

const router = express.Router();

router.post(
  '/register',
  notAuthenticated,
  validateRegister,
  handleValidationErrors,
  authController.register
);

router.post(
  '/login',
  notAuthenticated,
  validateLogin,
  handleValidationErrors,
  authController.login
);

router.post('/logout', authController.logout);

export default router;
