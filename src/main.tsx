import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Sun, Moon, RotateCcw, ShieldCheck, Search, Globe2, ScanLine, Zap, Fingerprint } from "lucide-react";
import { type Report, type T } from "./core";
import { Editor, type Caps } from "./editor";
import { Reader } from "./reader";

import "./style.css";
const expo = import.meta.env.VITE_EXPO !== "off";
const disabled = { openaiSearch: false };
function App() {
  const [ur, setUr] = useState(false),
    [light, theme] = useState(false),
    [view, go] = useState(0),
    [report, display] = useState<Report>(),
    [offline, setOffline] = useState(!navigator.onLine),
    [caps, status] = useState<Caps>(disabled),
    [version, bump] = useState(0);
  const t: T = (a, b) => (ur ? b : a);
  useEffect(() => {
    document.documentElement.dir = ur ? "rtl" : "ltr";
    document.documentElement.lang = ur ? "ur" : "en";
    document.documentElement.classList.toggle("light", light);
  }, [ur, light]);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    const control = new AbortController();
    if (offline) status(disabled);
    else
      fetch("/api/status", { cache: "no-store", signal: control.signal })
        .then((r) => r.json())
        .then((s) =>
          status({
            openaiSearch:
              !expo &&
              s.web === true &&
              s.openaiSearch === true &&
              s.aiProvider === "openai" &&
              s.ai === true,
          }),
        )
        .catch(() => {
          if (!control.signal.aborted) status(disabled);
        });
    return () => control.abort();
  }, [offline, version]);
  function open(i: number, r?: Report) {
    display(r);
    go(i);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      const title = document.querySelector("main h1") as HTMLElement | null;
      if (title) {
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
    });
  }
  function reset() {
    bump((v) => v + 1);
    open(0);
  }
  const title = t("Verify before you believe", "یقین سے پہلے تصدیق کریں");
  return (
    <>
      <div className="ambient-rails" aria-hidden="true">
        <div className="ambient-rail ambient-left"><ShieldCheck /><Search /><Zap /></div>
        <div className="ambient-rail ambient-right"><Globe2 /><ScanLine /><Fingerprint /></div>
      </div>
      <header>
        <div className="wide top">
          <div className="brand" dir="ltr">
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="8.5" />
              <path d="M18.5 18.5 24 24" />
              <path d="M7.5 10h9M7.5 14H14" stroke="var(--ink)" />
            </svg>
            <span>
              <strong>TruthLens</strong> AI
              <small className="desk">
                {import.meta.env.VITE_TEACHER_BUILD || title}
              </small>
            </span>
          </div>
          <nav>
            {[
              t("Verify", "جانچ"),
              t("How it works", "طریقہ کار"),
            ].map((label, i) => (
              <button
                aria-current={i === view ? "page" : undefined}
                onClick={() => {
                  if (i !== view) open(i);
                }}
                key={i}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              dir="ltr"
              onClick={() => setUr(!ur)}
              aria-label={t("Switch to Urdu", "انگریزی میں دیکھیں")}
            >
              EN / اردو
            </button>
            <button
              aria-label={t("Toggle theme", "رنگ بدلیں")}
              onClick={() => theme(!light)}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </div>
      </header>
      {offline && (
        <div className="narrow offline" role="status">
          {t(
            "Offline · No uploads or searches",
            "آف لائن · تلاش اور اپ لوڈ بند ہیں",
          )}
        </div>
      )}
      {view === 0 && (
        <Editor
          key={version}
          t={t}
          caps={caps}
          offline={offline}
          show={(r) => open(2, r)}
        />
      )}
      {view === 1 && (
        <main className="narrow">
          <h1>{t("How it works", "طریقہ کار")}</h1>
          <section className="panel guide stack">
            <h2>{t("Check a claim", "خبر کی جانچ")}</h2>
            <p>
              {t(
                "Ask a question or paste up to 2,000 characters. Review the redacted text before sending. General questions use one paid AI answer without web search unless you request sources. News, health topics and paragraphs use paid web search. TruthLens can compare publisher passages for a separate fee.",
                "سوال یا ۲۰۰۰ حروف تک کا متن لکھیں۔ بھیجنے سے پہلے جائزہ لیں۔ عام سوال کا جواب ویب تلاش کے بغیر ملتا ہے، جب تک آپ ذرائع نہ مانگیں۔ خبروں، صحت اور پیراگراف کے لیے ویب تلاش ہوتی ہے۔ جواب، تلاش اور موازنے کی فیس لگتی ہے۔",
              )}
            </p>
            <h2>{t("Understand a link", "لنک کا خلاصہ")}</h2>
            <p>{t(
              "Paste one public HTTPS link in Text, with or without a question. Review the address before confirming the paid summary. If the page is private, blocked or behind a paywall, paste a public excerpt instead. A summary cannot tell you whether a link is safe.",
              "متن میں ایک عوامی لنک اور اپنا سوال لکھیں۔ خلاصے کی فیس منظور کرنے سے پہلے لنک دیکھیں۔ صفحہ دستیاب نہ ہو تو اس کا عوامی متن دیں۔ خلاصہ لنک کی حفاظت کی ضمانت نہیں ہے۔",
            )}</p>
            <h2>{t("Check an image", "تصویر کی جانچ")}</h2>
            <p>
              {t(
                "Selecting a file creates a local preview. Only the paid send button shares that preview with OpenAI. Editing and compression can look like AI generation. Check the original file and publisher before drawing conclusions.",
                "پہلے تصویر کا پیش منظر دکھایا جاتا ہے۔ اجازت کے بعد ہی تصویر بھیجی جاتی ہے۔ اصل فائل اور ناشر چیک کریں۔",
              )}
            </p>
            <p>
              {t(
                "Checks are not saved on this device.",
                "آن لائن جانچ محفوظ نہیں ہوتی۔",
              )}
            </p>
            <button className="primary" onClick={reset}>
              {t("New check", "نئی جانچ")}
            </button>
          </section>
        </main>
      )}
      {report && <Reader r={report} t={t} reset={reset} />}
      <footer>
        <div className="wide">
          {import.meta.env.VITE_FOOTER !== "off" && (
            <span>Hadaf College Timergara · CS Expo · 2 Jan 2027</span>
          )}
          <button
            onClick={() => {
              reset();
              setUr(false);
              theme(false);
            }}
          >
            <RotateCcw />
            {t("Reset for next visitor", "اگلے مہمان کے لیے صاف کریں")}
          </button>
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  !import.meta.env.VITE_TEACHER_BUILD &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker
    .register("/sw.js")
    .catch(() => console.warn("Offline cache unavailable"));
