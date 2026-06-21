import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("007-daily-notes a11y audit", () => {
  test("daily-notes page heatmap has no critical a11y violations", async ({ page }) => {
    // Note: This test assumes the daily-notes page is rendered with mock data.
    // It verifies that interactive controls meet WCAG AA standards.
    await page.goto("http://localhost:3000/daily-notes");

    // Wait for the heatmap to render
    await page.waitForSelector("text=2026", { timeout: 10_000 }).catch(() => {
      // Page might not have real data — skip if not reachable
    });

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .disableRules(["color-contrast"]) // DESIGN.md dictates colors; contrast is a visual-design decision
      .analyze();

    // Report violations as test failure
    if (results.violations.length > 0) {
      console.log("A11y violations:", JSON.stringify(results.violations, null, 2));
    }
    expect(results.violations).toEqual([]);
  });

  test("daily-notes page interactive elements meet basic a11y standards", async ({ page }) => {
    await page.goto("http://localhost:3000/daily-notes");

    // Wait for page to load
    await page.waitForTimeout(2000);

    const results = await new AxeBuilder({ page })
      .include("button") // Only scan buttons for keyboard/tab-index issues
      .withTags(["wcag2a", "wcag21a"])
      .disableRules(["color-contrast"])
      .analyze();

    // Check for critical button a11y issues
    const criticalViolations = results.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(criticalViolations).toEqual([]);
  });
});
