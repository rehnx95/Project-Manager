# Depot

Depot is a project and task management app with a React client, an Express API, and a PostgreSQL database. The website and API testing console are separate; the console is never included in the website build.

## Features

- Signup and login with JWT sessions, profile onboarding, and username support
- Projects, members, tasks, assignments, tags, comments, and private notes
- Role- and resource-based authorization
- An optional standalone API console with a loopback-only SQL runner for local development

## Requirements

- Node.js 20.19+ (20.x) or 22.12+
- PostgreSQL

## Quick start

1. Install the root dependencies:

   ```bash
   npm install
   ```

2. If you don't already have a `.env` file, copy `.env.example` to `.env` in the project root (PowerShell: `Copy-Item .env.example .env`). If `.env` already exists, keep it and update its settings as needed; don't overwrite your credentials.

   Choose one database in `.env.example`: leave `POSTGRES_URL` empty to use local PostgreSQL, or paste your Supabase Transaction Pooler URL into it to use Supabase. The URL takes precedence over the `DB_*` values. For Vercel, include the documented `workaround=supabase-pooler.vercel` query parameter.

   Optional settings:

   ```env
   PORT=9000
   CLIENT_URL=https://your-deployed-client.example
   API_URL=http://127.0.0.1:9000
   DB_SSL_CA=-----BEGIN CERTIFICATE-----\n...\n-----END CERTIFICATE-----
   DB_SSL_REJECT_UNAUTHORIZED=false
   ```

   `DB_SSL_CA` is for databases that use a private CA. Only disable TLS certificate verification as a last resort.

3. Create the database and apply the schema:

   ```bash
   psql -h localhost -U your_db_user -d project_manager -f mydb_p1qi.sql
   ```

   Optionally, add sample SQL queries for the API console:

   ```bash
   psql -h localhost -U your_db_user -d project_manager -f demoQueries.sql
   ```

4. Install the client dependencies once if you plan to run the website:

   ```bash
   npm run client:install
   ```

## Run the website

Start the backend first:

```bash
npm start
```

Then, in another terminal, start the website:

```bash
npm run client:dev
```

Open **http://127.0.0.1:5173**. The client proxies API requests to port `9000` by default.

## Run the standalone API console

The console is the only combined one-command workflow:

```bash
npm run console
```

It starts the API if needed, reuses it if already running, and opens the separate console at **http://127.0.0.1:5174**. Client dependencies are installed automatically on first use if missing. SQL requests are available only from localhost during development, with no owner key. Press Ctrl+C to stop processes started by this command.

## Common commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start only the API (default port `9000`) |
| `npm run client:dev` | Start only the website; start the API first |
| `npm run console` | Start/reuse the API and run the standalone API console in one command |
| `npm run build` | Build the website into `client/dist` |
| `npm test` | Run the backend test suite |
| `npm run client:install` | Install the client dependencies |
| `npm --prefix client run lint` | Lint the client |

`app.js` is the backend entry point; there is no separate `server.js`. The website is started separately from the API, while the console launcher can start or reuse the API for standalone testing. Both Vite servers proxy requests to the API without enabling cross-origin access.

## Project layout

```text
.
├── app.js                 # Express app, API routes, and direct server entry point
├── api-console/           # Standalone API testing console and local launcher
│   ├── index.html
│   ├── start.js
│   ├── vite.config.mjs
│   ├── css/
│   └── js/
├── client/                # React/Vite website
├── controllers/           # HTTP input validation and response handling
├── middleware/            # Authentication and authorization middleware
├── repository/            # PostgreSQL queries
├── route/                 # API route definitions
├── services/              # Business rules and permissions
├── test/                  # Backend tests
├── utils/                 # Shared API and validation helpers
├── db.js                  # PostgreSQL connection pool
├── mydb_p1qi.sql          # Database schema
└── demoQueries.sql        # Optional API-console examples
```

The backend follows **routes → controllers → services → repositories**. Controllers validate requests, services enforce business rules and permissions, and repositories perform database queries.

## API overview

Protected routes require `Authorization: Bearer <token>`.

| Area | Main routes |
| --- | --- |
| Authentication | `POST /users/signup`, `POST /users/login`, `POST /users/logout` |
| Profile | `GET/POST/PATCH /users/profile` |
| Projects | `GET/POST /projects`, `GET/PATCH/DELETE /projects/:id` |
| Project members | `GET/POST/PATCH/DELETE /projects/:id/users/:userId` |
| Tasks | `GET /tasks`, `POST /projects/:id/tasks`, `GET/PATCH/DELETE /tasks/:id` |
| Tags and assignments | `/projects/:id/tags`, `/tasks/:id/tags/:tagId`, `/tasks/:id/assignees` |
| Comments and notes | `/tasks/:id/comments`, `/users/comments`, `/users/notes` |
| Local SQL console | `POST /database`, `GET /database/queries` (loopback development only) |

Successful JSON responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`. A `204 No Content` response has no body.

## API console

The console is in `api-console/`, outside `client/`; it has no route or link in the website and is excluded from `client/dist`. `npm run console` launches it separately and proxies API requests to `API_URL`, or to the local API port by default.

The SQL runner can execute arbitrary SQL, so the backend accepts it only from loopback clients outside production. Both SQL endpoints return `404` in production and on Vercel deployments. The console UI being local does not make a deployed API private; do not enable these endpoints in a public deployment.

## Deployment

`vercel.json` configures two services in one Vercel project: the Express API (`app`) and the React/Vite website (`client`). Existing API paths (`/users`, `/projects`, `/tasks`, `/dashboard`, and `/database`) route to the API; other paths route to the website. HTML navigation for overlapping project, task, and dashboard paths is served by the client, while API requests continue to reach Express.

For Supabase on Vercel:

1. Create a Supabase project. For a fresh database, run `mydb_p1qi.sql` in the Supabase SQL Editor. If you need existing Render data, migrate the data as well as the schema.
2. In Supabase's **Connect** dialog, copy the **Transaction pooler** connection string for serverless deployments. Add `workaround=supabase-pooler.vercel` as a query parameter (`?workaround=...`, or `&workaround=...` if the URL already has query parameters).
3. In Vercel, open **Project Settings → Environment Variables** and add:
   - `POSTGRES_URL`: the full Supabase Transaction Pooler connection string. Do not use the Supabase Project URL or publishable key, and do not put this value in `DB_HOST`.
   - `JWT_SECRET`: a long, random secret used by the Express API to sign tokens.

   Select the deployment environments you use (such as Production and Preview), save the variables, and redeploy. Do not prefix either variable with `VITE_` or commit their values.

The backend accepts `POSTGRES_URL` (or `DATABASE_URL`) and configures TLS. Its connection pool is limited to one connection per Vercel instance. When using a full URL, separate `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `DB_NAME` settings are not needed; these remain supported for local development and other PostgreSQL hosts. The app does not use Supabase Auth or the publishable key; its existing Express authentication remains in place.

The API console in `api-console/` remains a local development tool and is not deployed as a Vercel service. Raw SQL endpoints are disabled in production and on Vercel.
