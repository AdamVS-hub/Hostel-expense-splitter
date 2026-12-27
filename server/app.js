import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import groupRoutes from './routes/groupRoutes.js';

const app = express();

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', cookieParser());
app.use('/api/auth', express.json({ limit: '10kb' }), authRoutes);
app.use('/api/groups', express.json({ limit: '10kb' }), groupRoutes);

// Never send or log raw errors that might contain credentials.
app.use((err, req, res, next) => {
  if (err.status === 413) return res.status(413).json({ error: 'Request too large.' });
  if (err.status === 400) return res.status(400).json({ error: 'Invalid request.' });
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

export default app;
