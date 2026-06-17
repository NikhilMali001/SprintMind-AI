const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User.model');
const { sendEmail } = require('../services/email.service');

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const buildUrl = (req, path) => `${req.protocol}://${req.get('host')}${path}`;

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { name, email, password, role, skills } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    const verificationToken = crypto.randomBytes(20).toString('hex');
    const user = await User.create({
      name,
      email,
      password,
      role,
      skills,
      verificationToken,
      verificationTokenExpires: Date.now() + 24 * 60 * 60 * 1000,
    });

    const token = signToken(user._id);
    const verificationUrl = buildUrl(req, `/api/auth/verify-email?token=${verificationToken}`);

    try {
      await sendEmail({
        to: email,
        subject: 'Verify your SprintMind AI account',
        text: `Confirm your email by visiting ${verificationUrl}`,
        html: `<p>Hi ${name},</p><p>Please verify your email by clicking the link below:</p><p><a href="${verificationUrl}">Verify email</a></p>`,
      });
    } catch (sendErr) {
      console.warn('Email verification not sent:', sendErr.message);
    }

    res.status(201).json({ success: true, token, user, verificationUrl });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    user.password = undefined;
    res.json({ success: true, token, user });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'No account found for that email' });

    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    const resetUrl = buildUrl(req, `/reset-password?token=${resetToken}`);
    try {
      await sendEmail({
        to: email,
        subject: 'Reset your SprintMind AI password',
        text: `Reset your password by visiting ${resetUrl}`,
        html: `<p>Hi ${user.name},</p><p>Reset your password by clicking the link below:</p><p><a href="${resetUrl}">Reset password</a></p>`,
      });
    } catch (sendErr) {
      console.warn('Password reset email not sent:', sendErr.message);
    }

    res.json({ success: true, message: 'Password reset email sent', resetUrl });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ message: 'Invalid or expired reset token' });

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const authToken = signToken(user._id);
    res.json({ success: true, token: authToken, message: 'Password reset successfully' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/verify-email
const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;
    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ message: 'Invalid or expired verification token' });

    user.emailVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save({ validateBeforeSave: false });

    res.json({ success: true, message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/profile
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/auth/profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, skills, capacity, notifications, avatar } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, skills, capacity, notifications, avatar },
      { new: true, runValidators: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/auth/update-password
const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    await user.save();
    const token = signToken(user._id);
    res.json({ success: true, token, message: 'Password updated' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  verifyEmail,
  getProfile,
  updateProfile,
  updatePassword,
};
