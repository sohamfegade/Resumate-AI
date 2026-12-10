import * as authService from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const updatedUser = await authService.updateUserProfile(req.user._id, req.body);

  res.status(200).json({
    success: true,
    message: 'Profile settings updated successfully.',
    data: { user: updatedUser },
  });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const result = await authService.deleteUserAccount(req.user._id, req.body?.password);

  res.status(200).json({
    success: true,
    message: 'Your account and all associated resume data have been permanently deleted.',
    data: result,
  });
});
