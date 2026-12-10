import { Router } from 'express';
import { deleteAccount, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateProfileUpdateBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.patch('/profile', protect, validateProfileUpdateBody, updateProfile);
router.delete('/account', protect, deleteAccount);

export default router;
