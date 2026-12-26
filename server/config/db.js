import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri?.trim()) {
    throw new Error('Set MONGODB_URI before starting the server.');
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  } catch {
    // Driver errors can contain sensitive connection details.
    throw new Error('MongoDB connection failed. Check MONGODB_URI and database access.');
  }
}
