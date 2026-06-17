const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['standup', 'planning', 'review', 'retrospective', 'grooming', 'ad-hoc'],
      default: 'ad-hoc',
    },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint', default: null },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attendees: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
      },
    ],
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    duration: { type: Number }, // minutes, auto-calculated
    recurring: {
      enabled: { type: Boolean, default: false },
      frequency: { type: String, enum: ['daily', 'weekly', 'bi-weekly'], default: 'daily' },
      endDate: { type: Date, default: null },
    },
    meetingLink: { type: String, default: '' },
    agenda: { type: String, default: '' },
    notes: { type: String, default: '' },
    aiScheduled: { type: Boolean, default: false },
    aiSchedulingReason: { type: String, default: '' },
    status: { type: String, enum: ['scheduled', 'in-progress', 'completed', 'cancelled'], default: 'scheduled' },
    reminderSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

meetingSchema.pre('save', function (next) {
  if (this.startTime && this.endTime) {
    this.duration = Math.round((this.endTime - this.startTime) / (1000 * 60));
  }
  next();
});

module.exports = mongoose.model('Meeting', meetingSchema);
