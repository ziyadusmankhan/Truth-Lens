import { defineConfig } from "@playwright/test";
const personal = !!process.env.PERSONAL_TEST;
const baseURL = "http://127.0.0.1:" + (personal ? "4174" : "4173");
export default defineConfig({
  testMatch: "**/*.spec.ts",
  timeout: 45000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
    reducedMotion: "reduce",
  },
  webServer: {
    command:
      "npm run preview -- --host 127.0.0.1 --strictPort --port " +
      (personal ? "4174 --outDir .tmp/personal --bypass-lock" : "4173"),
    url: baseURL,
    reuseExistingServer: true,
  },
});
