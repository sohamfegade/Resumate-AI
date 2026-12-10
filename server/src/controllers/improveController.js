import * as improveService from '../services/improveService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const improveResume = asyncHandler(async (req, res) => {
  const { matchReportId, targetRole } = req.body || {};
  const result = await improveService.generateResumeImprovements({
    userId: req.user._id,
    resumeId: req.params.id,
    matchReportId,
    targetRole,
  });

  res.status(201).json({
    success: true,
    message: 'Resume improvement suggestions generated successfully.',
    data: result,
  });
});

export const getLatestImprovement = asyncHandler(async (req, res) => {
  const result = await improveService.getLatestImprovementForUser(
    req.user._id,
    req.query.resumeId
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const applyImprovements = asyncHandler(async (req, res) => {
  const { sections } = req.body || {};
  const result = await improveService.applyImprovementSections({
    userId: req.user._id,
    improvementId: req.params.id,
    sections: Array.isArray(sections) ? sections : ['all'],
  });

  res.status(200).json({
    success: true,
    message: 'Selected improvements applied to your saved resume.',
    data: result,
  });
});
