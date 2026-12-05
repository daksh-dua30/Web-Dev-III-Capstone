import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import WorkspaceMember from '../models/WorkspaceMember.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateToken } from '../utils/generateToken.js';
import { requireFields } from '../middleware/validate.js';

const AVATAR_COLORS = ['#2563EB', '#0F766E', '#4F46E5', '#B45309', '#BE123C', '#0369A1'];

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    jobTitle: user.jobTitle,
    avatarColor: user.avatarColor,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);
  const { name, email, password, jobTitle } = req.body;

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const avatarColor = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    jobTitle: jobTitle?.trim() || 'Team Member',
    avatarColor,
  });

  const token = generateToken(user._id);
  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'password']);
  const { email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id);
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const memberships = await WorkspaceMember.find({ userId: req.user._id })
    .populate('workspaceId', 'name slug description inviteCode ownerId createdAt')
    .sort({ joinedAt: 1 });

  const workspaces = memberships
    .filter((m) => m.workspaceId)
    .map((m) => ({
      workspace: m.workspaceId,
      role: m.role,
      joinedAt: m.joinedAt,
    }));

  res.json({
    success: true,
    user: sanitizeUser(req.user),
    workspaces,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);
  const { name, jobTitle, avatarColor } = req.body;

  req.user.name = name.trim();
  if (jobTitle !== undefined) {
    req.user.jobTitle = jobTitle.trim() || 'Team Member';
  }
  if (avatarColor && /^#[0-9A-Fa-f]{6}$/.test(avatarColor)) {
    req.user.avatarColor = avatarColor;
  }

  await req.user.save();

  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  requireFields(req.body, ['currentPassword', 'newPassword']);
  const { currentPassword, newPassword } = req.body;

  if (newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully',
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email']);
  const normalizedEmail = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    return res.json({
      success: true,
      message: 'If an account matches that email, a password reset code has been generated.',
    });
  }

  const resetToken = crypto.randomBytes(4).toString('hex').toUpperCase();
  user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  res.json({
    success: true,
    message: 'Password reset code generated. Use it within 30 minutes to set a new password.',
    resetToken,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  requireFields(req.body, ['email', 'token', 'newPassword']);
  const { email, token, newPassword } = req.body;

  if (newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters');
  }

  const hashedToken = crypto
    .createHash('sha256')
    .update(token.trim().toUpperCase())
    .digest('hex');

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired reset code');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset. You can now sign in.',
  });
});
