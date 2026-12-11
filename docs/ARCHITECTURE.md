# Architecture

```
Browser (React) ── /api/v1 ──> FastAPI ──> SQLAlchemy ──> SQLite | PostgreSQL
                                  │
                                  └─ services/intelligence ──> agents/runtime ──> CrewAI ──> LLM (optional)
```

## Backend (`backend/app`)

- `api/v1/*` thin routers; `services/*` hold business rules (orders, approvals, intelligence, events).
- `core/` config, database, security (JWT, bcrypt), dependencies (`get_current_user`, `require_admin`).
- `models/`, `schemas/` SQLAlchemy models and Pydantic contracts. Money is `Decimal`, serialized as a JSON number.
- Migrations in `backend/migrations`. The app never calls `create_all`; `/health` returns 503 until migrated.

## Key rules

- **Orders**: one transaction creates the order, reserves stock with an atomic conditional `UPDATE`
  (no overselling under concurrency) and records a **simulated** payment. `Idempotency-Key` makes retries safe.
  A declined payment keeps the cart, reserves nothing, and can be retried.
- **Customer ownership**: order, cart, wishlist and notification queries are scoped to the signed-in user; other users' orders return 404.
- **Agents never write business data directly.** They compute facts in code (margins, days of cover, price floors),
  let the model (or the demo template) write only the narrative, clamp the output, store it as an `AgentResult` and,
  where a change is proposed, open an `ApprovalRequest`.
- **Approvals** (`price_change`, `content_update`, `campaign_publish`, `reorder`): approving applies the change in the
  same transaction; stale or invalid proposals fail with 409/422 and change nothing. State transitions are atomic.
  Prices cannot go below cost; reorders add to *incoming* stock, which becomes on-hand only when received.
- **Audit log** for price changes, content changes, approvals and stock edits (`GET /audit-logs`, admin).
- **Execution modes**: `demo` (template), `llm` (model call), `rules` (computed only). The mode and model are stored
  with every execution and shown in the UI.

## Frontend (`frontend/src`)

- `api/` typed clients; the shared Axios client refreshes an expired access token once, then signs the user out.
- `store/auth` (restored synchronously from storage), `store/cart` (guest cart in localStorage; for signed-in users the server cart is the source of truth, the guest cart is merged at login).
- `pages/storefront`, `pages/admin`; `components/admin/AgentRunner` shows the run button plus the latest stored result for each agent.
