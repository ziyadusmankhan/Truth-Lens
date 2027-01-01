import { useState, useEffect, useRef } from "react";
import { Upload, ScanLine } from "lucide-react";
import { imageConsent, type T } from "./core";

export function ImageVerification({
  t,
  available,
  message,
}: {
  t: T;
  available: boolean;
  message: (code: string) => string;
}) {
  const [preview, setPreview] = useState(""),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, load] = useState(false);
  const [result, setResult] = useState<{
    impression: "synthetic" | "photographic" | "uncertain";
    aiEstimate:number;
    explanation: string;
  }>();
  const input = useRef<HTMLInputElement>(null),
    request = useRef<AbortController | null>(null),
    job = useRef(0),
    answer = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      job.current++;
      request.current?.abort();
    },
    [],
  );
  useEffect(() => {
    if (result) answer.current?.scrollIntoView({ block: "nearest" });
  }, [result]);
  const labels = {
    synthetic: t("Signs of AI generation", "اے آئی کی علامات"),
    photographic: t("Looks photographic", "تصویر کیمرے سے لی گئی لگتی ہے"),
    uncertain: t("Inconclusive", "نتیجہ غیر واضح ہے"),
  };
  async function upload(file?: File) {
    const id = ++job.current;
    request.current?.abort();
    request.current = null;
    setBusy(false);
    setPreview("");
    setResult(undefined);
    fail("");
    load(!!file);
    if (!file) return;
    try {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 5242880
      )
        throw Error();
      const bitmap = await createImageBitmap(file);
      try {
        if (id !== job.current) return;
        const { width, height } = bitmap;
        if (
          width * height > 16000000 ||
          Math.max(width, height) > 8000 ||
          Math.min(width, height) < 16
        )
          throw Error();
        const scale = Math.min(1, 1536 / Math.max(width, height));
        const c = document.createElement("canvas");
        c.width = Math.round(width * scale);
        c.height = Math.round(height * scale);
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(bitmap, 0, 0, c.width, c.height);
        let url = c.toDataURL("image/jpeg", 0.9);
        if (url.length > 2000000) url = c.toDataURL("image/jpeg", 0.75);
        if (url.length > 2000000 || !url.startsWith("data:image/jpeg;base64,"))
          throw Error();
        setPreview(url);
      } finally {
        bitmap.close();
      }
    } catch {
      if (id === job.current)
        fail(
          t(
            "Choose a valid JPEG, PNG or WebP up to 5 MB and 16 megapixels.",
            "درست تصویر منتخب کریں، زیادہ سے زیادہ ۵ ایم بی۔",
          ),
        );
    } finally {
      if (id === job.current) load(false);
    }
  }
  async function check() {
    if (!available || request.current || !preview) return;
    const ctrl = new AbortController();
    request.current = ctrl;
    setBusy(true);
    fail("");
    try {
      const res = await fetch("/api/image", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: preview,
          consent: imageConsent,
          language: t("en", "ur"),
        }),
      });
      if (res.status === 413) throw Error("size");
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "invalid");
      if (
        !data ||
        !Object.hasOwn(labels, data.impression) ||
        typeof data.explanation !== "string" ||
        !Number.isInteger(data.aiEstimate) ||
        data.aiEstimate < 0 ||
        data.aiEstimate > 100
      )
        throw Error("openaiFormat");
      if (!ctrl.signal.aborted) setResult(data);
    } catch (err) {
      if (ctrl.signal.aborted) return;
      const code = err instanceof Error ? err.message : "";
      if (code === "input" || code === "invalid")
        fail(
          t(
            "TruthLens couldn’t read this image preview. Try exporting the image as PNG or JPEG and selecting it again.",
            "تصویر کا پیش منظر پڑھا نہیں جا سکا۔ تصویر کو پی این جی یا جے پی ای جی کے طور پر محفوظ کر کے دوبارہ منتخب کریں۔",
          ),
        );
      else if (code === "size")
        fail(
          t(
            "The image preview is too large. Try a smaller image.",
            "تصویر کا پیش منظر بہت بڑا ہے۔ چھوٹی تصویر منتخب کریں۔",
          ),
        );
      else fail(message(code));
    } finally {
      if (request.current === ctrl) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div className="stack flow">
      <input
        ref={input}
        type="file"
        hidden
        className="pick-file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {!preview ? (
        <button
          className="upload"
          disabled={loading}
          onClick={() => input.current?.click()}
        >
          <Upload />
          <strong>{t("Choose an image", "تصویر منتخب کریں")}</strong>
          <small>JPEG, PNG, WebP · 5 MB</small>
        </button>
      ) : (
        <>
          <div className="preview">
            <img src={preview} alt={t("Image to check", "منتخب تصویر")} />
            {busy && <div className="scanning" />}
          </div>
          {result ? (
            <div ref={answer} className="reason flow" role="status">
 <div className="estimate-head"><strong>{t("Visual estimate","ظاہری اندازہ")}</strong><span>{t("Not a verified probability","تصدیق شدہ امکان نہیں")}</span></div>
 <div className="estimate-track" role="img" aria-label={t("Estimated AI-like visual cues","اے آئی جیسی علامات کا اندازہ")}><div style={{width:result.aiEstimate+"%"}}/></div>
 <div className="estimate-labels"><span>{t("AI-like cues","اے آئی جیسی علامات")} <b>{result.aiEstimate}%</b></span><span>{t("Photo-like cues","تصویر جیسی علامات")} <b>{100-result.aiEstimate}%</b></span></div>
              <h2>{labels[result.impression]}</h2>
              <p dir="auto">{result.explanation}</p>
            </div>
          ) : (
            <small>
              {t(
                "Only send public images. Remove faces and private details first. OpenAI receives this resized preview for paid visual analysis.",
                "صرف عوامی تصاویر بھیجیں۔ چہرے اور نجی معلومات ہٹائیں۔ اس جانچ کی فیس لگے گی۔",
              )}
            </small>
          )}
          <div className="submit">
            <button onClick={() => upload()}>
              {busy
                ? t("Cancel", "منسوخ کریں")
                : t("Remove image", "تصویر ہٹائیں")}
            </button>
            {!result && (
              <button
                disabled={!available || busy}
                className="primary"
                onClick={check}
              >
                <ScanLine />
                {busy
                  ? t("Examining…", "جانچ جاری ہے…")
                  : t(
                      "Send to OpenAI · Paid check",
                      "اوپن اے آئی کو بھیجیں · فیس",
                    )}
              </button>
            )}
          </div>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <small>
        {t(
          "AI-generated or camera photo? Visual clues can suggest an origin, but they can’t prove authenticity.",
          "تصویر کی ظاہری علامات سے اس کی اصلیت ثابت نہیں ہوتی۔",
        )}
      </small>
    </div>
  );
}
