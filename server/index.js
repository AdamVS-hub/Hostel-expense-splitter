import app from './app.js';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Session from './models/Session.js';
import Group from './models/Group.js';
import GroupInvite from './models/GroupInvite.js';
import { getSigningKey } from './auth/session.js';

const port = process.env.PORT || 3000;

// Fail before accepting requests if the signing key is missing or invalid.
getSigningKey();

try {
  await connectDB();
  await Promise.all([User.init(), Session.init(), Group.init(), GroupInvite.init()]);
  console.log('Connected to MongoDB');
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
} catch {
  console.error('Server startup failed. Check MONGODB_URI, database access and indexes.');
  process.exit(1);
}

