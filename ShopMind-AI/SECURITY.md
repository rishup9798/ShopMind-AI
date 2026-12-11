# Security notes

ShopMind AI is a demonstration project. This file lists what is protected, what is **not**, and what to do before exposing it to anyone else.

## Implemented and tested (see `backend/tests/test_auth_security.py`, `test_orders.py`)

- Passwords hashed with bcrypt; JWT access (30 min) and refresh (7 days) tokens signed with HS256 via PyJWT. Algorithms are whitelisted; `alg: none` and wrong-algorithm tokens are rejected.
- Tokens are revocable: each user has a `token_version`; logout invalidates all of that user's tokens (there is no password-change endpoint).
- Customers can only read their own orders, addresses and wishlist; admin routes require the admin role (server-side, not just hidden in the UI).
- Stock is reserved atomically; checkout accepts an `Idempotency-Key` so retries do not duplicate orders.
- Agents never write business data. Every change they propose goes through an approval request that a person must accept.
- `ENVIRONMENT=production` refuses weak/missing `SECRET_KEY`, the public seed passwords and `seed.py --reset`, and hides `/docs`.
- CORS uses an explicit origin list. Secrets come from the environment; `.env` is git-ignored; no secret values are returned by the API.
- Dependency audit on 2026-12-11: `npm audit` 0 vulnerabilities; `pip-audit` clean after replacing `python-jose` (unfixed advisory, no patched release) with PyJWT.

## Known limitations (not fixed)

| Area | Limitation | Suggested fix |
|---|---|---|
| Brute force | No login rate limiting or lockout | Reverse-proxy rate limit or `slowapi`; lockout with backoff |
| Token storage | Tokens live in browser `localStorage`, readable by any XSS | httpOnly SameSite cookies + CSRF protection |
| Account lifecycle | No email verification, password change/reset or MFA | Add email flow and TOTP |
| Transport | No TLS in the provided Docker setup (plain HTTP on 5173/8000) | Terminate TLS at a reverse proxy / load balancer |
| Headers | nginx sets only basic headers; no CSP or HSTS | Add CSP, HSTS, `X-Frame-Options` at the proxy |
| Seed data | Demo passwords are public. Demo login buttons show only while they are unchanged | Set `SEED_*_PASSWORD`, or do not seed |
| Secrets | `SECRET_KEY` rotation logs everyone out; no key-management service | Use a secret manager |
| Logout | Revokes sessions on all devices | Per-session token ids |
| Payments | Simulated only; no card data is accepted or stored | Integrate a PCI-compliant provider (hosted fields) before any real use |
| LLM | Prompt content includes store data; model output is validated by schema but not content-filtered | Review before enabling with sensitive data |
| Images | Product image URLs are not verified or proxied | Allow-list hosts |
| Audit | No formal pen test, no container image scan, no SAST run | Run before production |

## Reporting

This is a demo repository. Open an issue with details; do not include real credentials.
