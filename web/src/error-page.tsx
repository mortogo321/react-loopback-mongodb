import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

export function ErrorPage() {
  const error = useRouteError();
  // The router itself only reports an address that does not exist
  const message = isRouteErrorResponse(error) ? 'There is no such page' : (error as Error).message;
  return (
    <main className="container py-5 text-center">
      <title>Error</title>
      <h1 className="h4 mb-4">{message}</h1>
      <Link to="/todos" className="btn btn-primary">
        Show the list
      </Link>
    </main>
  );
}
