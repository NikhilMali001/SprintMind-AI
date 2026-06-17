const Task = require('../models/Task.model');
const Sprint = require('../models/Sprint.model');
const User = require('../models/User.model');

// GET /api/tasks?project=&sprint=&status=&assignee=
const getTasks = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.project) filter.project = req.query.project;
    if (req.query.sprint) filter.sprint = req.query.sprint;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.assignee) filter.assignee = req.query.assignee;

    const tasks = await Task.find(filter)
      .populate('assignee', 'name avatar initials role')
      .populate('reporter', 'name avatar')
      .sort({ order: 1, createdAt: -1 });

    res.json({ success: true, count: tasks.length, tasks });
  } catch (err) {
    next(err);
  }
};

// GET /api/tasks/:id
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignee', 'name avatar role skills')
      .populate('reporter', 'name avatar')
      .populate('comments.author', 'name avatar');
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const task = await Task.create({ ...req.body, reporter: req.user._id });
    const populated = await task.populate('reporter', 'name avatar');
    const io = req.app.get('io');
    if (task.project) {
      io.to(task.project.toString()).emit('task-created', populated);
    }
    res.status(201).json({ success: true, task: populated });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('assignee', 'name avatar role')
      .populate('reporter', 'name avatar');
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Update sprint points if status changed to done
    if (req.body.status === 'done' && task.sprint) {
      await Sprint.findByIdAndUpdate(task.sprint, { $inc: { completedPoints: task.storyPoints } });
    }

    // Real-time broadcast
    const io = req.app.get('io');
    if (task.project) {
      io.to(task.project.toString()).emit('task-updated', task);
    }

    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/tasks/:id/move  — kanban drag-and-drop
const moveTask = async (req, res, next) => {
  try {
    const { status, order, sprint } = req.body;
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { status, order, ...(sprint !== undefined && { sprint }) },
      { new: true }
    ).populate('assignee', 'name avatar');

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const io = req.app.get('io');
    if (task.project) {
      io.to(task.project.toString()).emit('task-moved', task);
    }

    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    const io = req.app.get('io');
    if (task.project) {
      io.to(task.project.toString()).emit('task-deleted', { id: req.params.id });
    }

    res.json({ success: true, message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks/:id/comments
const addComment = async (req, res, next) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { $push: { comments: { author: req.user._id, text: req.body.text } } },
      { new: true }
    ).populate('comments.author', 'name avatar');

    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ success: true, task });
  } catch (err) {
    next(err);
  }
};

// POST /api/tasks/bulk-assign  — apply AI assignment results
const bulkAssign = async (req, res, next) => {
  try {
    const { assignments } = req.body; // [{ taskId, userId, reason, score }]
    const results = [];

    for (const a of assignments) {
      const task = await Task.findByIdAndUpdate(
        a.taskId,
        { assignee: a.userId, aiAssigned: true, aiConfidenceScore: a.score, aiAssignmentReason: a.reason },
        { new: true }
      ).populate('assignee', 'name avatar role');
      if (task) results.push(task);
    }

    // Update team load
    for (const a of assignments) {
      const tasks = await Task.find({ assignee: a.userId, sprint: { $ne: null }, status: { $ne: 'done' } });
      const totalPts = tasks.reduce((sum, t) => sum + (t.storyPoints || 0), 0);
      await User.findByIdAndUpdate(a.userId, { currentLoad: totalPts });
    }

    res.json({ success: true, assigned: results.length, tasks: results });
  } catch (err) {
    next(err);
  }
};

module.exports = { getTasks, getTask, createTask, updateTask, moveTask, deleteTask, addComment, bulkAssign };
