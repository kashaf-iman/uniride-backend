const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const ridesRoutes = require('./routes/rides');
const ratingsRoutes = require('./routes/ratings');
const aiRoutes = require('./routes/ai');
const messagesRoutes = require('./routes/messages');

const app = express();

// ── Middleware ────────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
}));
app.use(express.json());

// ── Routes ────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/rides', ridesRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/messages', messagesRoutes);

// ── Health check ──────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    message: '🚗 UniRide API is running!',
    version: '1.0.0',
    endpoints: {
      auth: ['/api/auth/register', '/api/auth/login', '/api/auth/me'],
      rides: ['/api/rides', '/api/rides/mine', '/api/rides/:id', '/api/rides/:id/join'],
      ratings: ['/api/ratings'],
      ai: ['/api/ai/fare', '/api/ai/description'],
      messages: ['/api/messages', '/api/messages/:userId'],
    }
  });
});

// ── 404 handler ───────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ──────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error.' });
});

// ── Start server ──────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚗 UniRide backend running on http://localhost:${PORT}`);
  console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
});