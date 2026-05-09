const express = require('express');
const router = express.Router();
const { getRides, postRide, getMyRides, getRideById, joinRide } = require('../controllers/ridesController');
const auth = require('../middleware/auth');

router.get('/', auth, getRides);
router.post('/', auth, postRide);
router.get('/mine', auth, getMyRides);       // must be before /:id
router.get('/:id', auth, getRideById);
router.post('/:id/join', auth, joinRide);

module.exports = router;
