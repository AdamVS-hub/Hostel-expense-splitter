import jwt from 'jsonwebtoken';
import Session from '../models/Session.js';

const lifetimeSeconds = 60 * 60;
const cookieName = 'hostel_session';
const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  path: '/api',
};

export function getSigningKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new Error('Set JWT_SECRET to 64 random hexadecimal characters before starting the server.');
  }
  return Buffer.from(secret, 'hex');
}

export async function startSession(userId, res) {
  const key = getSigningKey();
  const session = await Session.create({
    userId,
    expiresAt: new Date(Date.now() + lifetimeSeconds * 1000),
  });

  // sub identifies the user and jti identifies this particular login.
  const token = jwt.sign({ sub: userId, jti: session.id }, key, {
    algorithm: 'HS256',
    expiresIn: lifetimeSeconds,
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: lifetimeSeconds * 1000 });
}

function readSession(req) {
  const token = req.cookies?.[cookieName];
  if (typeof token !== 'string') return null;

  const key = getSigningKey();
  let claims;
  try {
    claims = jwt.verify(token, key, { algorithms: ['HS256'] });
  } catch {
    return null;
  }

  const validId = (id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
  if (!Number.isInteger(claims?.exp) || !validId(claims.sub) || !validId(claims.jti)) {
    return null;
  }
  return { filter: { _id: claims.jti, userId: claims.sub }, expiresAt: claims.exp };
}

export async function requireAuth(req, res, next) {
  const session = readSession(req);
  // MongoDB can take time to clean up expired records. Check expiry here too.
  if (!session || !await Session.exists({ ...session.filter, expiresAt: { $gt: new Date() } })) {
    return res.status(401).json({ error: 'Please sign in.' });
  }
  req.userId = session.filter.userId;
  req.sessionExpiresAt = session.expiresAt;
  next();
}

export async function endSession(req, res) {
  const session = readSession(req);
  if (session) await Session.deleteOne(session.filter);
  res.clearCookie(cookieName, cookieOptions);
  res.sendStatus(204);
}
