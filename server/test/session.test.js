import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { getSigningKey } from '../auth/session.js';

test('sign-in sessions through the HTTP API', async (t) => {
  // Node runs this file in a separate test process. Use a throwaway key.
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const password = randomBytes(24).toString('hex');
  const user = new User({
    name: 'Alex',
    email: 'alex@example.org',
    passwordHash: await bcrypt.hash(password, 12),
  });

  // Substitute only the database calls. The app still signs and checks real JWTs.
  const sessions = new Map();
  t.mock.method(User.collection, 'findOne', async (filter, options) => {
    if (filter.email === user.email && options.projection?.passwordHash !== 0) {
      return user.toObject();
    }
    if (String(filter._id) === user.id) return user.toObject();
    return null;
  });
  t.mock.method(Session.collection, 'insertOne', async (doc) => {
    sessions.set(String(doc._id), doc);
    return { acknowledged: true, insertedId: doc._id };
  });
  t.mock.method(Session.collection, 'findOne', async (filter) => {
    const doc = sessions.get(String(filter._id));
    if (!doc || !doc.userId.equals(filter.userId) || doc.expiresAt <= filter.expiresAt.$gt) {
      return null;
    }
    return { _id: doc._id };
  });
  t.mock.method(Session.collection, 'deleteOne', async (filter) => {
    const doc = sessions.get(String(filter._id));
    const removed = doc?.userId.equals(filter.userId) && sessions.delete(String(filter._id));
    return { acknowledged: true, deletedCount: removed ? 1 : 0 };
  });

  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/api/auth';
  const credentials = { email: ' Alex@Example.Org ', password };
  const publicUser = { id: user.id, name: user.name, email: user.email };
  const login = (body = credentials) => fetch(base + '/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const me = (cookie) => fetch(base + '/me', { headers: cookie ? { cookie } : {} });
  const logout = (cookie) => fetch(base + '/logout', { method: 'POST', headers: { cookie } });

  await t.test('rejects malformed requests and incorrect credentials without a cookie', async () => {
    const malformed = await login({ ...credentials, email: {} });
    assert.equal(malformed.status, 400);
    const wrong = await login({ ...credentials, password: randomBytes(16).toString('hex') });
    const missing = await login({ ...credentials, email: 'missing@example.org' });
    for (const res of [wrong, missing]) {
      assert.equal(res.status, 401);
      assert.ok(!res.headers.has('set-cookie'));
      assert.ok((await res.json()).error === 'Incorrect email or password.');
    }
    assert.equal(sessions.size, 0);
  });

  await t.test('protects /me and sets a one-hour HTTP-only cookie on login', async () => {
    assert.equal((await me()).status, 401);
    const res = await login();
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.deepEqual(Object.keys(data).sort(), ['email', 'id', 'name']);
    assert.deepEqual(data, publicUser);
    const header = res.headers.get('set-cookie');
    assert.ok(header.includes('HttpOnly') && header.includes('SameSite=Strict'));
    assert.ok(header.includes('Path=/api') && header.includes('Max-Age=3600'));
    assert.equal(header.includes('Secure'), process.env.NODE_ENV === 'production');
    const cookie = header.split(';')[0];
    const claims = jwt.verify(cookie.split('=')[1], getSigningKey(), { algorithms: ['HS256'] });
    assert.equal(claims.exp - claims.iat, 3600);
    assert.equal(claims.sub, user.id);
    assert.deepEqual(Object.keys(claims).sort(), ['exp', 'iat', 'jti', 'sub']);
    const profile = await me(cookie);
    assert.equal(profile.status, 200);
    assert.equal(profile.headers.get('cache-control'), 'no-store');
    const secondsLeft = Number(profile.headers.get('x-session-expires-in'));
    assert.ok(secondsLeft > 0 && secondsLeft <= 3600);
    const body = await profile.json();
    assert.deepEqual(Object.keys(body).sort(), ['email', 'id', 'name']);
    assert.deepEqual(body, publicUser);

    const payload = { sub: user.id, jti: claims.jti };
    const expired = jwt.sign(payload, getSigningKey(), { expiresIn: -1 });
    const invalid = jwt.sign(payload, randomBytes(32), { expiresIn: 3600 });
    for (const token of [expired, invalid]) {
      assert.equal((await me('hostel_session=' + token)).status, 401);
    }
    sessions.get(claims.jti).expiresAt = new Date(0);
    assert.equal((await me(cookie)).status, 401);
  });

  await t.test('logout clears the cookie and revokes only the current session', async () => {
    const first = (await login()).headers.get('set-cookie').split(';')[0];
    const second = (await login()).headers.get('set-cookie').split(';')[0];
    const res = await logout(first);
    assert.equal(res.status, 204);
    const cleared = res.headers.get('set-cookie');
    assert.ok(cleared.startsWith('hostel_session=;') && cleared.includes('Path=/api'));
    assert.equal((await me(first)).status, 401);
    assert.equal((await me(second)).status, 200);
    assert.equal((await logout(first)).status, 204);
  });
});
