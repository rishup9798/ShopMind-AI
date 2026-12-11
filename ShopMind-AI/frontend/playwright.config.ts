import { defineConfig, devices } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';

// Runs against the real backend and a throwaway SQLite database that is re-seeded on every run.
const database = path.join(os.tmpdir(), 'shopmind-e2e.db');
const python = process.env.PYTHON ?? 'python';

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5199',
    screenshot: 'only-on-failure',
    // Set CHROME_PATH to use an installed browser instead of `npx playwright install chromium`
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: `${python} seed.py --reset && ${python} -m uvicorn app.main:app --port 8199`,
      cwd: '../backend',
      url: 'http://localhost:8199/health',
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        DATABASE_URL: process.env.E2E_DATABASE_URL ?? `sqlite+aiosqlite:///${database.replace(/\\/g, '/')}`,
        SECRET_KEY: 'e2e-only-secret-key-not-for-production-0123456789',
        ENVIRONMENT: 'development',
        DEMO_MODE: 'true',
        SEED_ADMIN_PASSWORD: 'admin123',
        SEED_CUSTOMER_PASSWORD: 'password123',
      },
    },
    {
      command: 'npx vite --port 5199 --strictPort',
      url: 'http://localhost:5199',
      reuseExistingServer: false,
      env: { API_PROXY_TARGET: 'http://localhost:8199' },
    },
  ],
});
