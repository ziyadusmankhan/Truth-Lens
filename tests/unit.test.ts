import { expect, it } from "vitest";
import { demo, quick, splitClaims } from "../src/core";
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
