# TaskFlow — Smart Task Management System

TaskFlow is a personal productivity workspace for organizing daily tasks, monitoring deadlines, and tracking progress. It includes a responsive React dashboard, a Node.js and Express REST API, MongoDB persistence, and JWT authentication.

## Features

- Create, edit, and delete tasks with a title, description, deadline, priority, and status. Use the checkbox to complete or reopen a task.
- Search by task title, filter by priority, status, or due date, and sort by creation date or deadline.
- See recent tasks, overdue work, upcoming deadlines, and completion progress on the dashboard.
- Use light or dark mode on desktop and mobile. Registered users have separate workspaces.

**Stack** · React, Vite, Tailwind CSS, Lucide React, Node.js, Express, MongoDB, Mongoose, JWT, and bcrypt.

## Run locally

### Prerequisites

- Node.js 22.12 or newer and npm.
- A running MongoDB instance. A local MongoDB Community installation or a MongoDB Atlas connection both work.

Open a terminal in the `taskflow` project directory and install dependencies:

```sh
npm ci
```

Create `.env` from the example if it does not already exist, and generate a signing secret:

```sh
node -e "require('node:fs').copyFileSync('.env.example', '.env', require('node:fs').constants.COPYFILE_EXCL)"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `JWT_SECRET` in `.env`. Set `MONGODB_URI` if you use Atlas or a different database address. With MongoDB running, start the app:

```sh
npm run dev
```

Visit [localhost:5173](http://localhost:5173). The Vite server proxies API requests to Express on port 3000. Register to create an empty workspace.

For a single-server build:

```sh
npm run build
npm start
```

Visit [localhost:3000](http://localhost:3000). Express serves both the built client and the API.

## Demo data

Set `DEMO_MODE=true` in `.env` and restart the API. A fresh visit to `/` opens an isolated demo workspace populated with 12 sample tasks stored in MongoDB. An unauthenticated visit to `/login` offers a **Try a demo** button. Each demo creates a separate account and task set.

For a repeatable sign-in account, set `DEMO_EMAIL` and `DEMO_PASSWORD` in `.env`, then run:

```sh
npm run seed
```

Sign in using those values. Running the seed again keeps existing tasks for that account. Seed due dates are relative to the time the sample account is created.

## Configuration

| Variable | Default in the example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Express HTTP port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/taskflow` | MongoDB connection string and database |
| `JWT_SECRET` | Replace before starting | Random signing secret of at least 32 characters |
| `SESSION_COOKIE_SECURE` | `false` | Set to `true` when serving over HTTPS |
| `DEMO_MODE` | `false` | Enables isolated browser demo workspaces |
| `TRUST_PROXY_HOPS` | Unset | Set only to the known proxy hop count when behind a trusted reverse proxy |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | Unset | Optional seed account credentials |

For a public deployment, use HTTPS, set `NODE_ENV=production`, enable secure cookies, and keep `DEMO_MODE=false` unless you intend to offer public demos. Keep `.env` private.

## Architecture

```text
client/
  src/                    React pages, task controls, API client, and Tailwind styles
  test/                   Chromium smoke check
  vite.config.js          Vite and the local API proxy
server/
  src/
    config/               Environment and database connection
    controllers/          Authentication and task request handlers
    middleware/           Session, validation, and error handling
    models/               Mongoose User and Task collections
    routes/               Express routing
    services/             Isolated demo data
  test/                   HTTP integration tests against MongoDB
docs/api.md               REST API reference
```

A Task belongs to one User through its indexed `user` reference. Every task query uses the authenticated user ID. Due dates are stored in UTC and shown in the browser’s local time zone. The dashboard flags unfinished tasks overdue once their deadline passes, and shows a due-soon reminder during the preceding 48 hours.

## Testing

Run `npm test` with MongoDB available. The integration suite uses a unique temporary database and removes it on completion. It covers validation, authentication, cross-user isolation, task CRUD, and persistence.

For browser tests, enable demo mode and start the built app on port 3000. Install Chromium once, then run the smoke checks:

```sh
npx playwright install chromium
npm run test:browser
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. Set `APP_URL` to test a different origin, such as `http://localhost:5173` when running Vite.

## Deploy on Vercel

1. Set the Vercel **Root Directory** to the directory containing `package.json` and `vercel.json`. Use `taskflow` if the project is inside a `taskflow/` folder in your repository.
2. Use the **Other** framework preset. The checked-in [Vercel configuration](vercel.json) runs `npm run build` and serves `client/dist`. If you set **Output Directory** explicitly in Vercel, use `client/dist`.
3. Add `MONGODB_URI` and `JWT_SECRET` under **Settings → Environment Variables** for the environments you deploy. Use a MongoDB Atlas connection string or another MongoDB endpoint reachable from Vercel. The URI should include the database name. Set `SESSION_COOKIE_SECURE=true` and enable `DEMO_MODE` only if you want to offer demo workspaces.
4. Redeploy and visit `/api/health` on the deployment. A healthy response is `{"database":"connected"}`. Then open the home page and sign in or register.

Vercel serves the React build and routes `/api/*` to [the Express function](api/taskflow.js). The function reuses a MongoDB connection when its instance stays warm.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Express stops during startup | Confirm MongoDB is running and reachable at `MONGODB_URI`. Check that `JWT_SECRET` contains the generated value. |
| The API responds but the app page is unavailable on port 3000 | Run `npm run build` before `npm start`, or open the Vite URL when running `npm run dev`. |
| The demo button is missing | Set `DEMO_MODE=true` and restart Express. |
| Vercel reports `STATIC_BUILD_NO_OUT_DIR` | Confirm the project root contains `vercel.json` and the output directory is `client/dist`. |
| Vercel returns `503` at `/api/health` | Check the MongoDB host, database credentials, and network access from Vercel. |

See the [REST API reference](docs/api.md) for endpoints, request bodies, and examples.
