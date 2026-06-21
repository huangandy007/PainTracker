import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PasswordSetup } from "@/components/auth/password-setup";
import { PasswordUnlock } from "@/components/auth/password-unlock";
import { BruteForceTimer } from "@/components/auth/brute-force-timer";

/**
 * DESIGN.md token compliance: Constitution §IV requires all colors/spacing/
 * font-sizes to reference DESIGN.md tokens — never inline hex.
 *
 * These tests verify that components render and use CSS variable references
 * for key visual properties (colors, radii). jsdom does not resolve CSS
 * custom properties, so we verify the DOM attributes/style patterns instead.
 */

describe("DESIGN.md token compliance", () => {
  it("PasswordSetup card uses surface-container-low background (no raw hex)", () => {
    const { container } = render(<PasswordSetup onSetupComplete={() => {}} />);
    // The clay-card div uses inline style with var(--color-surface-container-low).
    // Verify the style attribute contains CSS variable references, not raw hex.
    const card = container.querySelector('[style*="surface-container-low"]');
    expect(card).toBeTruthy();
    if (card) {
      const style = card.getAttribute("style") ?? "";
      expect(style).toContain("var(--color-surface-container-low)");
      // Must NOT contain raw hex like #f8f3e9.
      expect(style).not.toMatch(/#[0-9a-fA-F]{6}/);
    }
  });

  it("PasswordUnlock card uses CSS variable border color", () => {
    const { container } = render(<PasswordUnlock onUnlock={() => {}} />);
    const card = container.querySelector('[style*="surface-container-low"]');
    expect(card).toBeTruthy();
    if (card) {
      const style = card.getAttribute("style") ?? "";
      expect(style).toContain("var(--color-outline-variant)");
      expect(style).not.toMatch(/#[0-9a-fA-F]{6}/);
    }
  });

  it("submit button uses CSS variable colors (not raw hex)", () => {
    render(<PasswordSetup onSetupComplete={() => {}} />);
    // Button uses style prop with var(--color-primary) for bg, var(--color-on-primary) for text.
    const buttons = document.querySelectorAll("button");
    let found = false;
    buttons.forEach((btn) => {
      const style = btn.getAttribute("style") ?? "";
      if (style.includes("var(--color-primary)") && style.includes("var(--color-on-primary)")) {
        found = true;
      }
    });
    expect(found).toBe(true);
  });

  it("BruteForceTimer error badge uses DESIGN.md error token", () => {
    const { container } = render(<BruteForceTimer remainingSeconds={30} />);
    const badge = container.querySelector('[style*="error"]');
    expect(badge).toBeTruthy();
    if (badge) {
      const style = badge.getAttribute("style") ?? "";
      // Must use var(--color-error-container) or var(--color-on-error-container).
      expect(style).toContain("var(--color-error");
      expect(style).not.toMatch(/#[0-9a-fA-F]{6}/);
    }
  });
});
