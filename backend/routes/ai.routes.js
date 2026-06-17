const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { planSprint, assignTask, scheduleMeetings, analyzeRisks, analyzeFeedback, assignmentFeedback } = require('../controllers/ai.controller');

const router = express.Router();
router.use(protect);
router.post('/plan-sprint', planSprint);
router.post('/assign-task', assignTask);
router.post('/schedule-meetings', scheduleMeetings);
router.post('/analyze-risks', analyzeRisks);
router.post('/analyze-feedback', analyzeFeedback);
router.post('/assignment-feedback', assignmentFeedback);
module.exports = router;
