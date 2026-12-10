import { ApiError } from '../utils/ApiError.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

/**
 * Validate registration request payload before hitting the service layer.
 */
export function validateRegisterBody(req, _res, next) {
  const { name, email, password } = req.body || {};
  const errors = {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.name = 'Full name must be at least 2 characters.';
  }
  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password || typeof password !== 'string' || password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please check the highlighted fields.', errors));
  }
  return next();
}

/**
 * Validate login request payload before checking credentials.
 */
export function validateLoginBody(req, _res, next) {
  const { email, password } = req.body || {};
  const errors = {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password || typeof password !== 'string') {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please provide your email and password.', errors));
  }
  return next();
}

/**
 * Validate profile update request payload.
 */
export function validateProfileUpdateBody(req, _res, next) {
  const { name, profile } = req.body || {};
  const errors = {};

  if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
    errors.name = 'Full name must be at least 2 characters.';
  }

  if (profile && typeof profile === 'object') {
    const urlFields = ['linkedinUrl', 'portfolioUrl'];
    for (const field of urlFields) {
      const value = profile[field];
      if (typeof value === 'string' && value.trim()) {
        try {
          const parsed = new URL(value.trim());
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            errors[field] = 'URL must begin with http:// or https://';
          }
        } catch {
          errors[field] = 'Please enter a valid URL (including https://).';
        }
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please fix the highlighted profile fields.', errors));
  }
  return next();
}

const ALLOWED_EMPLOYMENT_TYPES = new Set([
  'full-time',
  'part-time',
  'contract',
  'internship',
  'remote',
]);

/**
 * Validate job matching request body and cap prompt-sized fields.
 */
export function validateMatchBody(req, _res, next) {
  const { resumeId, jobTitle, company, employmentType, jobDescriptionText } = req.body || {};
  const errors = {};

  if (!resumeId || typeof resumeId !== 'string' || !resumeId.trim()) {
    errors.resumeId = 'Please select an uploaded resume to match.';
  }

  if (!jobDescriptionText || typeof jobDescriptionText !== 'string' || jobDescriptionText.trim().length < 30) {
    errors.jobDescriptionText = 'Please paste a job description (at least 30 characters).';
  } else if (jobDescriptionText.length > 15000) {
    errors.jobDescriptionText = 'Job description cannot exceed 15,000 characters.';
  }

  if (jobTitle !== undefined && (typeof jobTitle !== 'string' || jobTitle.length > 140)) {
    errors.jobTitle = 'Job title cannot exceed 140 characters.';
  }

  if (company !== undefined && (typeof company !== 'string' || company.length > 120)) {
    errors.company = 'Company name cannot exceed 120 characters.';
  }

  if (employmentType !== undefined && !ALLOWED_EMPLOYMENT_TYPES.has(employmentType)) {
    errors.employmentType = 'Invalid employment type selected.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please check the highlighted job match fields.', errors));
  }
  return next();
}

/**
 * Validate AI resume improvement request body.
 */
export function validateImproveBody(req, _res, next) {
  const { targetRole, matchReportId } = req.body || {};
  const errors = {};

  if (targetRole !== undefined && (typeof targetRole !== 'string' || targetRole.length > 120)) {
    errors.targetRole = 'Target role cannot exceed 120 characters.';
  }

  if (matchReportId !== undefined && typeof matchReportId !== 'string') {
    errors.matchReportId = 'Invalid match report identifier.';
  }

  if (Object.keys(errors).length > 0) {
    return next(new ApiError(400, 'Please check your resume improvement parameters.', errors));
  }
  return next();
}

