# Accessibility Standards for `drupal/circuitfolio`

Accessibility is a required engineering quality for Circuitfolio 2.0, not an
optional visual polish pass. This contract retains every standard established
on `zevarix/peder` that exceeds Drupal.org's default CI baseline and applies
to all public UI, responsive states, palette modes, and theme authoring UI.


## 1. Required baseline (WCAG 2.2 Level AA + ATAG 2.0)

- **Public UI baseline:** **WCAG 2.2 Level AA** (all applicable Level A and
  Level AA success criteria across desktop, mobile, light mode, dark mode,
  every bundled palette, and high-contrast / forced-colors states).
- **Authoring / Theme Settings UI baseline:** **ATAG 2.0** Parts A and B:
  - **Part A:** Theme settings, palette import/preview, and editorial surfaces
    must themselves be accessible to keyboard and screen-reader users (using
    Drupal Form API, `AnnounceCommand`, and intentional focus management).
  - **Part B:** Authoring UI must help site builders choose accessible palettes
    (for example, exposing WCAG contrast ratios in theme settings) and preserve
    semantic content structure rather than silently degrading it.
- **Honest conformance boundary:** Adopting WCAG 2.2 AA and ATAG 2.0 as an
  engineering baseline is **not** a blanket conformance claim for every
  downstream site installing Circuitfolio. Automated scans verify only the
  rules and states they exercise; formal conformance requires representative
  manual evaluation of the complete site.


## 2. Perceivable content and token contrast discipline

- **Semantic structure:** Preserve real landmarks (`header`, `nav`, `main`,
  `aside`, `footer`), logical heading hierarchy, lists, tables with headers,
  and Drupal's visually hidden / focusable utility semantics.
- **Text alternatives:** Informative icons and media require accessible names;
  purely decorative SVGs/elements must be hidden (`aria-hidden="true"`).
- **Contrast ratios (WCAG 2.2 AA):**
  - Normal text: **>= 4.5:1** (`--ink`, `--ink-2`, `--ink-3` on `--ground` /
    `--card` / `--panel`; `--on-ink` on `--ink` and `--ink-hover`;
    `--sidebar-text` / `--side-ink` / `--side-strong` on `--sidebar`).
  - Large text and non-text UI components / focus indicators: **>= 3.0:1**
    (`--line-2`, button/input boundaries, active indicators, focus rings).
- **Non-color state cues & strict semantic token separation:**
  - Never rely on color alone to convey validation errors, active navigation,
    required fields, or status.
  - **Never map error/warning/success/info states to `--accent` or decorative
    `--pop-*` swatches.** Form validation and Drupal status messages must bind
    strictly to the 12 shared semantic tokens (`--red`, `--red-dark`,
    `--red-soft`, `--amber`, `--amber-bg`, `--amber-line`, `--green`,
    `--green-dark`, `--green-bg`, `--info`, `--info-bg`, `--info-line`).
  - Decorative `--pop-1`..`--pop-N` tokens must never be used for body text or
    unverified interactive text.
- **Resize and Reflow (WCAG 1.4.4 & 1.4.10):**
  - Support 200% text resize without loss of content or functionality.
  - Zero unintended horizontal document scrolling at **320 CSS px** (narrow
    reflow), **640 CSS px** (1280px desktop at 200% zoom), and **1280 CSS px**,
    including with classic scrollbars and long unbroken heading/code tokens.


## 3. Operable interaction (WCAG 2.2 additions included)

- **Keyboard operability:** All interactive controls (navigation menus, mobile
  drawers, mode/palette switchers, custom dropdowns, scrollable code blocks,
  forms) must operate completely via keyboard with zero keyboard traps and
  predictable `Escape` / focus-return behavior.
- **Visible focus & 2.4.11 Focus Not Obscured (Minimum):**
  - Never suppress `:focus-visible` outlines.
  - Account for sticky headers and Drupal Admin Toolbar (`drupal.displace`
    `--drupal-displace-offset-top`) via dynamic `scroll-padding-top`, short-
    viewport in-flow header fallback, and focus-reveal checks so no focused
    control is hidden behind sticky chrome.
