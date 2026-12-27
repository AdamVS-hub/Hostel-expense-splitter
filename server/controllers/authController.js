import bcrypt from 'bcrypt';
import User from '../models/User.js';

export async function register(req, res) {
  const { name, email, password } = req.body ?? {};
  if (typeof name !== 'string' || typeof email !== 'string') {
    return res.status(400).json({ error: 'Enter a name and email address.' });
  }

  const user = new User({ name, email });
  try {
    await user.validate(['name', 'email']);
  } catch (error) {
    if (error.name !== 'ValidationError') throw error;
    return res.status(400).json({ error: 'Enter a valid name and email address.' });
  }

  if (typeof password !== 'string' || password.trim().length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Use at least 8 characters and at most 72 bytes for the password.' });
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  try {
    await user.save();
  } catch (error) {
    // MongoDB enforces uniqueness even when two requests arrive together.
    if (error.code === 11000) {
      return res.status(409).json({ error: 'Email already registered.' });
    }
    throw error;
  }

  res.status(201).json({ id: user.id, name: user.name, email: user.email });
}
