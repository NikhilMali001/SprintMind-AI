const mongoose = require('mongoose');

const burndownPointSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  remainingPoints: { type: Number, required: true },
  completedPoints: { type: Number, required: true },
});

const sprintSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    goal: { type: String, default: '' },
    status: { type: String, enum: ['planning', 'active', 'review', 'completed'], default: 'planning' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    capacity: { type: Number, default: 0 }, // total story points capacity
    plannedPoints: { type: Number, default: 0 },
    completedPoints: { type: Number, default: 0 },
    velocity: { type: Number, default: 0 },
    burndownData: [burndownPointSchema],
    aiPlanGenerated: { type: Boolean, default: false },
    aiSuggestions: { type: String, default: '' }, // AI-generated sprint goal/suggestions
    retrospective: {
      whatWentWell: [String],
      whatToImprove: [String],
      actionItems: [String],
    },
  },
  { timestamps: true }
);

// Virtual: days remaining
sprintSchema.virtual('daysRemaining').get(function () {
  const now = new Date();
  const diff = this.endDate - now;
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
});

// Virtual: completion %
sprintSchema.virtual('completionPercent').get(function () {
  if (!this.plannedPoints) return 0;
  return Math.round((this.completedPoints / this.plannedPoints) * 100);
});

sprintSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Sprint', sprintSchema);
