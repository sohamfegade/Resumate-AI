import * as analysisService from '../services/analysisService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createAnalysis = asyncHandler(async (req, res) => {
  const result = await analysisService.runResumeAnalysis(req.user._id, req.params.id);

  res.status(201).json({
    success: true,
    message: 'Resume analysis completed successfully.',
    data: result,
  });
});

export const getAnalysis = asyncHandler(async (req, res) => {
  const result = await analysisService.getAnalysisById(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const getRecentAnalyses = asyncHandler(async (req, res) => {
  const analyses = await analysisService.listUserAnalyses(req.user._id, req.query.limit);

  res.status(200).json({
    success: true,
    data: { analyses },
  });
});

