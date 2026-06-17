const Sprint = require('../models/Sprint.model');
const Task = require('../models/Task.model');
const Project = require('../models/Project.model');

// GET /api/sprints?project=
const getSprints = async (req, res, next) => {
  try {
    const filter = req.query.project ? { project: req.query.project } : {};
    const sprints = await Sprint.find(filter).sort({ startDate: -1 }).populate('project', 'name key');
    res.json({ success: true, sprints });
  } catch (err) { next(err); }
};

// GET /api/sprints/:id
const getSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id).populate('project', 'name key members');
    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

    const tasks = await Task.find({ sprint: sprint._id })
      .populate('assignee', 'name avatar role')
      .sort({ order: 1 });

    res.json({ success: true, sprint, tasks });
  } catch (err) { next(err); }
};

// POST /api/sprints
const createSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.create(req.body);
    await Project.findByIdAndUpdate(req.body.project, { currentSprint: sprint._id });
    res.status(201).json({ success: true, sprint });
  } catch (err) { next(err); }
};

// PATCH /api/sprints/:id
const updateSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });
    res.json({ success: true, sprint });
  } catch (err) { next(err); }
};

// POST /api/sprints/:id/start
const startSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });
    if (sprint.status !== 'planning') return res.status(400).json({ message: 'Only planning sprints can be started' });

    const tasks = await Task.find({ sprint: sprint._id });
    const totalPts = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);

    sprint.status = 'active';
    sprint.plannedPoints = totalPts;
    sprint.burndownData = [{ date: new Date(), remainingPoints: totalPts, completedPoints: 0 }];
    await sprint.save();

    res.json({ success: true, sprint });
  } catch (err) { next(err); }
};

// POST /api/sprints/:id/complete
const completeSprint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

    const completedTasks = await Task.find({ sprint: sprint._id, status: 'done' });
    const completedPts = completedTasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);

    sprint.status = 'completed';
    sprint.completedPoints = completedPts;
    sprint.velocity = completedPts;
    await sprint.save();

    // Move incomplete tasks back to backlog
    await Task.updateMany(
      { sprint: sprint._id, status: { $ne: 'done' } },
      { sprint: null, status: 'backlog' }
    );

    res.json({ success: true, sprint });
  } catch (err) { next(err); }
};

// GET /api/sprints/:id/burndown
const getBurndown = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id).select('burndownData plannedPoints startDate endDate name');
    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });
    res.json({ success: true, burndown: sprint.burndownData, sprint });
  } catch (err) { next(err); }
};

// POST /api/sprints/:id/burndown  — daily cron also calls this
const recordBurndownPoint = async (req, res, next) => {
  try {
    const sprint = await Sprint.findById(req.params.id);
    if (!sprint || sprint.status !== 'active') return res.status(400).json({ message: 'No active sprint' });

    const doneTasks = await Task.find({ sprint: sprint._id, status: 'done' });
    const completedPts = doneTasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
    const remainingPts = (sprint.plannedPoints || 0) - completedPts;

    sprint.burndownData.push({ date: new Date(), remainingPoints: remainingPts, completedPoints: completedPts });
    sprint.completedPoints = completedPts;
    await sprint.save();

    res.json({ success: true, point: sprint.burndownData[sprint.burndownData.length - 1] });
  } catch (err) { next(err); }
};

module.exports = { getSprints, getSprint, createSprint, updateSprint, startSprint, completeSprint, getBurndown, recordBurndownPoint };
