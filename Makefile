.PHONY: api-install api-dev api-check api-test mobile-install mobile-dev mobile-check check

api-install:
	python3 -m pip install -e './apps/api[dev]'

api-dev:
	python3 -m uvicorn app.main:app --reload --app-dir apps/api

api-check:
	python3 -m ruff check apps/api
	python3 -m ruff format --check apps/api
	python3 -m mypy apps/api/app

api-test:
	python3 -m pytest apps/api/tests

mobile-install:
	npm --prefix apps/mobile ci

mobile-dev:
	npm --prefix apps/mobile run start

mobile-check:
	npm --prefix apps/mobile run typecheck
	npm --prefix apps/mobile run lint

check: api-check api-test mobile-check

