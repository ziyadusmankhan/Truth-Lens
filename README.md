# TruthLens AI

A bilingual evidence reader for the Hadaf College Timergara computer science expo on 2 January 2027. The default build runs without keys. The supplied Stitch screens remain untouched in `stitch_truthlens_ai_fact_verification/`. Current renders are in [screenshots](screenshots/). See [the rehearsal card](EXPO.md) and [test notes](TESTING.md).

## Run on this computer

Open PowerShell in the Truth Lens folder. Dependencies and a production build are already present on the development machine. If the preview is running, open [TruthLens](http://127.0.0.1:4173/). Otherwise run the following.

```powershell
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Use the exact same origin for offline rehearsal. Stop the server with Ctrl+C. On a clean machine, install Node 24 and npm 11, then run these commands in the project directory.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

For development, use `npm.cmd run dev -- --host 127.0.0.1`. Development has no service worker. Both Vite commands expose a local Hono bridge with a process-local request limit. They never enable paid providers. Use Wrangler to exercise real Worker bindings. Serve the production build on localhost or HTTPS. Opening the HTML by itself will not work.

## Verification screen

**Short questions** such as “USA abbreviation” and “full form of NASA” ask for the expansion directly. They use a single AI answer unless the user requests sources.

**Public links** go in the same text box, alone or with a question. Review the cleaned address before confirming. Common tracking parameters and fragments are removed. Private links, unsupported query parameters, local addresses and multiple URLs are rejected. For listed publishers, TruthLens reads bounded HTML without following redirects and checks that the summary includes a matching excerpt. For other public pages the server asks OpenAI to open the page and requires an exact page record and citation. Unreadable pages may need a pasted excerpt. The summary describes content and cannot establish link safety.

**Worldwide news** search can cite local and international reporting outside the direct retrieval list. That list includes The New York Times, IndiaTimes, The Times of India, Pakistan Times, Reuters, AP, Al Jazeera and other regional outlets. Only passages that TruthLens retrieves from approved hosts can support a verdict. Paywalls and access restrictions can prevent retrieval.

**Text** accepts a topic, question, claim or paragraph up to 2,000 characters. Review shows the redacted text before anything is sent. Local rules suggest a general answer for stable questions such as country capitals. Confirming that option uses one paid OpenAI request without search tools, citations or a verified verdict. You can request a web check instead by selecting **Search the web for sources**.

News, health topics, source requests and multi-sentence passages default to paid web search. A dated, cited news summary can answer a topic request without a separate comparison. For claims, TruthLens can send relevant publisher passages for a paid comparison. A paragraph is checked together. Each detected point needs a matching quote before the full paragraph can be labeled Supported. Text matching alone cannot prove that a quote supports a statement. Read the cited sources and check dates before sharing.

**Image verification** accepts JPEG, PNG and WebP up to 5 MB, 16 megapixels and 8,000 pixels per side. The browser creates a fresh JPEG preview up to 1,536 pixels on its longest side. The filename and original file are not sent. Visible faces, text and personal details remain in the pixels. Remove sensitive content before use. Only the explicit paid button submits this preview to the same-origin server for OpenAI vision. No search tools are enabled for images. The visual estimate is subjective and uncalibrated, not a statistical probability. Resizing, editing and compression can fool it. The service cannot establish an image’s provenance. A visual impression can be wrong, especially after editing, resizing or compression. Neither a photographic appearance nor visible anomalies establish provenance.

Image estimates pair AI-like and photo-like visual cues. Their percentages are subjective and uncalibrated, not measured probabilities. Editing, resizing and compression can fool the model. It cannot establish an image’s origin. The default expo build permits local text review and image preview only. Paid actions require the OpenAI configuration described below. The app never saves live results to local history. Motion and smooth scrolling respect the device's reduced-motion setting.

## Tests

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run e2e
npm.cmd run test:history
```

Set `CHROMIUM_PATH` to a compatible browser executable to use a preinstalled browser instead of installing Chromium. Playwright uses port 4173 and can reuse a running production preview. The personal-history test builds into a separate directory and uses port 4174. Run them sequentially.

## Cloudflare Worker

The current interface only exposes OpenAI. Other providers below are legacy server integrations. Their previous interface instructions are historical.

No account, D1 instance, paid subscription or deployment is required for the local expo. Configuration lives in `wrangler.jsonc`. Use an eligible operator account and check [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) before any release. The documented free Worker request allowance is 100,000 per day at review time. CPU, subrequest, asset and database limits apply separately. Large article parsing can exceed a free CPU budget. Start with the offline features. No paid plan is enabled by this project.

For a local Worker rehearsal with package registry access, run the following.

```powershell
npm.cmd run build
npx.cmd wrangler@4 dev --local
```

A deployment publishes the site. Only after the owner authorizes it, use an eligible Cloudflare account and run the following.

```powershell
npx.cmd wrangler@4 login
npm.cmd run build
npx.cmd wrangler@4 deploy --dry-run
npx.cmd wrangler@4 deploy
```

Verify `/api/status`, the root page and offline reload on the resulting HTTPS origin. No DNS changes are needed for a workers.dev release.

### Optional live providers

The student-facing default is local. No ChatGPT subscription credit is assumed. Do not share accounts or paste keys into chat. An operator who can contract for the services must first confirm audience eligibility, current terms, retention, school policy, privacy safeguards and a budget. Keep AI off for this expo. The Worker disables all AI unless `EXPO=off`. The browser separately hides AI unless `VITE_EXPO=off`. Gemini has a further audience restriction described below. Never submit private information about children or other people. Automated redaction cannot identify all personal data.

- [Brave Search API terms](https://api-dashboard.search.brave.com/terms-of-service) require contractual capacity. [Account setup](https://api-dashboard.search.brave.com/documentation/resources/privacy-notice) can require payment details. [Pricing](https://api-dashboard.search.brave.com/documentation/pricing) and free credits can change. No unconditional free student account is assumed. The app uses [Web Search](https://api-dashboard.search.brave.com/documentation/services/web-search) with strict safe search. One confirmed claim may generate two billed searches for Pakistan coverage. Inspect the displayed queries. Brave result storage is restricted, so web reports stay transient with save and print disabled. Print and save remain available for eligible local reports.
- [OpenAI Responses](https://developers.openai.com/api/docs/guides/structured-outputs/) uses a server-selected structured-output model, `gpt-5.4-mini` in the teacher preview, with `store:false`. Review [pricing](https://openai.com/api/pricing/), [data controls](https://developers.openai.com/api/docs/guides/your-data/) and [under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance/). Store false does not guarantee zero retention. A separate, eligible personal setup may enable paid extraction and comparison. Both require explicit selection. Extraction receives redacted text. Comparison receives that claim and bounded publisher passages. Extraction and comparison have no tools and supply no URLs. Only retrieved articles and primary records can support a finding. Exact quote checks, citation validation and schema validation reduce errors but cannot establish entailment or publisher independence.
- Before enabling a live provider on Cloudflare, create a D1 database **only with authorization**. Use `npx.cmd wrangler@4 d1 create truthlens-budgets`. Add the returned ID in a top-level `d1_databases` array with one object containing `"binding":"DB","database_name":"truthlens-budgets","database_id":"YOUR_RETURNED_ID"`. Ensure Wrangler did not already add the binding. Run `npx.cmd wrangler@4 d1 migrations apply truthlens-budgets --local` for development or `npx.cmd wrangler@4 d1 migrations apply truthlens-budgets --remote` for the authorized remote database. Only UTC day, service and count are stored.
- Use `.dev.vars.example` as the private local `.dev.vars` template. With Worker bindings available, select `SEARCH_PROVIDER=brave`, set a small positive integer `SEARCH_CAP`, and supply `BRAVE_API_KEY`. For separately approved OpenAI use outside expo mode, set both expo flags off, `ANALYSIS_PROVIDER=openai`, `OPENAI_MODEL`, a small positive integer `AI_CAP` and `OPENAI_API_KEY`. Rebuild for client flags. Set `ALLOW_BILLABLE=yes` only when actual charges are approved. The ordinary Vite demo does not read these secrets.
- For authorized production, set non-secret switches in Worker vars. Use `npx.cmd wrangler@4 secret put BRAVE_API_KEY` and the Worker secret for the selected analysis provider only. The secret names are `OPENAI_API_KEY` and `GEMINI_API_KEY`. [Secret updates can deploy immediately](https://developers.cloudflare.com/workers/configuration/secrets/). Never place credentials in a VITE_ variable. For rotation, turn billable calls off first, replace the Worker secret, verify with one public non-sensitive claim and revoke the old provider key. Confirm current pricing and provider-side limits before enabling requests again.
- The Worker limits POSTs to 12 per IP per minute per Cloudflare location. Vite uses 20 per process per minute. Each paid call consumes a separate atomic D1 reservation before network access. Missing or broken counters block calls. The client never retries automatically. A new attempt uses a new reservation. Cancellation cannot refund an already submitted request. Daily counts limit calls, not currency. Set provider-side limits too. The app logs no raw submissions.

### Legacy alternative · Google Gemini analysis

**Keep Gemini off in the default expo build.** [Google’s Gemini API terms](https://ai.google.dev/gemini-api/docs/terms) require adults using the service for professional or business purposes and exclude apps directed at or likely to be accessed by minors. Use this adapter only in a separate, eligible, access-controlled adult deployment. The audience setting records the operator’s confirmation. It does not implement age verification or access control. Review region, payment, [pricing](https://ai.google.dev/gemini-api/docs/pricing) and data-use terms first. Unpaid services can use submissions for product improvement and human review. Submit no sensitive, confidential or personal data.

The shipped configuration leaves AI off. No new SDK, browser key, migration or Google account is needed to run the app or the mocked tests. For a separately approved deployment, the following settings describe the prerequisites. The Worker selects one provider at a time.

| Setting | Behavior |
| --- | --- |
| `ANALYSIS_PROVIDER` | Defaults to `none`. Select `gemini` instead of `openai` only in the eligible environment. |
| `GEMINI_AUDIENCE` | Must explicitly be `adult-professional`. Missing or different values disable Gemini. |
| `GEMINI_API_KEY` | Private Worker secret only. Provision through the operator’s secret manager. Never include it in browser variables, request bodies, URLs, source control or logs. |
| `GEMINI_MODEL` | Optional Worker model ID. Omit it to use [`gemini-3.5-flash-lite`](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite). Use a bare, compatible Gemini text model ID supporting structured JSON. Empty values, URLs and paths disable the adapter. |
| Existing safeguards | Both expo settings must be off for the UI. Worker access also requires `ALLOW_BILLABLE=yes`, a positive integer `AI_CAP`, D1 and the rate limiter. The Web check UI still needs separately configured Brave search and a search budget. |

**Consent and data flow.** The status endpoint returns the available provider name without secrets. In Web check, review the redacted text. The named extraction button requests one verbatim claim and returns it for editing. Comparison starts unchecked. Select it separately and confirm the named recipient. Editing, leaving review, changing provider or submitting clears the selection. Each extraction or comparison POST requires `ai: true` and a matching `aiProvider` of `gemini` or `openai`. A missing or stale recipient is rejected. Older clients must reload before using AI. A search with `ai: false` never invokes analysis.

**Structured analysis behavior.** This Gemini adapter uses [generateContent](https://ai.google.dev/gemini-api/docs/generate-content) with a system instruction, a [JSON schema](https://ai.google.dev/gemini-api/docs/structured-output), one candidate and an output limit of 2,048 tokens. It does not browse or choose tools. Comparison receives the redacted claim, UTC date and numbered, bounded publisher passages with redacted titles and text. Search snippets, screenshots and source URLs are excluded. The server checks schema, exact claims, quotes, source IDs and evidence sufficiency. Redaction can miss personal information. Review the original publications before relying on a result.

A blocked, incomplete, malformed, ungrounded or timed-out response cannot produce an AI finding. The user can still review retrieved passages. There is no automatic retry, provider switch or model fallback in TruthLens. Google can change availability, routing and pricing. Check [model deprecations](https://ai.google.dev/gemini-api/docs/deprecations) before choosing an override. Extraction and comparison each consume a separate reservation in the same daily AI counter used by OpenAI. Changing providers does not reset it. Search has its own counter.

**Mocked verification.** Run `npm.cmd test` for local provider fixtures, then the production and personal-mode browser suites above. The browser suites simulate provider availability and intercept AI requests. They need no API keys. The Gemini integration has not been tested against a live endpoint.

### Optional Gemini overview with Google Search

**Off by default.** This is a separate reading aid for an eligible, access-controlled professional session. The intended expo audience is teachers aged 18 and over. That description and the confirmation button cannot enforce access. The developer and operator must also be eligible adults. Restrict the page and API to those users and keep the offline build for public displays, mixed audiences and students. Do not project a live answer to a group. See [Gemini API terms](https://ai.google.dev/gemini-api/docs/terms#grounding-with-google-search) and [regional eligibility](https://ai.google.dev/gemini-api/docs/available-regions).

**Availability and cost.** Google lists [Gemini 2.5 Flash-Lite](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash-lite) with Search grounding and limits 2.5 access to users with prior active use. Its [free-tier pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-2.5-flash-lite) lists up to 500 grounded requests per day shared with Flash. Account access, other limits, model usage and paid pricing can differ. A displayed quota does not guarantee access or a zero bill. No account or entitlement was checked.

For a separately authorized deployment, all Gemini prerequisites in the preceding table apply. Keep the billable switch off unless costs have been approved. The following settings describe the additional gates.

| Worker setting | Effect |
| --- | --- |
| `SEARCH_PROVIDER=gemini-grounding` | Selects the overview instead of Brave. No Brave key or Brave search is used. The normal Web check and its optional comparison are absent from this UI. |
| `GEMINI_GROUNDING_MODEL=gemini-2.5-flash-lite` | Required exact model. Independent of the structured analysis model `GEMINI_MODEL`. Missing or other values disable grounding. |
| `SEARCH_CAP` and `AI_CAP` | Positive integer daily limits. Search cap must be at most 500. Choose conservative limits accounting for other apps and shared usage. |

Both expo gates remain on by default. The Worker reports availability as `grounding` separately from Brave's `web`. Status reflects configuration only. It never probes Google. To disable grounding, clear the search selection. Keep the ordinary offline demo unchanged.

**Consent and limits.** Review one redacted assertion, confirm adult professional use and consent, then choose **Send to Gemini + Google Search**. Editing, leaving review or submitting clears consent. The same-origin `POST /api/ground` requires that specific consent identifier and a redacted claim. No screenshot, source passage, local history or key is included by the browser. Automatic redaction can miss names and sensitive details. Never submit them. Google generates its own queries and retains grounding prompts, context and output for 30 days. Unpaid requests may be used for improvement and human review.

The Worker applies the existing IP rate limit and reserves one web and one AI slot before a single bounded `generateContent` request with `google_search`, one candidate and up to 1,200 output tokens. Reservations are individually atomic on the UTC day. If the second reservation fails, the first remains spent. Cancellation and failed requests also consume reserved slots. These counts track attempts. Provider resets, internal searches and cost can differ. There is no retry, automatic model change or fallback to Brave.

**What the references mean.** [Google's attribution format](https://ai.google.dev/gemini-api/docs/google-search?generate-content=true) maps spans of model text to web sources. The Worker validates exact UTF-8 byte boundaries and chunk indices. The displayed text is an AI summary. No publication was retrieved or quoted by TruthLens, and a link cannot establish that the publication supports the summary. Open the original sources yourself. This mode produces no verdict, verified quotation or evidence report.

The submitting user sees the original answer with numbered links, source titles and the associated Google Search Suggestions. The Worker accepts only a restricted Google widget template and Google HTTPS relay links for sources. It checks chip labels against queries. The browser rechecks the allowed elements, attributes, styles and destinations, then mounts the widget in a shadow root without inserting raw HTML. Missing metadata, unsafe links, unsupported templates, blocked styles or unavailable browser visibility checks suppress the answer. Even a legitimate new Google template may be rejected. Opaque redirects can expire and their ultimate destinations are unverified.

TruthLens never follows these links automatically, tracks clicks, feeds the answer to a verifier, or saves, prints or caches the result. Read Google's [display and reuse restrictions](https://ai.google.dev/gemini-api/docs/terms#grounding-with-google-search) before use. The integration has been tested with synthetic fixtures only. Actual template compatibility and browser appearance still need review by an eligible operator before use.

### Private teacher preview v4 · OpenAI

1. Save the OpenAI Platform project key as `OPENAI_API_KEY` in the private `.dev.vars` file next to `package.json`. Never put the key in a template, browser variable, screenshot or chat. A Gemini key cannot be used. Stop any earlier preview with Ctrl+C.
2. Run `npm.cmd run teacher:preview` with Node 24. Type **UNCAPPED** to start. There are no local rate or daily limits in this preview. Paid requests can exhaust API credits. Provider limits still apply. Any other input exits. No provider request is made at startup.
3. If an older server occupies port 4184, stop it with Ctrl+C before restarting, or use `npm.cmd run teacher:preview -- --alternate` on port 4185. Open [the private preview](http://127.0.0.1:4184/). Click **Review claim** and check the redacted preview. Remove private details before confirming paid search and comparison.
4. Alternatively choose **Image verification**. Review the preview and click **Send to OpenAI · Paid check** only if you agree to send the image. Stop the server with Ctrl+C.

All three operations use [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) on the server via Responses with `store:false`. The uncapped local preview omits the one-call limit on the [web search tool](https://developers.openai.com/api/docs/guides/tools-web-search). A single check can incur multiple paid search calls. The standard Worker still permits at most one tool call per search request. Both filter by publisher, require a completed search and discard unfinished results without automatically retrying. The tool creates its own queries. The application takes links only from tool sources and structured citation metadata. It drops tracking parameters and independently attempts to read up to six approved HTTPS pages without forwarding credentials or following redirects. Ask one factual question or enter a claim. Search can show a short AI summary with clickable citations even when publisher pages cannot be read directly. This summary is neither a verified quotation nor a verdict. TruthLens withholds it if citation metadata cannot be mapped to approved sources. A successful passage comparison takes precedence. Relative dates use Pakistan time. Check the clickable original sources. Unavailable pages, missing coverage and stale stories can leave insufficient evidence.

Extraction and comparison use structured outputs without tools. Comparison receives the redacted claim and bounded redacted publisher passages. Quotes must occur in the source text. Multiple publishers may share reporting. No automatic retries, alternate search or provider fallback. This launcher never uses GDELT, Brave or Gemini. Local and demo checks remain offline.

[OpenAI pricing](https://developers.openai.com/api/docs/pricing) lists $10 per 1,000 web search calls plus applicable token charges. Usage limits count calls, not dollars. Cancellations and unsuccessful attempts can still consume quota. No Google billing setup is needed.

For a separately authorized Worker deployment, select `SEARCH_PROVIDER=openai`, `ANALYSIS_PROVIDER=openai`, `OPENAI_MODEL=gpt-5.4-mini` and a private `OPENAI_API_KEY` binding. The normal Worker still requires positive search and AI budgets, D1, rate limiting, approval of billable use and both expo flags off for the UI. The launcher's uncapped option is local only. The checked-in defaults remain offline.

### Troubleshooting

| Symptom | What to do |
| --- | --- |
| PowerShell blocks npm.ps1 | Use npm.cmd and npx.cmd as shown above. |
| Port 4173 already in use | Open the running preview or stop your earlier preview before restarting. |
| Paid button disabled | Check the preview type and /api/status. The default expo build keeps both paid actions off. |
| Article cannot be read | Check the original publication directly. |
| No reliable finding | Follow the available citations. Confirm the event date and jurisdiction and look for a later correction. |
| Inconclusive image check | Inspect the original file and ask the publisher for provenance. |
| Old build while offline | Reconnect, reload twice and verify the same URL and browser profile. |
| Personal history unavailable | Use a non-private browser profile, enable personal mode, rebuild and save explicitly. |
