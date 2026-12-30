import { expect, it } from "vitest";
import { demo, quick, redact, splitClaims } from "../src/core";
import {
  pastedPage,
  publicPage,
  textProblem,
  textRoute,
} from "../src/textCheck";

it.each([
  "USA abbreviation",
  "abbreviation of USA",
  "U.S.A. full form?",
  "WHO acronym",
  "what does WHO stand for?",
  "full form of NASA",
  "What is the capital of Pakistan?",
  "Where is New Zealand?",
  "Is Pakistan a Muslim country?",
  "How many countries are in Africa?",
  "France?",
  "Explain photosynthesis",
  "پاکستان کا دارالحکومت کیا ہے؟",
  "Pakistan ka capital kya hai?",
])("answers general knowledge without web search for %s", (text) => {
  expect(textProblem(text)).toBeUndefined();
  expect(textRoute(text)).toBe("answer");
});

it.each([
  "Latest USA news",
  "COVID-19",
  "COVID‑19 news?",
  "News about COVID-19",
  "What is the latest news from Pakistan?",
  "Who is the prime minister of Pakistan?",
  "What is the current population of France?",
  "Where did the earthquake happen?",
  "What is the capital of Japan? Cite sources.",
  "کورونا کی تازہ خبریں",
  "What is gravity? The article also mentions an experiment.",
])("keeps source checking for %s", (text) => {
  expect(textProblem(text)).toBeUndefined();
  expect(textRoute(text)).toBe("web");
});

it("separates one address from a redacted question and removes tracking", () => {
  expect(
    pastedPage(
      "What does this link contain? https://www.nytimes.com/world/story.html?utm_source=test#part",
    ),
  ).toEqual({
    url: "https://www.nytimes.com/world/story.html",
    question: "What does this link contain?",
  });
  expect(pastedPage("www.pakistantimes.com")).toEqual({
    url: "https://www.pakistantimes.com/",
    question: "",
  });
  expect(
    pastedPage("https://www.who.int/detail/(covid-19). Email me@example.org"),
  ).toEqual({
    url: "https://www.who.int/detail/(covid-19)",
    question: "Email [removed]",
  });
  expect(pastedPage("https://example.org/a https://example.org/b")).toEqual({
    error: "multiple",
  });
  expect(pastedPage("https://example.org/?token=secret")).toEqual({
    error: "url",
  });
  expect(pastedPage("What's in the news?")).toBeUndefined();
});
it.each([
  "http://example.org",
  "https://127.0.0.1/",
  "https://localhost/",
  "https://user:pw@example.org/",
  "file:///private",
  "https://example.org/reset/abc",
  "https://example.org/?id=one&id=private%40other.com",
])("rejects a non-public or sensitive link %s", (url) => {
  expect(publicPage(url)).toBeUndefined();
});

it("accepts a whole paragraph but rejects empty, redacted-only and oversized input", () => {
  expect(textProblem("A".repeat(2000))).toBeUndefined();
  expect(textProblem("A".repeat(2001))).toBe("length");
  expect(textProblem(redact("test@example.org"))).toBe("input");
  expect(textProblem("...")).toBe("input");
  expect(textProblem("All schools are closed.")).toBe("context");
  expect(
    textProblem("The schools closed. The council published an update."),
  ).toBeUndefined();
});
it("pairs the closure with a verbatim quote", () => {
  const r = demo(0);
  expect(r.finding).toBe("Contradicted");
  expect(r.sources[0].text).toContain(r.sources[0].quote);
});
it("does not call style a verdict", () => {
  expect(demo(1).flags).toHaveLength(2);
  expect(quick("Pay today to secure your scholarship").finding).toBeUndefined();
});
it("preserves prices and separates sentences", () => {
  expect(splitClaims("Pay Rs. 2,000 today. Do not delay.")).toEqual([
    "Pay Rs. 2,000 today.",
    "Do not delay.",
  ]);
});
