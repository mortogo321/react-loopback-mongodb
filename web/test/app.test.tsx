import { cleanup, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, expect, test, vi } from 'vitest';
import { routes } from '../src/routes';
import { newTodo, PASSWORD, server } from './server';

afterEach(cleanup);

/** Opens an address, and returns somebody who can click and type */
function open(address: string) {
  const router = createMemoryRouter(routes, { initialEntries: [address] });
  render(<RouterProvider router={router} />);
  return userEvent.setup();
}

const heading = (name: string) => screen.findByRole('heading', { name });
const button = (name: string) => screen.findByRole('button', { name });
const field = (name: string) => screen.findByLabelText<HTMLInputElement>(name);

test('asks for a login, and then shows the todos', async () => {
  Object.assign(server, { username: '', todos: [newTodo(1)] });
  const user = open('/todos');
  await heading('Log in');
  await user.type(await field('Username'), 'ann');
  await user.type(await field('Password'), PASSWORD);
  await user.click(await button('Log in'));

  await heading('Your todos');
  screen.getByText('Todo 1');
  screen.getByText('ann');
});

test('says why a login fails, and keeps the username', async () => {
  server.username = '';
  const user = open('/login');
  await user.type(await field('Username'), 'ann');
  await user.type(await field('Password'), 'wrong password');
  await user.click(await button('Log in'));

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toBe('The username or the password is wrong');
  expect((await field('Username')).value).toBe('ann');
});

test('signs up', async () => {
  server.username = '';
  const user = open('/login');
  await user.click(await screen.findByRole('link', { name: 'Sign up' }));
  await heading('Sign up');
  await user.type(await field('Username'), 'bob');
  await user.type(await field('Password'), PASSWORD);
  await user.click(await button('Sign up'));

  await heading('Your todos');
  screen.getByText('bob');
  screen.getByText('You have no todos yet.');
});

test('logs out', async () => {
  const user = open('/todos');
  await user.click(await button('Log out'));
  await heading('Log in');
  expect(server.username).toBe('');
});

test('adds a todo', async () => {
  const user = open('/todos');
  await user.click(await screen.findByRole('link', { name: 'Add a todo' }));
  await user.type(await field('Title'), 'Water the plants');
  await user.type(await field('Description'), 'All of them');
  await user.type(await field('Due date'), '2027-01-31');
  await user.click(await button('Save'));

  const item = await screen.findByRole('listitem');
  within(item).getByText('Water the plants');
  within(item).getByText('All of them');
  within(item).getByText(/31.*2027/);
});

test('changes a todo', async () => {
  server.todos = [newTodo(1), newTodo(2, { description: 'Old', done: true })];
  const user = open('/todos');
  await user.click(await screen.findByRole('link', { name: 'Edit Todo 2' }));
  expect((await field('Title')).value).toBe('Todo 2');
  expect((await field('Due date')).value).toBe('2026-12-31');
  await user.clear(await field('Description'));
  await user.type(await field('Description'), 'New');
  await user.click(await button('Save'));

  await heading('Your todos');
  expect(server.todos).toEqual([newTodo(1), newTodo(2, { description: 'New', done: true })]);
});

test('marks a todo as done, and as open again', async () => {
  server.todos = [newTodo(1)];
  const user = open('/todos');
  for (const done of [true, false]) {
    await user.click(await field('Todo 1'));
    expect((await field('Todo 1')).checked).toBe(done);
    await vi.waitFor(() => expect(server.todos).toEqual([newTodo(1, { done })]));
  }
});

test('deletes a todo only after a question', async () => {
  server.todos = [newTodo(1), newTodo(2)];
  const user = open('/todos');
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.stubGlobal('confirm', confirm);

  await user.click(await button('Delete Todo 1'));
  expect(confirm).toHaveBeenCalledWith('Delete “Todo 1”?');
  expect(server.todos).toHaveLength(2);

  await user.click(await button('Delete Todo 1'));
  await vi.waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1));
  expect(server.todos).toEqual([newTodo(2)]);
});

test('keeps what was typed if the server does not answer', async () => {
  const user = open('/todos/new');
  await user.type(await field('Title'), 'Water the plants');
  await user.type(await field('Due date'), '2026-12-31');
  server.isDown = true;
  await user.click(await button('Save'));

  const alert = await screen.findByRole('alert');
  expect(alert.textContent).toBe('The server does not answer. Please try again.');
  expect((await field('Title')).value).toBe('Water the plants');

  server.isDown = false;
  await user.click(await button('Save'));
  await screen.findByText('Water the plants', { selector: 'label' });
});

test('asks for a login again when the session has ended', async () => {
  server.todos = [newTodo(1)];
  const user = open('/todos');
  await field('Todo 1');
  server.username = '';
  await user.click(await field('Todo 1'));
  await heading('Log in');
});

test('shows an error below the header, with a way back', async () => {
  const user = open('/todos/000000000000000000000009');
  await heading('There is no such todo');
  await button('Log out');
  await user.click(screen.getByRole('link', { name: 'Show the list' }));
  await heading('Your todos');
});

test('knows which pages exist', async () => {
  open('/nothing');
  await heading('There is no such page');
});

test('works again after the server was down', async () => {
  server.isDown = true;
  const user = open('/todos');
  await heading('The server does not answer. Please try again.');
  server.isDown = false;
  await user.click(screen.getByRole('link', { name: 'Show the list' }));
  await heading('Your todos');
});
