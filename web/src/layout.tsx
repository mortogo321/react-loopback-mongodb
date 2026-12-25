import { Form, Link, Outlet, ScrollRestoration, useLoaderData } from 'react-router';
import type { User } from './api';

export function Layout() {
  const { username } = useLoaderData<User>();
  return (
    <>
      <header className="navbar bg-body-tertiary border-bottom">
        <Form method="post" action="/logout" className="container justify-content-start gap-3">
          <Link to="/todos" className="navbar-brand me-auto">
            Todos
          </Link>
          <a href="/explorer/">API</a>
          <span>{username}</span>
          <button type="submit" className="btn btn-sm btn-outline-secondary">
            Log out
          </button>
        </Form>
      </header>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
