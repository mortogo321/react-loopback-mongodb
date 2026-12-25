import { beforeEach, vi } from 'vitest';
import type { Todo } from '../src/api';

export const PASSWORD = 'correct horse';

export const newTodo = (id: number, todo?: Partial<Todo>): Todo => ({
  id: String(id).padStart(24, '0'),
  title: `Todo ${id}`,
  description: '',
  dueDate: '2026-12-31',
  done: false,
  ...todo,
});

/** Answers the page like the real server, but keeps everything in memory */
export const server = {
  /** Who is logged in */
  username: '',
  todos: [] as Todo[],
  isDown: false,
};

beforeEach(() => {
  Object.assign(server, { username: 'ann', todos: [], isDown: false });
});

const refuse = (statusCode: number, message: string) =>
  Response.json({ error: { statusCode, message } }, { status: statusCode });

function answer(request: string, body: { username: string; password: string } & Partial<Todo>) {
  if (request === 'POST /api/users' && body.username === 'ann') {
    return refuse(409, 'This username is taken');
  }
  if (request === 'POST /api/session' && body.password !== PASSWORD) {
    return refuse(401, 'The username or the password is wrong');
  }
  if (request === 'POST /api/users' || request === 'POST /api/session') {
    server.username = body.username;
  }
  if (!server.username) {
    return refuse(401, 'Please log in');
  }
  if (request === 'DELETE /api/session') {
    server.username = '';
    return new Response(null, { status: 204 });
  }
  if (!request.includes('/api/todos')) {
    return Response.json({ username: server.username });
  }
  if (request === 'GET /api/todos') {
    return Response.json(server.todos);
  }
  if (request === 'POST /api/todos') {
    server.todos.push(newTodo(server.todos.length + 1, body));
    return Response.json(server.todos.at(-1));
  }

  const [method, path = ''] = request.split(' ');
  const todo = server.todos.find(({ id }) => path === `/api/todos/${id}`);
  if (!todo) {
    return refuse(404, 'There is no such todo');
  }
  if (method === 'GET') {
    return Response.json(todo);
  }
  if (method === 'PATCH') {
    Object.assign(todo, body);
  } else {
    server.todos = server.todos.filter((other) => other !== todo);
  }
  return new Response(null, { status: 204 });
}

vi.stubGlobal('fetch', async (path: string, { method, body }: RequestInit) => {
  if (server.isDown) {
    throw new TypeError('Failed to fetch');
  }
  return answer(`${method} ${path}`, body ? JSON.parse(String(body)) : {});
});
