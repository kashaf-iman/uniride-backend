const db = require('../config/db');

// POST /api/messages
const sendMessage = async (req, res) => {
  try {
    const { receiver_id, ride_id, content } = req.body;
    const sender_id = req.user.id;

    if (!receiver_id || !content) {
      return res.status(400).json({ message: 'Receiver and content are required.' });
    }
    if (sender_id === parseInt(receiver_id)) {
      return res.status(400).json({ message: "You can't message yourself!" });
    }

    await db.query(
      'INSERT INTO messages (sender_id, receiver_id, ride_id, content) VALUES (?, ?, ?, ?)',
      [sender_id, receiver_id, ride_id || null, content]
    );

    res.status(201).json({ message: 'Message sent!' });
  } catch (err) {
    console.error('SendMessage error:', err);
    res.status(500).json({ message: 'Failed to send message.' });
  }
};

// GET /api/messages/:userId  — full conversation between me and that user
const getConversation = async (req, res) => {
  try {
    const me = req.user.id;
    const other = parseInt(req.params.userId);

    const [messages] = await db.query(
      `SELECT m.*, 
        s.name AS sender_name, 
        r.name AS receiver_name
       FROM messages m
       JOIN users s ON s.id = m.sender_id
       JOIN users r ON r.id = m.receiver_id
       WHERE (m.sender_id = ? AND m.receiver_id = ?)
          OR (m.sender_id = ? AND m.receiver_id = ?)
       ORDER BY m.created_at ASC`,
      [me, other, other, me]
    );

    res.json({ messages });
  } catch (err) {
    console.error('GetConversation error:', err);
    res.status(500).json({ message: 'Failed to fetch messages.' });
  }
};

// GET /api/messages  — list all my conversations (one row per person)
const getInbox = async (req, res) => {
  try {
    const me = req.user.id;

    const [rows] = await db.query(
      `SELECT 
        m.*,
        s.name AS sender_name,
        r.name AS receiver_name,
        IF(m.sender_id = ?, m.receiver_id, m.sender_id) AS other_user_id,
        IF(m.sender_id = ?, r.name, s.name) AS other_user_name
       FROM messages m
       JOIN users s ON s.id = m.sender_id
       JOIN users r ON r.id = m.receiver_id
       WHERE m.sender_id = ? OR m.receiver_id = ?
       ORDER BY m.created_at DESC`,
      [me, me, me, me]
    );

    // Deduplicate: keep only the latest message per conversation
    const seen = new Set();
    const inbox = rows.filter(row => {
      const key = Math.min(row.sender_id, row.receiver_id) + '-' + Math.max(row.sender_id, row.receiver_id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    res.json({ inbox });
  } catch (err) {
    console.error('GetInbox error:', err);
    res.status(500).json({ message: 'Failed to fetch inbox.' });
  }
};

module.exports = { sendMessage, getConversation, getInbox };