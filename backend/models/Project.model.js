const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    key: { type: String, required: true, uppercase: true, trim: true }, // e.g. "SPRINT"
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['admin', 'pm', 'developer', 'designer', 'qa', 'devops'], default: 'developer' },
      },
    ],
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
    methodology: { type: String, enum: ['scrum', 'kanban', 'hybrid'], default: 'scrum' },
    sprintDuration: { type: Number, default: 14 }, // days
    currentSprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
