import { Router } from 'express';
import {
  createAnalysis,
  getAnalysis,
  getRecentAnalyses,
} from '../controllers/analysisController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getRecentAnalyses);
router.post('/:id', aiRateLimiter, createAnalysis);
router.get('/:id', getAnalysis);

export default router;

