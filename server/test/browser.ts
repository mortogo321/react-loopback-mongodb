import { after, before } from 'node:test';
import { TodoApplication } from '../src/application';

/** Starts the server with an empty database. The test files run at the same time, so each has its own. */
export function startServer(name: string) {
  const app = new TodoApplication({
    host: '127.0.0.1',
    port: 0,
    mongodbUrl: `mongodb://localhost:27017/todos_test_${name}`,
    trustProxy: 'loopback',
  });
  before(async () => {
    await app.migrateSchema({ existingSchema: 'drop' });
    await app.start();
  });
  after(() => app.stop());
  return app;
}

let browsers = 0;

/** Keeps the session cookie. Each browser has its own address, because the server limits the logins. */
export class Browser {
  cookie = '';
  private readonly address = `192.0.2.${++browsers}`;

  constructor(private readonly app: TodoApplication) {}

  async send(method: string, path: string, body?: object, headers?: Record<string, string>) {
    const response = await fetch(`${this.app.restServer.url}${path}`, {
      method,
      headers: {
        Cookie: this.cookie,
        'X-Forwarded-For': this.address,
        ...(body && { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body: body && JSON.stringify(body),
    });
    const [cookie] = response.headers.getSetCookie();
    if (cookie) {
      this.cookie = cookie.split(';')[0] ?? '';
    }
    const text = await response.text();
    const isJson = response.headers.get('Content-Type')?.startsWith('application/json');
    return {
      status: response.status,
      headers: response.headers,
      cookie,
      body: isJson ? JSON.parse(text) : text,
    };
  }

  /** Creates a user, and logs in */
  async signUp(username: string, password = 'correct horse') {
    return this.send('POST', '/api/users', { username, password });
  }
}
