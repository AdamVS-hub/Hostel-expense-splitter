import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import bcrypt from 'bcrypt';
import app from '../app.js';
import User from '../models/User.js';

test('registration through the HTTP API', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const password = randomBytes(24).toString('hex');
  const account = { name: '  Alex  ', email: 'Alex@Example.org ', password };

  // Replace only the database write. Mongoose still validates and prepares the document.
  let saved;
  t.mock.method(User.collection, 'insertOne', async (doc) => {
    if (saved?.email === doc.email) throw Object.assign(new Error(), { code: 11000 });
    saved = doc;
    return { acknowledged: true, insertedId: doc._id };
  });

  async function register(body) {
    const res = await fetch(base + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    assert.ok(!JSON.stringify(data).includes(password));
    assert.ok(!saved || !JSON.stringify(data).includes(saved.passwordHash));
    return { status: res.status, data };
  }

  await t.test('rejects invalid fields before writing', async () => {
    for (const change of [{ name: ' ' }, { email: 'invalid' }, { password: null },
      { password: password.slice(0, 5) }, { password: password.repeat(2) }]) {
      assert.equal((await register({ ...account, ...change })).status, 400);
    }
    assert.ok(!saved);
  });

  await t.test('stores a bcrypt hash and returns only public fields', async () => {
    const { status, data } = await register(account);
    assert.equal(status, 201);
    assert.deepEqual(Object.keys(data).sort(), ['email', 'id', 'name']);
    assert.equal(data.name, 'Alex');
    assert.equal(data.email, 'alex@example.org');
    assert.equal(data.id, String(saved._id));
    assert.ok(!('password' in saved));
    assert.ok(await bcrypt.compare(password, saved.passwordHash));
  });

  await t.test('handles a duplicate email with different casing', async () => {
    assert.ok(User.schema.path('email').options.unique);
    const result = await register({ ...account, email: 'alex@example.org' });
    assert.equal(result.status, 409);
    assert.deepEqual(Object.keys(result.data), ['error']);
  });

  await t.test('health check remains available', async () => {
    const res = await fetch(base + '/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  });
});
