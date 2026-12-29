import { execFileSync, spawn } from "node:child_process";
import { preview } from "vite";
const options = {
  stdio: "inherit",
  env: { ...process.env, VITE_EXPO: "off", PERSONAL_TEST: "1" },
};
execFileSync(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "build", "--outDir", ".tmp/personal"],
  options,
);
const server = await preview({
  build: { outDir: ".tmp/personal" },
  preview: { port: 4174, host: "127.0.0.1", strictPort: true },
});
try {
  const child = spawn(
    process.execPath,
    ["node_modules/@playwright/test/cli.js", "test", "tests/history.spec.ts"],
    options,
  );
  process.exitCode = await new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (c) => resolve(c ?? 1));
  });
} finally {
  server.httpServer.closeAllConnections();
  await server.close();
}
