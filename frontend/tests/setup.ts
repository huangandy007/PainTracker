import "@testing-library/jest-dom";

// Mock Next.js font (Inter) — CSS custom property passthrough.
const origGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = (el: Element, pseudo?: string | null) => {
  const style = origGetComputedStyle(el, pseudo);
  // Fallback: if CSS variable not resolved, return empty string (not crash).
  return style;
};

// Suppress specific console warnings during tests.
const origError = console.error;
console.error = (...args: unknown[]) => {
  if (
    typeof args[0] === "string" &&
    (args[0].includes("ReactDOMTestUtils.act") ||
      args[0].includes("inside a test was not wrapped in act"))
  ) {
    return;
  }
  origError.call(console, ...args);
};
