import app from './app.js';
import { connectDB } from './config/db.js';
import User from './models/User.js';

const port = process.env.PORT || 3000;

try {
  await connectDB();
  await User.init();
  console.log('Connected to MongoDB');
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
} catch {
  console.error('Server startup failed. Check MONGODB_URI, database access and user indexes.');
  process.exit(1);
}

