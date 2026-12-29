import { existsSync } from "node:fs";
import { defineConfig, type PreviewServer, type ViteDevServer } from "vite";
import tailwind from "@tailwindcss/vite";
import app from "./server/index.ts";
import {
  localTeacherPreview,
  pausePreviewThrottle,
  type Env,
} from "./server/providers.ts";
export function api(
  server: ViteDevServer | PreviewServer,
  teacher?: Env,
  port = 4184,
) {
  let windowStart = 0,
    hits = 0;
  server.middlewares.use(async (req, res, next) => {
    if (!req.url?.startsWith("/api/")) return next();
    const host = req.headers.host ?? "";
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) {
      res.writeHead(403).end();
      return;
    }
    if (
      teacher &&
      (host !== "127.0.0.1:" + port ||
        !["/api/status", "/api/check", "/api/extract", "/api/image"].includes(
          req.url,
        ))
    ) {
      res.writeHead(403).end();
      return;
    }
    const chunks: Buffer[] = [];
    let n = 0;
    for await (const chunk of req) {
      n += chunk.length;
      if (n > (req.url === "/api/image" ? 2000200 : 12000)) {
        res.writeHead(413).end();
        return;
      }
      chunks.push(chunk);
    }
    const response = await app.request(
      "http://" + host + req.url,
      {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: n ? Buffer.concat(chunks) : undefined,
      },
      {
        ...teacher,
        LIMITER: {
          async limit() {
            if (teacher?.[localTeacherPreview] && teacher[pausePreviewThrottle])
              return { success: true };
            if (Date.now() - windowStart > 60000) {
              windowStart = Date.now();
              hits = 0;
            }
            return { success: ++hits <= (teacher ? 3 : 20) };
          },
        },
      },
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  });
}
export default defineConfig({
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "**/.dev.vars*",
        "**/.wrangler/**",
        "**/.tmp/**",
        "*.{crt,pem}",
        "**/.git/**",
      ],
    },
  },
  define: {
    __OCR_PACKED__: JSON.stringify(
      existsSync("public/ocr/urd.traineddata.gz") &&
        existsSync("public/ocr/tesseract.min.js"),
    ),
  },
  plugins: [
    tailwind(),
    { name: "local-api", configureServer: api, configurePreviewServer: api },
  ],
  build: { target: "es2022" },
});
