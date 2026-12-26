import express from 'express';
import { connectDB } from './config/db.js';

const app = express();
const port = process.env.PORT || 3000;

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

try {
  await connectDB();
  console.log('Connected to MongoDB');
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

