import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { after, before, test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/user.js';

let server;
let base;

before(async () => {
  await mongoose.connect(env.MONGODB_URI, {
    dbName: 'taskflow_test_' + randomUUID().replaceAll('-', ''),
    serverSelectionTimeoutMS: 5000,
  });
  await User.init();
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api';
});

after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1) {
    try {
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  }
});

async function request(path, { method = 'GET', cookie, body, requestHeader = true } = {}) {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(requestHeader && { 'X-TaskFlow-Request': '1' }),
      ...(body && { 'Content-Type': 'application/json' }),
      ...(cookie && { Cookie: cookie }),
    },
    body: body && JSON.stringify(body),
  });
  const rawCookie = response.headers.get('set-cookie');
  return {
    status: response.status,
    cookie: rawCookie?.split(';')[0],
    rawCookie,
    data: response.status === 204 ? null : await response.json(),
  };
}

const owner = { name: 'Task Owner', email: 'owner@example.com', password: 'A-test-password!' };
const other = { name: 'Another User', email: 'other@example.com', password: 'Another-test-password!' };
const task = {
  title: 'Review release notes', description: 'Review the draft before release.',
  dueAt: '2030-03-01T09:00:00+01:00', priority: 'High', status: 'Pending',
};

test('validates accounts, hashes passwords, and signs users in and out', async () => {
  assert.equal((await request('/auth/me')).status, 401);
  assert.equal((await request('/auth/register', { method: 'POST', body: owner, requestHeader: false })).status, 403);
  assert.equal((await request('/auth/register', { method: 'POST', body: { ...owner, password: 'short' } })).status, 400);
  const account = await request('/auth/register', { method: 'POST', body: owner });
  assert.equal(account.status, 201);
  assert.match(account.rawCookie, /HttpOnly/);
  assert.match(account.rawCookie, /SameSite=Lax/);
  const stored = await User.findOne({ email: owner.email }).select('+passwordHash');
  assert.match(stored.passwordHash, /^\$2[aby]\$/);
  assert.equal(account.data.user.passwordHash, undefined);
  assert.equal((await request('/auth/register', { method: 'POST', body: owner })).status, 409);
  assert.equal((await request('/auth/login', { method: 'POST', body: { ...owner, name: undefined, password: 'incorrect' } })).status, 401);
  const login = await request('/auth/login', { method: 'POST', body: { email: owner.email.toUpperCase(), password: owner.password } });
  assert.equal(login.status, 200);
  assert.equal((await request('/auth/me', { cookie: login.cookie })).data.user.name, owner.name);
  const renamed = await request('/auth/profile', { method: 'PATCH', cookie: login.cookie, body: { name: 'New Name' } });
  assert.equal(renamed.data.user.name, 'New Name');
  const logout = await request('/auth/logout', { method: 'POST', cookie: login.cookie });
  assert.equal(logout.status, 200);
  assert.equal(logout.cookie, 'taskflow_session=');
});

test('persists task CRUD and status changes within the correct account', async () => {
  const { cookie: a } = await request('/auth/login', { method: 'POST', body: { email: owner.email, password: owner.password } });
  const { cookie: b } = await request('/auth/register', { method: 'POST', body: other });
  assert.equal((await request('/tasks')).status, 401);
  assert.equal((await request('/tasks', { method: 'POST', cookie: a, body: { ...task, dueAt: 'invalid' } })).status, 400);
  assert.equal((await request('/tasks', { method: 'POST', cookie: a, body: { ...task, user: 'injected' } })).status, 400);
  const result = await request('/tasks', { method: 'POST', cookie: a, body: task });
  assert.equal(result.status, 201);
  assert.equal(result.data.task.dueAt, '2030-03-01T08:00:00.000Z');
  assert.ok(result.data.task.createdAt);
  const url = '/tasks/' + result.data.task._id;
  assert.equal((await request('/tasks/not-an-id', { cookie: a })).status, 400);
  assert.equal((await request('/tasks', { cookie: a })).data.tasks.length, 1);
  assert.equal((await request('/tasks', { cookie: b })).data.tasks.length, 0);
  assert.equal((await request(url, { cookie: b })).status, 404);
  assert.equal((await request(url, { cookie: b, method: 'DELETE' })).status, 404);
  assert.equal((await request(url, { cookie: b, method: 'PUT', body: task })).status, 404);
  assert.equal((await request(url + '/status', { cookie: b, method: 'PATCH', body: { status: 'Completed' } })).status, 404);
  const updated = await request(url, { cookie: a, method: 'PUT', body: { ...task, title: 'Updated title', priority: 'Low' } });
  assert.equal(updated.data.task.title, 'Updated title');
  assert.equal(updated.data.task.createdAt, result.data.task.createdAt);
  const status = await request(url + '/status', { cookie: a, method: 'PATCH', body: { status: 'Completed' } });
  assert.equal(status.data.task.status, 'Completed');
  assert.equal((await request(url, { cookie: a })).data.task.priority, 'Low');
  assert.equal((await request(url, { cookie: a, method: 'DELETE' })).status, 204);
  assert.equal((await request(url, { cookie: a })).status, 404);
});

test('respects the demo flag and isolates sample workspaces', async () => {
  const result = await request('/auth/demo', { method: 'POST' });
  if (!env.DEMO_MODE) {
    assert.equal(result.status, 404);
    return;
  }
  assert.equal(result.status, 201);
  const second = await request('/auth/demo', { method: 'POST' });
  const firstTasks = (await request('/tasks', { cookie: result.cookie })).data.tasks;
  const secondTasks = (await request('/tasks', { cookie: second.cookie })).data.tasks;
  assert.equal(firstTasks.length, 12);
  assert.equal(secondTasks.length, 12);
  assert.notEqual(firstTasks[0]._id, secondTasks[0]._id);
});
