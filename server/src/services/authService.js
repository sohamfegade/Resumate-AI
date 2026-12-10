import { Analysis } from '../models/Analysis.js';
import { ImprovementReport } from '../models/ImprovementReport.js';
import { JobDescription } from '../models/JobDescription.js';
import { MatchReport } from '../models/MatchReport.js';
import { Resume } from '../models/Resume.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signAccessToken } from './tokenService.js';

const ALLOWED_EXPERIENCE_LEVELS = ['student', 'entry', 'mid', 'senior', 'executive'];

/**
 * Register a new user account in MongoDB and issue a JWT token.
 */
export async function registerUser({ name, email, password, experienceLevel, targetRole }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const profileData = {};
  if (experienceLevel && ALLOWED_EXPERIENCE_LEVELS.includes(experienceLevel)) {
    profileData.experienceLevel = experienceLevel;
  }
  if (typeof targetRole === 'string' && targetRole.trim()) {
    profileData.targetRole = targetRole.trim();
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    profile: profileData,
    lastLoginAt: new Date(),
  });

  const token = signAccessToken(user._id.toString());
  return { user: user.toSafeObject(), token };
}

/**
 * Authenticate an existing user by email and password.
 */
export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAccessToken(user._id.toString());
  return { user: user.toSafeObject(), token };
}

/**
 * Retrieve the currently authenticated user's safe profile.
 */
export async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }
  return user.toSafeObject();
}

/**
 * Update a user's name and career profile fields.
 */
export async function updateUserProfile(userId, payload) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  if (typeof payload.name === 'string' && payload.name.trim()) {
    user.name = payload.name.trim();
  }

  const profileFields = [
    'headline',
    'currentRole',
    'targetRole',
    'experienceLevel',
    'location',
    'phone',
    'linkedinUrl',
    'portfolioUrl',
    'bio',
  ];

  if (payload.profile && typeof payload.profile === 'object') {
    for (const field of profileFields) {
      if (typeof payload.profile[field] === 'string') {
        if (field === 'experienceLevel' && !ALLOWED_EXPERIENCE_LEVELS.includes(payload.profile[field])) {
          throw new ApiError(400, 'Invalid experience level selected.');
        }
        user.profile[field] = payload.profile[field].trim();
      }
    }

    if (Array.isArray(payload.profile.skills)) {
      user.profile.skills = payload.profile.skills
        .map((skill) => String(skill).trim())
        .filter(Boolean)
        .slice(0, 40);
    }
  }

  await user.save();
  return user.toSafeObject();
}

/**
 * Permanently delete a user's account and all associated career records in MongoDB.
 */
export async function deleteUserAccount(userId, password) {
  if (!password || typeof password !== 'string') {
    throw new ApiError(400, 'Please enter your current password to confirm account deletion.');
  }

  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Incorrect password. Account deletion cancelled.');
  }

  await Promise.all([
    Analysis.deleteMany({ user: user._id }),
    MatchReport.deleteMany({ user: user._id }),
    JobDescription.deleteMany({ user: user._id }),
    ImprovementReport.deleteMany({ user: user._id }),
    Resume.deleteMany({ user: user._id }),
    User.deleteOne({ _id: user._id }),
  ]);

  return { deletedUserId: user._id.toString() };
}

