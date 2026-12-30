import { needsContext, redact, splitClaims } from "./core.ts";

export const textLimit = 2000;
export const answerConsent = "openai-answer-v1";
export const linkConsent = "openai-link-v1";

// A pasted URL must never silently become a search for "[removed]".
// Keep the URL separate from the redacted question and show both for review.
export function publicPage(raw: string) {
  if (
    !/^https:\/\/[^/]/i.test(raw) ||
    /[\s\\@<>]/u.test(raw) ||
    raw.length > 2048
  )
    return;
  try {
    const url = new URL(raw);
    if (
      url.username ||
      url.password ||
      url.port ||
      !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname) ||
      /\.(?:local|internal|localhost|test|invalid|lan|home|arpa|onion)$/i.test(
        url.hostname,
      )
    )
      return;
    url.hash = "";
    for (const [key, value] of [...url.searchParams]) {
      if (/^(?:utm_.*|fbclid|gclid|mc_cid|mc_eid|igshid|si)$/i.test(key))
        url.searchParams.delete(key);
      else if (
        !/^(?:id|v|p|page|article|story|lang|t)$/i.test(key) ||
        !/^[\w.-]{1,80}$/.test(value)
      )
        return;
    }
    const path = decodeURIComponent(url.pathname);
    if (
      /[@\\\p{Cc}]|\/(?:login|logout|password|reset|unsubscribe|activate|invite|confirm|auth|token)(?:[./_-]|$)/iu.test(
        path,
      )
    )
      return;
    if (url.href.length <= 1024) return url.href;
  } catch {
    return;
  }
}

export function pastedPage(text: string) {
  const links = [
    ...text.matchAll(/(?:\b[a-z][\w+.-]*:\/\/|\bwww\.)[^\s<>"“”]+/giu),
  ];
  if (!links.length) return;
  if (links.length > 1) return { error: "multiple" } as const;
  const raw = links[0][0];
  let address = raw.replace(/[.,!?:;،؟۔]+$/u, "");
  if (address.endsWith(")") && !address.includes("("))
    address = address.slice(0, -1);
  const url = publicPage(
    /^www\./i.test(address) ? "https://" + address : address,
  );
  if (!url) return { error: "url" } as const;
  const question = redact(text.replace(raw, " "));
  return { url, question };
}

export function abbreviationQuestion(text: string) {
  const clean = text.trim().replace(/[?!.]+$/, "");
  const term =
    clean.match(
      /^([a-z][a-z0-9.-]{1,17})\s+(?:abbreviation|abbr|acronym|full\s*form|stands? for)$/i,
    )?.[1] ??
    clean.match(
      /^(?:(?:what(?:'s| is) )?(?:the )?(?:full\s*form|abbreviation|acronym|expansion) (?:of |for )?|expand )([a-z][a-z0-9.-]{1,17})$/i,
    )?.[1];
  return term
    ? "What does " + term + " stand for? Give its full name first."
    : undefined;
}

// Classify locally before consent. No request (even to a model) is needed to
// choose a route. Check time-sensitive and health topics before question words.
const health =
  /\b(?:covid(?:[\s‑–-]?19)?|corona\s*virus|sars[\s‑–-]?cov[\s‑–-]?2|pandemic|outbreak|vaccin\w*|symptoms?|treatments?|medicin\w*|dosage|disease\w*|health|medical|virus|infection\w*|cdc)\b|کورونا|کووڈ|ویکسین|وباء|صحت|علاج|بیماری/iu;
const recent =
  /\b(?:news|latest|recent\w*|currently|current|today|tonight|tomorrow|yesterday|now|live|breaking|updates?|this (?:week|month|year)|last (?:night|week|month|year)|new (?:law|rules?|policy|cases?|variant|guidance)|trending|viral|happened|announc\w*|reported|confirmed|released|elected|resign\w*|attack\w*|earthquake\w*|flood\w*|shutdown|cancel\w*|closed|postpon\w*|weather|forecast|scores?|prices?|rates?|population|president|prime minister|minister|ceo|elections?|aaj|abhi|khabar|khabrain|taza)\b|خبر|تازہ|آج|ابھی|موجودہ|وزیر اعظم|صدر|قیمت|موسم|آبادی/iu;
const sources =
  /\b(?:sources?|citat\w*|verify|fact[\s-]?check|look up|search|according to|published|stud(?:y|ies)|research|reports?|official notice)\b|حوالہ|تصدیق/iu;
const general =
  /^(?:what|who|when|where|why|which|how|is|are|was|were|does|do|did|can|has|have|explain|define|describe|list|name|tell me|compare|calculate|kya|kon|kaun|kahan|kab|kyun|kaise)\b|\b(?:capital|continent|countries|currency|geography|language|largest|smallest|tallest|longest|meaning|definition|difference between|kya|kahan|kaun|kitne|kitni)\b|کیا|کون|کہاں|کیوں|کیسے|کتنے|دارالحکومت|[?؟]$/iu;

export function textRoute(claim: string) {
  if (
    abbreviationQuestion(claim) ||
    /^what (?:does|do) [a-z][a-z0-9.-]{1,17} stand for[?!.]*$/i.test(claim)
  )
    return "answer";
  if (
    health.test(claim) ||
    recent.test(claim) ||
    sources.test(claim) ||
    /\bWHO\b(?!\s+(?:IS|WAS|ARE|WERE|DID)\b)/.test(claim) ||
    splitClaims(claim).length > 1
  )
    return "web";
  return general.test(claim) || !/\s/u.test(claim) ? "answer" : "web";
}

export function textProblem(claim: string) {
  if (claim.length > textLimit) return "length";
  const content = claim.replaceAll("[removed]", " ").trim();
  if (
    claim.length < 3 ||
    !/[\p{L}\p{N}]/u.test(content) ||
    redact(claim) !== claim
  )
    return "input";
  // A closure notice needs context, but a paragraph mentioning a closure
  // or a definition such as "What is a closed circuit?" does not.
  if (
    splitClaims(claim).length === 1 &&
    /schools?|colleges?|classes|offices|سکول|کالج|تعطیل/i.test(claim) &&
    needsContext(claim)
  )
    return "context";
}
