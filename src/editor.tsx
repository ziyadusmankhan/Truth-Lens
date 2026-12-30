import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Link2,
  Globe2,
  Image as ImageIcon,
  TextAlignStart,
  ShieldCheck,
} from "lucide-react";
import { openaiConsent, redact, type Report, type T } from "./core";
import { ImageVerification } from "./screenshot";
import {
  answerConsent,
  linkConsent,
  pastedPage,
  textLimit,
  textProblem,
  textRoute,
} from "./textCheck";

export type Caps = { openaiSearch: boolean };

export function Editor({
  t,
  caps,
  show,
  offline,
}: {
  t: T;
  caps: Caps;
  show: (r: Report) => void;
  offline: boolean;
}) {
  const [image, setImage] = useState(false),
    [text, setText] = useState(""),
    [withSources, setWithSources] = useState(false),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [error, fail] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const available = caps.openaiSearch && !offline;
  const tooLong = text.length > textLimit;
  const page = tooLong ? undefined : pastedPage(text);
  const link = page?.url ? page : undefined;
  const claim = tooLong ? "" : link ? link.question : redact(text);
  const general = !page && !!claim && textRoute(claim) === "answer";
  const direct = general && !withSources;
  const messages: Record<string, string> = {
    multiple: t("Paste one link at a time.", "ایک وقت میں ایک لنک درج کریں۔"),
    url: t(
      "Use a public HTTPS link without sign-in details or private parameters. You can also paste the page text.",
      "عوامی ایچ ٹی ٹی پی ایس لنک دیں یا صفحے کا متن چسپاں کریں۔",
    ),
    article: t(
      "TruthLens couldn’t read that exact page. It may require a login, block access or redirect. Paste the page text instead.",
      "یہ صفحہ نہیں پڑھا جا سکا۔ اس کا متن یہاں چسپاں کریں۔",
    ),
    openaiFormat: t(
      "TruthLens couldn't read OpenAI’s response.",
      "اوپن اے آئی کا جواب پڑھا نہیں جا سکا۔",
    ),
    openaiSearchMissing: t(
      "OpenAI returned no web search record. No comparison was sent.",
      "جواب میں ویب تلاش کا ریکارڈ موجود نہیں تھا۔ موازنہ نہیں بھیجا گیا۔",
    ),
    openaiSearchIncomplete: t(
      "OpenAI returned an unfinished web search. Partial results were discarded.",
      "ویب تلاش نامکمل تھی۔ جزوی نتائج استعمال نہیں کیے گئے۔",
    ),
    openaiSearchFailed: t(
      "OpenAI marked the web search as failed. No comparison was sent.",
      "ویب تلاش مکمل نہیں ہوئی۔ موازنہ نہیں بھیجا گیا۔",
    ),
    openaiTruncated: t(
      "OpenAI reached the response length limit. Try a shorter, more specific claim.",
      "جواب کی حد پوری ہو گئی۔ مختصر اور واضح دعویٰ آزمائیں۔",
    ),
    openaiIncomplete: t(
      "OpenAI didn’t finish the response. Partial results were discarded.",
      "جواب مکمل نہیں ہوا۔ نامکمل نتائج استعمال نہیں کیے گئے۔",
    ),
    openaiRefusal: t(
      "OpenAI declined this request.",
      "اوپن اے آئی نے درخواست مسترد کر دی۔",
    ),
    openaiAccess: t(
      "OpenAI denied access. Check the server key and project permissions.",
      "اوپن اے آئی کی اجازت اور سرور کی کلید چیک کریں۔",
    ),
    openaiLimit: t(
      "OpenAI rate or credit limit reached. Check usage before retrying.",
      "اوپن اے آئی کی حد پوری ہو گئی۔ کریڈٹ چیک کریں۔",
    ),
    openaiModel: t(
      "OpenAI model unavailable for this project.",
      "اس پروجیکٹ کے لیے ماڈل دستیاب نہیں۔",
    ),
    openaiTimeout: t(
      "OpenAI timed out. A submitted request can still cost credits.",
      "اوپن اے آئی کا وقت ختم ہو گیا۔ کریڈٹ خرچ ہو سکتا ہے۔",
    ),
    openaiConnection: t(
      "Could not connect to OpenAI.",
      "اوپن اے آئی سے رابطہ نہیں ہو سکا۔",
    ),
    openaiRequest: t(
      "OpenAI rejected the request. Check model and tool compatibility.",
      "اوپن اے آئی نے درخواست مسترد کر دی۔",
    ),

    disabled: t(
      "OpenAI is unavailable in this session.",
      "اس سیشن میں اوپن اے آئی دستیاب نہیں۔",
    ),
    rate: t(
      "Please wait before trying again.",
      "دوبارہ کوشش سے پہلے انتظار کریں۔",
    ),
    quota: t("The daily allowance is exhausted.", "آج کی حد ختم ہو گئی ہے۔"),
    budget: t(
      "The server could not verify the budget.",
      "بجٹ کی تصدیق نہیں ہو سکی۔",
    ),
    input: t(
      "Check the text and remove personal details.",
      "متن چیک کریں اور ذاتی تفصیلات ہٹائیں۔",
    ),
  };
  function message(code: string) {
    return Object.hasOwn(messages, code)
      ? messages[code]
      : t(
          "Couldn’t complete the check. Review your connection.",
          "جانچ مکمل نہیں ہوئی۔ کنکشن چیک کریں۔",
        );
  }
  function cancel() {
    request.current?.abort();
    request.current = null;
    setBusy(false);
  }
  function start() {
    if (page?.error) {
      fail(message(page.error));
      return;
    }
    const problem = link ? undefined : textProblem(claim);
    if (problem === "input") {
      fail(
        t(
          "Enter a topic, question or paragraph.",
          "موضوع، سوال یا پیراگراف لکھیں۔",
        ),
      );
      return;
    }
    if (problem === "context") {
      fail(t("Add the exact date and place.", "تاریخ اور جگہ درج کریں۔"));
      return;
    }
    fail("");
    setReview(true);
    window.scrollTo(0, 0);
  }
  async function send() {
    if (!available || !review || request.current) return;
    const control = new AbortController();
    request.current = control;
    setBusy(true);
    fail("");
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(link
            ? { linkConsent, url: link.url, question: link.question }
            : {
                claim,
                ...(direct
                  ? { answerConsent }
                  : { searchConsent: openaiConsent }),
              }),
          ai: true,
          aiProvider: "openai",
        }),
        signal: control.signal,
      });
      const lines = (await res.text()).trim().split("\n");
      if (control.signal.aborted) return;
      const result = JSON.parse(lines.at(-1)!);
      if (
        !res.ok ||
        result.error ||
        result.report?.mode !== (link ? "link" : direct ? "answer" : "web")
      )
        throw Error(result.error || "invalid");
      show(result.report);
    } catch (err) {
      if (!control.signal.aborted)
        fail(message(err instanceof Error ? err.message : ""));
    } finally {
      if (request.current === control) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <main className="narrow verify">
      <div className="intro">
        <h1>
          {review
            ? t("Review your check", "جائزہ لیں")
            : t("What would you like to check?", "آپ کیا جانچنا چاہتے ہیں؟")}
        </h1>
        <svg
          className="signal-art"
          aria-hidden="true"
          viewBox="0 0 136 64"
          fill="none"
          stroke="currentColor"
        >
          <circle cx="94" cy="32" r="30" opacity=".18" />
          <circle cx="94" cy="32" r="21" opacity=".4" />
          <circle cx="94" cy="32" r="12" opacity=".7" />
          <path
            d="M0 32H47L54 24L61 42L69 11L77 48L84 32H94"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="94" cy="32" r="3" fill="currentColor" />
          <g className="orbit">
            <circle cx="124" cy="32" r="3" fill="currentColor" />
          </g>
        </svg>
      </div>
      <section className="panel editor">
        {!review && (
          <div className="tabs">
            {[t("Text", "متن"), t("Image verification", "تصویر کی جانچ")].map(
              (label, i) => (
                <button
                  key={i}
                  aria-pressed={image === !!i}
                  onClick={() => {
                    setImage(!!i);
                    fail("");
                  }}
                >
                  {i ? <ImageIcon /> : <TextAlignStart />}
                  {label}
                </button>
              ),
            )}
          </div>
        )}
        {image ? (
          <ImageVerification t={t} available={available} message={message} />
        ) : (
          <div className="stack flow" key={String(review)}>
            {review ? (
              <>
                <small>
                  {link
                    ? t(
                        "Review the public page and your question",
                        "صفحے کے لنک اور سوال کا جائزہ لیں",
                      )
                    : t(
                        "Review what OpenAI will receive",
                        "بھیجے جانے والے متن کا جائزہ لیں",
                      )}
                </small>
                <p className="passage" dir="auto">
                  {link && <bdi dir="ltr">{link.url}</bdi>}
                  {link && claim && <br />}
                  {claim}
                </p>
                {general && (
                  <label className="search-option">
                    <input
                      type="checkbox"
                      checked={withSources}
                      disabled={busy}
                      onChange={(e) => {
                        setWithSources(e.target.checked);
                        fail("");
                      }}
                    />
                    {t(
                      "Search the web for sources",
                      "ذرائع کے لیے ویب پر تلاش کریں",
                    )}
                  </label>
                )}
                <small aria-live="polite">
                  {link
                    ? t(
                        "TruthLens or OpenAI will open this public page. OpenAI will receive your question and the URL or page text for a paid summary. Keep private links out.",
                        "ٹریوتھ لینس یا اوپن اے آئی یہ صفحہ کھولے گا۔ فیس کے ساتھ خلاصے کے لیے سوال اور لنک یا متن اوپن اے آئی کو بھیجا جائے گا۔ نجی لنک نہ دیں۔",
                      )
                    : direct
                      ? t(
                          "OpenAI will answer from general knowledge. One paid AI request, no web search. Remove personal details before sending.",
                          "اوپن اے آئی عمومی معلومات سے جواب دے گا۔ ایک جواب کی فیس لگے گی۔ ویب تلاش نہیں ہوگی۔ ذاتی معلومات ہٹا دیں۔",
                        )
                      : t(
                          "Remove personal details before sending. OpenAI may run multiple paid searches. TruthLens may read publisher pages and send redacted passages to OpenAI for a paid comparison.",
                          "ذاتی معلومات ہٹا دیں۔ اوپن اے آئی کی تلاش اور موازنے کی فیس لگتی ہے۔ منتخب مضامین کے اقتباسات بھی بھیجے جا سکتے ہیں۔",
                        )}
                </small>
              </>
            ) : (
              <>
                <textarea
                  aria-label={t("Question or claim", "سوال یا دعویٰ")}
                  dir="auto"
                  value={text}
                  placeholder={t(
                    "Ask a question, check news or paste a paragraph or link…",
                    "سوال، خبر، پیراگراف یا لنک درج کریں…",
                  )}
                  onChange={(e) => {
                    setText(e.target.value);
                    setWithSources(false);
                    fail("");
                  }}
                />
                <div className="count">
                  <span className="provider">
                    {page ? (
                      <Link2 size={16} />
                    ) : general ? (
                      <BookOpen size={16} />
                    ) : (
                      <Globe2 size={16} />
                    )}
                    {page
                      ? t("Link summary", "لنک کا خلاصہ")
                      : !claim
                        ? t(
                            "Automatic search selection",
                            "تلاش کا خودکار انتخاب",
                          )
                        : general
                          ? t(
                              "General knowledge · No web search",
                              "عمومی معلومات · ویب تلاش کے بغیر",
                            )
                          : t("OpenAI web search", "ویب پر تلاش")}
                  </span>
                  <span dir="ltr">
                    {text.length} / {textLimit}
                  </span>
                </div>
                {tooLong && (
                  <p role="alert">
                    {t(
                      `Remove ${text.length - textLimit} characters to fit the 2,000-character limit.`,
                      `متن کو ۲۰۰۰ حروف تک محدود کرنے کے لیے ${text.length - textLimit} حروف کم کریں۔`,
                    )}
                  </p>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <div className="submit">
              {review ? (
                <button
                  onClick={() => {
                    cancel();
                    setReview(false);
                    fail("");
                  }}
                >
                  {busy ? t("Cancel", "منسوخ کریں") : t("Back", "واپس")}
                </button>
              ) : (
                <small className="provider">
                  <ShieldCheck size={17} />
                  {t("Review before sharing", "بھیجنے سے پہلے جائزہ لیں")}
                </small>
              )}
              <button
                className="primary"
                disabled={(!claim && !page) || busy || (review && !available)}
                onClick={review ? send : start}
              >
                {busy
                  ? link
                    ? t("Reading page…", "صفحہ پڑھ رہے ہیں…")
                    : direct
                      ? t("Preparing answer…", "جواب تیار ہو رہا ہے…")
                      : t("Checking sources…", "تلاش جاری ہے…")
                  : review
                    ? link
                      ? t(
                          "Confirm paid link summary",
                          "لنک کے خلاصے کی فیس منظور کریں",
                        )
                      : direct
                        ? t("Confirm paid AI answer", "جواب کی فیس منظور کریں")
                        : t(
                            "Confirm paid search and comparison",
                            "تلاش اور موازنے کی اجازت دیں",
                          )
                    : page
                      ? t("Review link", "لنک کا جائزہ لیں")
                      : t("Review claim", "جائزہ لیں")}
                <ArrowRight />
              </button>
            </div>
            {busy && (
              <div
                className="scanning"
                role="status"
                aria-label={t("Checking", "جانچ جاری ہے")}
              />
            )}
          </div>
        )}
        {!available && (
          <small className="offline">
            {t(
              "Local preview only. OpenAI checks are off in this session.",
              "صرف پیش منظر۔ اوپن اے آئی کی جانچ بند ہے۔",
            )}
          </small>
        )}
      </section>
    </main>
  );
}
