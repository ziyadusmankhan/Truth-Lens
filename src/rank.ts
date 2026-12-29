import collection from "./collection.json" with { type: "json" };
import { blank, type Source, uncheckable } from "./core.ts";
// Small local concept lexicon plus BM25. Aliases influence ranking only.
const groups = [
  "earth زمین zameen zamin dunya",
  "moon چاند chand chaand moons lunar",
  "mars مریخ mareekh marikh",
  "satellite سیارچہ",
  "sun سورج suraj",
  "solar شمسی shamsi",
  "planets planet سیارہ سیارے sayara sayare",
  "eight 8 آٹھ aath",
  "one only ایک aik ek",
  "water پانی pani",
  "school schools اسکول سکول",
  "college colleges کالج",
  "closed closure shutdown بند band",
  "classes class کلاسیں",
  "free مفت muft",
  "transport ٹرانسپورٹ shuttle",
  "scholarship وظیفہ سکالرشپ",
  "payment pay ادائیگی",
  "cancelled canceled منسوخ",
  "exam exams امتحان",
  "pakistan پاکستان",
];
const aliases = new Map(
  groups.flatMap((g) => g.split(" ").map((w) => [w, g.split(" ")[0]] as const)),
);
const stop = new Set(
  "the a an on of from at to and it this has is are in will for be that have only our with there you your my all as کو ہیں ہے کی کا کے میں پر اور ایک hai hain ki ka ke se ko mein".split(
    " ",
  ),
);
export const terms = (s: string) =>
  (
    s
      .toLowerCase()
      .normalize("NFKC")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  )
    .filter((w) => !stop.has(w))
    .map((w) => aliases.get(w) ?? w);
export function rank(claim: string, docs: Source[]) {
  const query = [...new Set(terms(claim))],
    tokens = docs.map((x) => terms(x.title + " " + x.text));
  const avg = tokens.reduce((n, d) => n + d.length, 0) / tokens.length || 1;
  return docs
    .map((doc, i) => {
      let score = 0;
      for (const term of query) {
        const f = tokens[i].filter((w) => w === term).length,
          df = tokens.filter((a) => a.includes(term)).length;
        score +=
          (Math.log(1 + (docs.length - df + 0.5) / (df + 0.5)) * f * 2.2) /
          (f + 1.2 * (0.25 + (0.75 * tokens[i].length) / avg));
      }
      return { doc, score };
    })
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((v) => v.doc);
}
export function local(claim: string, excerpt: string, article?: Source) {
  const r = blank(claim, "local");
  r.limits = [
    "No web search performed. Local BM25 ranks relevance across four NASA excerpts. Only exact reviewed facts receive findings.",
    "ویب تلاش نہیں ہوئی۔ ناسا کے چار اقتباسات سے مقامی مطابقت دیکھی گئی۔ صرف جانچے ہوئے عین حقائق پر نتیجہ دیا جاتا ہے۔",
  ];
  if (uncheckable(claim)) {
    r.finding = "Not checkable";
    r.why = [
      "State one verifiable fact instead of a question, opinion or satire.",
      "سوال، رائے یا طنز کے بجائے ایک قابل تصدیق حقیقت لکھیں۔",
    ];
    return r;
  }
  const docs = collection.items.map<Source>((x) => ({
    ...x,
    kind: "Primary document",
  }));
  r.sources = rank(claim, docs);
  if (article && excerpt && excerpt === article.text.slice(0, 2000)) {
    r.sources.push({ ...article, text: excerpt });
  } else if (excerpt.trim())
    r.sources.push({
      title: "Excerpt",
      publisher: "Provided by user",
      date: null,
      text: excerpt.trim(),
      kind: "Provided by user",
    });
  if (r.sources.length)
    r.why = [
      "Compare the passages below. Matching words alone do not settle this claim.",
      "ذیل کے اقتباسات دیکھیں۔ صرف الفاظ کی مماثلت سے دعویٰ ثابت نہیں ہوتا۔",
    ];
  const exact = claim
    .toLowerCase()
    .replace(/[.۔!]$/, "")
    .trim();
  const rules: [RegExp, number, string, string, string][] = [
    [
      /^(?:the )?earth has (?:only )?(one|1|two|2|three|3) moons?$/,
      0,
      "one|1",
      "NASA lists one moon for Earth.",
      "ناسا کے مطابق زمین کا ایک چاند ہے۔",
    ],
    [
      /^mars is the (third|fourth|fifth) planet from the sun$/,
      1,
      "fourth",
      "NASA places Mars fourth from the Sun.",
      "ناسا کے مطابق مریخ سورج سے چوتھا سیارہ ہے۔",
    ],
    [
      /^(?:(?:our|the) solar system has |there are )(eight|8|nine|9) planets(?: in (?:our|the) solar system)?$/,
      2,
      "eight|8",
      "NASA lists eight planets in our solar system.",
      "ناسا کے مطابق ہمارے نظام شمسی میں آٹھ سیارے ہیں۔",
    ],
    [
      /^زمین کے (ایک|دو) چاند (?:ہیں|ہے)$/,
      0,
      "ایک",
      "NASA lists one moon for Earth.",
      "ناسا کے مطابق زمین کا ایک چاند ہے۔",
    ],
  ];
  for (const [pattern, index, valid, en, ur] of rules) {
    const match = exact.match(pattern);
    if (
      !match ||
      (exact.startsWith("there are") && !exact.includes("solar system"))
    )
      continue;
    const src = docs[index];
    if (!r.sources.includes(src)) continue;
    r.finding = valid.split("|").includes(match[1])
      ? "Supported"
      : "Contradicted";
    r.why = [en, ur];
    r.refs = [r.sources.indexOf(src) + 1];
    src.quote = src.text;
    r.next = [
      "Check for a revised NASA record or a change in the scientific definition.",
      "ناسا کا نیا ریکارڈ یا سائنسی تعریف میں تبدیلی دیکھیں۔",
    ];
  }
  return r;
}
