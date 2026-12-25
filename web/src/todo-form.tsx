import { Link, useLoaderData } from 'react-router';
import type { Todo } from './api';
import { Field, FormPage } from './form-page';

function TodoForm({ title, todo }: { title: string; todo?: Todo }) {
  return (
    <FormPage title={title} button="Save" link={<Link to="/todos">Back to the list</Link>}>
      <Field
        name="title"
        label="Title"
        pattern=".*\S.*"
        title="Not only spaces"
        defaultValue={todo?.title}
      />
      <div className="mb-3">
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          className="form-control"
          rows={4}
          maxLength={2000}
          defaultValue={todo?.description}
        />
      </div>
      {/* Without this maximum, the year can have 6 digits, so typing it does not end after 4 */}
      <Field
        name="dueDate"
        label="Due date"
        type="date"
        max="9999-12-31"
        defaultValue={todo?.dueDate}
      />
    </FormPage>
  );
}

export function NewTodo() {
  return <TodoForm title="Add a todo" />;
}

export function EditTodo() {
  return <TodoForm title="Edit the todo" todo={useLoaderData<Todo>()} />;
}
