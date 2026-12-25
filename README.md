# React LoopBack MongoDB

[![CI](https://github.com/mortogo321/react-loopback-mongodb/actions/workflows/ci.yml/badge.svg)](https://github.com/mortogo321/react-loopback-mongodb/actions/workflows/ci.yml)
[![Node 26](https://img.shields.io/badge/node-26-5fa04e.svg)](https://nodejs.org/)
[![React 19](https://img.shields.io/badge/react-19-61dafb.svg)](https://react.dev/)
[![LoopBack 4](https://img.shields.io/badge/loopback-4-3f5dff.svg)](https://loopback.io/)
[![MongoDB 9](https://img.shields.io/badge/mongodb-9-47a248.svg)](https://www.mongodb.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A todo list with logins. Everyone can sign up, and sees only their own todos.

Built with React, React Router, LoopBack, MongoDB and TypeScript.

## Architecture

```mermaid
flowchart LR
    browser(["Browser<br>React page"]) <-->|":8080"| server["LoopBack<br>page, logins and API"]
    server <--> db[("MongoDB<br>users, sessions, todos")]
```

- **One server:** LoopBack serves the page and the API at the same address. So the API can refuse all
  other websites.
- **Logins:** the browser keeps a random token in a cookie that scripts cannot read. MongoDB only has
  a hash of it, and deletes the session after 7 days. Logging out ends it at once.
- **Passwords:** the server only saves a hash (Argon2id), and allows 10 tries per minute from one
  address.
- **Your own todos only:** the API gets the user from the session, never from the request, and
  searches only the todos of this user. For all others, it says that there is no such todo.
- **One set of rules:** the code says what a value must look like, for example in
  [todo.model.ts](server/src/todo.model.ts). LoopBack checks every request with these rules, and also
  makes the documentation of the API from them.

## Quick start

Needs Docker 25 or newer with Compose, and `make`.

```bash
make up      # build and start everything
```

Open http://localhost:8080, sign up, and add a todo. `make down` stops everything and keeps the data.

## API

Log in on the page, and open http://localhost:8080/explorer/ to try the API in the browser.

| Endpoint | What it does |
|---|---|
| `POST /api/users` | Creates a user, and logs in |
| `POST /api/session` | Logs in |
| `GET /api/session` | Shows who is logged in |
| `DELETE /api/session` | Logs out |
| `GET /api/todos` | Lists your todos. Open ones come first, sorted by day. |
| `POST /api/todos` | Adds a todo |
| `GET /api/todos/{id}` | Shows a todo |
| `PATCH /api/todos/{id}` | Changes a todo |
| `DELETE /api/todos/{id}` | Deletes a todo |
| `GET /health` | Shows that the server and MongoDB are running |

Only the first two and the last one work without a login. With `curl`, a file can keep the cookie:

```bash
curl -c cookies.txt http://localhost:8080/api/users --json '{"username": "ann", "password": "at least 8 characters"}'
curl -b cookies.txt http://localhost:8080/api/todos --json '{"title": "Water the plants", "dueDate": "2026-12-31"}'
curl -b cookies.txt http://localhost:8080/api/todos
```

Errors are JSON, with the reason in `error.message`:

| Status | Reason |
|---|---|
| 400 | The body is missing or not JSON, or the ID in the address is not valid |
| 401 | You are not logged in, or the username or the password is wrong |
| 404 | There is no such todo, or it belongs to somebody else |
| 409 | The username is taken, or you already have 1000 todos |
| 415 | The header `Content-Type: application/json` is missing |
| 422 | A field is missing or not valid. `error.details` says which one. |
| 429 | Too many tries to log in or sign up. Wait a minute. |
| 500 | Something in the server does not work, for example the database. The log has the reason. |

## Settings

All of them are optional. Docker Compose reads them from a file `.env` next to
[docker-compose.yml](docker-compose.yml). The deploy job in [ci.yml](.github/workflows/ci.yml) fills
them from the variables and secrets of the GitHub repository.

| Variable | Default | Meaning |
|---|---|---|
| `MONGODB_URL` | `mongodb://localhost:27017/todos` | Address and name of the database. In Docker Compose, the default is its own container. |
| `PORT` | `8080` | Port of the server. In Docker Compose, the one on your computer. |
| `HOST` | `localhost` | Address where the server listens. The Docker image sets it to `0.0.0.0`. |
| `TRUST_PROXY` | | Addresses of the proxies in front of the server, see below |

## Good to know

- **You need HTTPS to put it online.** Use a proxy like Caddy or nginx for it, and set `TRUST_PROXY`
  to its address, or to `uniquelocal` for all private networks, which includes those of Docker. Then
  the browser sends the cookie only with HTTPS, and the limit of 10 tries counts for each visitor.
  Without it, all visitors count as one.
- **The MongoDB of Docker Compose has no password.** Its port is only open on your own computer. For
  another MongoDB, put the user and the password into `MONGODB_URL`.
- **Nobody can reset a password.** The server knows no email addresses, so it cannot send a link.
- **A day is a text.** `2026-12-31` is the same day in every time zone. A date with a time is not.

## Development

Needs [Node](https://nodejs.org/) 26, [Bun](https://bun.sh/), Docker and `make`. Bun installs the
packages and starts the scripts. Node runs the server and the tests.

```bash
make setup    # install the dependencies
make server   # the API on port 8080, restarts after a change
make web      # in a second terminal: the page on http://localhost:5173
make lint     # Biome and TypeScript
make test     # starts MongoDB
make smoke    # checks a stack started with make up
```

`make server` uses the same port as `make up`, so stop that one first with `make down`.

```
server/src/
  application.ts          Puts everything together, and serves the page
  session.controller.ts   Signing up, logging in and out
  session.repository.ts   Sessions and their cookie
  session.strategy.ts     Finds the user of a request
  todo.controller.ts      The todos of the user who is logged in
  *.model.ts              What is in the database, and which values are allowed
  passwords.ts            Argon2id
server/test/smoke.ts      Uses the running site like the page does
web/src/
  routes.tsx              The addresses of the page, and what they load and save
  api.ts                  Sends the requests
```

The tests of the server use a real MongoDB, with databases of their own. CI also builds the image,
starts it, signs up, and uses the list.

## Upgrading from version 1

- **Do not use its login again.** Version 1 created the user `admin` with a password that everyone can
  read in this repository. Version 2 has no such user. Sign up instead.
- Version 2 starts with a new database, and does not read the old one, `react-loopback`.
- Page and API now have the same address, http://localhost:8080. Before, they were on the ports 3001
  and 3000.
- `/api/users/login` is now `/api/session`. It sets a cookie, and returns no token.
- The fields of a todo have new names: `desc` is `description`, `date` is `dueDate`, and `status` is
  `done`. The date has no time.
- The explorer moved from `/__explorer` to `/explorer/`, and needs a login.
- Nobody can manage other users any more, because there are no admins.

## License

MIT, see [LICENSE](LICENSE).
