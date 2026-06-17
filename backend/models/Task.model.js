const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint', default: null },
    status: {
      type: String,
      enum: ['backlog', 'todo', 'in-progress', 'review', 'done'],
      default: 'backlog',
    },
    priority: { type: String, enum: ['critical', 'high', 'medium', 'low'], default: 'medium' },
    type: { type: String, enum: ['story', 'bug', 'task', 'epic', 'spike'], default: 'story' },
    storyPoints: { type: Number, default: 0, min: 0, max: 100 },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    labels: [{ type: String }],
    requiredSkills: [{ type: String }],
    dependencies: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    blockedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
    estimatedHours: { type: Number, default: 0 },
    loggedHours: { type: Number, default: 0 },
    dueDate: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    comments: [commentSchema],
    aiAssigned: { type: Boolean, default: false },
    aiConfidenceScore: { type: Number, default: null }, // 0-100
    aiAssignmentReason: { type: String, default: '' },
    order: { type: Number, default: 0 }, // for drag-and-drop ordering
  },
  { timestamps: true }
);

// Auto-set completedAt
taskSchema.pre('save', function (next) {
  if (this.isModified('status') && this.status === 'done' && !this.completedAt) {
    this.completedAt = new Date();
  }
  next();
});

taskSchema.index({ project: 1, sprint: 1, status: 1 });
taskSchema.index({ assignee: 1 });

module.exports = mongoose.model('Task', taskSchema);
