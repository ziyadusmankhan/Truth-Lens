// Deliberately separate from dev, preview and the deployed Worker.
import { mkdirSync, mkdtempSync, readFileSync } from "node:fs";
import { teacherBinding } from "./teacher-binding.mjs";
import { createInterface } from "node:readline/promises";
import { build, preview } from "vite";
import config, { api } from "../vite.config.ts";
import {
  localTeacherPreview,
  pausePreviewBudget,
  pausePreviewThrottle,
} from "../server/providers.ts";

const prompt = createInterface({
  input: process.stdin,
  output: process.stdout,
});
const answer = await prompt.question(
  "OpenAI teacher preview has no local limits. One check may trigger multiple paid web searches. Image checks and comparison also spend credits. Type UNCAPPED to start: ",
);
prompt.close();
if (answer !== "UNCAPPED") process.exit(0);

mkdirSync(".tmp", { recursive: true });
const outDir = mkdtempSync(".tmp/teacher-");
const options = {
  ...config,
  configFile: false,
  envDir: false,
  envPrefix: "TRUTHLENS_UNUSED_",
  define: {
    ...config.define,
    "import.meta.env.VITE_EXPO": JSON.stringify("off"),
    "import.meta.env.VITE_TEACHER_BUILD": JSON.stringify(
      "Teacher preview v4 · Uncapped",
    ),
  },
  build: { ...config.build, outDir, emptyOutDir: false },
};
await build(options);

// Load only after building. Never pass private bindings to the client compiler.
const { key, error } = teacherBinding(readFileSync);
if (error) {
  console.error(error);
  process.exit(1);
}
const teacher = {
  [localTeacherPreview]: true,
  [pausePreviewBudget]: true,
  [pausePreviewThrottle]: true,
  EXPO: "off",
  ALLOW_BILLABLE: "yes",
  ANALYSIS_PROVIDER: "openai",
  SEARCH_PROVIDER: "openai",
  OPENAI_MODEL: "gpt-5.4-mini",
  OPENAI_API_KEY: key,
};
const port = process.argv.includes("--alternate") ? 4185 : 4184;
await preview({
  ...options,
  plugins: [
    {
      name: "private-teacher-preview",
      configurePreviewServer(server) {
        api(server, teacher, port);
      },
    },
  ],
  preview: {
    host: "127.0.0.1",
    port,
    strictPort: true,
    cors: false,
    headers: { "Cache-Control": "no-store" },
  },
});
console.log(
  "Private teacher session at http://127.0.0.1:" + port + "/ • Ctrl+C to stop",
);
