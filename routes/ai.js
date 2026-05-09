const express = require('express');
const router = express.Router();
const { getFareEstimate, getRideDescription } = require('../controllers/aiController');
const auth = require('../middleware/auth');

router.post('/fare', auth, getFareEstimate);
router.post('/description', auth, getRideDescription);

module.exports = router;
