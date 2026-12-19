# Circuitfolio

An accessible developer portfolio, technical journal, and tutorial theme for
Drupal `^11.4 || ^12`, built as a subtheme of [Coloration](https://www.drupal.org/project/coloration)
and powered by the open [Zevarix Themes](https://github.com/zevarix/themes)
20+12 color-token specification.

> **Visual System:** Circuitfolio `2.0.x` implements the **Precision Workbench**
> architecture (Concept B): a persistent `272px` `--sidebar*` identity,
> navigation, contextual outline, and docked appearance bench rail on desktop
> collapsing cleanly to a sticky top bar and accessible slide-over drawer on
> mobile, paired with bundled **Drafting Vellum** (`drafting-vellum`) and
> **Titanium Caliper** (`titanium-caliper`) palettes.


## Introduction

Circuitfolio `2.0.x` is the publicly distributable evolution of the private
Circuitfolio `1.x` theme originally created for `pederklockmann.com`. Key
architectural properties:

- **Zero build step on install:** Authors native modern CSS (`@layer`, CSS
  custom properties, nesting, logical properties) directly in `css/` so site
  builders never need Node.js or Sass compilation after `composer require`.
- **Full multi-surface palette support:** Inherits the Coloration base theme
  to consume all 20 interface tokens, 12 semantic status tokens, decorative
  `--pop-*` swatches, and 3 generated aliases (`--accent`, `--accent-hover`,
  `--accent-soft`) across `system`, `light`, and `dark` modes without FOUC.
- **Zero contrib module dependencies:** Drops the `fontawesome:fontawesome`
  requirement in favor of crisp inline SVGs and works 100% offline.
- **Site-agnostic packaging:** Contains zero hardcoded node bundles, Paragraph
  types, Views IDs, or personal copy.
- **WCAG 2.2 Level AA & ATAG 2.0 baseline:** Retains strict automated
  Playwright + `@axe-core/playwright` verification and manual accessibility
  gates alongside Drupal.org GitLab CI standards.


## Requirements

- Drupal `^11.4 || ^12`
- PHP `>=8.3` (validated on PHP 8.3 and 8.5)
- [Coloration](https://www.drupal.org/project/coloration) (`drupal/coloration: ^1.0`)


## Installation

Install with Composer so both `drupal/circuitfolio` and `drupal/coloration`
are placed into `web/themes/contrib/`:

```sh
composer require drupal/circuitfolio:^2.0
```

Enable the theme and set it as default via Drush or `/admin/appearance`:

```sh
drush theme:enable coloration circuitfolio
drush config:set system.theme default circuitfolio -y
drush cr
```


## Configuration

1. Visit `/admin/appearance/settings/circuitfolio`.
2. Choose the site default mode (`system`, `light`, or `dark`) and whether
   visitors may switch color modes.
3. Choose the default palette and enabled palettes from the bundled starter
   packs or import any valid `zevarix/themes` v2.0.0 `.json` pack (single
   palette from the [Zevarix Themes Workbench](https://themes.zevarix.com/workbench/)
   or multi-palette collection `themes.json`) with zero code changes.
4. Export configuration cleanly via `drush config:export`. All settings
   validate against `config/schema/circuitfolio.schema.yml` (inheriting
   `type: coloration.settings`).


## Local validation and CI parity

Circuitfolio enforces fail-closed parity across local runs, GitHub Actions
(`.github/workflows/ci.yml`), and Drupal.org GitLab CI (`.gitlab-ci.yml`):

```sh
# Fast zero-install syntax and CSpell parity verification:
./scripts/validate-local.sh --syntax-only

# Full local parity run (after composer install && npm install --ignore-scripts):
./scripts/validate-local.sh

# Include live Playwright + axe-core WCAG 2.2 AA browser checks:
A11Y_BASE_URL=http://127.0.0.1:8888 ./scripts/validate-local.sh --with-a11y
```

Individual tool commands:

- `composer validate --strict` — Composer manifest validation
- `composer check:php` / `composer fix:php` — PHPCS (`Drupal`, `DrupalPractice`)
- `composer stan` — PHPStan Level 6 (`phpstan-drupal` + deprecation rules)
- `composer check:twig` — Twig coding standards (`twig-cs-fixer`)
- `composer test:unit` — PHPUnit unit suite
- `npm run lint:js` & `npm run lint:yaml` — ESLint v9 flat config (JS + YAML)
- `npm run lint:css` — Stylelint (`stylelint-config-standard` + `stylelint-order`)
- `npm run lint:spell` — CSpell (synced with `.gitlab-ci.yml` `_CSPELL_WORDS`)
- `npm run test:a11y` — Playwright + `@axe-core/playwright` WCAG 2.2 AA gate

> **Pre-release `drupal/coloration` resolution in CI:** Until
> `drupal/coloration` `1.0.0-alpha1` is tagged on `packages.drupal.org/8`,
> `.github/workflows/ci.yml` automatically detects a sibling `../coloration`
> path checkout or the `COLORATION_REPO_URL` repository variable (with optional
> `COLORATION_CONSTRAINT`, defaulting to `1.0.x-dev as 1.0.0`). Unset
> `COLORATION_REPO_URL` once `drupal/coloration:^1.0` publishes on Drupal.org
> to switch directly to `packages.drupal.org/8` with zero workflow edits.


## Documentation

- [Engineering Standards](docs/ENGINEERING-STANDARDS.md) — Drupal 11.4+/12
  architecture, coding rules, and Local / GitHub / Drupal.org CI parity.
- [Accessibility Standards](docs/ACCESSIBILITY-STANDARDS.md) — WCAG 2.2 Level
  AA and ATAG 2.0 requirements, contrast rules, and test evidence.
- [Coexistence and Migration Plan](docs/COEXISTENCE-AND-MIGRATION.md) —
  Proving-ground coexistence on `zevarix/peder` alongside Circuitfolio 1.0,
  1:1 block mapping, rollback, and Peder-only production activation.


## Licensing and credits

- Theme code, templates, stylesheets, and configuration are licensed under
  **GPL-2.0-or-later** (see `LICENSE.txt`; Drupal.org release packaging
  manages `LICENSE.txt` automatically on published tarballs).
- Palette specification and upstream catalog by
  [Zevarix Themes](https://github.com/zevarix/themes) (MIT License,
  Copyright © 2026 Peder Klockmann).


## Maintainers

- Peder Klockmann ([zevarix](https://www.drupal.org/u/zevarix))
