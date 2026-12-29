import { test, expect } from "@playwright/test";
test("private previews leave no saved checks and older history is removable", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("textarea").fill("A private claim");
  await page.getByText("Review claim").click();
  expect(
    await page.evaluate(async () =>
      (await indexedDB.databases()).some((x) => x.name === "truthlens-device"),
    ),
  ).toBe(false);
  await page.getByText("Saved checks", { exact: true }).click();
  if (!process.env.PERSONAL_TEST) {
    await expect(page.getByText(/Saving is off/)).toBeVisible();
    return;
  }
  await expect(page.getByText(/No checks saved/)).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("truthlens-device", 1);
        open.onerror = () => reject();
        open.onsuccess = () => {
          const db = open.result,
            tx = db.transaction("checks", "readwrite");
          tx.objectStore("checks").put({
            mode: "local",
            time: new Date().toISOString(),
            claim: "Older check",
            refs: [],
            sources: [],
            why: ["Older answer", "جواب"],
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await page.getByText("Saved checks", { exact: true }).click();
  await expect(page.getByText("Older check")).toBeVisible();
  await page.getByLabel("Delete").click();
  await expect(page.getByText(/No checks saved/)).toBeVisible();
});
