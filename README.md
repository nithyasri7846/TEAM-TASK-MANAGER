# 🚀 TaskForge

TaskForge is a full-stack Team Task Management application that helps teams organize projects, assign tasks, track progress, and collaborate efficiently using role-based access control.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔐 Authentication | Secure Signup & Login using JWT |
| 📁 Project Management | Create and manage projects |
| 👥 Team Management | Add and manage project members |
| ✅ Task Management | Create, assign, update, and delete tasks |
| 📊 Dashboard | View task statistics and project progress |
| 🛡️ Role-Based Access | Admin and Member permissions |

---

## 🛠️ Tech Stack

| Technology | Used For |
|------------|----------|
| **React (Vite)** | Building the user interface and creating a fast frontend application |
| **React Router** | Navigation between pages such as Login, Projects, My Tasks, and Dashboard |
| **Axios** | Sending HTTP requests between the frontend and FastAPI backend |
| **FastAPI** | Developing REST APIs for authentication, projects, members, tasks, and dashboard |
| **SQLAlchemy** | Object Relational Mapper (ORM) used to interact with the PostgreSQL database |
| **Pydantic** | Request validation and response serialization for FastAPI APIs |
| **JWT Authentication** | Secure user authentication and authorization using access tokens |
| **PostgreSQL** | Storing users, projects, team members, and task information |
| **Railway** | Hosting the frontend, backend, and PostgreSQL database |
---

## 📂 Project Structure

```text
TaskForge/
│
├── backend/
│   ├── app/
│   ├── requirements.txt
│   └── Procfile
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

---

## ⚙️ Installation

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 Environment Variables

### Backend

| Variable | Description |
|----------|-------------|
| DATABASE_URL | PostgreSQL Database URL |
| JWT_SECRET | Secret key for JWT |
| JWT_ALGORITHM | HS256 |
| ACCESS_TOKEN_EXPIRE_MINUTES | Token expiration time |
| CORS_ORIGINS | Allowed frontend URLs |

### Frontend

| Variable | Description |
|----------|-------------|
| VITE_API_URL | Backend API URL |

---

## 🌐 Live Demo

| Service | URL |
|---------|-----|
| Frontend | `<Frontend Railway URL>` |
| Backend | `<Backend Railway URL>` |

---

## 👤 Author

**Nithya Sri P R**
