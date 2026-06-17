const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'Sprint', required: true },
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    category: {
      type: String,
      enum: ['overall', 'process', 'collaboration', 'tooling', 'communication'],
      default: 'overall',
    },
    text: { type: String, required: true, maxlength: 1000 },
    tags: [{ type: String }],
    sentiment: { type: String, enum: ['positive', 'neutral', 'negative'], default: 'neutral' },
    aiAnalysis: { type: String, default: '' },
    isAnonymous: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Feedback', feedbackSchema);
