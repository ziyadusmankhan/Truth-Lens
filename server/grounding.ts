import { z } from "zod";
import {
  validateOverview,
  type Overview,
  type SuggestionNode,
} from "../src/grounding.ts";

// Strict, non-executing subset of the Google Search Suggestions template.
// Reject the whole result on any unsupported syntax. No raw HTML reaches the page.
function reject(): never {
  throw Error("attribution");
}
function entities(value: string) {
  const names: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: "\u00a0",
  };
  return value.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (_, key: string) => {
    if (key.startsWith("#"))
      return String.fromCodePoint(Number(key.slice(1).replace(/^x/i, "0x")));
    return Object.hasOwn(names, key) ? names[key] : reject();
  });
}
function suggestions(markup: string, queries: string[]): SuggestionNode[] {
  const root: SuggestionNode[] = [];
  type Tag = Exclude<SuggestionNode, string>;
  const stack: Tag[] = [];
  const labels: string[] = [];
  let pos = 0,
    style = false,
    count = 0;
  const tagPattern = /<(\/?)([a-z]+)\b/iy;
  const attrPattern = /\s+([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  const closePattern = /\s*(\/?)>/y;
  while (pos < markup.length) {
    if (++count > 512 || stack.length > 15) reject();
    const parent = stack.at(-1);
    const children = parent?.children ?? root;
    if (markup[pos] !== "<") {
      const next = markup.indexOf("<", pos);
      const raw = markup.slice(pos, next === -1 ? markup.length : next);
      if (parent?.tag === "style") {
        style ||= !!raw.trim();
        children.push(raw);
      } else {
        const text = entities(raw);
        if (!parent && text.trim()) reject();
        children.push(text);
        if (stack.some((n) => n.tag === "a")) labels[labels.length - 1] += text;
      }
      pos += raw.length;
      continue;
    }
    tagPattern.lastIndex = pos;
    const match = tagPattern.exec(markup) ?? reject();
    const tag = match[2];
    pos = tagPattern.lastIndex;
    if (match[1]) {
      if (stack.pop()?.tag !== tag || markup[pos++] !== ">") reject();
      continue;
    }
    if (parent?.tag === "style") reject();
    const svg = stack.some((n) => n.tag === "svg");
    const attrs: Record<string, string> = {};
    for (;;) {
      attrPattern.lastIndex = pos;
      const attr = attrPattern.exec(markup);
      if (!attr) break;
      const key = attr[1],
        value = entities(attr[2] ?? attr[3]);
      if (Object.hasOwn(attrs, key)) reject();
      attrs[key] = value;
      pos = attrPattern.lastIndex;
    }
    if (tag === "a") {
      if (!attrs.href) reject();
      labels.push("");
    }
    closePattern.lastIndex = pos;
    const close = closePattern.exec(markup) ?? reject();
    pos = closePattern.lastIndex;
    const node: Tag = { tag, attrs, children: [] };
    children.push(node);
    if (!close[1]) stack.push(node);
    else if (!svg) reject();
  }
  if (
    stack.length ||
    !style ||
    labels.length !== queries.length ||
    queries.some((q, i) => !q.trim() || q.trim() !== labels[i].trim())
  )
    reject();
  return root;
}

const response = z.object({
  promptFeedback: z.object({ blockReason: z.never().optional() }).optional(),
  candidates: z.tuple([
    z.object({
      finishReason: z.literal("STOP"),
      content: z.object({
        parts: z.tuple([
          z.object({
            text: z.string().min(1).max(10000),
            thought: z.literal(false).optional(),
          }),
        ]),
      }),
      groundingMetadata: z.object({
        webSearchQueries: z.array(z.string().min(1).max(512)).min(1).max(10),
        searchEntryPoint: z.object({
          renderedContent: z.string().min(1).max(64000),
        }),
        groundingChunks: z
          .array(
            z.object({
              web: z.object({
                uri: z.string().max(8192),
                title: z.string().min(1).max(300),
              }),
            }),
          )
          .min(1)
          .max(32),
        groundingSupports: z
          .array(
            z.object({
              segment: z.object({
                partIndex: z.literal(0).optional(),
                startIndex: z.number().int().nonnegative().default(0),
                endIndex: z.number().int().positive(),
                text: z.string().min(1),
              }),
              groundingChunkIndices: z
                .array(z.number().int().nonnegative())
                .min(1)
                .max(32),
            }),
          )
          .min(1)
          .max(100),
      }),
    }),
  ]),
});

export function parseOverview(raw: unknown): Overview {
  const result = response.safeParse(raw);
  if (!result.success) reject();
  const { content, groundingMetadata: meta } = result.data.candidates[0];
  const text = content.parts[0].text;
  if (!text.trim()) reject();
  const links = meta.groundingChunks.map(({ web }) => web);
  // API offsets count UTF-8 bytes. Only render references with exact, complete
  // segment boundaries. This matches model text, never a publisher quotation.
  const bytes = new TextEncoder().encode(text);
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const markers = new Map<number, Set<number>>();
  for (const {
    segment,
    groundingChunkIndices: ids,
  } of meta.groundingSupports) {
    const { startIndex: start, endIndex: end } = segment;
    if (
      !segment.text.trim() ||
      start >= end ||
      end > bytes.length ||
      ids.some((id) => id >= links.length)
    )
      reject();
    let offset;
    try {
      if (decoder.decode(bytes.subarray(start, end)) !== segment.text) reject();
      offset = decoder.decode(bytes.subarray(0, end)).length;
    } catch {
      reject();
    }
    const indexes = markers.get(offset) ?? new Set<number>();
    for (const id of ids) indexes.add(id);
    markers.set(offset, indexes);
  }
  return validateOverview({
    text,
    links,
    citations: Array.from(markers, ([end, ids]) => ({
      end,
      ids: [...ids],
    })).sort((a, b) => a.end - b.end),
    suggestions: suggestions(
      meta.searchEntryPoint.renderedContent,
      meta.webSearchQueries,
    ),
  });
}
