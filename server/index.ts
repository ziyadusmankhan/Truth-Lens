import { Hono } from "hono";
import { stream } from "hono/streaming";
import { z } from "zod";
import { groundConsent } from "../src/grounding.ts";
import {
  answerConsent,
  linkConsent,
  textLimit,
  textProblem,
  textRoute,
} from "../src/textCheck.ts";
import {
  redact,
  openaiConsent,
  imageConsent,
  newsConsent,
  splitClaims,
  needsContext,
} from "../src/core.ts";
import {
  type Env,
  status,
  analysis,
  check,
  googleOverview,
  OpenAIAnalysis,
} from "./providers.ts";
import { retrieve, bounded, errorCode } from "./providers.ts";
const app = new Hono<{ Bindings: Env }>();
app.use("/api/*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  c.header("X-Content-Type-Options", "nosniff");
  if (c.req.method === "POST") {
    if (
      c.req.header("origin") !== new URL(c.req.url).origin ||
      c.req.header("content-type") !== "application/json"
    )
      return c.json({ error: "origin" }, 403);
    const rate = await c.env.LIMITER?.limit({
      key: c.req.header("CF-Connecting-IP") ?? "local",
    }).catch(() => null);
    if (!rate?.success) return c.json({ error: "rate" }, 429);
  }
  await next();
});
app.get("/api/status", (c) => c.json(status(c.env)));
app.post("/api/:action", async (c) => {
  const action = c.req.param("action"),
    signal = c.req.raw.signal;
  try {
    if (action === "image") {
      if (!status(c.env).openaiSearch)
        return c.json({ error: "disabled" }, 403);
      const body = z
        .strictObject({
          image: z.string(),
          consent: z.literal(imageConsent),
          language: z.enum(["en", "ur"]),
        })
        .parse(
          JSON.parse(await bounded(new Response(c.req.raw.body), 2000200)),
        );
      return c.json(
        await new OpenAIAnalysis(c.env, signal).inspect(
          body.image,
          body.language,
        ),
      );
    }
    const body = JSON.parse(await bounded(new Response(c.req.raw.body), 12000));
    if (action === "ground") {
      if (!status(c.env).grounding) return c.json({ error: "disabled" }, 403);
      const { claim } = z
        .strictObject({
          claim: z.string().min(3).max(2000),
          consent: z.literal(groundConsent),
        })
        .parse(body);
      return c.json(await googleOverview(claim, c.env, signal));
    }
    if (action === "article") {
      const { url } = z.strictObject({ url: z.string().max(1024) }).parse(body);
      return c.json(await retrieve(url, signal));
    }
    if (action === "check" && body?.linkConsent !== undefined) {
      const { url, question } = z
        .strictObject({
          linkConsent: z.literal(linkConsent),
          url: z.string().min(1).max(1024),
          question: z.string().max(textLimit),
          ai: z.literal(true),
          aiProvider: z.literal("openai"),
        })
        .parse(body);
      return c.json({
        report: await new OpenAIAnalysis(c.env, signal).summarize(
          url,
          question,
        ),
      });
    }
    if (action === "check" && body?.answerConsent !== undefined) {
      const { claim } = z
        .strictObject({
          claim: z.string().trim().min(3).max(textLimit),
          ai: z.literal(true),
          aiProvider: z.literal("openai"),
          answerConsent: z.literal(answerConsent),
        })
        .parse(body);
      if (!status(c.env).openaiSearch)
        return c.json({ error: "disabled" }, 403);
      if (textProblem(claim) || textRoute(claim) !== "answer")
        return c.json({ error: "input" }, 400);
      return c.json({
        report: await new OpenAIAnalysis(c.env, signal).answer(claim),
      });
    }
    const { claim, ai, aiProvider, searchConsent } = z
      .strictObject({
        claim: z.string().trim().min(3).max(textLimit),
        ai: z.boolean(),
        searchConsent: z.enum([newsConsent, openaiConsent]).optional(),
        aiProvider: z.enum(["openai", "gemini"]).optional(),
      })
      .parse(body);
    if (redact(claim) !== claim) return c.json({ error: "input" }, 400);
    const caps = status(c.env);
    const news = !!caps.news;
    const expected =
      action === "check"
        ? caps.openaiSearch
          ? openaiConsent
          : news
            ? newsConsent
            : undefined
        : undefined;
    if (
      searchConsent !== expected ||
      (news && action !== "check") ||
      (news && (splitClaims(claim).length !== 1 || needsContext(claim)))
    )
      return c.json({ error: "disabled" }, 403);
    // Consent identifies the recipient the user saw. Only the Worker selects it.
    if (ai && (!aiProvider || aiProvider !== status(c.env).aiProvider))
      return c.json({ error: "disabled" }, 403);
    if (action === "extract" && ai)
      return c.json({
        claim: await analysis(c.env, signal).extract(claim),
      });
    if (action !== "check") return c.json({ error: "input" }, 400);
    return stream(c, async (output) => {
      const cancel = new AbortController();
      output.onAbort(() => cancel.abort());
      const send = (obj: unknown) => output.writeln(JSON.stringify(obj));
      try {
        const report = await check(
          claim,
          c.env,
          ai,
          AbortSignal.any([signal, cancel.signal]),
          (stage) => {
            void send({ stage });
          },
        );
        await send({ report });
      } catch (err) {
        await send({ error: errorCode(err) });
      }
    });
  } catch (err) {
    return c.json({ error: errorCode(err) }, 400);
  }
});
app.onError((_, c) => c.json({ error: "outage" }, 503));
export default app;
