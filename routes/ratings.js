const express = require('express');
const router = express.Router();
const { submitRating } = require('../controllers/ratingsController');
const auth = require('../middleware/auth');

router.post('/', auth, submitRating);

module.exports = router;
