# Final verification report

Date: 2026-12-11. Environment: Linux sandbox, Python 3.13, Node 22, headless Google Chrome, PostgreSQL 16.15 (local server).
Everything in the "Results" table was run in this session; nothing is carried over from earlier reports.

## Summary for presentation

| Claim | Status |
|---|---|
| App runs locally from the documented setup (SQLite) | **Verified**, also from a clean copy (README steps) |
| Works on PostgreSQL | **Verified on a local PostgreSQL 16 server.** *Not* verified through Docker |
| Docker images build and start | **NOT verified.** The sandbox blocks Docker Hub (HTTP 403), so no image could be pulled or built |
| Real OpenAI / CrewAI model call | **NOT verified.** No API key was available. No call to a real provider was made |
| All six agents run | **Verified in demo mode** (labelled "Demo output, not AI") and through the CrewAI code path against a local stand-in server |
| Seven business workflows through the UI | **Verified** (browser tests, on SQLite and on PostgreSQL) |
| Payments | **Simulated only.** No gateway exists; the UI and docs say so |

## Results

| Check | Command | Result |
|---|---|---|
| Backend, SQLite | `python -m pytest` | 59 passed, 1 skipped |
| Backend, PostgreSQL 16 | `TEST_DATABASE_URL=... python -m pytest` | 59 passed, 1 skipped |
| Migrations / schema drift | `alembic check` on freshly migrated SQLite and PostgreSQL | "No new upgrade operations detected" on both |
| Frontend components | `npm test` | 17 passed |
| Production build | `npm run build` | succeeds, no type errors (bundle ~930 kB, warning only) |
| Browser, SQLite | `npm run test:e2e` | 10 passed (2 screenshot captures skipped unless `SHOTS` is set) |
| Browser, PostgreSQL | `E2E_DATABASE_URL=postgresql+asyncpg://... npm run test:e2e` | 10 passed; afterwards the database held 51 orders, 10 approvals, 13 agent executions |
| Fresh copy | exported without build output, new venv, `npm ci`, README steps | seed, 58 backend (59 after the PyJWT change), 17 unit, build, 10 browser tests all passed (run before this session's last edits; the full suites above were re-run after them) |

The skipped backend test calls a real model and needs `LIVE_OPENAI_API_KEY`. It was not run.

## Checks you asked for

1. **Run locally per docs** - done (SQLite).
2. **SQLite dev mode** - done; default database, no configuration needed.
3. **PostgreSQL via Docker** - *not possible here.* PostgreSQL itself was tested on a local server instead (above).
4. **Build and test Docker containers** - *not done.* `docker build` fails at pulling `python:3.12-slim`: "Forbidden (agent proxy: no rule or network setting allows this host)". `docker compose config` validates the file only. **Please run `docker compose up --build` on your machine before claiming Docker support.**
5. **Real OpenAI call** - *not done.* No credentials in the environment. The live-model test (`tests/test_llm_path.py::test_live_llm`) is ready: `LIVE_OPENAI_API_KEY=sk-... python -m pytest tests/test_llm_path.py`. Until that passes, describe the AI as "demo mode, model integration implemented but not yet verified with a provider".
6. **Six agents individually** - backend tests cover each agent (`test_agents.py`, workflows 2-7); the browser test "the six agents run from the studio" runs all six from the UI and checks each shows a saved, mode-labelled result.
7. **Seven workflows through the UI** - `e2e/workflows.spec.ts`: (1) register, browse, cart, wishlist, declined then retried simulated payment, order visible to admin who ships it; (2) product creation, content agent, approval, text stored after reload; (3) pricing run, edit, approve, price updated, history shown; (4) review posted, sentiment analysis stored; (5) competitor price entered with source, comparison cites it; (6) campaign created, generated, edited, approved; (7) stock lowered, operations agent, reorder approved, incoming stock updated.
8. **Customer flows** - registration, login, search, cart (stock-limited), simulated checkout (success, failure, retry, cash on delivery) covered by browser and unit tests.
9. **Admin products, inventory, orders, analytics** - covered (product create/edit, stock edit/receive, order status advance/cancel, dashboard and analytics screens captured below).
10. **Pricing approval and database updates** - workflow 3 asserts the price after reload; backend tests assert the audit entry, below-cost and stale-price rejections.
11. **Review analysis** - workflow 4.
12. **Campaign creation and approval** - workflow 6. Approval only marks the campaign approved; nothing is sent.
13. **Responsive design** - the "pages fit a phone screen" test checks 18 pages at 375 px for horizontal overflow (none); screenshots at 1366 px and 390 px are below and were reviewed by eye.
14. **Bugs fixed during this verification** - see next section.
15. **All suites** - results above.

## Bugs found and fixed in this pass

- Dashboard *Category Share*: legend was clipped and the pie squeezed in its narrow card. Chart now stacks (pie above legend) and long names truncate.
- Approvals: prices were shown as bare numbers (`314.57`); now formatted as money.
- Checkout summary read "1 items"; now "1 item".
- The browser tests could only target SQLite; `E2E_DATABASE_URL` now allows PostgreSQL. A screenshot spec was added.

Not a bug: while reviewing screenshots a mid-animation chart frame looked broken; waiting for Recharts' animation showed it renders correctly.

## Screenshots

Captured from the running app (demo data, SQLite) at 1366 px and 390 px wide. **Product and category images appear as grey placeholders** because the sandbox cannot reach the image host (images.unsplash.com) used by the seed data; with internet access they load. The placeholder behaviour itself is intentional.

| Screen | Desktop | Mobile |
|---|---|---|
| Home | ![](screenshots/desktop-01-home.png) | ![](screenshots/mobile-01-home.png) |
| Catalog | ![](screenshots/desktop-02-shop.png) | ![](screenshots/mobile-02-shop.png) |
| Product detail | ![](screenshots/desktop-03-product.png) | ![](screenshots/mobile-03-product.png) |
| Login | ![](screenshots/desktop-04-login.png) | ![](screenshots/mobile-04-login.png) |
| Cart | ![](screenshots/desktop-05-cart.png) | ![](screenshots/mobile-05-cart.png) |
| Checkout (simulated payment) | ![](screenshots/desktop-06-checkout.png) | ![](screenshots/mobile-06-checkout.png) |
| Customer orders | ![](screenshots/desktop-07-my-orders.png) | ![](screenshots/mobile-07-my-orders.png) |
| Admin dashboard | ![](screenshots/desktop-08-admin-dashboard.png) | ![](screenshots/mobile-08-admin-dashboard.png) |
| Admin products | ![](screenshots/desktop-09-admin-products.png) | ![](screenshots/mobile-09-admin-products.png) |
| Admin inventory | ![](screenshots/desktop-10-admin-inventory.png) | ![](screenshots/mobile-10-admin-inventory.png) |
| Admin orders | ![](screenshots/desktop-11-admin-orders.png) | ![](screenshots/mobile-11-admin-orders.png) |
| Admin analytics | ![](screenshots/desktop-12-admin-analytics.png) | ![](screenshots/mobile-12-admin-analytics.png) |
| Intelligence Studio (six agents) | ![](screenshots/desktop-13-admin-intelligence.png) | ![](screenshots/mobile-13-admin-intelligence.png) |
| Pricing | ![](screenshots/desktop-14-admin-pricing.png) | ![](screenshots/mobile-14-admin-pricing.png) |
| Competitor prices | ![](screenshots/desktop-15-admin-competitors.png) | ![](screenshots/mobile-15-admin-competitors.png) |
| Marketing Studio | ![](screenshots/desktop-16-admin-marketing.png) | ![](screenshots/mobile-16-admin-marketing.png) |
| Approvals | ![](screenshots/desktop-17-admin-approvals.png) | ![](screenshots/mobile-17-admin-approvals.png) |
| Agent runs | ![](screenshots/desktop-18-admin-agent-runs.png) | ![](screenshots/mobile-18-admin-agent-runs.png) |

## Working features

Customer: registration, login, token refresh, logout, catalog search/filter/sort, product pages, reviews, wishlist, server-synced cart with stock limits, simulated checkout (success, decline, retry, cash on delivery), order history and cancellation, notifications.
Admin: dashboard and analytics, product create/edit/remove, inventory edit and receive, order status handling, customers, competitor price records with sources, six agents with saved results, approvals (edit, approve, reject, request changes) that update real records, marketing editor, agent-run log, audit log API.

## Known limitations

- **No real LLM call has been made**; demo-mode wording is a fixed template.
- **Docker is unverified** (see above).
- Payments are simulated; no refunds beyond status changes.
- Logout signs the user out of all devices; no login rate limiting; no password reset or email verification.
- Marketing approval sends and publishes nothing; competitor prices are entered manually.
- Product/category images come from an external host and could not be loaded in the sandbox.
- Only Python 3.13 and Chrome were tested. No load or penetration testing.
- Fonts load from Google Fonts; offline the browser falls back to a system font.

## Exact startup instructions

**SQLite (no Docker)**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --port 8000
# second terminal
cd frontend && npm ci && npm run dev                    # http://localhost:5173
```
Admin `admin@shopmind.ai` / `admin123`; customer `customer1@test.com` / `password123` (demo defaults; change before sharing).

**Docker + PostgreSQL (unverified here)**
```bash
cp .env.example .env     # set SECRET_KEY and POSTGRES_PASSWORD
docker compose up --build   # web http://localhost:5173, API http://localhost:8000
```

**Real model**: in `.env` set `DEMO_MODE=false`, `OPENAI_API_KEY=...`; restart; the admin header badge changes from "AI: Demo mode" to the model name. Verify with `LIVE_OPENAI_API_KEY=... python -m pytest tests/test_llm_path.py`.

**All tests**
```bash
cd backend && pip install -r requirements-dev.txt && python -m pytest
cd frontend && npm test && npx playwright install chromium && npm run test:e2e
```
