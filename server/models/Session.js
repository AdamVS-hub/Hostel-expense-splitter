import mongoose from 'mongoose';

// Each login gets a separate record so logging out affects only that session.
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export default mongoose.model('Session', sessionSchema);
