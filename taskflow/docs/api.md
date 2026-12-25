# TaskFlow REST API

All routes are relative to `/api`. Send JSON payloads with `Content-Type: application/json`. Write requests also require the `X-TaskFlow-Request: 1` header. The authentication service issues a 12-hour JWT in the HTTP-only `taskflow_session` cookie. Retain the cookie when testing protected endpoints outside the browser.

## Authentication

| Method and path | Request | Success |
| --- | --- | --- |
| `GET /health` | None | `200` with database status, or `503` if unavailable |
| `GET /auth/config` | None | `200` with `{ demoMode }` |
| `POST /auth/register` | `{ name, email, password }` | `201` with `{ user, demoMode }` and session cookie |
| `POST /auth/login` | `{ email, password }` | `200` with `{ user, demoMode }` and session cookie |
| `GET /auth/me` | Session cookie | `200` with `{ user, demoMode }` |
| `PATCH /auth/profile` | Session cookie and `{ name }` | `200` with `{ user }` |
| `POST /auth/logout` | No body | `200` with `{ demoMode }`, clears cookie |
| `POST /auth/demo` | No body | `201` with `{ user, demoMode }` and session cookie when demo mode is enabled |

A user contains `id`, `name`, `email`, and `isDemo`. The demo profile email is returned as `null`. Passwords must be at least 8 characters and at most 72 UTF-8 bytes. Passwords are hashed with bcrypt.

## Tasks

All task endpoints require the session cookie. IDs come from MongoDB. A task from another workspace returns `404`.

| Method and path | Request | Success |
| --- | --- | --- |
| `GET /tasks` | None | `200` with `{ tasks }`, ordered newest first |
| `POST /tasks` | Task body | `201` with `{ task }` |
| `GET /tasks/:id` | None | `200` with `{ task }` |
| `PUT /tasks/:id` | Full task body | `200` with `{ task }` |
| `PATCH /tasks/:id/status` | `{ status }` | `200` with `{ task }` |
| `DELETE /tasks/:id` | None | `204` with no body |

Example create or update body:

```json
{
  "title": "Review the project proposal",
  "description": "Confirm the schedule and share feedback.",
  "dueAt": "2028-03-15T14:30:00Z",
  "priority": "High",
  "status": "In Progress"
}
```

- `title` is required and contains up to 120 characters.
- `description` is optional and contains up to 2,000 characters.
- `dueAt` is required and uses ISO 8601 with a UTC or numeric offset.
- `priority` is `Low`, `Medium`, or `High`.
- `status` is `Pending`, `In Progress`, or `Completed`.
- Returned tasks include `_id`, `createdAt`, and `updatedAt`. The API supplies these fields.

The client searches, filters, and sorts the tasks returned by the authenticated list endpoint. Errors use `{ "message": "..." }` with standard HTTP statuses including `400` for invalid input, `401` for invalid or missing authentication, `403` for a missing write header, `404` for a missing resource, `409` for a duplicate registration, and `429` when account creation or login requests are rate-limited.

## Command-line example

```sh
curl -c taskflow.cookies -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -H 'X-TaskFlow-Request: 1' \
  -d '{"email":"you@example.com","password":"your-password"}'

curl -b taskflow.cookies http://localhost:3000/api/tasks
```
