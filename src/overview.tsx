import { Fragment, useLayoutEffect, useRef, useState } from "react";
import type { T } from "./core";
import type { Overview, SuggestionNode } from "./grounding";

// Only the Worker's validated, declarative tree is accepted. The shadow
// boundary scopes Google's original style sheet without framing its results.
function create(node: SuggestionNode, svg = false): Node {
  if (typeof node === "string") return document.createTextNode(node);
  const vector = svg || node.tag === "svg";
  const el = vector
    ? document.createElementNS("http://www.w3.org/2000/svg", node.tag)
    : document.createElement(node.tag);
  for (const [k, v] of Object.entries(node.attrs)) el.setAttribute(k, v);
  if (node.tag === "a") el.setAttribute("rel", "noopener noreferrer");
  for (const child of node.children) el.appendChild(create(child, vector));
  return el;
}
export function GoogleOverview({
  data,
  t,
  reset,
  unavailable,
}: {
  data: Overview;
  t: T;
  reset: () => void;
  unavailable: () => void;
}) {
  const [ready, setReady] = useState(false);
  const widget = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const host = widget.current!;
    try {
      const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
      root.replaceChildren(...data.suggestions.map((n) => create(n)));
      // Suppress the answer if styles are blocked or a suggestion is hidden.
      const sheets = Array.from(root.querySelectorAll("style"));
      const chips = Array.from(root.querySelectorAll("a"));
      if (
        !sheets.length ||
        sheets.some((s) => !s.sheet?.cssRules.length) ||
        !chips.length ||
        chips.some(
          (a) =>
            !a.checkVisibility({
              opacityProperty: true,
              visibilityProperty: true,
            }) || !a.getClientRects().length,
        )
      ) {
        root.replaceChildren();
        unavailable();
        return;
      }
      setReady(true);
      title.current?.focus();
      return () => root.replaceChildren();
    } catch {
      host.shadowRoot?.replaceChildren();
      unavailable();
    }
  }, [data, unavailable]);
  return (
    <main className="narrow googleOverview">
      <h1 ref={title} tabIndex={-1}>
        {t(
          "Gemini overview with Google Search",
          "گوگل سرچ کے ساتھ جیمنائی کا خلاصہ",
        )}
      </h1>
      <p className="mb-4">
        {t(
          "AI-generated summary. TruthLens has not checked the original publications. The numbered links show Gemini’s sources. No verified quotations or verdict.",
          "یہ اے آئی کا خلاصہ ہے۔ ٹروتھ لینز نے اصل اشاعتیں نہیں جانچیں۔ نمبر جیمنائی کے ذرائع دکھاتے ہیں۔ کوئی مصدقہ اقتباس یا فیصلہ نہیں دیا گیا۔",
        )}
      </p>
      <section className="panel">
        {ready && (
          <div dir="auto" className="googleText">
            {data.citations.map(({ end, ids }, i) => (
              <Fragment key={end}>
                {data.text.slice(data.citations[i - 1]?.end ?? 0, end)}
                {ids.map((id) => (
                  <a
                    className="accent"
                    href={data.links[id].uri}
                    key={id}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={data.links[id].title}
                  >
                    <sup>[{id + 1}]</sup>
                  </a>
                ))}
              </Fragment>
            ))}
            {data.text.slice(data.citations.at(-1)!.end)}
          </div>
        )}
        <div ref={widget} className="googleSuggestions" dir="ltr" />
        {ready && (
          <ol className="mt-3">
            {data.links.map((link, id) => (
              <li key={id}>
                <a
                  href={link.uri}
                  className="accent inline-flex items-center min-h-11"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  [{id + 1}] <bdi>{link.title}</bdi>
                </a>
              </li>
            ))}
          </ol>
        )}
      </section>
      <button className="mt-4" onClick={reset}>
        {t("New check", "نئی جانچ")}
      </button>
    </main>
  );
}
