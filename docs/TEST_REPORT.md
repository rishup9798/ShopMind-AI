# Test report

Run on 2026-12-11 in a Linux sandbox, Python 3.13, Node 22, headless Chrome. Every figure below comes from a run in this session.

| Suite | Command | Result |
|---|---|---|
| Backend, SQLite | `cd backend && python -m pytest` | **59 passed, 1 skipped** |
| Backend, PostgreSQL 16 | `TEST_DATABASE_URL=postgresql+asyncpg://... python -m pytest` | **59 passed, 1 skipped** |
| Schema drift | `alembic check` on both databases; upgrade, downgrade, upgrade | clean / ok |
| Frontend components | `cd frontend && npm test` | **17 passed** |
| Browser end-to-end | `cd frontend && npm run test:e2e` | **10 passed** (real API, real database) |
| Production build | `cd frontend && npm run build` | succeeds (`tsc -b` clean). Warns that the JS bundle is ~930 kB |

The one skipped test calls a real LLM and needs `LIVE_OPENAI_API_KEY`; it has **not** been run.

## Coverage

**Backend** (`tests/`): authentication and token handling (expired or forged tokens, refresh, revocation on logout, role cannot be
set at registration), authorization (customers blocked from admin routes and from other customers' orders/data),
input validation (registration, order fields), product CRUD and search, cart and stock limits, orders
(simulated success and failure, retry, cancel, duplicate submission with the same Idempotency-Key, concurrent stock
reservation), reviews, inventory and receiving, pricing approval (applied, below-cost refused, stale refused, no data or no cost price handled),
content/campaign/reorder approvals, audit entries, all six agents in demo mode, and the real CrewAI code path.

**Frontend components** (Vitest): login success/failure/demo-button visibility, registration, product search and empty
state, guest-cart stock limit and totals, checkout double-submit, admin dashboard (no invented growth numbers), approval
actions (approve, notes required for "request changes", edit with server error, decided requests), agent runner
(labelled demo output, failure display).

**Browser** (Playwright): workflows 1-7 end to end, the six agents from the studio, customer blocked from `/admin`, and
no horizontal overflow at 375 px on 18 pages. Each test also fails on any uncaught page error or HTTP 5xx.

## What is *not* verified

- **No real LLM was called.** The CrewAI path was exercised against a local OpenAI-compatible stand-in server only.
- **Docker images were not built or run** (no registry access). `docker compose config` validates the file.
- Product image URLs from the seed data were not fetched (no internet from the sandbox); the UI shows a placeholder if one fails.
- Only Python 3.13 and Chrome were used. No load or security penetration testing was done.

## Release re-run (2026-12-12)

After the PyJWT migration, route-level code splitting and the login-page disclosure: backend 59 passed / 1 skipped on SQLite and PostgreSQL 16; frontend 17 passed; Playwright 10 passed on SQLite and on PostgreSQL. Entry JS bundle 322 kB (101 kB gzip) versus 934 kB (270 kB gzip) before; charts are a separate 417 kB chunk loaded only on admin pages.
Not run: Docker build/up, and a real-provider LLM call (`test_live_llm` skipped, no key supplied).
