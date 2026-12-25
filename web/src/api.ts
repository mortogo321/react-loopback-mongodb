import { redirect } from 'react-router';

export interface User {
  username: string;
}

export interface Todo {
  id: string;
  title: string;
  description: string;
  /** A day like 2026-12-31 */
  dueDate: string;
  done: boolean;
}

/** Sends a request to the server. The browser adds the cookie of the session. */
export async function api<T>(method: string, path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => undefined);

  if (response?.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T;
  }
  // The session has ended. Only for a login, it means that the password is wrong.
  if (response?.status === 401 && !(method === 'POST' && path === '/session')) {
    throw redirect('/login');
  }
  const answer = await response?.json().catch(() => undefined);
  throw new Error(answer?.error.message ?? 'The server does not answer. Please try again.');
}
