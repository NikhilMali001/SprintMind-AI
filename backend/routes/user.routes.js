const express = require('express');
const { protect, authorize } = require('../middleware/auth.middleware');
const User = require('../models/User.model');

const router = express.Router();
router.use(protect);

// GET /api/users?project=
router.get('/', async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.project) filter.projects = req.query.project;
    const users = await User.find(filter).select('-password');
    res.json({ success: true, users });
  } catch (err) { next(err); }
});

// GET /api/users/:id
router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) { next(err); }
});

// PATCH /api/users/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const { name, skills, capacity, role, notifications } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, skills, capacity, role, notifications },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) { next(err); }
});

// PATCH /api/users/:id/join-project
router.patch('/:id/join-project', async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { projects: req.body.projectId } },
      { new: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (err) { next(err); }
});

module.exports = router;