- **2.5.8 Target Size (Minimum):** Interactive targets must meet at least
  24x24 CSS px (prefer 42–44 CSS px for primary touch/header controls) except
  where WCAG 2.2 exceptions apply.
- **2.5.7 Dragging Movements:** Any interaction involving dragging must also
  provide a single-pointer / keyboard alternative.
- **Skip link & bypass blocks:** Provide a focus-revealed `Skip to main
  content` link targeting `<main id="main-content">`.
- **Reduced motion & forced colors:**
  - Honor `@media (prefers-reduced-motion: reduce)` by disabling non-essential
    transitions, smooth scrolling, and decorative animations.
  - Preserve visible active/current states and boundaries under
    `@media (forced-colors: active)`.


## 4. Understandable forms and robust behavior

- **Forms and errors:** Use Drupal Form API labels, descriptions, fieldsets,
  `aria-invalid`, and error summaries. Never use `placeholder` as a substitute
  for a visible programmatic `<label>`.
- **3.2.6 Consistent Help / 3.3.7 Redundant Entry / 3.3.8 Accessible
  Authentication:** Keep help placement consistent across templates, avoid
  forcing redundant re-entry in theme forms, and keep `/user/login` and
  password recovery templates compatible with password managers and paste.
- **Native HTML before ARIA:** Prefer native `<button>`, `<a>`, `<details>`,
  and `<select>`. Keep any progressive enhancement (such as custom select
  listboxes) restorable on `Drupal.behaviors.detach()`.
- **Pre-JS usability & blocked browser storage:** Primary navigation must
  remain usable before JavaScript attaches, and theme/palette controls must
  function without throwing uncaught exceptions when `localStorage` is blocked
  (`SecurityError`).
- **Accessible code & technical prose:** Horizontally scrollable `<pre>` code
  blocks receive `tabindex="0"` for keyboard scrolling, copy buttons expose
  unique accessible names and polite `aria-live` feedback, and TOC fragment
  links move focus cleanly to target headings.


## 5. Automated Playwright + axe-core smoke gate

Circuitfolio ships a starter Playwright + `@axe-core/playwright` suite at
`tests/accessibility/smoke.spec.mjs` configured by `playwright.config.mjs`:

- **Evaluated axe tags:** `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`,
  `wcag22aa`.
- **Failure policy:** **Fail closed on any `serious` or `critical` finding.**
  No blanket ignore list is permitted. Moderate/minor findings remain review
  evidence rather than permission to ignore WCAG requirements.
- **Covered checks in `smoke.spec.mjs`:**
  1. Light and dark mode WCAG 2.2 AA axe-core scans + computed `--ground` /
     `--ink` and `data-theme` / `data-coloration` attribute assertions.
  2. Reflow checks with zero horizontal document overflow at `320px`, `640px`,
     and `1280px`.
  3. Focus-not-obscured verification (`WCAG 2.4.11`) against sticky/fixed
     headers plus skip-link focusability.
  4. Blocked `localStorage` resilience (zero uncaught `pageerror` exceptions).
  5. `prefers-reduced-motion: reduce` layout verification.

Run locally against any running Drupal test site:

```sh
npm install --ignore-scripts
npx playwright install chromium
A11Y_BASE_URL=http://127.0.0.1:8888 A11Y_ROUTES="/,/user/login" npm run test:a11y
```


## 6. Manual verification checklist (Definition of Done)

A UI change is not complete until automated checks pass **and** the applicable
manual checks are verified and recorded in the PR:

1. Keyboard-only navigation across all changed interactive controls (no traps,
   logical Tab order, Escape dismissal, focus restoration).
2. Visible `:focus-visible` indicator and `2.4.11 Focus Not Obscured` at both
   desktop and mobile widths (including with Drupal Admin Toolbar active).
3. Text (>= 4.5:1) and non-text (>= 3.0:1) contrast verified in both light and
   dark modes across multiple palettes.
4. 200% browser zoom and 320px/640px reflow verified without clipped or
   overlapping content.
5. Screen-reader smoke check for changed landmarks, forms, dialogs, live
   regions, or custom ARIA widgets.
6. Authoring/admin check when theme settings or editor styles change.

Accessibility defects are functional bugs and must not be deferred merely
because the visual layout appears correct.
