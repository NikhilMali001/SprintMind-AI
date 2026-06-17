const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const Project = require('../models/Project.model');
const User = require('../models/User.model');

const router = express.Router();
router.use(protect);

// GET /api/projects
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.user': req.user._id })
      .populate('owner', 'name avatar')
      .populate('members.user', 'name avatar role')
      .populate('currentSprint');
    res.json({ success: true, projects });
  } catch (err) { next(err); }
});

// POST /api/projects
router.post('/', async (req, res, next) => {
  try {
    const { name, description, key, methodology, sprintDuration } = req.body;
    const project = await Project.create({
      name, description, key, methodology, sprintDuration,
      owner: req.user._id,
      members: [{ user: req.user._id, role: req.user.role }],
    });
    await User.findByIdAndUpdate(req.user._id, { $addToSet: { projects: project._id } });
    res.status(201).json({ success: true, project });
  } catch (err) { next(err); }
});

// GET /api/projects/:id
router.get('/:id', async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name avatar')
      .populate('members.user', 'name avatar role skills')
      .populate('currentSprint');
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json({ success: true, project });
  } catch (err) { next(err); }
});

// PATCH /api/projects/:id/invite
router.patch('/:id/invite', async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const project = await Project.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: { user: userId, role } } },
      { new: true }
    );
    await User.findByIdAndUpdate(userId, { $addToSet: { projects: req.params.id } });
    res.json({ success: true, project });
  } catch (err) { next(err); }
});

module.exports = router;
