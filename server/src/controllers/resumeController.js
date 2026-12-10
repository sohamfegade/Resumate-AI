import * as resumeService from '../services/resumeService.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please attach a PDF or DOCX resume file under the "resume" field.');
  }

  const resume = await resumeService.uploadAndProcessResume({
    userId: req.user._id,
    file: req.file,
    title: req.body?.title,
    targetRole: req.body?.targetRole,
  });

  res.status(201).json({
    success: true,
    message: 'Resume uploaded and text extracted successfully.',
    data: { resume },
  });
});

export const createResume = asyncHandler(async (req, res) => {
  const resume = await resumeService.createBuilderResume({
    userId: req.user._id,
    title: req.body?.title,
    targetRole: req.body?.targetRole,
    template: req.body?.template,
    sectionOrder: req.body?.sectionOrder,
    parsedData: req.body?.parsedData,
  });

  res.status(201).json({
    success: true,
    message: 'Resume saved successfully.',
    data: { resume },
  });
});

export const updateResume = asyncHandler(async (req, res) => {
  const resume = await resumeService.updateResumeById({
    userId: req.user._id,
    resumeId: req.params.id,
    title: req.body?.title,
    targetRole: req.body?.targetRole,
    template: req.body?.template,
    sectionOrder: req.body?.sectionOrder,
    parsedData: req.body?.parsedData,
  });

  res.status(200).json({
    success: true,
    message: 'Resume changes saved successfully.',
    data: { resume },
  });
});

export const getResumes = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const resumes = await resumeService.listUserResumes(req.user._id, { search, status });

  res.status(200).json({
    success: true,
    data: { resumes },
  });
});

export const getResumeById = asyncHandler(async (req, res) => {
  const result = await resumeService.getUserResumeById(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});

export const deleteResume = asyncHandler(async (req, res) => {
  const result = await resumeService.deleteUserResume(req.user._id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Resume and associated reports deleted successfully.',
    data: result,
  });
});
