# To-Do List Web Application

A full-stack To-Do List application built using **Django, Django REST Framework, Next.js, and SQLite**. It allows users to manage their daily tasks with different priority levels.

## Features

- User Registration and Login
- JWT-based Authentication
- Create, Read, Update and Delete (CRUD) Tasks
- Set Task Priorities (High, Medium, Low)
- Mark Tasks as Completed
- Personal Task Management for Each User
- Secure Password Hashing
- Responsive User Interface

## Tech Stack

| Technology | Purpose |
|---|---|
| Python | Backend programming |
| Django | Backend framework |
| Django REST Framework | REST API development |
| Simple JWT | User authentication |
| Next.js | Frontend development |
| React | UI components |
| SQLite | Database |
| CSS | Styling |


## Installation and Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd to-do-list
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows:**
```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file using `.env.example` and configure the required environment variables.

Run database migrations:

```bash
python manage.py migrate
```

Start the Django server:

```bash
python manage.py runserver
```

Backend runs at: `http://127.0.0.1:8000/`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `.env.local` using `.env.local.example` and configure the backend API URL.

Start the frontend:

```bash
npm run dev
```

Frontend runs at: `http://localhost:3000/`

## Authentication

The application uses JWT authentication through Simple JWT. Users receive an access token after successful login, which is required to access protected task APIs.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup/` | Register a user |
| POST | `/api/auth/signin/` | Login |
| GET | `/api/tasks/` | Get all personal tasks |
| POST | `/api/tasks/` | Create a task |
| PATCH | `/api/tasks/<id>/` | Update a task |
| DELETE | `/api/tasks/<id>/` | Delete a task |

## Database

SQLite is used to store user accounts and task information. Each task is associated with its owner, ensuring that users can access only their own tasks.

## Project Objective

This project demonstrates practical knowledge of full-stack web development, REST APIs, JWT authentication, database management, and frontend-backend integration.