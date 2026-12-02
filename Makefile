.PHONY: up down logs prod-init prod-check prod-up prod-down prod-ps prod-logs migrate seed-admin seed-demo backup test lint build

COMPOSE_DEV := docker compose -f docker-compose.yml
COMPOSE_PROD := docker compose -f docker-compose.prod.yml

up:
	$(COMPOSE_DEV) up --build

down:
	$(COMPOSE_DEV) down

logs:
	$(COMPOSE_DEV) logs -f

prod-init:
	./deploy/scripts/init-prod.sh

prod-check:
	./deploy/scripts/check-prod.sh

prod-up:
	$(COMPOSE_PROD) up -d --build

prod-down:
	$(COMPOSE_PROD) down

prod-ps:
	$(COMPOSE_PROD) ps

prod-logs:
	$(COMPOSE_PROD) logs -f

migrate:
	$(COMPOSE_PROD) exec backend alembic upgrade head

seed-admin:
	$(COMPOSE_PROD) exec backend python scripts/seed.py --admin-only

seed-demo:
	$(COMPOSE_DEV) exec backend python scripts/seed.py --demo

backup:
	./deploy/scripts/backup.sh

test:
	cd backend && PYTHONPATH=. .venv/bin/python -m pytest

lint:
	cd frontend && npm run lint && npx tsc --noEmit

build:
	cd frontend && NEXT_OUTPUT=standalone npm run build
