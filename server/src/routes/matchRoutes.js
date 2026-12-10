import { Router } from 'express';
import {
  createMatch,
  deleteMatch,
  getMatchById,
  getMatchHistory,
} from '../controllers/matchController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateMatchBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.post('/', aiRateLimiter, validateMatchBody, createMatch);
router.get('/history', getMatchHistory);
router.get('/:id', getMatchById);
router.delete('/:id', deleteMatch);

export default router;
