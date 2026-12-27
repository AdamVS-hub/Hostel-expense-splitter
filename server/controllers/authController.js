import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { startSession } from '../auth/session.js';

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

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

  res.status(201).json(publicUser(user));
}

export async function login(req, res) {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' ||
      !password || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Enter a valid email and password.' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  // Do comparable work for unknown emails and wrong passwords.
  if (!user) await bcrypt.hash(password, 12);
  if (!user || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }

  await startSession(user.id, res);
  res.json(publicUser(user));
}

export async function currentUser(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'Please sign in.' });
  // Let the browser schedule a fresh check without reading the HTTP-only cookie.
  const secondsLeft = req.sessionExpiresAt - Math.floor(Date.now() / 1000);
  if (secondsLeft <= 0) return res.status(401).json({ error: 'Please sign in.' });
  res.set('X-Session-Expires-In', String(secondsLeft));
  res.json(publicUser(user));
}
