import { test, expect } from "@playwright/test";

test("navigation contains only Verify and How it works", async ({ page }) => {
  await page.goto("/");
  const nav = page.locator("header nav");
  await expect(nav.getByRole("button")).toHaveCount(2);
  await expect(nav.getByRole("button", { name: "Saved checks", exact: true })).toHaveCount(0);
  await nav.getByRole("button", { name: "How it works", exact: true }).click();
  await expect(page.getByRole("heading", { name: "How it works", exact: true })).toBeVisible();
  await nav.getByRole("button", { name: "Verify", exact: true }).click();
  await expect(page.locator("textarea")).toBeVisible();
  expect(await page.evaluate(async () =>
    (await indexedDB.databases()).some((x) => x.name === "truthlens-device")
  )).toBe(false);
});

