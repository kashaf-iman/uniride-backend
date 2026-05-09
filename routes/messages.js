const express = require('express');
const router = express.Router();
const { sendMessage, getConversation, getInbox } = require('../controllers/messagesController');
const auth = require('../middleware/auth');

router.post('/', auth, sendMessage);
router.get('/', auth, getInbox);
router.get('/:userId', auth, getConversation);

module.exports = router;