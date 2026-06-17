const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const Feedback = require('../models/Feedback.model');

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.sprint) filter.sprint = req.query.sprint;
    if (req.query.project) filter.project = req.query.project;
    const feedbacks = await Feedback.find(filter)
      .populate('author', 'name avatar role')
      .sort({ createdAt: -1 });
    res.json({ success: true, feedbacks });
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const feedback = await Feedback.create({ ...req.body, author: req.user._id });
    res.status(201).json({ success: true, feedback });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await Feedback.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
