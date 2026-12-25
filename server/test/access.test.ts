import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Browser, startServer } from './browser';

const app = startServer('access');

test('needs a login for every endpoint, except for these', async () => {
  const browser = new Browser(app);
  const open: string[] = [];
  const { paths } = await app.restServer.getApiSpec();
  for (const [path, operations] of Object.entries(paths)) {
    for (const method of Object.keys(operations)) {
      const address = path.replace('{id}', '0123456789abcdef01234567');
      const { status } = await browser.send(method.toUpperCase(), address);
      if (status !== 401) {
        open.push(`${method} ${path}`);
      }
    }
  }
  assert.deepEqual(open.sort(), ['get /health', 'post /api/session', 'post /api/users']);
  assert.equal((await browser.send('GET', '/explorer/')).status, 401);
  assert.equal((await browser.send('GET', '/explorer/openapi.json')).status, 401);
});

test('shows the explorer after the login', async () => {
  const browser = new Browser(app);
  await browser.signUp('ann');
  const page = await browser.send('GET', '/explorer/');
  assert.equal(page.status, 200);
  assert.match(
    page.headers.get('Content-Security-Policy') ?? '',
    /script-src 'self' 'unsafe-inline'/,
  );
  const spec = await browser.send('GET', '/explorer/openapi.json');
  assert.equal(spec.body.info.title, 'Todos');
});

test('does not let other websites use the API', async () => {
  const browser = new Browser(app);
  const origin = { Origin: 'https://example.com' };
  for (const method of ['GET', 'OPTIONS']) {
    const { headers } = await browser.send(method, '/api/todos', undefined, origin);
    assert.equal(headers.get('Access-Control-Allow-Origin'), null, method);
  }
});

test('protects the page, and does not save private answers in the browser', async () => {
  const { status, headers } = await new Browser(app).send('GET', '/api/nothing');
  assert.equal(status, 404);
  assert.equal(headers.get('Cache-Control'), 'no-store');
  assert.match(headers.get('Content-Security-Policy') ?? '', /script-src 'self';/);
  assert.equal(headers.get('X-Frame-Options'), 'DENY');
  assert.equal(headers.get('X-Powered-By'), null);
});
