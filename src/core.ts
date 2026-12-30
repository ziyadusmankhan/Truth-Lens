export type AnalysisProvider = "openai" | "gemini";
export const providerName = (id: AnalysisProvider) =>
  id === "gemini" ? "Google Gemini" : "OpenAI";
export type Pair = [string, string];
export type T = (en: string, ur: string) => string;
export const findings = [
  "Supported",
  "Contradicted",
  "Misleading",
  "Conflicting evidence",
  "Insufficient evidence",
  "Not checkable",
] as const;
export type Finding = (typeof findings)[number];
export type Source = {
  title: string;
  publisher: string;
  url?: string;
  date: string | null;
  kind:
    | "Notice"
    | "Article"
    | "Provided by user"
    | "Primary document"
    | "Search snippet";
  text: string;
  quote?: string;
};
export type Flag = { label: Pair; detail: Pair; match: string };
export const imageConsent = "openai-image-v1";
export type Report = {
  time: string;
  claim: string;
  mode: "quick" | "local" | "web" | "demo" | "answer" | "link";
  demo?: boolean;
  finding?: Finding;
  why: Pair;
  next: Pair;
  limits: Pair;
  sources: Source[];
  refs: number[];
  phrase?: string;
  flags?: Flag[];
  error?: string;
  ai?: boolean;
  aiProvider?: AnalysisProvider;
  searchAnswer?: { text: string; refs: number[] };
};
export const demoLabel = "Demo · Fictional evidence";
export const examples = [
  {
    label: ["College closure", "کالج کی چھٹی"],
    claim:
      "All classes at Pine Hill College are cancelled on Friday, 8 January 2027.",
  },
  {
    label: ["Scholarship message", "وظیفے کا پیغام"],
    claim: "Pay Rs. 2,000 today to secure your scholarship.",
  },
  {
    label: ["Misleading headline", "گمراہ کن سرخی"],
    claim: "College makes transport free for everyone.",
  },
] as const;
export const now = () => new Date().toISOString();
export const missing: Pair = [
  "Look for a dated primary record covering the same place, people and event. Check for later corrections.",
  "اسی مقام، افراد اور واقعے کے بارے میں تاریخ والی اصل دستاویز اور بعد کی تصحیح تلاش کریں۔",
];
export function blank(claim: string, mode: Report["mode"]): Report {
  return {
    claim,
    time: now(),
    mode,
    sources: [],
    refs: [],
    finding: "Insufficient evidence",
    why: ["No direct evidence was established.", "براہ راست ثبوت نہیں ملا۔"],
    next: missing,
    limits: [
      "Review the original context before sharing.",
      "شیئر کرنے سے پہلے اصل سیاق دیکھیں۔",
    ],
  };
}
export function splitClaims(text: string) {
  return text
    .trim()
    .split(
      /(?:\r?\n|[;؛]|(?<=[!؟?۔])\s+|(?<!\b(?:Rs|Dr|Prof|Mr|Ms|Mrs|St|[A-Z])\.)(?<=\.)\s+|,?\s+(?:and|but|اور|لیکن|aur)\s+(?=[^,.;۔!?]{1,70}\s(?:is|are|will|was|has|have|can|did|ہیں|ہے|hai|hoga)(?=\s|[.۔?!]|$)))/iu,
    )
    .map((s) => s.trim())
    .filter(Boolean);
}
export function uncheckable(c: string, allowQuestions = false) {
  if (
    allowQuestions &&
    /^(?:(?:is|are|was|were|did|does|do|has|have|what|when|where|who|which|why|how|kya)\s|(?:کیا|کب|کون|کہاں|کیوں|کیسے)\s)/iu.test(
      c.trim(),
    ) &&
    c.trim().split(/\s+/).length >= 3 &&
    !/\b(?:opinion|satire|parody|best|worst|should)\b/i.test(c)
  )
    return false;
  return (
    /[?؟]$|^(?:i (?:think|love|feel|believe)|in my opinion|satire|parody|میرے خیال|طنز|mere khayal|کیا |kya |why |how |is |are |did |should )|\b(?:best|worst) ever\b/iu.test(
      c.trim(),
    ) || c.trim().split(/\s+/).length < 2
  );
}
export function needsContext(c: string) {
  if (
    !/closed|cancel|holiday|shutdown|چھٹی|بند|chutti|band hai|postponed/i.test(
      c,
    )
  )
    return false;
  return (
    !/\d|جنوری|فروری|مارچ|اپریل|مئی|جون|جولائی|اگست|ستمبر|اکتوبر|نومبر|دسمبر/u.test(
      c,
    ) ||
    (/^(?:all )?(?:schools?|colleges?|classes|offices|سکول|کالج) (?:are|is|will|بند)/i.test(
      c,
    ) &&
      !/\b(?:in|at|of)\s|میں/.test(c))
  );
}
export function redact(c: string) {
  return c
    .replace(
      /https?:\/\/\S+|[\w.+-]+@[\w.-]+\.\w+|(?:\+?[\p{N}][ ().-]*){9,15}|(?:@\w{2,})/giu,
      " [removed] ",
    )
    .replace(/\s+/g, " ")
    .trim();
}
export function queries(claim: string) {
  const clean = redact(claim).split(/\s+/).slice(0, 36).join(" ").slice(0, 300);
  const out = [clean];
  if (
    /pakistan|پاكستان|پاکستان|peshawar|islamabad|خیبر|پشاور|timergara|لاہور|lahore|اسلام آباد|\bkpk\b/i.test(
      clean,
    )
  ) {
    const dict = [
      ["school", "سکول"],
      ["college", "کالج"],
      ["closed", "بند"],
      ["holiday", "چھٹی"],
      ["exam", "امتحان"],
      ["scholarship", "وظیفہ"],
      ["flood", "سیلاب"],
      ["cancel", "منسوخ"],
    ];
    const ur = /\p{Script=Arabic}/u.test(clean);
    const extra = dict
      .filter((d) => clean.toLowerCase().includes(d[+ur]))
      .map((d) => d[+!ur]);
    out.push(
      clean.slice(0, 220) +
        " " +
        (ur ? "Pakistan official notice" : "پاکستان سرکاری اعلان") +
        " " +
        extra.join(" "),
    );
  }
  return out;
}
export function quick(claim: string, context = ""): Report {
  const flags: Flag[] = [];
  const add = (pattern: RegExp, label: Pair, detail: Pair) => {
    const match = claim.match(pattern)?.[0];
    if (match) flags.push({ label, match, detail });
  };
  if (/scholarship|وظیف|سکالرشپ|wazifa/i.test(claim))
    add(
      /(?:pay|deposit|send|transfer|فیس|بھیجیں|ادا کریں|jama|bhej\w*)\s*(?:(?:rs\.?|pkr|روپے)\s*)?[\d,]*|(?:rs\.?|pkr)\s*[\d,]+|[\d,]+\s*روپے/iu,
      ["Upfront payment", "پیشگی ادائیگی"],
      [
        "Check the scholarship’s official fee policy before sending money.",
        "رقم بھیجنے سے پہلے ادارے سے فیس کی تصدیق کریں۔",
      ],
    );
  add(
    /\b(?:urgent|today|immediately|hurry|now|aaj|jaldi|foran)\b|آج|فوراً|جلدی/iu,
    ["Urgency", "جلد بازی"],
    [
      "A short deadline can pressure you to skip verification.",
      "مختصر مہلت آپ پر دباؤ ڈال سکتی ہے۔",
    ],
  );
  if (!/https?:|according to|issued by|کے مطابق|ne kaha/i.test(claim))
    add(
      /sources say|confirmed reports|forwarded|experts say|کہا جا رہا ہے|ذرائع|suna hai/i,
      ["Missing attribution", "نامعلوم ذریعہ"],
      [
        "Ask for the original publication and author.",
        "اصل اشاعت اور مصنف معلوم کریں۔",
      ],
    );
  if (/only|except|limited|صرف|sirf/i.test(context))
    add(
      /\b(?:all|everyone|always|every)\b|تمام|سب|har koi/iu,
      ["Check the scope", "دائرہ دیکھیں"],
      [
        "The excerpt includes a restriction. Compare who qualifies.",
        "اقتباس میں شرط ہے۔ دیکھیں کون اہل ہے۔",
      ],
    );
  return {
    ...blank(claim, "quick"),
    flags,
    finding: uncheckable(claim) ? "Not checkable" : undefined,
    why: [
      "Writing patterns cannot prove truth or fraud.",
      "زبان کا انداز سچ یا دھوکا ثابت نہیں کرتا۔",
    ],
    limits: ["No web search performed", "ویب پر تلاش نہیں کی گئی"],
    next: missing,
  };
}
export function demo(index: number): Report {
  const claim = examples[index].claim;
  if (index === 1) return { ...quick(claim), demo: true };
  const closure = index === 0;
  return {
    ...blank(claim, "demo"),
    demo: true,
    finding: closure ? "Contradicted" : "Misleading",
    refs: [1],
    phrase: closure ? "All classes" : "everyone",
    why: closure
      ? [
          "The notice closes only the computer lab. Classes continue as scheduled.",
          "صرف کمپیوٹر لیب بند ہے۔ کلاسیں معمول کے مطابق ہوں گی۔",
        ]
      : [
          "The free shuttle is only for registered volunteers on exhibition day. The headline leaves out both restrictions.",
          "مفت شٹل صرف نمائش کے دن رجسٹرڈ رضاکاروں کے لیے ہے۔ سرخی میں دونوں شرطیں غائب ہیں۔",
        ],
    limits: [
      "Only one fictional source is available.",
      "صرف ایک فرضی ذریعہ ہے۔",
    ],
    next: closure
      ? [
          "A later college notice cancelling all classes on 8 January would change this finding.",
          "۸ جنوری کی تمام کلاسیں منسوخ کرنے کا نیا نوٹس نتیجہ بدل سکتا ہے۔",
        ]
      : [
          "A transport policy extending free rides to everyone beyond exhibition day would change this finding.",
          "نمائش کے بعد سب کو مفت سفر کی اجازت دینے والی پالیسی نتیجہ بدل سکتی ہے۔",
        ],
    sources: [
      closure
        ? {
            publisher: "Pine Hill College",
            title: "Facilities notice",
            kind: "Notice",
            date: "2027-01-07",
            text: "The computer lab will be closed on Friday, 8 January. All classes will run as scheduled.",
            quote: "All classes will run as scheduled.",
          }
        : {
            publisher: "Pine Hill College",
            title: "Exhibition shuttle",
            kind: "Article",
            date: null,
            text: "Only registered volunteers can use the free shuttle on exhibition day.",
            quote: "Only registered volunteers",
          },
    ],
  };
}

export const openaiConsent = "openai-web-v1" as const;
export const newsConsent = "gdelt-news-v1" as const;
export function newsQuery(claim: string) {
  const words =
    redact(claim)
      .toLowerCase()
      .match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  const keywords = [
    ...new Set(
      words.filter(
        (w) =>
          !/^(the|was|are|has|and|not|for|with|from|today|yesterday|tomorrow|removed|that|this|will|have|been|had|but|against|اور|میں|ہے|آج)$/.test(
            w,
          ),
      ),
    ),
  ]
    .slice(0, 5)
    .join(" ")
    .slice(0, 150);
  return keywords
    ? keywords + " (domain:dawn.com OR domain:bbc.com OR domain:reuters.com)"
    : "";
}
