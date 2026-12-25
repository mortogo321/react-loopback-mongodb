import { type ActionFunctionArgs, data, type RouteObject, redirect } from 'react-router';
import { api, type Todo, type User } from './api';
import { ErrorPage } from './error-page';
import { Layout } from './layout';
import { LogIn, SignUp } from './login';
import { EditTodo, NewTodo } from './todo-form';
import { TodoList } from './todo-list';

/** Sends a form, and then shows the list. The form shows an error itself, and keeps its input. */
async function sendForm(request: Request, method: string, path: string) {
  try {
    await api(method, path, Object.fromEntries(await request.formData()));
  } catch (error) {
    if (error instanceof Error) {
      // Without this status, the router loads the page again. If that fails too, the form is gone.
      return data(error.message, { status: 400 });
    }
    throw error;
  }
  return redirect('/todos');
}

async function changeTodo({ request, params }: ActionFunctionArgs) {
  const path = `/todos/${params.id}`;
  switch (request.method) {
    case 'PATCH':
      await api('PATCH', path, await request.json());
      return null;
    case 'DELETE':
      await api('DELETE', path);
      return null;
    default:
      return sendForm(request, 'PATCH', path);
  }
}

async function logOut() {
  await api('DELETE', '/session');
  return redirect('/login');
}

const toList = () => redirect('/todos');

export const routes: RouteObject[] = [
  {
    ErrorBoundary: ErrorPage,
    HydrateFallback: () => <p className="p-5 text-center">Loading…</p>,
    children: [
      {
        path: 'login',
        action: ({ request }) => sendForm(request, 'POST', '/session'),
        Component: LogIn,
      },
      {
        path: 'signup',
        action: ({ request }) => sendForm(request, 'POST', '/users'),
        Component: SignUp,
      },
      { path: 'logout', loader: toList, action: logOut },
      {
        loader: () => api<User>('GET', '/session'),
        Component: Layout,
        children: [
          {
            // A second time, so that an error on a page leaves the header where it is
            ErrorBoundary: ErrorPage,
            children: [
              { index: true, loader: toList },
              {
                path: 'todos',
                loader: () => api<Todo[]>('GET', '/todos'),
                Component: TodoList,
              },
              {
                path: 'todos/new',
                action: ({ request }) => sendForm(request, 'POST', '/todos'),
                Component: NewTodo,
              },
              {
                path: 'todos/:id',
                loader: ({ params }) => api<Todo>('GET', `/todos/${params.id}`),
                action: changeTodo,
                Component: EditTodo,
              },
            ],
          },
        ],
      },
    ],
  },
];
