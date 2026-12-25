import { Link, useFetcher, useLoaderData } from 'react-router';
import type { Todo } from './api';

// Without a time, it would be midnight in London, which is still the day before in America
const formatDay = (day: string) =>
  new Date(`${day}T00:00`).toLocaleDateString(undefined, { dateStyle: 'long' });

export function TodoList() {
  const todos = useLoaderData<Todo[]>();
  return (
    <main className="container py-4">
      <title>Todos</title>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h1 className="h3 mb-0">Your todos</h1>
        <Link to="/todos/new" className="btn btn-primary">
          Add a todo
        </Link>
      </div>
      {todos.length === 0 && <p>You have no todos yet.</p>}
      <ul className="list-group">
        {todos.map((todo) => (
          <TodoItem key={todo.id} todo={todo} />
        ))}
      </ul>
    </main>
  );
}

function TodoItem({ todo }: { todo: Todo }) {
  const { id, title, description, dueDate } = todo;
  const action = `/todos/${id}`;
  const fetcher = useFetcher();
  // Shows a change at once, and not only after the answer of the server
  const { done } = { ...todo, ...(fetcher.json as Partial<Todo> | undefined) };

  function toggle() {
    fetcher.submit({ done: !done }, { method: 'patch', action, encType: 'application/json' });
  }

  function remove() {
    if (confirm(`Delete “${title}”?`)) {
      fetcher.submit(null, { method: 'delete', action });
    }
  }

  return (
    <li className="list-group-item d-flex align-items-start gap-3 py-3">
      <input
        id={id}
        type="checkbox"
        className="form-check-input"
        checked={done}
        onChange={toggle}
      />
      <div className="flex-grow-1 text-break">
        <label
          htmlFor={id}
          className={done ? 'text-body-secondary text-decoration-line-through' : 'fw-semibold'}
        >
          {title}
        </label>
        {description && (
          <p className="mb-1" style={{ whiteSpace: 'pre-line' }}>
            {description}
          </p>
        )}
        <time dateTime={dueDate} className="d-block small text-body-secondary">
          {formatDay(dueDate)}
        </time>
      </div>
      <Link to={action} className="btn btn-sm btn-outline-secondary" aria-label={`Edit ${title}`}>
        Edit
      </Link>
      <button
        type="button"
        className="btn btn-sm btn-outline-danger"
        aria-label={`Delete ${title}`}
        disabled={fetcher.state !== 'idle'}
        onClick={remove}
      >
        Delete
      </button>
    </li>
  );
}
