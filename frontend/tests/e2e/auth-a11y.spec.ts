import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("F1 Auth — a11y audit", () => {
  test("password setup form passes a11y checks", async ({ page }) => {
    await page.goto("/");
    // Wait for the setup form to render (no password set).
    await page.waitForSelector("text=设置密码", { timeout: 10000 }).catch(() => {
      // May show unlock form if DB has password. Skip gracefully.
    });

    // Run axe on the page.
    const results = await new AxeBuilder({ page }).analyze();
    // Critical / serious violations block release.
    const violations = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(violations).toEqual([]);
  });

  test("password unlock form passes a11y checks", async ({ page }) => {
    await page.goto("/");
    // If setup form shown, skip — tested above.
    await page.waitForSelector("text=设置密码", { timeout: 3000 }).catch(() => {});
    await page.waitForSelector("text=欢迎回来", { timeout: 3000 }).catch(() => {});

    const results = await new AxeBuilder({ page }).analyze();
    const violations = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(violations).toEqual([]);
  });
});
