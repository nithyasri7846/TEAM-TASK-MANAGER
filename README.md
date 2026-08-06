# Team Task Manager

A full-stack team task management app — create projects, invite teammates, assign tasks, track status, and see live dashboard stats. Built with **FastAPI + PostgreSQL** on the backend and **React (Vite)** on the frontend.

Tested locally end-to-end (signup, login, project creation, member invites, task creation/assignment, status updates, RBAC enforcement, dashboard stats) — see [Testing notes](#testing-notes) below.

---

## Features

- **Auth** — signup/login with bcrypt-hashed passwords and JWT-protected APIs
- **Projects** — create a project (you become its Admin), invite members by email, remove members
- **Tasks** — title, description, priority, due date, assignee, status (`To Do` → `In Progress` → `Done`)
- **Role-based access**
  - **Admin**: create/delete projects' tasks, assign tasks, add/remove members, update any task
  - **Member**: view the project's tasks, update the status of tasks assigned to *them* only
- **Dashboard** — total tasks, tasks by status, overdue tasks, tasks per user (per project)
- **My Tasks** — a cross-project view of everything assigned to the logged-in user

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18, Vite, React Router, Axios |
| Backend | FastAPI, SQLAlchemy, Pydantic v2 |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| Database | PostgreSQL (SQLite auto-fallback for local dev) |
| Deployment | Railway (2 services + 1 Postgres plugin) |

## Project Structure

```
team-task-manager/
├── backend/                 # FastAPI app
│   ├── app/
│   │   ├── main.py          # app entrypoint, CORS, router registration
│   │   ├── database.py      # SQLAlchemy engine/session (Postgres or SQLite fallback)
│   │   ├── models.py        # User, Project, ProjectMember, Task
│   │   ├── schemas.py       # Pydantic request/response models
│   │   ├── auth.py          # password hashing + JWT helpers
│   │   ├── deps.py          # get_current_user + RBAC dependencies
│   │   └── routers/
│   │       ├── auth.py      # /api/auth/*
│   │       ├── projects.py  # /api/projects/*
│   │       ├── tasks.py     # /api/projects/{id}/tasks, /api/tasks/*
│   │       └── dashboard.py # /api/projects/{id}/dashboard
│   ├── requirements.txt
│   ├── Procfile
│   ├── railway.json
│   └── .env.example
└── frontend/                 # React (Vite) app
    ├── src/
    │   ├── api/axios.js      # axios instance + auth interceptor
    │   ├── context/AuthContext.jsx
    │   ├── components/       # Navbar, PrivateRoute
    │   └── pages/            # Login, Signup, Projects, ProjectDetail, MyTasks
    ├── package.json
    └── .env.example
```

## Data Model

```
User (id, name, email, hashed_password)
Project (id, name, description, creator_id → User)
ProjectMember (id, project_id → Project, user_id → User, role: admin|member)
Task (id, project_id → Project, title, description, priority, status,
      due_date, assignee_id → User, created_by → User)
```

A user's role is **per-project** (stored on `ProjectMember`), not global — the project creator is always seeded as that project's Admin, and the same user can be an Admin on one project and a Member on another.

---

## Running Locally

### Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) PostgreSQL — if skipped, the backend automatically falls back to a local SQLite file, so you can run everything with zero DB setup.

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env — at minimum set a real JWT_SECRET.
# Leave DATABASE_URL empty/unset to use the SQLite fallback locally.

uvicorn app.main:app --reload --port 8000
```

Backend is now at `http://localhost:8000`. Interactive API docs: `http://localhost:8000/docs`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:8000

npm run dev
```

Frontend is now at `http://localhost:5173`.

### 3. Try it out

1. Sign up as User A → create a project (you're its Admin).
2. Sign up as User B in a second browser/incognito window.
3. As User A, open the project and add User B by email as a Member.
4. As User A, create a task and assign it to User B.
5. As User B, open **My Tasks** and change the task's status — this works because you're the assignee. Try creating a task as User B: it's blocked (403), since only Admins can create/assign/delete tasks.
6. Check the project's dashboard stats update live.

---

## API Overview

All endpoints except `/api/auth/signup` and `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | Anyone | Create account, returns JWT |
| POST | `/api/auth/login` | Anyone | Log in, returns JWT |
| GET | `/api/auth/me` | Authenticated | Current user profile |
| POST | `/api/projects` | Authenticated | Create project (you become Admin) |
| GET | `/api/projects` | Authenticated | List your projects |
| GET | `/api/projects/{id}` | Project member | Project detail + member list |
| POST | `/api/projects/{id}/members` | Project Admin | Add a member by email |
| DELETE | `/api/projects/{id}/members/{user_id}` | Project Admin | Remove a member |
| POST | `/api/projects/{id}/tasks` | Project Admin | Create a task |
| GET | `/api/projects/{id}/tasks` | Project member | List a project's tasks |
| GET | `/api/tasks/my` | Authenticated | Tasks assigned to you, across projects |
| PUT | `/api/tasks/{id}` | Project Admin | Edit task fields |
| PATCH | `/api/tasks/{id}/status` | Admin or assignee | Update status only |
| DELETE | `/api/tasks/{id}` | Project Admin | Delete a task |
| GET | `/api/projects/{id}/dashboard` | Project member | Stats: totals, by-status, overdue, per-user |

Full auto-generated docs are available at `/docs` (Swagger) and `/redoc` on the running backend.

---

## Deployment on Railway

Railway will host three pieces: a **Postgres** database, the **backend** (FastAPI), and the **frontend** (static Vite build). This repo is a monorepo, so you'll create two Railway services pointing at the `backend/` and `frontend/` subfolders.

### 1. Push to GitHub
```bash
git add .
git commit -m "Team Task Manager"
git branch -M main
git remote add origin <your-empty-github-repo-url>
git push -u origin main
```

### 2. Create the Railway project
1. Go to [railway.app](https://railway.app) → **New Project**.
2. **Add a Postgres database**: "New" → "Database" → "Add PostgreSQL". Railway creates a `DATABASE_URL` variable automatically on that plugin.

### 3. Deploy the backend service
1. "New" → "GitHub Repo" → select this repo.
2. In the service **Settings**, set **Root Directory** to `backend`.
3. Railway auto-detects Python via Nixpacks and uses the `Procfile` (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
4. In **Variables**, add:
   - `DATABASE_URL` → reference the Postgres plugin's variable (Railway lets you pick "Add Reference" → the Postgres service's `DATABASE_URL`)
   - `JWT_SECRET` → a long random string (e.g. generate with `python -c "import secrets; print(secrets.token_hex(32))"`)
   - `JWT_ALGORITHM` → `HS256`
   - `ACCESS_TOKEN_EXPIRE_MINUTES` → `1440`
   - `CORS_ORIGINS` → the frontend's Railway URL once you have it (comma-separated if more than one), e.g. `https://your-frontend.up.railway.app`
5. Deploy. Note the generated public URL, e.g. `https://your-backend.up.railway.app`.

### 4. Deploy the frontend service
1. "New" → "GitHub Repo" → same repo again, as a second service.
2. **Root Directory** → `frontend`.
3. **Build Command** → `npm install && npm run build`.
4. **Start Command** → `npm run preview -- --host 0.0.0.0 --port $PORT` (already wired into `package.json`'s `preview` script).
5. In **Variables**, add:
   - `VITE_API_URL` → the backend URL from step 3, e.g. `https://your-backend.up.railway.app`

   > Vite bakes `VITE_*` variables into the build at build time, so if you change this later you must trigger a redeploy/rebuild, not just a restart.
6. Deploy. Note the generated public URL, e.g. `https://your-frontend.up.railway.app`.

### 5. Close the loop on CORS
Go back to the **backend** service's `CORS_ORIGINS` variable and make sure it matches the frontend's actual live URL, then redeploy the backend if you changed it after step 3.

### 6. Verify
Open the frontend's live URL, sign up, create a project, and confirm tasks/dashboard all work against the live backend.

---

## Environment Variables Reference

**backend/.env**
```
DATABASE_URL=                      # Postgres URL on Railway; leave empty locally for SQLite
JWT_SECRET=change_this_to_a_long_random_string
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

**frontend/.env**
```
VITE_API_URL=http://localhost:8000
```

---

## Testing Notes

The backend was exercised end-to-end with a scripted test pass covering:
- Signup for two users, login, `/api/auth/me`
- Project creation (creator auto-assigned Admin)
- Adding a second user as a Member by email
- Task creation with assignment, priority, and due date (Admin-only — verified a Member gets `403`)
- Status update by the assignee (allowed) and by a non-assignee/non-admin (blocked)
- Task deletion restricted to Admins (`403` for Members)
- Dashboard stats (totals, by-status, overdue) reflecting live task state
- Project listing scoped correctly per user

The frontend was verified to `npm run build` cleanly and serve via `npm run preview` alongside the live backend.

---

## Submission Checklist

- [ ] Push this repository to GitHub
- [ ] Deploy Postgres + backend + frontend on Railway (steps above)
- [ ] Add the live frontend URL and GitHub repo link to your submission
- [ ] Record a 2–5 minute demo: signup/login → create project → add a member → create & assign a task → switch users → update task status as the member → show dashboard stats → attempt (and get blocked from) an admin-only action as a member, to demonstrate RBAC
