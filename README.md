# TaskFlow

TaskFlow is a personal task manager for planning work and following it through. Create an account, organize tasks by status, priority, category, and due date, then see your progress at a glance. Each account can only access its own tasks.

## Live links

- **Frontend:** `https://<your-vercel-project>.vercel.app`
- **Backend API:** `https://<your-render-service>.onrender.com`

## Features

- Account registration and login with hashed passwords and seven-day JWTs.
- Private, user-owned task creation, editing, quick status changes, and deletion.
- Search by task title, description, or category; filter by status and priority.
- Sort by newest, oldest, due date, or priority.
- Dashboard totals for all, to-do, in-progress, and completed tasks.
- Responsive interface, form feedback, loading states, and a Render cold-start notice.
- Production-ready Vercel and Render configuration.

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | React, Vite, React Router 6, Axios, plain CSS |
| Backend | Node.js, Express, Mongoose, Helmet, Morgan |
| Database | MongoDB Atlas |
| Auth and validation | bcryptjs, jsonwebtoken, express-validator, express-rate-limit |
| Testing | Node test runner, Supertest, mongodb-memory-server (development only) |

## Folder structure

```text
taskflow/
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Auth and task request handlers
│   ├── middleware/      # Auth, validation, and error handling
│   ├── models/          # User and Task schemas
│   ├── routes/          # API endpoints
│   ├── tests/           # Endpoint tests using temporary in-memory MongoDB
│   ├── utils/           # JWT helper
│   ├── .env.example
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/         # Axios client
│   │   ├── components/  # Shared UI and task form/card
│   │   ├── context/     # Authentication state
│   │   └── pages/       # Register, login, dashboard, not-found
│   ├── .env.example
│   └── vercel.json
├── render.yaml
├── DEPLOYMENT.md
└── VIVA_NOTES.md
```

## Prerequisites

- Node.js 20 or newer and npm.
- A MongoDB Atlas database for local development and deployment.

## Run locally

Open two terminals from the project root.

### 1. Start the API

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set `MONGO_URI` to your Atlas connection string and replace `JWT_SECRET` with a long random value in `backend/.env`. Then run:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/api/health`.

### 2. Start the web app

In the second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend's local `.env` points to `http://localhost:5000/api`.

## Environment variables

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `MONGO_URI` | Backend | Yes | MongoDB Atlas connection string. |
| `JWT_SECRET` | Backend | Yes | Private key used to sign and verify login tokens. |
| `CLIENT_URL` | Backend | No locally; yes when deployed | Exact frontend origin; multiple origins can be comma-separated. The API also allows Vite's `http://localhost:5173`. |
| `PORT` | Backend | No | API port; defaults to `5000` locally. Render supplies its own value. |
| `VITE_API_URL` | Frontend | Yes | API base including `/api`, e.g. `https://taskflow-api.onrender.com/api`. |

`.env` files contain secrets and are ignored by Git. Only the placeholder `.env.example` files belong in the repository. Vite embeds `VITE_API_URL` into the browser build, so it is a public URL and must not contain secrets.

## API endpoints

All task endpoints and `GET /api/auth/me` need `Authorization: Bearer <token>`. Request/response bodies use JSON.

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | No | Basic API-running message. |
| `GET` | `/api/health` | No | Render health check with status and current time. |
| `POST` | `/api/auth/register` | No | Register with name, email, and password (at least 6 characters). |
| `POST` | `/api/auth/login` | No | Sign in; returns a user and JWT. |
| `GET` | `/api/auth/me` | Yes | Read the current user's public profile. |
| `GET` | `/api/tasks` | Yes | List own tasks. Supports `status`, `priority`, `search`, and `sort` query parameters. |
| `POST` | `/api/tasks` | Yes | Create a task. |
| `GET` | `/api/tasks/stats` | Yes | Counts for total, todo, in-progress, and done. |
| `GET` | `/api/tasks/:id` | Yes | Read an owned task. |
| `PUT` | `/api/tasks/:id` | Yes | Update editable task fields. |
| `DELETE` | `/api/tasks/:id` | Yes | Delete an owned task. |

Task values: `status` is `todo`, `in-progress`, or `done`; `priority` is `low`, `medium`, or `high`. The list sort values are `newest`, `oldest`, `dueDate`, and `priority`.

## Advanced features

This version adds ten advanced task-management capabilities:

1. Pin important tasks to the top.
2. Add comma-separated tags and filterable categories.
3. Estimate effort in minutes.
4. Create recurring task metadata (daily, weekly, or monthly).
5. Add interactive checklist items and completion progress.
6. Archive completed or unwanted tasks and restore the active view.
7. Detect overdue tasks and surface high-priority work.
8. Select multiple tasks for bulk status, pin, or archive actions.
9. Export the current task view to CSV.
10. Switch between light and dark themes.

Advanced statistics also show completed-tasks-today, overdue work, high-priority work, and common categories.

## Test and build

```powershell
cd backend
npm test
cd ..\frontend
npm run lint
npm run build
```

The backend test suite launches a temporary MongoDB instance and does not need your Atlas URI. The running production API always requires your real `MONGO_URI` and `JWT_SECRET`.

## Deployment

Follow the step-by-step [deployment guide](./DEPLOYMENT.md) to create the free Atlas, Render, and Vercel resources and connect them.

## Screenshots

Add screenshots of the login, dashboard, and task form here after deployment.

## Author

**Your name:** `<add your name>`
