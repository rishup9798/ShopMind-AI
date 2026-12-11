# Tech stack

| Layer | Choice | Notes |
|---|---|---|
| API | FastAPI 0.165, Pydantic 2.12 | Validation errors returned as `{detail: "field: message"}` |
| Database access | SQLAlchemy 2.1 (async) | SQLite via aiosqlite (default), PostgreSQL via asyncpg |
| Migrations | Alembic | One initial migration; `alembic check` is clean on both databases |
| Auth | PyJWT (HS256), bcrypt | Access 30 min, refresh 7 days, revocable via `token_version` |
| Agents | CrewAI 1.15.50 | Agent + Task + Crew with a recorded-data tool and a Pydantic output schema; telemetry disabled |
| Frontend | React 19, TypeScript, Vite 8 | React Query, Zustand, React Router, Tailwind 3, Recharts, lucide-react |
| Tests | pytest (+asyncio, httpx), Vitest + Testing Library, Playwright | |
| Packaging | Docker, docker-compose, nginx | Not built in the audit environment |

Versions are pinned in `backend/requirements.txt` and `frontend/package-lock.json`.
