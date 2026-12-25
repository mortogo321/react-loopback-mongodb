/** Uses the running site like the page does: make smoke */

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const SITE = `http://localhost:${process.env.PORT || 8080}`;

let cookie = '';

async function send(method: string, path: string, body?: object) {
  const response = await fetch(SITE + path, {
    method,
    // The addresses of the page must work without one
    redirect: 'error',
    headers: { Cookie: cookie, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  cookie = response.headers.getSetCookie()[0]?.split(';')[0] ?? cookie;
  return response;
}

async function open(method: string, path: string, body?: object) {
  const response = await send(method, path, body);
  assert.ok(response.ok, `${method} ${path}: ${response.status} ${response.statusText}`);
  return response;
}

async function main() {
  for (const path of ['/', '/todos/new']) {
    const page = await (await open('GET', path)).text();
    const script = /<script[^>]* src="([^"]+\.js)"/.exec(page)?.[1];
    assert.ok(script, `${path} has no script`);
    const type = (await open('GET', script)).headers.get('Content-Type');
    assert.match(type ?? '', /javascript/);
  }

  const user = { username: `smoke-${randomUUID().slice(0, 8)}`, password: randomUUID() };
  await open('POST', '/api/users', user);
  await open('DELETE', '/api/session');
  assert.equal((await send('GET', '/api/todos')).status, 401);
  await open('POST', '/api/session', user);

  const todo = { title: 'Check the site', dueDate: '2026-12-31' };
  const { id } = (await (await open('POST', '/api/todos', todo)).json()) as { id: string };
  await open('PATCH', `/api/todos/${id}`, { done: true });
  const saved = await (await open('GET', '/api/todos')).json();
  assert.deepEqual(saved, [{ ...todo, id, description: '', done: true }]);
  await open('DELETE', `/api/todos/${id}`);
  assert.deepEqual(await (await open('GET', '/api/todos')).json(), []);

  console.log(`Everything works. The user ${user.username} has added and deleted a todo.`);
}

void main();
