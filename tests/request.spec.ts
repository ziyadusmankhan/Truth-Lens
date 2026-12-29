import { test, expect } from "@playwright/test";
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
