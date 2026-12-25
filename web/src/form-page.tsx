import type { ComponentProps, ReactNode } from 'react';
import { Form, useActionData, useNavigation } from 'react-router';

interface FormPageProps {
  title: string;
  button?: string;
  /** The way to another page */
  link: ReactNode;
  children: ReactNode;
}

/** Sends its fields to the action of the route, and shows the error if there is one */
export function FormPage({ title, button = title, link, children }: FormPageProps) {
  const error = useActionData<string>();
  const { state } = useNavigation();
  return (
    <main className="container py-4">
      <title>{title}</title>
      <div className="col-md-8 col-lg-6 mx-auto">
        <h1 className="h3 mb-4">{title}</h1>
        <Form method="post">
          {children}
          {error && (
            <p role="alert" className="alert alert-danger">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-primary" disabled={state !== 'idle'}>
            {button}
          </button>
        </Form>
        <p className="mt-3">{link}</p>
      </div>
    </main>
  );
}

interface FieldProps extends ComponentProps<'input'> {
  name: string;
  label: string;
  /** What the server accepts, if the label does not say it */
  rule?: string;
}

/** A field that must not be empty. The browser checks it before it sends the form. */
export function Field({ name, label, rule, ...input }: FieldProps) {
  return (
    <div className="mb-3">
      <label htmlFor={name} className="form-label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="form-control"
        required
        maxLength={200}
        title={rule}
        aria-describedby={rule && `${name}-rule`}
        {...input}
      />
      {rule && (
        <div id={`${name}-rule`} className="form-text">
          {rule}
        </div>
      )}
    </div>
  );
}
