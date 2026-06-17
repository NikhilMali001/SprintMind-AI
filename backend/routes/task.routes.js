const express = require('express');
const { protect } = require('../middleware/auth.middleware');
const { getTasks, getTask, createTask, updateTask, moveTask, deleteTask, addComment, bulkAssign } = require('../controllers/task.controller');

const router = express.Router();
router.use(protect);
router.get('/', getTasks);
router.post('/', createTask);
router.post('/bulk-assign', bulkAssign);
router.get('/:id', getTask);
router.patch('/:id', updateTask);
router.patch('/:id/move', moveTask);
router.delete('/:id', deleteTask);
router.post('/:id/comments', addComment);
module.exports = router;
