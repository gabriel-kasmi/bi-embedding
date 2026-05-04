# Stage 1: Build the frontend
FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend

# Copy package files for caching
COPY frontend/package*.json ./
RUN npm install

# Copy frontend source
COPY frontend/ ./

# Build the frontend. VITE_API_URL is left empty to use relative paths
# when served from the same origin by the FastAPI backend.
ENV VITE_API_URL=""
RUN npm run build

# Stage 2: Build the backend and combine
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# Install backend dependencies
# We copy pyproject.toml and uv.lock first to leverage Docker cache
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-cache --no-install-project

# Copy backend source code
COPY backend/main.py backend/metabase.py ./

# Copy frontend build artifacts from Stage 1
COPY --from=frontend-builder /app/frontend/dist /frontend/dist

EXPOSE 8080

# Start the application using uvicorn
CMD ["uv", "run", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
