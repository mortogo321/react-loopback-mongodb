import { Link } from 'react-router';
import { Field, FormPage } from './form-page';

const username = {
  name: 'username',
  label: 'Username',
  autoComplete: 'username',
  autoCapitalize: 'none',
  spellCheck: false,
};
const password = { name: 'password', label: 'Password', type: 'password' };

export function LogIn() {
  const link = (
    <>
      No account yet? <Link to="/signup">Sign up</Link>
    </>
  );
  return (
    <FormPage title="Log in" link={link}>
      <Field {...username} />
      <Field {...password} autoComplete="current-password" />
    </FormPage>
  );
}

export function SignUp() {
  const link = (
    <>
      Do you have an account? <Link to="/login">Log in</Link>
    </>
  );
  return (
    <FormPage title="Sign up" link={link}>
      <Field
        {...username}
        pattern="[\w.\-]{3,30}"
        rule="3 to 30 letters, numbers, dots, hyphens or underscores"
      />
      <Field {...password} autoComplete="new-password" minLength={8} rule="At least 8 characters" />
    </FormPage>
  );
}
