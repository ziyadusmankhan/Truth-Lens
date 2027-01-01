import { test, expect } from "@playwright/test";
test("image preview, explicit consent, no original file, mobile layout and removal", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.route("**/api/status", (r) =>
    r.fulfill({
      json: { web: true, ai: true, aiProvider: "openai", openaiSearch: true },
    }),
  );
  let sent = "";
  await page.route("**/api/image", (r) => {
    sent = r.request().postData() || "";
    return r.fulfill({
      json: {
        impression: "uncertain",
        aiEstimate: 50,
        explanation: "A flat colour is inconclusive.",
      },
    });
  });
  await page.goto("/");
  await page.getByText("Image verification").click();
  const file = page.locator("input[type=file]");
  await file.setInputFiles({
    name: "invalid.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("not an image"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1800;
    c.height = 800;
    return c.toDataURL().split(",")[1];
  });
  await file.setInputFiles({
    name: "private.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  const img = page.locator("img");
  await expect(img).toBeVisible();
  expect(
    await img.evaluate((el) => (el as HTMLImageElement).naturalWidth),
  ).toBe(1536);
  expect(sent).toBe("");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const send = page.getByRole("button", { name: /Send to OpenAI/ });
  if (process.env.PERSONAL_TEST) {
    await send.click();
    await expect(page.getByText("Inconclusive", { exact: true })).toBeVisible();
    expect(JSON.parse(sent)).toMatchObject({
      consent: "openai-image-v1",
      image: expect.stringMatching("^data:image/jpeg;base64,"),
    });
    expect(sent).not.toContain("private.png");
  } else await expect(send).toBeDisabled();
  await page.getByText("Remove image").click();
  await expect(img).toHaveCount(0);
});

test("image rejections show image guidance and preserve the preview", async ({
  page,
}) => {
  test.skip(!process.env.PERSONAL_TEST, "Requires the mock-enabled build");
  await page.route("**/api/status", (route) =>
    route.fulfill({
      json: { web: true, ai: true, aiProvider: "openai", openaiSearch: true },
    }),
  );
  await page.route("**/api/image", (route) =>
    route.fulfill({ status: 400, json: { error: "input" } }),
  );
  await page.goto("/");
  await page.getByText("Image verification").click();
  const png = await page.evaluate(() =>
    document.createElement("canvas").toDataURL().split(",")[1],
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  const send = page.getByRole("button", { name: /Send to OpenAI/ });
  await send.click();
  await expect(page.getByRole("alert")).toContainText("read this image preview");
  await expect(page.getByRole("alert")).not.toContainText("Check the text");
  await expect(page.getByAltText("Image to check")).toBeVisible();
  await page.route("**/api/image", (route) => route.fulfill({ status: 413 }));
  await send.click();
  await expect(page.getByRole("alert")).toContainText("preview is too large");
});
