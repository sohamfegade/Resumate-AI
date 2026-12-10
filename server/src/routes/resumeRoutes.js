import { Router } from 'express';
import {
  createResume,
  deleteResume,
  getResumeById,
  getResumes,
  updateResume,
  uploadResume,
} from '../controllers/resumeController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadSingleResume } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.post('/upload', uploadSingleResume, uploadResume);
router.post('/', createResume);
router.get('/', getResumes);
router.get('/:id', getResumeById);
router.put('/:id', updateResume);
router.delete('/:id', deleteResume);

export default router;
