import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import bcrypt from 'bcrypt';
import app from '../app.js';
import Group from '../models/Group.js';
import Session from '../models/Session.js';
import User from '../models/User.js';

test('private groups through the HTTP API', async (t) => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const password = randomBytes(24).toString('hex');
  const passwordHash = await bcrypt.hash(password, 12);
  const users = ['Alex', 'Sam'].map(name => new User({
    name, email: name.toLowerCase() + '@example.org', passwordHash,
  }));
  const sessions = [];
  const groups = [];
  const cursor = rows => ({ toArray: async () => rows });

  // Stand in for the database driver. An omitted membership filter matches every group.
  const matches = filter => group =>
    (!filter._id || group._id.equals(filter._id)) &&
    (!filter.members || group.members.some(id => id.equals(filter.members)));
  t.mock.method(Group.collection, 'find', filter => cursor(groups.filter(matches(filter))));
  t.mock.method(Group.collection, 'findOne', async filter => groups.find(matches(filter)) ?? null);
  t.mock.method(Group.collection, 'insertOne', async doc => {
    groups.push(doc);
    return { acknowledged: true, insertedId: doc._id };
  });
  t.mock.method(User.collection, 'findOne', async filter =>
    users.find(user => user.email === filter.email)?.toObject() ?? null);
  t.mock.method(User.collection, 'find', filter =>
    cursor(users.filter(user => filter._id.$in.some(id => id.equals(user._id)))
      .map(user => ({ _id: user._id, name: user.name }))));
  t.mock.method(Session.collection, 'insertOne', async doc => {
    sessions.push(doc);
    return { acknowledged: true, insertedId: doc._id };
  });
  t.mock.method(Session.collection, 'findOne', async filter =>
    sessions.find(s => s._id.equals(filter._id) && s.userId.equals(filter.userId)) ?? null);

  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const api = 'http://127.0.0.1:' + server.address().port + '/api';
  async function login(user) {
    const res = await fetch(api + '/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, password }),
    });
    assert.equal(res.status, 200);
    return res.headers.get('set-cookie').split(';')[0];
  }
  function request(cookie, path = '', body) {
    return fetch(api + '/groups' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: JSON.stringify(body),
    });
  }

  const [creator, outsider] = await Promise.all(users.map(login));
  await t.test('requires login and validates names', async () => {
    assert.equal((await request()).status, 401);
    assert.equal((await request(null, '', { name: 'Room 302' })).status, 401);
    for (const name of ['   ', 'x'.repeat(81), 123]) {
      assert.equal((await request(creator, '', { name })).status, 400);
    }
    assert.equal(groups.length, 0);
  });

  await t.test('creates a private group using only the signed-in identity', async () => {
    const res = await request(creator, '', {
      name: ' Room 302 ', createdBy: users[1].id, members: [users[1].id],
    });
    assert.equal(res.status, 201);
    const group = await res.json();
    assert.deepEqual(group, { id: String(groups[0]._id), name: 'Room 302', role: 'admin', memberCount: 1 });
    assert.deepEqual(await (await request(creator)).json(), [group]);
    const details = await request(creator, '/' + group.id);
    assert.equal(details.status, 200);
    const { members } = await details.json();
    assert.deepEqual(members, [{ id: users[0].id, name: 'Alex', role: 'admin' }]);
  });

  await t.test('an outsider cannot list or open the group', async () => {
    const path = '/' + groups[0]._id;
    assert.equal((await request(null, path)).status, 401);
    assert.deepEqual(await (await request(outsider)).json(), []);
    const forbidden = await request(outsider, path);
    assert.equal(forbidden.status, 404);
    assert.deepEqual(await forbidden.json(), { error: 'Group not found.' });
    assert.equal((await request(creator, '/invalid')).status, 404);
  });
});
