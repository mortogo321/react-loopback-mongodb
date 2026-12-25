import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SessionRepository } from '../src/session.repository';
import { UserRepository } from '../src/user.repository';
import { Browser, startServer } from './browser';

const app = startServer('logins');
const password = 'correct horse';

test('signs up, logs out, and logs in again', async () => {
  const browser = new Browser(app);
  assert.deepEqual((await browser.signUp('Ann')).body, { username: 'ann' });
  assert.deepEqual((await browser.send('GET', '/api/session')).body, { username: 'ann' });

  const oldCookie = browser.cookie;
  assert.equal((await browser.send('DELETE', '/api/session')).status, 204);
  assert.equal(browser.cookie, 'session=');
  browser.cookie = oldCookie;
  assert.equal((await browser.send('GET', '/api/session')).status, 401);

  const login = await browser.send('POST', '/api/session', { username: 'ANN', password });
  assert.deepEqual(login.body, { username: 'ann' });
  assert.notEqual(browser.cookie, oldCookie);
  assert.equal((await browser.send('GET', '/api/session')).status, 200);
});

test('protects the cookie', async () => {
  const { cookie } = await new Browser(app).signUp('cookie');
  assert.match(cookie ?? '', /; Max-Age=604800; Path=\/; .*HttpOnly; SameSite=Strict$/);

  const user = { username: 'cookie', password };
  const https = { 'X-Forwarded-Proto': 'https' };
  const login = await new Browser(app).send('POST', '/api/session', user, https);
  assert.match(login.cookie ?? '', /; Secure/);
});

test('saves no passwords and no tokens', async () => {
  const browser = new Browser(app);
  await browser.signUp('secret');

  const users = await app.getRepository(UserRepository);
  const user = await users.findOne({ where: { username: 'secret' } });
  assert.match(user?.passwordHash ?? '', /^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  assert(!JSON.stringify(user).includes('argon2id'));

  const sessions = await app.getRepository(SessionRepository);
  const session = await sessions.findOne({ where: { userId: user?.id } });
  assert.match(session?.id ?? '', /^[0-9a-f]{64}$/);
  assert(!browser.cookie.includes(session?.id ?? ''));
});

test('gives each username to one user only', async () => {
  const names = ['twice', 'Twice', 'TWICE', 'tWice'];
  const answers = await Promise.all(names.map((name) => new Browser(app).signUp(name)));
  assert.deepEqual(answers.map(({ status }) => status).sort(), [200, 409, 409, 409]);
});

test('refuses names and passwords that are not allowed', async () => {
  const browser = new Browser(app);
  for (const [username, password] of [
    ['al', 'correct horse'],
    ['two words', 'correct horse'],
    ['a'.repeat(31), 'correct horse'],
    ['short', '1234567'],
    ['long', 'a'.repeat(201)],
  ] as const) {
    assert.equal((await browser.signUp(username, password)).status, 422, username);
  }
  const attack = { username: { $ne: '' }, password: { $ne: '' } };
  assert.equal((await browser.send('POST', '/api/session', attack)).status, 422);
  assert.equal((await browser.send('POST', '/api/session')).status, 400);
});

test('does not tell if a user exists', async () => {
  const browser = new Browser(app);
  await browser.signUp('exists');
  const login = (username: string) =>
    browser.send('POST', '/api/session', { username, password: 'wrong password' });
  const [known, unknown] = [await login('exists'), await login('missing')];
  assert.equal(known.status, 401);
  assert.deepEqual(known.body, unknown.body);
});

test('ends a session after 7 days', async () => {
  const browser = new Browser(app);
  await browser.signUp('late');
  const users = await app.getRepository(UserRepository);
  const user = await users.findOne({ where: { username: 'late' } });
  const sessions = await app.getRepository(SessionRepository);
  await sessions.updateAll({ expiresAt: new Date(Date.now() - 1000) }, { userId: user?.id });
  assert.equal((await browser.send('GET', '/api/session')).status, 401);

  // So that MongoDB deletes it
  const indexes = await sessions.dataSource.connector?.collection('Session').indexes();
  assert(indexes.some((index: object) => 'expireAfterSeconds' in index));
});

test('allows 10 tries per minute from one address', async () => {
  const browser = new Browser(app);
  const user = { username: 'limit', password: 'wrong password' };
  for (let i = 0; i < 10; i++) {
    assert.equal((await browser.send('POST', '/api/session', user)).status, 401);
  }
  const { status, body } = await browser.send('POST', '/api/session', user);
  assert.equal(status, 429);
  assert.equal(body.error.message, 'Too many tries. Please wait a minute.');
  assert.equal((await new Browser(app).send('POST', '/api/session', user)).status, 401);
});
