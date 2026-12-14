import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  webServer: [
    {
      command:
        process.platform === "win32"
          ? ".venv\\Scripts\\python.exe -m alembic upgrade head && .venv\\Scripts\\python.exe -m uvicorn app.main:app --port 18317 --no-access-log"
          : "uv run alembic upgrade head && uv run uvicorn app.main:app --port 18317 --no-access-log",
      cwd: "../api",
      env: { DATABASE_URL: "sqlite+aiosqlite:///e2e.db" },
      url: "http://127.0.0.1:18317/api/v1/health/ready",
      reuseExistingServer: false,
    },
    {
      command: "pnpm start -p 13137 -H 127.0.0.1",
      url: "http://127.0.0.1:13137",
      reuseExistingServer: false,
    },
  ],
  use: {
    baseURL: "http://localhost:13137",
    channel: process.platform === "win32" ? "chrome" : undefined,
  },
});
