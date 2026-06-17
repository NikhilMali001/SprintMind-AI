const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { getSprints, getSprint, createSprint, updateSprint, startSprint, completeSprint, getBurndown, recordBurndownPoint } = require('../controllers/sprint.controller');

const router = express.Router();
router.use(protect);
router.get('/', getSprints);
router.post('/', createSprint);
router.get('/:id', getSprint);
router.patch('/:id', updateSprint);
router.post('/:id/start', startSprint);
router.post('/:id/complete', completeSprint);
router.get('/:id/burndown', getBurndown);
router.post('/:id/burndown', recordBurndownPoint);
module.exports = router;
