const Task = require('../models/Task.model');
const Sprint = require('../models/Sprint.model');
const User = require('../models/User.model');
const Meeting = require('../models/Meeting.model');
const Feedback = require('../models/Feedback.model');
const aiService = require('../services/ai.service');

// POST /api/ai/plan-sprint
const planSprint = async (req, res, next) => {
  try {
    const { projectId, sprintId, sprintCapacity, sprintGoal } = req.body;

    const [backlogTasks, teamMembers, completedSprints] = await Promise.all([
      Task.find({
        project: projectId,
        status: { $in: ['backlog', 'todo'] },
        $or: [{ sprint: null }, { sprint: sprintId }],
      }).sort({ priority: 1, storyPoints: -1 }),
      User.find({ projects: projectId, isActive: true }),
      Sprint.find({ project: projectId, status: 'completed' }).sort({ endDate: -1 }).limit(5),
    ]);

    const velocityHistory = completedSprints.map((s) => s.velocity || 0);
    const existingAssignments = {};
    teamMembers.forEach((m) => { existingAssignments[m._id.toString()] = []; });

    const teamData = teamMembers.map((m) => ({
      _id: m._id.toString(),
      name: m.name,
      role: m.role,
      skills: m.skills,
      availablePoints: Math.max(0, (m.capacity || 40) - (m.currentLoad || 0)),
    }));

    const result = await aiService.planSprint({
      backlogTasks,
      teamMembers: teamData,
      sprintCapacity: sprintCapacity || 60,
      sprintGoal,
      velocityHistory,
    });

    const assignedTasks = [];
    for (const suggestion of (result.selectedTasks || [])) {
      if (!suggestion.taskId) continue;
      const task = await Task.findById(suggestion.taskId);
      if (!task) continue;
      const updated = await Task.findByIdAndUpdate(
        task._id,
        {
          sprint: sprintId,
          status: 'todo',
          assignee: suggestion.assigneeId || task.assignee,
          aiAssigned: true,
          aiConfidenceScore: suggestion.confidenceScore || 0,
          aiAssignmentReason: suggestion.reason || task.aiAssignmentReason,
        },
        { new: true }
      );
      if (updated) assignedTasks.push(updated);
    }

    res.json({ success: true, plan: { ...result, assignedTasks } });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/assign-task
const assignTask = async (req, res, next) => {
  try {
    const { taskId, projectId, sprintId } = req.body;

    const [task, teamMembers] = await Promise.all([
      Task.findById(taskId),
      User.find({ projects: projectId, isActive: true }),
    ]);

    if (!task) return res.status(404).json({ message: 'Task not found' });

    const existingTasks = await Task.find({ sprint: sprintId, assignee: { $in: teamMembers.map((m) => m._id) } });
    const existingAssignments = {};
    existingTasks.forEach((t) => {
      const key = t.assignee.toString();
      if (!existingAssignments[key]) existingAssignments[key] = [];
      existingAssignments[key].push(t.title);
    });

    const result = await aiService.assignTask({ task, teamMembers, existingAssignments });

    res.json({ success: true, assignment: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/schedule-meetings
const scheduleMeetings = async (req, res, next) => {
  try {
    const { sprintId, projectId } = req.body;

    const [sprint, teamMembers, existingMeetings] = await Promise.all([
      Sprint.findById(sprintId),
      User.find({ projects: projectId, isActive: true }),
      Meeting.find({ sprint: sprintId }),
    ]);

    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

    const teamAvailability = teamMembers.map((m) => ({
      name: m.name,
      role: m.role,
      availableHours: '9:00 AM - 6:00 PM',
      timezone: 'Asia/Kolkata',
    }));

    const result = await aiService.scheduleMeetings({
      sprint,
      teamAvailability,
      existingMeetings,
      meetingTypes: ['standup', 'planning', 'review', 'retrospective', 'grooming'],
    });

    // Save AI-generated meetings
    const meetings = await Meeting.insertMany(
      result.map((m) => ({
        ...m,
        project: projectId,
        sprint: sprintId,
        organizer: req.user._id,
        attendees: teamMembers.map((u) => ({ user: u._id, status: 'pending' })),
        aiScheduled: true,
        aiSchedulingReason: m.reason,
      }))
    );

    res.json({ success: true, meetings });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/analyze-risks
const analyzeRisks = async (req, res, next) => {
  try {
    const { sprintId, projectId } = req.body;

    const [sprint, tasks, teamMembers] = await Promise.all([
      Sprint.findById(sprintId),
      Task.find({ sprint: sprintId }).populate('blockedBy'),
      User.find({ projects: projectId, isActive: true }),
    ]);

    if (!sprint) return res.status(404).json({ message: 'Sprint not found' });

    const teamLoad = teamMembers.map((m) => ({
      name: m.name,
      currentLoad: m.currentLoad || 0,
      capacity: m.capacity || 40,
    }));

    const result = await aiService.analyzeRisks({
      sprint: {
        ...sprint.toJSON(),
        daysRemaining: sprint.daysRemaining,
      },
      burndownData: sprint.burndownData,
      tasks,
      teamLoad,
    });

    res.json({ success: true, analysis: result });
  } catch (err) {
    next(err);
  }
};

// POST /api/ai/analyze-feedback
const analyzeFeedback = async (req, res, next) => {
  try {
    const { sprintId } = req.body;
    const feedbackList = await Feedback.find({ sprint: sprintId });
    if (!feedbackList.length) return res.status(400).json({ message: 'No feedback found for this sprint' });

    const result = await aiService.analyzeFeedback(feedbackList);
    res.json({ success: true, analysis: result });
  } catch (err) {
    next(err);
  }
};

// Assignment feedback loop: accept assignment-level feedback and return analysis/suggestions
const assignmentFeedback = async (req, res, next) => {
  try {
    const { feedbacks } = req.body; // [{ taskId, accepted: boolean, rating: 1-5, comment }]
    if (!Array.isArray(feedbacks) || !feedbacks.length) return res.status(400).json({ message: 'No feedback submitted' });

    const saved = [];
    for (const fb of feedbacks) {
      const task = await Task.findById(fb.taskId);
      if (!task) continue;
      const feedbackDoc = await Feedback.create({
        sprint: task.sprint || undefined,
        project: task.project || undefined,
        author: req.user._id,
        rating: Math.min(5, Math.max(1, fb.rating || (fb.accepted ? 5 : 2))),
        category: 'process',
        text: fb.comment || (fb.accepted ? 'Accepted' : 'Rejected'),
      });
      saved.push(feedbackDoc);
    }

    // Run quick analysis on collected feedback
    const analysis = await aiService.analyzeFeedback(saved);

    res.json({ success: true, analysis, savedCount: saved.length });
  } catch (err) { next(err); }
};

module.exports = { planSprint, assignTask, scheduleMeetings, analyzeRisks, analyzeFeedback, assignmentFeedback };
