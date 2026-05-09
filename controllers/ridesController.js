const db = require('../config/db');

// GET /api/rides?origin=&destination=&date=
const getRides = async (req, res) => {
  try {
    const { origin, destination, date } = req.query;

    let query = `
      SELECT 
        r.*,
        u.name AS driver_name,
        u.rating_avg AS driver_rating,
        u.phone AS driver_phone,
        (SELECT COUNT(*) FROM ride_passengers rp WHERE rp.ride_id = r.id) AS passengers_count
      FROM rides r
      JOIN users u ON r.driver_id = u.id
      WHERE r.status = 'active' AND r.available_seats > 0
    `;
    const params = [];

    if (origin) {
      query += ' AND r.origin LIKE ?';
      params.push(`%${origin}%`);
    }
    if (destination) {
      query += ' AND r.destination LIKE ?';
      params.push(`%${destination}%`);
    }
    if (date) {
      query += ' AND DATE(r.departure_time) = ?';
      params.push(date);
    }

    query += ' ORDER BY r.departure_time ASC';

    const [rides] = await db.query(query, params);
    res.json({ rides });

  } catch (err) {
    console.error('GetRides error:', err);
    res.status(500).json({ message: 'Failed to fetch rides.' });
  }
};

// POST /api/rides
const postRide = async (req, res) => {
  try {
    const { origin, destination, departure_time, total_seats, price_per_seat, vehicle, notes } = req.body;

    if (!origin || !destination || !departure_time || !price_per_seat) {
      return res.status(400).json({ message: 'Origin, destination, departure time and price are required.' });
    }

    const seats = parseInt(total_seats) || 3;

    const [result] = await db.query(
      `INSERT INTO rides (driver_id, origin, destination, departure_time, total_seats, available_seats, price_per_seat, vehicle, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, origin, destination, departure_time, seats, seats, price_per_seat, vehicle || null, notes || null]
    );

    const [newRide] = await db.query('SELECT * FROM rides WHERE id = ?', [result.insertId]);

    res.status(201).json({ message: 'Ride posted successfully!', ride: newRide[0] });

  } catch (err) {
    console.error('PostRide error:', err);
    res.status(500).json({ message: 'Failed to post ride.' });
  }
};

// GET /api/rides/mine
const getMyRides = async (req, res) => {
  try {
    // Rides posted by the user (as driver)
    const [driverRides] = await db.query(
      `SELECT r.*, 'driver' AS my_role,
        u.name AS driver_name, u.rating_avg AS driver_rating,
        (SELECT COUNT(*) FROM ride_passengers rp WHERE rp.ride_id = r.id) AS passengers_count
       FROM rides r
       JOIN users u ON r.driver_id = u.id
       WHERE r.driver_id = ?
       ORDER BY r.departure_time DESC`,
      [req.user.id]
    );

    // Rides joined by the user (as passenger)
    const [passengerRides] = await db.query(
      `SELECT r.*, 'passenger' AS my_role,
        u.name AS driver_name, u.rating_avg AS driver_rating,
        (SELECT COUNT(*) FROM ride_passengers rp WHERE rp.ride_id = r.id) AS passengers_count
       FROM rides r
       JOIN users u ON r.driver_id = u.id
       JOIN ride_passengers rpass ON rpass.ride_id = r.id
       WHERE rpass.passenger_id = ?
       ORDER BY r.departure_time DESC`,
      [req.user.id]
    );

    // Merge and sort by departure_time
    const allRides = [...driverRides, ...passengerRides].sort(
      (a, b) => new Date(b.departure_time) - new Date(a.departure_time)
    );

    res.json({ rides: allRides });

  } catch (err) {
    console.error('GetMyRides error:', err);
    res.status(500).json({ message: 'Failed to fetch your rides.' });
  }
};

// GET /api/rides/:id
const getRideById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rides] = await db.query(
      `SELECT r.*, u.name AS driver_name, u.rating_avg AS driver_rating, u.phone AS driver_phone
       FROM rides r
       JOIN users u ON r.driver_id = u.id
       WHERE r.id = ?`,
      [id]
    );

    if (rides.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    // Get passengers
    const [passengers] = await db.query(
      `SELECT u.id, u.name, u.rating_avg FROM ride_passengers rp
       JOIN users u ON u.id = rp.passenger_id
       WHERE rp.ride_id = ?`,
      [id]
    );

    res.json({ ...rides[0], passengers });

  } catch (err) {
    console.error('GetRideById error:', err);
    res.status(500).json({ message: 'Failed to fetch ride.' });
  }
};

// POST /api/rides/:id/join
const joinRide = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Get the ride
    const [rides] = await db.query('SELECT * FROM rides WHERE id = ?', [id]);
    if (rides.length === 0) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    const ride = rides[0];

    // Can't join your own ride
    if (ride.driver_id === userId) {
      return res.status(400).json({ message: "You can't join your own ride!" });
    }

    // Check available seats
    if (ride.available_seats <= 0 || ride.status !== 'active') {
      return res.status(400).json({ message: 'Sorry, this ride is full or no longer available.' });
    }

    // Check if already joined
    const [existing] = await db.query(
      'SELECT id FROM ride_passengers WHERE ride_id = ? AND passenger_id = ?',
      [id, userId]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: "You've already joined this ride!" });
    }

    // Join the ride
    await db.query(
      'INSERT INTO ride_passengers (ride_id, passenger_id) VALUES (?, ?)',
      [id, userId]
    );

    // Decrease available seats
    const newSeats = ride.available_seats - 1;
    const newStatus = newSeats === 0 ? 'full' : 'active';
    await db.query(
      'UPDATE rides SET available_seats = ?, status = ? WHERE id = ?',
      [newSeats, newStatus, id]
    );

    res.json({ message: 'Successfully joined the ride! 🚗' });

  } catch (err) {
    console.error('JoinRide error:', err);
    res.status(500).json({ message: 'Failed to join ride.' });
  }
};

module.exports = { getRides, postRide, getMyRides, getRideById, joinRide };
