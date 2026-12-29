# TruthLens QA · 29 December 2026

## Teacher preview v4 · OpenAI

60 mocked tests passed. The image route checks consent, input bounds, structured output, server-only requests and budget enforcement. Seven mocked Edge tests passed in each of the default and teacher builds, including mobile layouts, reduced motion, redaction, image removal, confirmation and local history. Fixtures exercise direct questions, uncertain breaking news, unavailable pages, blocked links, invalid citation spans and mismatched inline URLs. Example replies are synthetic and establish no real-world facts. Only the uncapped local preview omits max_tool_calls. An unfinished search stops before comparison in both configurations. Multiple completed search records are accepted and deduplicated. Missing, failed and unfinished searches have separate messages. OpenAI search fixtures cover truncated and incomplete replies, refusals, missing searches, malformed data and nullable citation metadata. These checks do not establish the cause of a past live failure. New coverage includes explicit search consent, denied access, unsafe source filtering, incomplete tool calls, separate extraction, search-only operation, verified passage comparison and the local-only uncapped switch. Strict TypeScript and ESLint passed. The default and teacher clients built in an isolated test directory with environment-file loading disabled. Client JavaScript excluded API key names and provider endpoints. A mock binding check accepted an OpenAI entry and rejected a Gemini-only file.

No private bindings, model calls, account access or live publisher retrieval were used for this verification. Live access, costs, image assessment accuracy and publisher availability remain untested.

## Teacher preview v3.1

42 mocked tests passed, including empty GDELT results, throttling before quota reservation, DNS and connection failures, HTTP failures, timeouts and malformed responses. Live service availability was not tested.

## Teacher preview v3

39 mocked tests passed, including GDELT-specific consent, host filtering, search without AI, Gemini 3.5 Flash-Lite comparison, rejected article retrieval and malformed search responses. TypeScript and lint passed. Both the default and teacher Vite client bundles built in memory with provider endpoints and the Gemini secret name absent. No live service or browser interaction was tested.

## Earlier local teacher preview

The expanded suite passed 34 mocked tests, including a local-only grounding capability, disabled general analysis and the five-attempt cap. TypeScript, lint, launcher syntax and the isolated teacher client build passed. The same two Lucide warnings remain. No launcher using private bindings, browser session or live provider was tested.

## Gemini Search grounding verification

An isolated project copy used the existing local toolchain, explicit source inputs, default expo mode and no environment-file loading. Live providers stayed off. The existing preview build was left alone.

- Both Vitest files passed all 33 tests. The ten new cases cover eligibility, model selection, rate and budget limits, consent, redaction, one tool request, cancellation, access denial, malformed responses, UTF-8 citation spans, unsafe links, widget rejection and withholding results before browser attribution mounts.
- Strict TypeScript (`tsc --noEmit`) and ESLint passed. Vite built the production client and the service worker was generated. Lucide emitted two non-blocking `use client` directive warnings.
- Generated browser JavaScript contained no provider credential variable names, mock credential marker or Gemini API endpoint. Tests used synthetic responses and in-memory SQLite counters.
- No browser automation or live provider calls were run for this change. The visibility check, Google’s actual Search Suggestions layout and redirect destinations, account access, remote quotas and billing remain unverified. Test results below predate the grounding change.

## Earlier local verification

Node 24.18.0, npm 11.16.0, Windows, Chromium headless shell revision 1248. The npm registry was blocked in this workspace. The build used cached npm packages with integrity metadata. The lockfile uses public npm registry URLs. A clean installation from the public registry remains unverified.

- ESLint, strict TypeScript and the production build passed. Vite warned about Lucide's use-client directive in this client-only app.
- 23 Vitest cases passed. These cover the demo, price splitting, multilingual checks, local evidence, corrections, duplicate articles, exact quotes, malicious content, invented citations, invalid AI responses, redirects, unsafe hosts, size limits, rate limiting, outage handling and SQLite execution of the D1 counter migration and atomic cap.
- 16 production browser cases passed in the final suite. The tests cover four viewport sizes, citation focus, sample notice, print CSS, keyboard focus, axe checks in both themes, demo editing, offline reload, missing OCR fallback, crop and reset, RTL and mixed scripts, blocked link fallback, pasted evidence, CPU throttling, disabled expo history, simulated article metadata, external query redaction, cancellation and outage messaging.
- A separate personal-mode build passed two browser cases covering explicit save, reload and deletion plus provider-specific consent and labeling. No personal data was used.
- Screenshots for the editor and report are in the screenshots directory at 1440 × 900, 1366 × 768, 390 × 844 and 360 × 800. Full-page captures include content below the fold. The mixed Urdu and English scan is also included. The design follows the provided dark theme, input and evidence layouts. The local option replaces the unconfigured live action. The report adds limitations and what would change the finding. Geist is bundled. Optional heading and Arabic fonts use system fallbacks until installed.

## Integration boundaries

Brave, OpenAI and Google Gemini requests were mocked. The Gemini cases cover eligibility, expo suppression, model selection, redaction, provider-bound consent, invalid responses, exact citations, cancellation, shared budgets, rate limiting and no automatic provider fallback. Both browser builds were scanned for server-only credential names and the Gemini endpoint. No live provider keys were detected. The NASA collection was reviewed against four public pages. Refresh tooling and successful live article fetching were not verified through the restricted network. Real OCR language downloads and recognition, provider billing, Wrangler deployment and remote D1 behavior remain untested. CPU throttling in Chromium is a simulation, not a test on a physical low-end phone. Automated accessibility checks do not replace testing with assistive technology.

