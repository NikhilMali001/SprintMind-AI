const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const Meeting = require('../models/Meeting.model');

const router = express.Router();
router.use(protect);

// GET /api/meetings?project=&sprint=
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.project) filter.project = req.query.project;
    if (req.query.sprint) filter.sprint = req.query.sprint;
    const meetings = await Meeting.find(filter)
      .populate('organizer', 'name avatar')
      .populate('attendees.user', 'name avatar email')
      .sort({ startTime: 1 });
    res.json({ success: true, meetings });
  } catch (err) { next(err); }
});

// POST /api/meetings
router.post('/', async (req, res, next) => {
  try {
    const meeting = await Meeting.create({ ...req.body, organizer: req.user._id });
    const populated = await meeting.populate('organizer', 'name avatar');
    res.status(201).json({ success: true, meeting: populated });
  } catch (err) { next(err); }
});

// PATCH /api/meetings/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const meeting = await Meeting.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate('organizer', 'name avatar')
      .populate('attendees.user', 'name avatar');
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json({ success: true, meeting });
  } catch (err) { next(err); }
});

// PATCH /api/meetings/:id/rsvp
router.patch('/:id/rsvp', async (req, res, next) => {
  try {
    const { status } = req.body; // accepted | declined
    const meeting = await Meeting.findOneAndUpdate(
      { _id: req.params.id, 'attendees.user': req.user._id },
      { $set: { 'attendees.$.status': status } },
      { new: true }
    );
    if (!meeting) return res.status(404).json({ message: 'Meeting not found' });
    res.json({ success: true, meeting });
  } catch (err) { next(err); }
});

// DELETE /api/meetings/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Meeting.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Meeting deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
