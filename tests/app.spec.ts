import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [360, 390, 1440])
  test("two inputs and responsive review at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.locator(".tabs button")).toHaveText([
      "Text",
      "Image verification",
    ]);
    await expect(
      page.getByText(/Quick scan|Reference collection|Screenshot|^Link$/),
    ).toHaveCount(0);
    await page.locator("textarea").fill("Is Pakistan a Muslim country?");
    await page.getByText("Review claim").click();
    await expect(page.locator(".passage")).toContainText("Pakistan");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByText("Back", { exact: true }).click();
    await page.getByLabel("Switch to Urdu").click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByText("EN / اردو").click();
    await page.getByText("Reset for next visitor").click();
    await expect(page.locator("textarea")).toHaveValue("");
  });
test("keyboard, motion preference and contrast", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
  await page.locator("textarea").focus();
  await page.keyboard.type("Is water wet?");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator(".passage")).toBeVisible();
  for (const light of [false, true]) {
    if (light) await page.getByLabel("Toggle theme").click();
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      result.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    ).toEqual([]);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
});
