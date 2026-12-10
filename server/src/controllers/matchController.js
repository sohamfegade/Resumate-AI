import * as matchService from '../services/matchService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createMatch = asyncHandler(async (req, res) => {
  const { resumeId, jobTitle, company, employmentType, jobDescriptionText } = req.body;
  const result = await matchService.createJobMatch({
    userId: req.user._id,
    resumeId,
    jobTitle,
    company,
    employmentType,
    jobDescriptionText,
  });

  res.status(201).json({
    success: true,
    message: 'Job match analysis completed successfully.',
    data: result,
  });
});

export const getMatchHistory = asyncHandler(async (req, res) => {
  const reports = await matchService.listMatchHistory(req.user._id, req.query.limit);

  res.status(200).json({
    success: true,
    data: { reports },
  });
});

export const getMatchById = asyncHandler(async (req, res) => {
  const result = await matchService.getMatchReportById(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const deleteMatch = asyncHandler(async (req, res) => {
  const result = await matchService.deleteMatchReport(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Job match report deleted successfully.',
    data: result,
  });
});
