import { Router } from 'express';
import { getMe, login, logout, register } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateLoginBody, validateRegisterBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.post('/register', authRateLimiter, validateRegisterBody, register);
router.post('/login', authRateLimiter, validateLoginBody, login);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

export default router;

