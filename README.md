# ShopMind AI

A demonstration retail system: a customer storefront plus an admin console where six AI agents
(product content, pricing, customer sentiment, competitor comparison, marketing, inventory operations)
produce suggestions that **a person must approve** before any record changes.

> ### Read this first
> - **Payments are simulated.** No payment gateway is integrated; no card data is collected or stored. The UI labels every payment step as a simulation.
> - **Demo credentials are public.** The seeded accounts below are published in this README. Never use them (or the seed passwords) on anything reachable by others.
> - **Without an API key the agents run in demo mode.** Numbers are computed from your data, but the wording is a fixed template and every result is labelled "Demo output, not AI". A real-model call has **not** been verified yet (see [Verification status](#verification-status)).
> - Competitor prices are **entered by staff** with a stated source. Nothing is scraped.
> - This is a demonstration project, not a production-hardened platform. See [SECURITY.md](SECURITY.md) and [Known limitations](#known-limitations).

| Storefront | Admin dashboard |
|---|---|
| ![Home](docs/screenshots/desktop-01-home.png) | ![Dashboard](docs/screenshots/desktop-08-admin-dashboard.png) |
| **Checkout (simulated payment)** | **Pricing agent → approval** |
| ![Checkout](docs/screenshots/desktop-06-checkout.png) | ![Pricing](docs/screenshots/desktop-14-admin-pricing.png) |

More (desktop and mobile, 18 screens each) in [docs/screenshots](docs/screenshots) and [docs/FINAL_VERIFICATION_REPORT.md](docs/FINAL_VERIFICATION_REPORT.md).

## Architecture

```
Browser (React + Vite) ── /api/v1 ──> FastAPI ──> SQLAlchemy (async) ──> SQLite | PostgreSQL
                                          │
                                          └─ services/intelligence ─> agents/runtime ─> CrewAI ─> LLM (optional)
```

- Agents compute facts in code (margins, days of cover, price floors); the model, or the demo template, writes only the narrative.
- Agents never write business data. They open **approval requests** (`price_change`, `content_update`, `campaign_publish`, `reorder`); a person approves or rejects.
- Orders reserve stock atomically, support `Idempotency-Key`, and record a simulated payment (`mock_card` success/failure, or `cod`).

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), [docs/TECH_STACK.md](docs/TECH_STACK.md).

## Quick start (no Docker, SQLite)

Requirements: Python 3.11-3.13 (tested on 3.13), Node 20+ (tested on 22).

```bash
# 1. Backend
cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py                                            # creates the schema and demo data
uvicorn app.main:app --port 8000

# 2. Frontend (second terminal)
cd frontend
npm ci
npm run dev                                               # http://localhost:5173
```

Open http://localhost:5173. API docs: http://localhost:8000/docs.

### Demo accounts (public)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@shopmind.ai` | `admin123` |
| Customer | `customer1@test.com` | `password123` |

The login page shows quick-fill buttons for these only while the default passwords are in use. Change them with `SEED_ADMIN_PASSWORD` / `SEED_CUSTOMER_PASSWORD`.
`python seed.py --reset` wipes and reloads the database (refused when `ENVIRONMENT=production`).

## Docker (PostgreSQL)

```bash
cp .env.example .env
python -c "import secrets; print(secrets.token_urlsafe(48))"   # paste as SECRET_KEY in .env
# also set POSTGRES_PASSWORD in .env
docker compose up --build
```

- Web UI http://localhost:5173, API http://localhost:8000 (health: `/health`).
- The backend container applies migrations and loads demo data only if the database is empty. PostgreSQL is not published to the host.
- Logs: `docker compose logs -f backend`. Stop: `docker compose down`. Wipe data: `docker compose down -v`.
- Port already in use: change the host port in `docker-compose.yml`.
- Compose refuses to start if `SECRET_KEY` or `POSTGRES_PASSWORD` is empty. This is intentional.
- The Dockerfiles use `python:3.12-slim`, `node:22-alpine`, `nginx` and `postgres:16-alpine`. Python dependency wheels were checked for linux x86-64 only; on ARM hosts a build may need extra system packages.

**Status: not yet run.** The environment where this was audited could not pull images. `docker compose config` validates, but a successful `up` has not been observed. If it fails for you, please send the output of `docker compose logs`.

## Using a real model

In `.env` set `DEMO_MODE=false` and `OPENAI_API_KEY=...` (optionally `OPENAI_BASE_URL` for any OpenAI-compatible endpoint, and `LLM_MODEL`). The admin header then shows the model name instead of "AI: Demo mode". If the call fails, the run is recorded as failed with the error; it never silently falls back to demo text.

To check one genuine CrewAI call against a provider:

```bash
cd backend
LIVE_OPENAI_API_KEY=sk-... python -m pytest tests/test_llm_path.py -k live -s
```

This test is skipped when the variable is unset. Keep keys out of git; `.env` is ignored.

## Tests

```bash
cd backend  && pip install -r requirements-dev.txt && python -m pytest          # 59 pass, 1 skipped (needs a real key)
cd frontend && npm test                                                          # 17 component tests
cd frontend && npx playwright install chromium && npm run test:e2e               # 10 workflow tests against the real API and database
```

Set `TEST_DATABASE_URL=postgresql+asyncpg://...` (backend) or `E2E_DATABASE_URL=...` (e2e) to run on PostgreSQL. Results: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).

## Verification status

| Item | Status |
|---|---|
| Backend tests, SQLite and PostgreSQL 16 | Run and passing (59 + 1 skipped) |
| Frontend unit tests (17) and Playwright workflows (10), SQLite and PostgreSQL | Run and passing |
| Alembic migration matches models | Checked, clean |
| `npm audit`, `pip-audit` | Run on 2026-12-11, no known vulnerabilities |
| Frontend entry bundle | 322 kB (101 kB gzip); charts load only on admin pages |
| Docker build and run | **Not verified** (no registry access in the audit environment) |
| Real OpenAI call through CrewAI | **Not verified** (no API key supplied); the live path was exercised only against a local stand-in server |
| Real payments | **Not implemented**, by design |

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [API](docs/API_DOCUMENTATION.md) · [Tech stack](docs/TECH_STACK.md) · [Demo guide](docs/DEMO_GUIDE.md) · [Test report](docs/TEST_REPORT.md) · [Security](SECURITY.md) · [Final verification](docs/FINAL_VERIFICATION_REPORT.md) · [Technical audit](docs/FINAL_TECHNICAL_AUDIT.md) · [Change report](docs/FINAL_REPORT.md) · [Development log](docs/DEVELOPMENT_PROGRESS.md)

## Known limitations

- Payments are simulated; there is no gateway, and refunds are status changes only.
- No login rate limiting or lockout; tokens are kept in `localStorage`; no password change/reset, email verification or MFA; no TLS in the provided setup. Full list in [SECURITY.md](SECURITY.md).
- Logout revokes the user's tokens on **all** devices.
- Product image URLs are not verified; a broken URL shows a placeholder.
- Agent wording is template text in demo mode; real-model quality is untested.
- Marketing approval marks a campaign approved. Nothing is emailed or posted.
- Only Python 3.13 was exercised locally; Docker images were never built (see above).
- Storefront fonts and sample images load from Google Fonts / Unsplash and need internet access.

## License

No license has been chosen. Add a `LICENSE` file before publishing if you want others to reuse the code.
