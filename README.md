# BI Embedding

A full-stack application for securely embedding Metabase dashboards and questions into your own web app. Built with **FastAPI** (backend) and **React** (frontend), it provides authentication, user management, and JWT-signed Metabase embed URL generation.

## Features

- **User Authentication** - Email/password registration and login with JWT cookies (via FastAPI Users)
- **Metabase Embedding** - Generate signed static embed URLs for dashboards and questions
- **User Management** - Built-in user CRUD endpoints with UUID-based user IDs
- **Unified Deployment** - Single Docker container serves both frontend and backend in production
- **Development Proxy** - Vite dev server proxies API requests to backend automatically

## Architecture

```
┌─────────────────────────────────────────────────────┐
│              React Frontend (Vite :3000)            │
│  • Login/Register with email/password               │
│  • Authenticated dashboard/question embedding       │
│  • React Router for navigation                      │
│  • Vite proxies /auth, /metabase, /users to backend │
└──────────────────┬──────────────────────────────────┘
                   │ HTTP POST (cookie-based JWT auth)
                   ▼
┌─────────────────────────────────────────────────────┐
│          FastAPI Backend (uvicorn :5000)            │
│  • /auth/jwt/login  - Login with email/password     │
│  • /auth/register   - User registration             │
│  • /auth/me         - Get current user info         │
│  • /users/*         - User management endpoints     │
│  • /metabase/dashboard - Generate dashboard embed   │
│  • /metabase/question  - Generate question embed    │
│  • Generates JWT signed Metabase tokens             │
└───────┬───────────────────────────────┬─────────────┘
        │ SQL (asyncpg)                 │ REST API
        ▼                               ▼
┌──────────────────┐  ┌─────────────────────────────────┐
│ PostgreSQL (:5432)│  │      Metabase (:4000)           │
│  User accounts   │  │  • /api/dashboard/{id}          │
│  (UUID primary)  │  │  • /api/card/{id}               │
└──────────────────┘  │  • Static Embed JWT signing     │
                      └─────────────────────────────────┘
```

## Prerequisites

- **Python 3.12+** with [uv](https://github.com/astral-sh/uv) package manager
- **Node.js 20+** and npm
- **PostgreSQL 17** (or Docker for containerized setup)
- **Metabase** instance with static embedding enabled

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Edit .env with your Metabase credentials and settings

# 2. Start PostgreSQL
make run-postgres

# 3. Install dependencies and run (in separate terminals)
make run-backend   # Starts FastAPI on :5000
make run-frontend  # Starts Vite dev server on :3000
```

Or use the all-in-one setup:

```bash
make setup        # Install all dependencies
make run-local    # Start backend + frontend (requires separate terminals)
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

| Variable | Description | Default |
|----------|-------------|---------|
| `METABASE_SECRET_KEY` | Metabase static embedding secret key | Required |
| `METABASE_API_KEY` | Metabase API key for fetching resources | Required |
| `METABASE_INSTANCE` | Metabase base URL | `http://localhost:4000` |
| `METABASE_DASHBOARD_ID` | Default dashboard ID to embed | `1` |
| `METABASE_QUESTION_ID` | Default question ID to embed | `37` |
| `SECRET_KEY` | JWT signing secret for auth | Required |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql+asyncpg://postgres:postgres@localhost:5432/bi_embedding` |
| `POSTGRES_USER` | PostgreSQL username | `postgres` |
| `POSTGRES_PASSWORD` | PostgreSQL password | `postgres` |
| `POSTGRES_DB` | PostgreSQL database name | `bi_embedding` |
| `POSTGRES_PORT` | PostgreSQL port | `5432` |
| `CORS_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:3000,http://localhost:5000` |
| `VITE_API_URL` | Frontend API URL (leave empty for dev) | *(empty)* |

## API Endpoints

### Authentication
- `POST /auth/jwt/login` - Login with email/password, returns auth cookie
- `POST /auth/register` - Register new user
- `GET /auth/me` - Get current authenticated user info

### Users
- `GET /users/` - List users (superuser)
- `GET /users/{id}` - Get user by ID
- `PATCH /users/{id}` - Update user (superuser)
- `DELETE /users/{id}` - Delete user (superuser)

### Metabase Embeds
- `POST /metabase/dashboard` - Generate signed embed URL for configured dashboard
- `POST /metabase/question` - Generate signed embed URL for configured question

## Docker Deployment

Build and run the entire application as a single container:

```bash
# Start PostgreSQL
make run-postgres

# Build and run
make build-docker
make run-docker
```

The application will be available at `http://localhost:8080`. The Docker image:
- Uses multi-stage build (Node.js for frontend, Python for backend)
- Serves both frontend and backend from the same port
- Expects PostgreSQL to be accessible via Docker network

To stop:
```bash
make stop-docker
make stop-postgres
```

## Metabase Configuration

1. **Enable Static Embedding**: Go to *Admin Settings > Embedding* and enable "Static embedding"

2. **Get Secret Key**: Copy the "Embedding Secret Key" and set it as `METABASE_SECRET_KEY` in `.env`

3. **Create API Key**: Go to *Admin Settings > Authentication > API Keys* and create a key, then set as `METABASE_API_KEY`

4. **Publish Resources**: For each dashboard/question you want to embed:
   - Go to the dashboard/question
   - Click *Sharing > Embed > Static Embedding*
   - Click "Publish" to enable embedding

## Development

### Backend
```bash
cd backend
uv sync                    # Install dependencies
uv run uvicorn main:app --reload  # Start with auto-reload
```

### Frontend
```bash
cd frontend
npm install                # Install dependencies
npm start                  # Start Vite dev server on :3000
npm run build              # Production build to dist/
```

### Tech Stack
- **Backend**: FastAPI, FastAPI Users, SQLAlchemy (async), httpx, PyJWT
- **Frontend**: React 19, React Router 7, Vite 6
- **Database**: PostgreSQL with asyncpg driver
- **Auth**: Cookie-based JWT with FastAPI Users

## Makefile Commands

| Command | Description |
|---------|-------------|
| `make setup` | Install all dependencies |
| `make run-backend` | Start FastAPI backend on :5000 |
| `make run-frontend` | Start Vite dev server on :3000 |
| `make run-postgres` | Start PostgreSQL container |
| `make stop-postgres` | Stop PostgreSQL container |
| `make build-docker` | Build Docker image |
| `make run-docker` | Run Docker container on :8080 |
| `make clean` | Remove build artifacts and caches |
