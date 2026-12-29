// A transient, Google-attributed answer. Deliberately incompatible with Report and Source.
export type Overview = {
  text: string;
  links: { uri: string; title: string }[];
  citations: { end: number; ids: number[] }[];
  suggestions: SuggestionNode[];
};
export type SuggestionNode =
  | string
  | {
      tag: string;
      attrs: Record<string, string>;
      children: SuggestionNode[];
    };
export const groundConsent = "gemini-google-search-2.5-flash-lite" as const;

// Only the provider's opaque HTTPS relay and its direct Search pages are
// accepted in the widget. Never follow a link from the Worker.
export function googleLink(value: string, chip = false) {
  if (
    typeof value !== "string" ||
    value.length > 8192 ||
    !/^https:\/\/(?:vertexaisearch\.cloud\.google\.com|www\.google\.com)\//.test(
      value,
    ) ||
    /[\s\\<>"]/.test(value)
  )
    return false;
  const url = new URL(value);
  if (
    value !== url.href ||
    value.includes("#") ||
    url.username ||
    url.password ||
    url.port ||
    url.hash
  )
    return false;
  if (url.hostname === "vertexaisearch.cloud.google.com")
    return (
      /^\/grounding-api-redirect\/[a-zA-Z0-9_~+=-]+$/.test(url.pathname) &&
      !url.search
    );
  return (
    chip &&
    url.hostname === "www.google.com" &&
    url.pathname === "/search" &&
    !!url.searchParams.get("q")
  );
}

function reject(): never {
  throw Error("attribution");
}
function css(value: string) {
  // No resource loading, escapes, host selectors, remote imports or popovers.
  if (value.includes("\\") || value.includes("\0")) reject();
  const clean = value.replace(/\/\*[\s\S]*?\*\//g, "");
  if (
    /[<>]|@(?!media\b)|:host|::slotted|::part|\/\*|expression|javascript:|\b(?:fixed|sticky|behavior)\b/i.test(
      clean,
    )
  )
    reject();
  for (const fn of clean.matchAll(/(?<![\w-])([\w-]+)\(/g)) {
    if (
      !/^(?:media|rgb|rgba|hsl|hsla|calc|min|max|clamp|var|translate[XY]?|scale|rotate|linear-gradient|cubic-bezier|not|is|where|nth-child)$/i.test(
        fn[1],
      )
    )
      reject();
  }
  if (/(?:url|image-set|src)\s*\(/i.test(clean)) reject();
}

// Enforce the same DOM allowlist in the Worker and before rendering.
// A malformed result must never leave a partial answer on screen.
export function validateOverview(data: Overview): Overview {
  const { text, links, citations, suggestions } = data;
  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > 10000 ||
    !Array.isArray(links) ||
    !links.length ||
    links.length > 32
  )
    reject();
  for (const link of links)
    if (
      !googleLink(link.uri) ||
      typeof link.title !== "string" ||
      !link.title.trim() ||
      link.title.length > 300 ||
      /[\p{Cc}\p{Cf}]/u.test(link.title)
    )
      reject();
  if (!Array.isArray(citations) || !citations.length || citations.length > 100)
    reject();
  let prev = 0;
  for (const { end, ids } of citations) {
    if (
      !Number.isInteger(end) ||
      end <= prev ||
      end > text.length ||
      !Array.isArray(ids) ||
      !ids.length ||
      ids.length > 32 ||
      ids.some((id) => !Number.isInteger(id) || id < 0 || id >= links.length)
    )
      reject();
    prev = end;
  }
  let count = 0,
    anchors = 0,
    style = false;
  function visit(
    nodes: SuggestionNode[],
    depth: number,
    svg: boolean,
    inAnchor: boolean,
  ) {
    if (!Array.isArray(nodes) || depth > 15) reject();
    for (const node of nodes) {
      if (++count > 512) reject();
      if (typeof node === "string") continue;
      const { tag, attrs, children } = node;
      if (
        typeof tag !== "string" ||
        !attrs ||
        typeof attrs !== "object" ||
        Array.isArray(attrs)
      )
        reject();
      if (!/^(?:style|div|span|a|svg|path|g|circle|rect|title)$/.test(tag))
        reject();

      if (svg && !/^(?:path|g|circle|rect|title)$/.test(tag)) reject();
      if (!svg && /^(?:path|g|circle|rect|title)$/.test(tag)) reject();
      if (tag === "a" && inAnchor) reject();

      for (const [key, value] of Object.entries(attrs)) {
        if (typeof value !== "string") reject();
        if (key === "style") css(value);
        else if (tag === "a" && key === "href") {
          if (!googleLink(value, true)) reject();
        } else if (tag === "a" && key === "target") {
          if (!/^_(blank|self)$/.test(value)) reject();
        } else if (tag === "a" && key === "rel") {
          if (!/^(?:noopener|noreferrer|nofollow|\s)+$/.test(value)) reject();
        } else if (svg || tag === "svg") {
          if (
            !/^(?:viewBox|xmlns|width|height|fill|fill-rule|clip-rule|d|class|cx|cy|x|y|r|rx|ry|transform|aria-hidden|role|focusable|preserveAspectRatio)$/.test(
              key,
            )
          )
            reject();
          if (
            key === "fill" &&
            !/^(?:#[\da-f]{3,8}|none|currentColor|[a-z]+)$/i.test(value)
          )
            reject();
        } else if (
          !/^(?:class|dir|aria-label|aria-hidden|role|title|type|lang)$/.test(
            key,
          )
        )
          reject();
      }
      if (tag === "a") {
        if (!attrs.href || ++anchors > 10) reject();
      }
      if (tag === "style") {
        if (
          !Array.isArray(children) ||
          children.length !== 1 ||
          typeof children[0] !== "string" ||
          !children[0].trim()
        )
          reject();
        css(children[0]);
        style = true;
      } else
        visit(
          children,
          depth + 1,
          svg || tag === "svg",
          inAnchor || tag === "a",
        );
    }
  }
  visit(suggestions, 0, false, false);
  if (!anchors || !style) reject();
  return data;
}
