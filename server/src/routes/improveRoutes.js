import { Router } from 'express';
import {
  applyImprovements,
  getLatestImprovement,
  improveResume,
} from '../controllers/improveController.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateImproveBody } from '../middleware/validateMiddleware.js';

const router = Router();

router.use(protect);

router.get('/latest', getLatestImprovement);
router.post('/:id', aiRateLimiter, validateImproveBody, improveResume);
router.post('/:id/apply', applyImprovements);

export default router;
