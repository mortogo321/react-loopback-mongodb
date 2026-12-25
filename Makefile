.PHONY: setup lint test server web up down smoke

setup:
	cd server && bun install --frozen-lockfile
	cd web && bun install --frozen-lockfile

lint:
	cd server && bun run lint && bun run typecheck
	cd web && bun run lint && bun run typecheck

# The tests use databases of their own
test:
	docker compose up --detach --wait db
	cd server && bun run test
	cd web && bun run test

# To work on the code, run "make server" and "make web" in two terminals
server:
	docker compose up --detach --wait db
	cd server && bun run dev

web:
	cd web && bun run dev

up:
	docker compose up --build --detach --wait

down:
	docker compose down

# Needs the running stack: make up
smoke:
	cd server && bun run smoke
