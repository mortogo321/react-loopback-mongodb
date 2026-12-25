import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TodoRepository } from '../src/todo.repository';
import { UserRepository } from '../src/user.repository';
import { Browser, startServer } from './browser';

const app = startServer('todos');
const todo = { title: 'Water the plants', dueDate: '2026-12-31' };

async function newUser(username: string) {
  const browser = new Browser(app);
  assert.equal((await browser.signUp(username)).status, 200);
  return browser;
}

async function add(browser: Browser, body: object = todo) {
  const response = await browser.send('POST', '/api/todos', body);
  assert.equal(response.status, 200);
  return response.body;
}

test('adds, shows, changes and deletes a todo', async () => {
  const ann = await newUser('ann');
  const added = await add(ann);
  assert.deepEqual(added, { ...todo, id: added.id, description: '', done: false });
  const path = `/api/todos/${added.id}`;
  assert.deepEqual((await ann.send('GET', path)).body, added);

  assert.equal((await ann.send('PATCH', path, { done: true })).status, 204);
  assert.equal((await ann.send('PATCH', path, { description: 'All of them' })).status, 204);
  const changed = { ...added, description: 'All of them', done: true };
  assert.deepEqual((await ann.send('GET', path)).body, changed);

  assert.equal((await ann.send('DELETE', path)).status, 204);
  for (const [method, body] of [['GET'], ['PATCH', todo], ['DELETE']] as const) {
    assert.equal((await ann.send(method, path, body)).status, 404, method);
  }
});

test('lists the open todos first, sorted by day', async () => {
  const eve = await newUser('eve');
  await add(eve, { title: 'fourth', dueDate: '2026-01-02', done: true });
  await add(eve, { title: 'second', dueDate: '2026-02-01' });
  await add(eve, { title: 'third', dueDate: '2026-01-01', done: true });
  await add(eve, { title: 'first', dueDate: '2026-01-31' });

  const { body } = await eve.send('GET', '/api/todos');
  const titles = body.map(({ title }: { title: string }) => title);
  assert.deepEqual(titles, ['first', 'second', 'third', 'fourth']);
});

test('shows nobody the todos of other users', async () => {
  const [owner, bob] = [await newUser('owner'), await newUser('bob')];
  const { id } = await add(owner);
  assert.deepEqual((await bob.send('GET', '/api/todos')).body, []);
  for (const [method, body] of [['GET'], ['PATCH', { title: 'Mine' }], ['DELETE']] as const) {
    assert.equal((await bob.send(method, `/api/todos/${id}`, body)).status, 404, method);
  }
  assert.equal((await owner.send('GET', `/api/todos/${id}`)).body.title, todo.title);
});

test('refuses todos that are not valid', async () => {
  const ann = await newUser('careless');
  const { id } = await add(ann);
  for (const body of [
    { ...todo, title: ' ' },
    { ...todo, title: 'a'.repeat(201) },
    { ...todo, title: { $ne: '' } },
    { ...todo, description: 'a'.repeat(2001) },
    { ...todo, dueDate: '2026-02-29' },
    { ...todo, dueDate: '31.12.2026' },
    { ...todo, done: 'yes' },
    { ...todo, id: '0123456789abcdef01234567' },
    { ...todo, userId: '0123456789abcdef01234567' },
  ]) {
    const message = JSON.stringify(body).slice(0, 80);
    assert.equal((await ann.send('POST', '/api/todos', body)).status, 422, message);
    assert.equal((await ann.send('PATCH', `/api/todos/${id}`, body)).status, 422, message);
  }
  assert.equal((await ann.send('POST', '/api/todos', { title: 'No day' })).status, 422);
  assert.equal((await ann.send('POST', '/api/todos')).status, 400);
  assert.equal((await ann.send('GET', '/api/todos/1')).status, 400);
});

test('keeps a title that looks like an ID', async () => {
  const title = '0123456789abcdef01234567';
  const { id } = await add(await newUser('hex'), { ...todo, title });
  const todos = await app.getRepository(TodoRepository);
  const saved = await todos.dataSource.connector?.collection('Todo').findOne({ title });
  assert.equal(String(saved?._id), id);
});

test('allows 1000 todos for each user', async () => {
  const max = await newUser('max');
  const users = await app.getRepository(UserRepository);
  const user = await users.findOne({ where: { username: 'max' } });
  assert(user);
  const todos = await app.getRepository(TodoRepository);
  await todos.createAll(Array.from({ length: 999 }, () => ({ ...todo, userId: user.id })));

  assert.equal((await max.send('POST', '/api/todos', todo)).status, 200);
  assert.equal((await max.send('POST', '/api/todos', todo)).status, 409);
  assert.equal((await max.send('GET', '/api/todos')).body.length, 1000);
});
