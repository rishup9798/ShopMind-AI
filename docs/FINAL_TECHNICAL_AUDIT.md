# ShopMind AI — Final Technical Audit

This records the state of the project **as received**. What was done about each item is in `FINAL_REPORT.md`.

Method: every backend module and the main frontend screens, API clients and stores were read; the original
code was run on a throwaway copy. Items marked **[reproduced]** were observed by running it; the others come
from reading the code.

## Summary

The project looked complete but the core flows did not work. The backend did not start on a current FastAPI,
checkout returned HTTP 500, product pages would crash on string prices, and the six "CrewAI agents" were
hardcoded text templates with no CrewAI or LLM call anywhere.

The original 8 tests passed (after the import fix) because none of them touched cart, checkout, orders,
reviews or any agent.

## Critical: setup

| # | Finding |
|---|---|
| S1 | **[reproduced]** Backend fails to import: `Query(enum=...)` raises `TypeError` on current FastAPI. |
| S2 | No `requirements.txt` / `pyproject.toml`; nothing is pinned. |
| S3 | `docker-compose.yml` builds `backend/Dockerfile`, which does not exist. |
| S4 | No migrations. `migrations/versions/` is empty (plus a nested empty `versions/`). |
| S5 | `.env.example` points at PostgreSQL, although SQLite is the development default. |
| S6 | `seed.py` drops every table each time it runs, with no confirmation. |
| S7 | A SQLite database file with user rows is shipped inside the project. |

## Critical: broken functionality

| # | Finding |
|---|---|
| F1 | **[reproduced]** Checkout returns 500 for a user without a server-side cart (`cart.items` on `None`). The UI never creates a server cart. |
| F2 | **[reproduced]** Money is serialised as strings; the UI calls `.toFixed()` on it. |
| F3 | **[reproduced]** Seeded product image URLs contain the product description (wrong tuple index). |
| F4 | **[reproduced]** `POST /orders` (and cart, reviews, etc.) answers 307 to a slash URL; behind the dev proxy the redirect leaves the origin. |
| F5 | **[reproduced]** Order, review and customer lists return `{items: [...]}`; the UI treats them as arrays. |
| F6 | **[reproduced]** Token refresh returns 500, and the UI never calls it. |
| F7 | Intelligence Studio reads `content`, `recommendation`, `analysis`, `insights`, `campaign`; the API returns `data`. Every result panel is blank. |
| F8 | Product creation sends no `slug`, which the API requires (422). Cost price is not returned, so editing loses it. |
| F9 | Wishlist page is a static "empty" screen, although the API exists. |
| F10 | Header category links ("Apparel", "Home & Kitchen") name categories that do not exist. |

## Critical: agents (misleading functionality)

| # | Finding |
|---|---|
| A1 | No CrewAI dependency, import or LLM call. All six agents are fixed templates, whether or not a key is set. |
| A2 | Competitor agent **invents** competitor names, prices and source URLs and ignores the database. |
| A3 | Pricing agent invents competitor prices (±5–8%), cost (60% of price), confidence 0.88 and "High" demand. |
| A4 | Sentiment agent returns the same themes and complaints for every product, regardless of review text. |
| A5 | Product agent invents warranty and certification claims. Marketing agent invents CTR/ROAS targets. |
| A6 | `tokens_used` is hardcoded to 450. Demo output is never labelled as demo. |
| A7 | Product content and reorder suggestions have no approval path, so nothing can be applied. |

## High: security and integrity

| # | Finding |
|---|---|
| X1 | A default `SECRET_KEY` is built into the code: anyone with the source can forge admin tokens. |
| X2 | CORS allows `*` together with credentials. |
| X3 | **[reproduced]** A one-character password is accepted. |
| X4 | **[reproduced]** Negative cart quantity is not validated (500); order quantities are not validated. |
| X5 | Product price, stock and competitor price accept negative values. |
| X6 | Access tokens last 24 h; there is no revocation on logout. |
| X7 | Database password is hardcoded in `docker-compose.yml`. |
| X8 | Approval handlers swallow all exceptions, so a request can show "approved" with nothing applied. |
| X9 | "Request changes" works on already approved or rejected requests. |
| X10 | Stock check and reservation are separate steps (overselling race). No duplicate-order protection. |
| X11 | Agent errors are returned to the client verbatim. |

Customer-to-customer order access was already correctly blocked, and passwords were already hashed with bcrypt.

## High: business logic and honesty

| # | Finding |
|---|---|
| B1 | No payment simulation: payments stay `pending` forever; there is no failure path. |
| B2 | No way to change order status. |
| B3 | UI shows 8% tax / free shipping over $100; the API charges 18% / over 500. |
| B4 | Dashboard growth figures (+14.2% etc.) are hardcoded. |
| B5 | Reviews screen shows "80% Positive" when no sentiment exists. |
| B6 | Competitors screen says "Live Crawl" / "price scrapes"; there is no crawler and no data entry screen. |
| B7 | Seeded ratings and review counts are random, unrelated to the seeded reviews. |
| B8 | Seeded pricing recommendations carry fabricated market reasoning. |
| B9 | Notifications are only seeded, never created, and have no UI. |
| B10 | Audit logs are written for some actions and cannot be read. |
| B11 | No screens to edit inventory, create or edit campaigns, or enter competitor data. |
| B12 | Rejected campaigns stay `pending_approval`. |
| B13 | Timestamps lose their UTC offset on SQLite and are shown as local time. |
| B14 | Admin sidebar and storefront navigation do not adapt to phones. |
| B15 | Analytics counts cancelled orders in top products; recent orders show "Customer" for everyone. |

## Tests and documentation

- 8 API smoke tests that depend on a pre-seeded database; no frontend tests.
- README describes the project as production quality and CrewAI powered. Neither is supported by the code.
- The requested `TECH_STACK.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `DEMO_GUIDE.md`, `TEST_REPORT.md` do not exist.

## Fix order

1. Install and start (S1–S7). 2. Money, routes, checkout, lists (F1–F6). 3. Security (X1–X11).
4. Agents and approvals (A1–A7). 5. UI workflows (F7–F10, B1–B15). 6. Tests and documentation.
