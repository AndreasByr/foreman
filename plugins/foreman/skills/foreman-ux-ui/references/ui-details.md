# UI details: recipes

Recipes for Part B of the skill. Token names are placeholders; take names and values from `docs/design.md`. Numbers named in the rule table are its defaults; every other number in a recipe is an example.

## D1 Nested radius

```css
.card  { border-radius: 16px; padding: 8px; }
.inner { border-radius: 8px; }  /* 16 - 8 */
```

## D4, D5 Borders

```css
:root { --border-subtle: oklch(0 0 0 / 0.12); }   /* decoration, dividers */
.dark { --border-subtle: oklch(1 0 0 / 0.12); }
.input { border: 1px solid var(--border-control); } /* own token, 3:1 against each background, measured */
```

Black over white: alpha 0.12 gives about 1.3:1, alpha 0.45 about 3.3:1. Over a tinted or dark background measure again.

## D6 Shadows

```css
.card {
  border: 1px solid transparent;            /* forced-colors mode drops box-shadow and paints this */
  box-shadow:
    0 1px 2px -1px oklch(0 0 0 / 0.06),
    0 2px 4px 0 oklch(0 0 0 / 0.04);
  transition: box-shadow 150ms ease-out;
}
```

At least two layers. On a colored background tint the shadow toward the background hue. Add a `0 0 0 1px` ring only where the project allows borders on that component.

## D7 Dark surfaces

```css
.dark {
  --surface-0: oklch(0.17 var(--neutral-c) var(--neutral-h)); /* page */
  --surface-1: oklch(0.21 var(--neutral-c) var(--neutral-h)); /* card */
  --surface-2: oklch(0.25 var(--neutral-c) var(--neutral-h)); /* popover, toast */
}
```

Chroma and hue come from the project's neutral. A large soft shadow may stay under overlays but does not carry the depth.

## D8, D9 Color

```css
--accent-hover: oklch(from var(--accent) calc(l - 0.06) c h);
background: linear-gradient(in oklab to right, var(--from), var(--to));
```

The relative color recipe fits projects whose tokens are CSS custom properties; a project that keeps hex values computes the ramp at build time and writes hex. If the middle of a gradient turns grey, switch to `in oklch`. Colors outside sRGB: declare the sRGB value first, the wide one inside `@media (color-gamut: p3)`. `in oklch` walks through the hues between the two ends; check that the middle fits the palette.

## D11 Browser chrome

```html
<meta name="theme-color" content="<page background, light>" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="<page background, dark>" media="(prefers-color-scheme: dark)">
```

```css
:root { color-scheme: light dark; }   /* theme follows the system */
.light { color-scheme: light; }
.dark  { color-scheme: dark; }        /* theme set by a class */
```

With a class-based theme switch, update the `theme-color` meta by script when the class changes.

## D14 to D18 Motion

```css
.button { transition: scale 150ms ease-out, background-color 150ms ease-out; }
@media (prefers-reduced-motion: no-preference) {
  .button:not(:disabled):active { scale: 0.96; }
  .dialog[data-state="open"]   { animation: enter 300ms ease-out; }
  .dialog[data-state="closed"] { animation: exit 150ms ease-out; }
}
@media (prefers-reduced-motion: reduce) {
  .dialog[data-state="open"]   { animation: fade-in 150ms ease-out; }
  .dialog[data-state="closed"] { animation: exit 150ms ease-out; }
}
.menu { transition: opacity 150ms ease-out; }
@keyframes enter   { from { opacity: 0; scale: 0.96; } }
@keyframes fade-in { from { opacity: 0; } }
@keyframes exit    { to   { opacity: 0; } }
```

Enter and exit of an overlay run once, so keyframes are fine there; hover, pressed and toggled states use transitions. On a theme switch turn transitions off for one frame, otherwise every color animates at once.

