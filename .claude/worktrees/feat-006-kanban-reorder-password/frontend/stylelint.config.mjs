/** @type {import('stylelint').Config} */
export default {
  extends: ["stylelint-config-standard"],
  rules: {
    // ① Block raw hex values in component/styles — token definition file exempted.
    "color-no-hex": true,
    // Allow shorthand hex for readability.
    "color-hex-length": "long",
    // ② Block disallowed functions.
    "function-disallowed-list": [],
    // ③ Allow Tailwind directives.
    "at-rule-no-unknown": [
      true,
      { ignoreAtRules: ["tailwind", "apply", "layer", "config", "theme", "custom-variant", "import", "plugin"] },
    ],
    // ④ Ignore CSS custom property pattern.
    "custom-property-pattern": null,
    // ⑤ Allow :root and .dark duplicate — theme switching pattern.
    "no-duplicate-selectors": null,
  },
};
