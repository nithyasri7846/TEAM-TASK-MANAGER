# TaskForge

TaskForge is a full-stack Team Task Management web application that enables teams to manage projects, assign tasks, and track progress with role-based access control.

## Features

- User Authentication (Signup & Login)
- Project Creation and Management
- Team Member Management
- Task Creation and Assignment
- Task Status Tracking (To Do, In Progress, Done)
- Dashboard with Task Statistics
- Role-Based Access Control (Admin & Member)

## Tech Stack

### Frontend
- React (Vite)
- React Router
- Axios

### Backend
- FastAPI
- SQLAlchemy
- Pydantic
- JWT Authentication

### Database
- PostgreSQL

### Deployment
- Railway

## Project Structure

```
team-task-manager/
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

## Installation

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

## Environment Variables

### Backend

```
DATABASE_URL=
JWT_SECRET=
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
CORS_ORIGINS=
```

### Frontend

```
VITE_API_URL=
```

## Live Demo

**Frontend:**  
`<Railway Frontend URL>`

**Backend:**  
`<Railway Backend URL>`

## Author

**Nithya Sri P R**
