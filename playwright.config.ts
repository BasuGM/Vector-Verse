import { defineConfig, devices } from "@playwright/test";

const port = 3101;
const ollamaPort = 31142;

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${port}`, trace: "retain-on-failure" },
  webServer: [
    { command: "node tests/ollama-stub.mjs", url: `http://127.0.0.1:${ollamaPort}/api/tags`, env: { OLLAMA_STUB_PORT: String(ollamaPort) } },
    {
      command: `npm run dev -- --port ${port}`, url: `http://127.0.0.1:${port}`,
      env: { VECTORVERSE_TEST_OLLAMA_PORT: String(ollamaPort) }, timeout: 60000,
    },
  ],
});
