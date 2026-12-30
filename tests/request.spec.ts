import { test, expect } from "@playwright/test";
test("abbreviation and link requests use distinct review and consent flows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const url = "https://www.nytimes.com/world/story.html";
  const sent: Record<string, unknown>[] = [];
  await page.route("**/api/status", (route) =>
    route.fulfill({
      json: { web: true, ai: true, aiProvider: "openai", openaiSearch: true },
    }),
  );
  await page.route("**/api/check", (route) => {
    const data = route.request().postDataJSON();
    sent.push(data);
    return route.fulfill({
      json: {
        report: {
          time: new Date().toISOString(),
          mode: "link",
          claim: data.question,
          ai: true,
          sources: [
            {
              publisher: "www.nytimes.com",
              url,
              quote: "Sample excerpt from the article.",
            },
          ],
          refs: [1],
          why: ["A summary of the page.", "A summary of the page."],
          limits: ["Summary only.", "Summary only."],
        },
      },
    });
  });
  await page.goto("/");
  const input = page.locator("textarea");
  await input.fill("USA abbreviation");
  await page.getByText("Review claim").click();
  await expect(page.getByText("Confirm paid AI answer")).toBeVisible();
  await page.getByText("Back", { exact: true }).click();
  await input.fill("https://localhost/private");
  await page.getByText("Review link").click();
  await expect(page.getByRole("alert")).toContainText("public HTTPS");
  await input.fill(url);
  await page.getByText("Review link").click();
  await expect(page.locator(".passage")).toHaveText(url);
  await page.getByText("Back", { exact: true }).click();
  await input.fill(
    "What does this link contain? " + url + "?utm_campaign=private#fragment",
  );
  await page.getByText("Review link").click();
  await expect(page.locator(".passage")).not.toContainText("private");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(sent).toHaveLength(0);
  const confirm = page.getByText("Confirm paid link summary");
  if (!process.env.PERSONAL_TEST) {
    await expect(confirm).toBeDisabled();
    return;
  }
  await confirm.click();
  await expect(
    page.getByRole("heading", { name: "What this page contains" }),
  ).toBeVisible();
  await expect(page.locator(".lead a")).toHaveAttribute("href", url);
  await expect(page.locator(".response blockquote")).toContainText(
    "Sample excerpt",
  );
  expect(sent).toEqual([
    {
      url,
      question: "What does this link contain?",
      linkConsent: "openai-link-v1",
      ai: true,
      aiProvider: "openai",
    },
  ]);
});
test("reviews a whole paste, shows the limit and switches between search and a direct answer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const requests: Record<string, unknown>[] = [];
  await page.route("**/api/status", (route) =>
    route.fulfill({
      json: { web: true, ai: true, aiProvider: "openai", openaiSearch: true },
    }),
  );
  await page.route("**/api/check", (route) => {
    const data = route.request().postDataJSON();
    requests.push(data);
    return route.fulfill({
      json: {
        report: {
          mode: data.answerConsent ? "answer" : "web",
          time: new Date().toISOString(),
          claim: data.claim,
          ai: true,
          sources: [],
          refs: [],
          why: ["Sample answer.", "Sample answer."],
          limits: ["No web search or source verification.", "No web search."],
        },
      },
    });
  });
  await page.goto("/");
  const input = page.locator("textarea");
  const review = page.getByText("Review claim");
  const search = page.getByText("Confirm paid search and comparison");
  await input.fill("x".repeat(2020));
  await expect(input).toHaveValue("x".repeat(2020));
  await expect(page.getByRole("alert")).toContainText("Remove 20 characters");
  await expect(review).toBeDisabled();
  const paragraph =
    "COVID-19 bulletin.\nA second sentence.\nA third sentence.\nContact user@example.org for the fourth.";
  await input.fill(paragraph);
  await review.click();
  await expect(page.locator(".passage")).toHaveText(
    paragraph.replace("user@example.org", "[removed]"),
  );
  await expect(search).toBeVisible();
  await page.getByText("Back", { exact: true }).click();
  await expect(input).toHaveValue(paragraph);
  await input.fill("What is the capital of Pakistan?");
  await review.click();
  const direct = page.getByText("Confirm paid AI answer");
  const option = page.getByRole("checkbox", {
    name: "Search the web for sources",
  });
  await expect(direct).toBeVisible();
  await option.check();
  await expect(search).toBeVisible();
  await option.uncheck();
  expect(requests).toHaveLength(0);
  if (!process.env.PERSONAL_TEST) {
    await expect(direct).toBeDisabled();
    return;
  }
  await direct.click();
  await expect(
    page.getByRole("heading", { name: "AI answer", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".lead")).toHaveText("Sample answer.");
  await expect(
    page.getByText(/No web search or source verification/),
  ).toBeVisible();
  expect(requests).toEqual([
    {
      ai: true,
      aiProvider: "openai",
      answerConsent: "openai-answer-v1",
      claim: "What is the capital of Pakistan?",
    },
  ]);
  await page.getByText("New check").click();
  await input.fill(paragraph);
  await review.click();
  await search.click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).toMatchObject({
    searchConsent: "openai-web-v1",
    claim: paragraph
      .replace("user@example.org", "[removed]")
      .replaceAll("\n", " "),
  });
});

test("review redacts before consent and OpenAI is the sole live choice", async ({
  page,
}) => {
  await page.route("**/api/status", (r) =>
    r.fulfill({
      json: { web: true, ai: true, aiProvider: "openai", openaiSearch: true },
    }),
  );
  let count = 0;
  let payload = "";
  await page.route("**/api/check", async (r) => {
    payload = r.request().postData() || "";
    count++;
    if (count === 1) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return r.fulfill({ json: { error: "outage" } });
    }
    if (count === 2) return r.fulfill({ json: { error: "openaiLimit" } });
    return r.fulfill({
      json: {
        report: {
          mode: "web",
          time: new Date().toISOString(),
          claim: "Test claim",
          searchAnswer: { text: "Sample answer.", refs: [1] },
          sources: [
            { url: "https://www.dawn.com/news/12345", publisher: "Dawn" },
          ],
          refs: [],
        },
      },
    });
  });
  await page.goto("/");
  await page.locator("textarea").fill("A test claim with me@example.org");
  await page.getByText("Review claim").click();
  await expect(page.locator(".passage")).toContainText("[removed]");
  expect(count).toBe(0);
  const send = page.getByText("Confirm paid search and comparison");
  if (!process.env.PERSONAL_TEST) {
    await expect(send).toBeDisabled();
    return;
  }
  await send.click();
  await expect.poll(() => count).toBe(1);
  await page.getByText("Cancel").click();
  await page.getByText("Review claim").click();
  await send.click();
  await expect(page.getByRole("alert")).toContainText("credit limit");
  await send.click();
  await expect(page.locator(".lead")).toContainText("Sample answer.");
  await expect(page.locator(".lead a")).toHaveAttribute(
    "href",
    "https://www.dawn.com/news/12345",
  );
  await expect(page.locator("aside,.refs")).toHaveCount(0);
  expect(payload).not.toContain("me@example.org");
  expect(JSON.parse(payload)).toMatchObject({
    ai: true,
    aiProvider: "openai",
    searchConsent: "openai-web-v1",
  });
});
