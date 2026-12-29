import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Sun, Moon, RotateCcw, Trash2, ShieldCheck, Search, Globe2, ScanLine, Zap, Fingerprint } from "lucide-react";
import { type Report, type T } from "./core";
import { Editor, type Caps } from "./editor";
import { Reader, modeName, stamp } from "./reader";
import { history } from "./history";

import "./style.css";
const expo = import.meta.env.VITE_EXPO !== "off";
const disabled = { openaiSearch: false };
function App() {
  const [ur, setUr] = useState(false),
    [light, theme] = useState(false),
    [view, go] = useState(0),
    [report, display] = useState<Report>(),
    [saved, rows] = useState<Report[]>(),
    [offline, setOffline] = useState(!navigator.onLine),
    [caps, status] = useState<Caps>(disabled),
    [version, bump] = useState(0),
    [failed, problem] = useState(false);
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
    rows(undefined);
    problem(false);
    if (i === 1 && !expo)
      history("list")
        .then(rows)
        .catch(() => problem(true));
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
  const title = t("Verify before you believe", "???? ?? ???? ????? ????");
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
              t("Verify", "????"),
              t("Saved checks", "????? ????"),
              t("How it works", "????? ???"),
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
              aria-label={t("Switch to Urdu", "??????? ??? ??????")}
            >
              EN / ????
            </button>
            <button
              aria-label={t("Toggle theme", "??? ?????")}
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
            "Offline � No uploads or searches",
            "?? ???? � ???? ??? ?? ??? ??? ???",
          )}
        </div>
      )}
      {view === 0 && (
        <Editor
          key={version}
          t={t}
          caps={caps}
          offline={offline}
          show={(r) => open(3, r)}
        />
      )}
      {view === 1 && (
        <main className="narrow">
          <h1>{t("Saved checks", "????? ????")}</h1>
          <div className="panel stack">
            {expo
              ? t(
                  "Saving is off in expo mode to protect visitors' privacy.",
                  "?????? ?? ??????? ?? ??? ????? ??? ?????? ????? ???? ?????",
                )
              : failed
                ? t("Device storage is unavailable.", "????? ?????? ?????")
                : !saved?.length
                  ? t(
                      "No checks saved on this device.",
                      "?? ??? ?? ???? ???? ????? ?????",
                    )
                  : saved.map((r) => (
                      <div className="flex gap-2" key={r.time}>
                        <button
                          className="grow flex-col items-start! py-3"
                          onClick={() => open(3, r)}
                        >
                          <small>
                            {modeName(r, t)} � {stamp(r.time, t)}
                          </small>
                          <span dir="auto">{r.claim}</span>
                        </button>
                        <button
                          aria-label={t("Delete", "??? ????")}
                          onClick={() =>
                            history("delete", r)
                              .then(rows)
                              .catch(() => problem(true))
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ))}
            <button onClick={reset}>{t("New check", "??? ????")}</button>
          </div>
        </main>
      )}
      {view === 2 && (
        <main className="narrow">
          <h1>{t("How it works", "????? ???")}</h1>
          <section className="panel guide stack">
            <h2>{t("Check a claim", "??? ?? ????")}</h2>
            <p>
              {t(
                "Enter a single factual question. Review the redacted text and confirm to use paid OpenAI web search. A cited summary can help you read the sources. A finding requires publisher passages.",
                "???? ????? ??? ???? ?? ????? ???? ?? ???? ??? ??? ????? ????? ???? ??? ???? ?? ??? ???? ???",
              )}
            </p>
            <h2>{t("Check an image", "????? ?? ????")}</h2>
            <p>
              {t(
                "Selecting a file creates a local preview. Only the paid send button shares that preview with OpenAI. Editing and compression can look like AI generation. Check the original file and publisher before drawing conclusions.",
                "???? ????? ?? ??? ???? ?????? ???? ??? ????? ?? ??? ?? ????? ????? ???? ??? ??? ???? ??? ???? ??? ?????",
              )}
            </p>
            <p>
              {t(
                "Live checks are never saved in your history.",
                "?? ???? ???? ????? ???? ?????",
              )}
            </p>
            <button className="primary" onClick={reset}>
              {t("New check", "??? ????")}
            </button>
          </section>
        </main>
      )}
      {report && <Reader r={report} t={t} reset={reset} />}
      <footer>
        <div className="wide">
          {import.meta.env.VITE_FOOTER !== "off" && (
            <span>Hadaf College Timergara � CS Expo � 2 Jan 2027</span>
          )}
          <button
            onClick={() => {
              reset();
              setUr(false);
              theme(false);
            }}
          >
            <RotateCcw />
            {t("Reset for next visitor", "???? ????? ?? ??? ??? ????")}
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

