---
name: Clay-Inspired Pain Management
colors:
  surface: '#fef9ef'
  surface-dim: '#dedad0'
  surface-bright: '#fef9ef'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f8f3e9'
  surface-container: '#f2ede4'
  surface-container-high: '#ece8de'
  surface-container-highest: '#e7e2d8'
  on-surface: '#1d1c16'
  on-surface-variant: '#444748'
  inverse-surface: '#32302a'
  inverse-on-surface: '#f5f0e6'
  outline: '#747878'
  outline-variant: '#c4c7c7'
  surface-tint: '#5f5e5e'
  primary: '#000000'
  on-primary: '#ffffff'
  primary-container: '#1c1b1b'
  on-primary-container: '#858383'
  inverse-primary: '#c9c6c5'
  secondary: '#446464'
  on-secondary: '#ffffff'
  secondary-container: '#c4e6e6'
  on-secondary-container: '#496868'
  tertiary: '#000000'
  on-tertiary: '#ffffff'
  tertiary-container: '#1d1b1a'
  on-tertiary-container: '#868381'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e5e2e1'
  primary-fixed-dim: '#c9c6c5'
  on-primary-fixed: '#1c1b1b'
  on-primary-fixed-variant: '#474646'
  secondary-fixed: '#c7e9e8'
  secondary-fixed-dim: '#abcdcc'
  on-secondary-fixed: '#002020'
  on-secondary-fixed-variant: '#2d4c4c'
  tertiary-fixed: '#e6e1df'
  tertiary-fixed-dim: '#cac6c3'
  on-tertiary-fixed: '#1d1b1a'
  on-tertiary-fixed-variant: '#484645'
  background: '#fef9ef'
  on-background: '#1d1c16'
  surface-variant: '#e7e2d8'
  brand-pink: '#ff4d8b'
  brand-teal: '#1a3a3a'
  brand-lavender: '#b8a4ed'
  brand-peach: '#ffb084'
  brand-ochre: '#e8b94a'
  brand-mint: '#a4d4c5'
  dark-navy: '#0d1515'
  dark-surface: '#141c1c'
typography:
  display-xl:
    fontFamily: Inter
    fontSize: 72px
    fontWeight: '500'
    lineHeight: '1.0'
    letterSpacing: -0.035em
  display-lg:
    fontFamily: Inter
    fontSize: 56px
    fontWeight: '500'
    lineHeight: '1.05'
    letterSpacing: -0.035em
  display-md:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '500'
    lineHeight: '1.1'
    letterSpacing: -0.025em
  display-sm:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '500'
    lineHeight: '1.15'
    letterSpacing: -0.015em
  title-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
    letterSpacing: -0.015em
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.55'
  caption-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.4'
    letterSpacing: 0.125em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 8px
  md: 16px
  lg: 24px
  xl: 32px
  section: 96px
---

## Brand & Style

This design system is built on a "Clay-Inspired" aesthetic—a sophisticated blend of **Tactile Minimalism** and high-energy **Brand Voltage**. It rejects the sterile, cold nature of traditional B2B SaaS in favor of a hand-crafted, human feel.

The personality is approachable yet authoritative. By combining a warm, cream-based canvas with playful 3D claymation-style visual assets and rounded typography, the system transforms the complex task of "Pain Point Management" into a friendly, manageable experience. 

The visual mood is defined by:
- **Warmth:** A core foundation of cream and soft neutrals.
- **Dimensionality:** 3D artifacts and generous corner radii that suggest physical volume.
- **Vibrancy:** High-saturation accent cards that serve as "visual anchors" within the layout.

## Colors

The palette is anchored by a warm cream canvas and a deep primary ink, supported by a 6-color saturated palette for feature categorization and status indication.

### Color Modes
- **Light Mode (Default):** Uses `#fffaf0` (Cream) as the base floor. This provides a soft, organic feel that differentiates the tool from competitors.
- **Dark Mode:** Transitions to a "Warm Dark" theme. Instead of pure black, utilize `#0d1515` (Dark Navy) for the canvas and `#141c1c` for surfaces. This maintains the brand's warmth even in low-light environments.

### Saturated Palette
Used exclusively for feature cards, illustrations, and status indicators. These colors should never be used for primary body text.
- **Pink & Lavender:** Associated with AI and outbound features.
- **Teal & Mint:** Associated with growth and success.
- **Peach & Ochre:** Associated with community and general management.

## Typography

The system utilizes **Inter** exclusively to mimic the rounded, approachable characteristics of high-end display faces while maintaining utility.

### Display Logic
Display styles (Large, Medium, Small) must use a **500 weight** and **negative letter-spacing** (tightening as the size increases). This creates a "squishy," compact look that aligns with the claymation theme.

### Body & UI Logic
Standard body text uses a generous line height (1.55) for readability. Section headers and labels use a 600 weight to provide clear hierarchy against the lighter weight display titles.

## Layout & Spacing

This design system uses a **12-column fluid grid** with a maximum content width of 1280px.

### Spacing Philosophy
- **Base Unit:** 4px. All margins and paddings are multiples of this unit.
- **Gutters:** 24px (lg) on desktop, 16px (md) on mobile.
- **Section Rhythm:** Use 96px (section) vertical spacing between major page bands to maintain the "airy," minimal layout feel.

### Adaptability
On mobile, the 12-column grid collapses to 4 columns. Vertical spacing between cards should reduce to 16px (md), and horizontal page margins should be 16px.

## Elevation & Depth

Depth in this system is conveyed through **Color Layering** and **Tactile Assets** rather than traditional shadows.

- **Tonal Layers:** Surfaces are stacked using color proximity. A `surface-card` (`#f5f0e0`) sits atop the `canvas` (`#fffaf0`).
- **Hairline Borders:** Use 1px borders in `#e5e5e5` to define inputs and containers. This provides structural clarity without adding visual weight.
- **3D Assets:** 3D claymation illustrations provide the primary sense of depth. They should "break" the container edges to feel like physical objects resting on the UI.
- **Shadows:** Use only for active interactive states (e.g., a button being pressed) or rare floating overlays like a Search Result popover. These shadows should be extremely soft, large-radius, and low-opacity.

## Shapes

The shape language is **generously rounded**, echoing the 3D claymation aesthetic.

- **Standard Buttons & Inputs:** 12px (rounded-md).
- **Cards & Pricing Containers:** 16px to 24px (rounded-lg/xl).
- **Badges & Pills:** Always fully rounded (9999px) to contrast against structural cards.

## Components

Components follow **shadcn/ui** patterns with Tailwind utility classes, modified for the clay aesthetic.

### Buttons
- **Primary:** Background `#0a0a0a`, white text, 12px radius. No shadow.
- **Secondary:** Background `#fffaf0`, 1px border `#e5e5e5`, 12px radius.
- **Saturated:** For feature CTAs, use the brand palette (e.g., Pink) with white text.

### Cards
Feature cards should use full-bleed saturated backgrounds from the brand palette. Typography inside these cards should be inverted (white) to maintain high contrast.

### Input Fields
Inputs use the `canvas` color (`#fffaf0`) for backgrounds to blend into the floor, defined by a 1px `hairline` border. 

### Clarification Questions
1. **Search Results Overlay:** Should the Search overlay adopt the full-screen 'canvas' color with a 'blur' backdrop, or should it be a floating card with the 24px corner radius?
2. **Feature Icons:** Should the 6-color palette be applied to icons themselves, or are icons always monochrome 'ink' with the card providing the color context?