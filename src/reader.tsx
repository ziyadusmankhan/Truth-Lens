import { ArrowUpRight } from "lucide-react";
import { type Report, type T, demoLabel, findings } from "./core";
export function stamp(date: string | null, t: T) {
  if (!date) return t("Unknown", "نامعلوم");
  const timed = date.includes("T");
  return (
    new Intl.DateTimeFormat(t("en-GB", "ur-PK"), {
      timeZone: "Asia/Karachi",
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(timed ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
    }).format(new Date(date)) + (timed ? " PKT" : "")
  );
}
export function modeName(r: Report, t: T) {
  if (r.mode === "link") return t("Link summary", "لنک کا خلاصہ");
  if (r.mode === "answer") return t("General knowledge", "عمومی معلومات");
  return r.demo
    ? demoLabel
    : r.mode === "web"
      ? t("Web check", "ویب تلاش")
      : r.mode === "local"
        ? t("Reference collection", "حوالہ جات کا مجموعہ")
        : t("Quick scan", "فوری جائزہ");
}

export function Reader({
  r,
  t,
  reset,
}: {
  r: Report;
  t: T;
  reset: () => void;
}) {
  const summary = r.mode === "web" && !r.ai ? r.searchAnswer : undefined;
  const refs = summary?.refs ?? r.refs;
  const label =
    r.mode === "link"
      ? t("What this page contains", "اس صفحے پر کیا ہے")
      : r.mode === "answer"
        ? t("AI answer", "اے آئی کا جواب")
        : summary
          ? t("Search answer", "تلاش کا جواب")
          : r.finding
            ? t(
                r.finding,
                [
                  "درست",
                  "متضاد",
                  "گمراہ کن",
                  "مختلف شواہد",
                  "ناکافی شواہد",
                  "غیر واضح",
                ][findings.indexOf(r.finding)],
              )
            : modeName(r, t);
  return (
    <main className="narrow report">
      <div className="meta">
        <span>{modeName(r, t)}</span> · {stamp(r.time, t)}
      </div>
      <section className="panel stack response">
        <h1>{label}</h1>
        <p dir="auto" className="lead">
          {summary?.text ?? t(...r.why)}{" "}
          {refs.map((id) => {
            const source = r.sources[id - 1];
            return source?.url?.startsWith("https://") ? (
              <a
                key={id}
                title={source.title}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                [{id}] <bdi>{source.publisher}</bdi>
                <ArrowUpRight size={14} />
              </a>
            ) : null;
          })}
        </p>
        {summary && (
          <small>
            {t(
              "AI search summary. Check the cited publications before sharing.",
              "اے آئی کا خلاصہ۔ شیئر کرنے سے پہلے اصل ذرائع دیکھیں۔",
            )}
          </small>
        )}
        {r.mode === "link" && r.sources[0]?.quote && (
          <blockquote dir="auto">“{r.sources[0].quote}”</blockquote>
        )}
        {r.ai && <small dir="auto">{t(...r.limits)}</small>}
        {r.flags?.map((flag) => (
          <p key={flag.label[0]}>
            {t(...flag.label)} · {t(...flag.detail)}
          </p>
        ))}
        {r.error && <small role="status">{r.error}</small>}
        {r.mode !== "link" && <blockquote dir="auto">{r.claim}</blockquote>}
      </section>
      <button className="primary" onClick={reset}>
        {t("New check", "نئی جانچ")}
      </button>
    </main>
  );
}
