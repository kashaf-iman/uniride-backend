const db = require('../config/db');

// POST /api/ratings
const submitRating = async (req, res) => {
  try {
    const { rated_user_id, score, comment } = req.body;
    const rater_id = req.user.id;

    if (!rated_user_id || !score) {
      return res.status(400).json({ message: 'User ID and score are required.' });
    }

    if (score < 1 || score > 5) {
      return res.status(400).json({ message: 'Score must be between 1 and 5.' });
    }

    if (rater_id === parseInt(rated_user_id)) {
      return res.status(400).json({ message: "You can't rate yourself!" });
    }

    // Check rated user exists
    const [users] = await db.query('SELECT id FROM users WHERE id = ?', [rated_user_id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Insert rating
    await db.query(
      'INSERT INTO ratings (rater_id, rated_user_id, score, comment) VALUES (?, ?, ?, ?)',
      [rater_id, rated_user_id, score, comment || null]
    );

    // Update the user's average rating
    const [ratingStats] = await db.query(
      'SELECT AVG(score) AS avg_score, COUNT(*) AS total FROM ratings WHERE rated_user_id = ?',
      [rated_user_id]
    );

    await db.query(
      'UPDATE users SET rating_avg = ?, rating_count = ? WHERE id = ?',
      [parseFloat(ratingStats[0].avg_score).toFixed(2), ratingStats[0].total, rated_user_id]
    );

    res.status(201).json({ message: 'Rating submitted successfully! ⭐' });

  } catch (err) {
    console.error('SubmitRating error:', err);
    res.status(500).json({ message: 'Failed to submit rating.' });
  }
};

module.exports = { submitRating };
