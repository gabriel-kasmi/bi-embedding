SHELL := /bin/bash
NETWORK := bi-embedding-net

-include .env

.PHONY: clean install-frontend build-frontend run-frontend \
	run-postgres stop-postgres run-backend \
	build-docker run-docker stop-docker

clean:
	@echo "Cleaning build artifacts and caches..."
	rm -rf frontend/dist frontend/node_modules .pids backend/.venv
	find backend -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find backend -name "*.pyc" -delete

install-frontend:
	@echo "Installing frontend dependencies..."
	cd frontend && npm install

build-frontend:
	@echo "Building frontend assets..."
	cd frontend && npm run build

run-frontend: .env
	@echo "Starting frontend development server on port 3000..."
	cd frontend && set -a && source ../.env && set +a && npm start

run-postgres:
	@echo "Starting PostgreSQL container on port 5432..."
	docker network create $(NETWORK) 2>/dev/null || true
	docker run -d \
		-p $(POSTGRES_PORT):5432 \
		-e POSTGRES_USER=$(POSTGRES_USER) \
		-e POSTGRES_PASSWORD=$(POSTGRES_PASSWORD) \
		-e POSTGRES_DB=$(POSTGRES_DB) \
		-v pg_data:/var/lib/postgresql/data \
		--name bi-embedding-pg \
		--network $(NETWORK) \
		postgres:17-alpine

stop-postgres:
	@echo "Stopping PostgreSQL container..."
	docker stop bi-embedding-pg && docker rm bi-embedding-pg || true

run-backend: .env
	@echo "Starting backend server on port 5000..."
	cd backend && set -a && source ../.env && set +a && uv run uvicorn main:app --host 0.0.0.0 --port 5000 --reload

build-docker:
	@echo "Building bi-embedding Docker image..."
	docker build -t bi-embedding .

run-docker:
	@echo "Starting bi-embedding on port 8080..."
	docker rm -f bi-embedding 2>/dev/null || true
	docker run -d \
		-p 8080:8080 \
		--env-file .env \
		-e DATABASE_URL=postgresql+asyncpg://$(POSTGRES_USER):$(POSTGRES_PASSWORD)@bi-embedding-pg:5432/$(POSTGRES_DB) \
		-v user_data:/app/data \
		--name bi-embedding \
		--network $(NETWORK) \
		bi-embedding

stop-docker:
	@echo "Stopping bi-embedding..."
	docker stop bi-embedding 2>/dev/null || true