## D19, D20 Viewport and safe areas

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
```

```css
.app-shell  { min-height: 100vh; min-height: 100dvh; }
.hero       { min-height: 100svh; }
.bottom-bar { position: fixed; bottom: 0; padding-bottom: max(16px, env(safe-area-inset-bottom, 0px)); }
```

What the same CSS does per browser:

| Browser | Bottom inset |
|---|---|
| iOS Safari | Non-zero for the home indicator, may vary with toolbar state and orientation; zero without `viewport-fit=cover`. |
| Chrome on Android (edge-to-edge, from version 135) | With `viewport-fit=cover` the page draws behind the gesture bar. The inset changes while the browser's bottom bar scrolls away, so padding that follows it re-lays out the bar on every step. |
| Firefox on Android, older Chrome | Usually zero; the `max()` keeps the spacing token. |

For a bottom bar that must not jump in Chrome on Android, replace `padding-bottom` and `bottom` of the block above: pad with the largest inset and move the bar instead (after Chrome's edge-to-edge guide, developer.chrome.com/docs/css-ui/edge-to-edge):

```css
.bottom-bar {
  /* browsers without the max variable fall back to the plain inset, so `bottom` stays 0 there */
  --max-inset: env(safe-area-max-inset-bottom, env(safe-area-inset-bottom, 0px));
  padding-bottom: max(16px, var(--max-inset));
  bottom: calc(env(safe-area-inset-bottom, 0px) - var(--max-inset));
}
```

Left and right insets matter in landscape (notch side). Test on a real iOS Safari and a real Chrome on Android; desktop device emulation reports zero insets.

## D21 Scroll edges

```css
.scroller {
  --fade: 32px;
  mask-image: linear-gradient(to right, transparent, #000 var(--fade), #000 calc(100% - var(--fade)), transparent);
}
.scroller[data-at-start] { mask-image: linear-gradient(to right, #000 calc(100% - var(--fade)), transparent); }
.dialog-body { overflow-y: auto; overscroll-behavior: contain; }
:target { scroll-margin-top: var(--header-height); }
```

If the fade shows banding, use a background image instead of a mask. A project rule against carousels wins.

## D23, D24 Images

```css
.product-card img { mix-blend-mode: multiply; }   /* light, tinted surface only */
.content-image    { outline: 1px solid oklch(0 0 0 / 0.1); outline-offset: -1px; }
.dark .content-image { outline-color: oklch(1 0 0 / 0.1); }
```

Multiply darkens the motif slightly, and an off-white photo background leaves a faint box: look at the result.

## D25 Loading

Show the indicator only if the request is still open after the delay; once shown, keep it for the minimum time even if the answer arrives earlier. Both values are project tokens.

## Detection table

| Found | Fix |
|---|---|
| Padded parent and child with the same radius | D1 |
| Fixed grey border color on changing backgrounds | D4 |
| Input border from the decoration token | D5, own token with 3:1 |
| `box-shadow: 0 0 0 1px` without a `border` beside it | D6 |
| Dark mode: all surfaces equally light, depth by dark shadows | D7 |
| Hover color derived from HSL lightness | D8 |
| Two-hue gradient without interpolation space, grey middle | D9 |
| `fill="#..."` or `stroke="#..."` in an icon SVG | D13 |
| `transition: all`, `animation` on `:hover` or a toggle class (enter and exit of overlays excepted) | D14 |
| Several press scales in one project, scale on `:disabled` | D16 |
| Entrance from `scale(0)` | D17 |
| Movement without a reduced-motion guard | D18 |
| `100vh` without a `dvh` or `svh` declaration after it | D19 |
| Fixed bottom bar without safe-area padding | D20 |
| Scrollable overlay without `overscroll-behavior` | D21 |
| Image without `width`/`height` or `aspect-ratio` | D22 |
| White photo box on a tinted card | D23 |
| Spinner flashes for a moment | D25 |
| Hover outside `@media (hover: hover)`, mobile input under 16 px | D26 |
