# Banfico design system

How the static pages are built, so they can move to WordPress and Elementor without losing consistency.

## Files

| File | What it holds |
|---|---|
| `css/tokens.css` | Every colour, font size, space, radius, shadow and breakpoint value. Load it first. |
| `css/style.css` | Base styles, shared components (header, buttons, cards, kicker, pill, forms, footer), utilities. |
| `css/home.css`, `pp.css`, `td.css`, `ws.css`, `fi.css` | Page sections. They read tokens and never define their own values for colour, type or spacing. |
| `js/main.js` | Shared behaviour (header, menus, reveal on scroll, dropdown lists, contact form and modal). |
| `js/home.js`, `td.js`, `fi.js`, `pp.js` | Page demos and animations. |

## Grid rules

- Spacing, radius and every other size are multiples of 4px. Use `var(--space-N)` (N × 4px) and `var(--radius-N)`.
- Font sizes are even. Fixed sizes use `var(--fs-N)`; headings and big figures use the responsive roles below.
- 1–2px values exist only for strokes and hairline seams (borders, 2px progress lines, 1px grid gaps).
- A shape inside another one takes the outer radius minus the padding between them.

## Breakpoints (Elementor defaults)

| Device | Media query |
|---|---|
| Small phones | `max-width: 360px`, fine-tuning only |
| Mobile | `max-width: 767px` |
| Mobile extra (optional) | `max-width: 880px` |
| Tablet | `max-width: 1024px` |
| Tablet extra (optional) | `max-width: 1200px`, only where a desktop grid does not fit |
| Laptop | `max-width: 1366px` |
| Desktop | 1367px and up |

CSS cannot read variables inside `@media`, so these numbers are written out. Do not add other breakpoints.

## Typography roles

Set these as Elementor Global Fonts with the same per-device sizes.

| Token | Desktop | Laptop | Tablet | Mobile | Use |
|---|---|---|---|---|---|
| `--fs-display` | 80 | 68 | 56 | 56 | Home hero title |
| `--fs-h1` | 56 | 48 | 40 | 40 | Page hero title |
| `--fs-h2` | 48 | 40 | 32 | 32 | Section heading |
| `--fs-h3` | 40 | 34 | 32 | 28 | Panel heading |
| `--fs-h4` | 36 | 28 | 28 | 28 | Large card heading |
| `--fs-h5` | 32 | 26 | 24 | 24 | Card heading |
| `--fs-h6` | 24 | 22 | 20 | 20 | Small card heading, quote |
| `--fs-lede-lg` | 28 | 24 | 22 | 20 | Large intro paragraph |
| `--fs-lede` | 18 | 18 | 18 | 16 | Intro paragraph |
| `--fs-figure-xl` … `--fs-figure-xs` | 144 … 56 | | | | Key figures |

Body text is 16px, small text 14px, captions 12px.

## Colour

Brand colours read Elementor Global Colors when the page defines them:

| Elementor | Token | Fallback |
|---|---|---|
| Primary | `--color-primary` | #044D72 |
| Secondary | `--color-ink` | #141B34 |
| Text | `--color-muted` | #5F6D77 |
| Accent | `--color-green` | #2EB895 |

Surfaces: `--color-white`, `--color-surface` (#F2F2F2), `--color-surface-hover`.
Text and strokes on dark cards: `--on-dark`, `--on-dark-90` … `--on-dark-8`.
Gradients: only `--g-blue` and `--g-green` (plus their hero variants).

## Components

- **Kicker**: the grey label above a heading. Class `.kicker`; on a dark surface add `.is-on-dark`.
  The page-prefixed names (`.pp-kicker`, `.td-kicker` …) are aliases of the same component.
- **Pill**: a small status or tag label. Class `.pill` (aliases `.td-pill`, `.ws-pill`).
- **Dropdown list** (`.plat.pl-drop`): on phones, a tab list collapses into a dropdown.
  Put the label in `<p class="pl-pick">`.
- **Buttons**: `.btn` with `.btn-primary`, `.btn-white` or `.btn-glass`; `.btn-sm` for the small size.
- **Block**: `.block` section with `.block-pale` / `.block-gray` surfaces.

## Utilities

Add these in Elementor under Advanced > CSS Classes.

| Class | Effect |
|---|---|
| `.delay-80` … `.delay-700` | Delay of the reveal-on-scroll animation |
| `.svg-sprite` | Hides the inline SVG icon sprite |
| `.is-wide` | Lets a note span the full container width |

## Editable content

All visible copy is in the HTML, including the copy that the demos animate:

- Trust Directory roles: each role button holds its texts in a hidden `.pl-src` block.
- Trust Directory hero record: the `.rec-src` block holds the update labels and status lines.
- AVS hero card: the `.vc-src` block holds the demo checks and status lines.
- Fraud Intelligence hero: each step has its caption in `data-caption`.
- Home hero: the result texts are in the markup, the final state in `data-done`.
- Contact form messages: `data-ok` and `data-error` on the form note.

Inline `style` attributes are left only for chart data (`--h`, `--v`, `--i`) and SVG internals.

## JavaScript

Scripts run once when the page loads. Each component looks up its own elements, so a page can
contain any subset of them. In the Elementor editor, reload the preview after editing a widget
that has an animation.
