# Engineering Standards for `drupal/circuitfolio`

This document defines the engineering contract for **Circuitfolio 2.0**
(`drupal/circuitfolio`). It distills the engineering standards established on
`zevarix/peder` and harmonizes them with official Drupal.org contributed theme
coding and GitLab CI standards. Every human-authored and agent-authored change
must satisfy this contract.

**Guiding discipline:** *As simple as possible, as complex as necessary*
(KISS, YAGNI, DRY, Occam's razor). Complexity earns its place through an
established requirement, observed behavior, or concrete risk—never speculative
future flexibility.


## 1. Supported platform and sources of truth

- **Drupal core:** `^11.4 || ^12`
- **Base theme:** `drupal/coloration: ^1.0` (`base theme: coloration`)
- **PHP:** `>=8.3` (validated in CI across PHP `8.3` and `8.5`)
- **License:** `GPL-2.0-or-later` (zero non-GPL-compatible assets)

Resolve version-sensitive decisions in this order:

1. Checked-out repository files, `composer.json`, `config/schema/`, and active
   test results.
2. Installed Drupal core and `drupal/coloration` source code.
3. Official Drupal API docs (`api.drupal.org`) and the
   [Drupal Coding Standards](https://project.pages.drupalcode.org/coding_standards/).
4. Established Drupal core primitives and `coloration` base capabilities before
   writing custom code.


## 2. Architectural boundaries

Keep responsibilities strictly in the correct layer:

- **`drupal/coloration` (Base Theme):** Owns the Zevarix Themes palette engine
  (JSON validation, import/export, CSS custom property emission, zero-FOUC
  boot script, `data-coloration` / `data-theme` switching, WCAG contrast
  advisories, `coloration.settings` schema, and the `appearance-switcher` SDC).
- **`drupal/circuitfolio` (This Contrib Subtheme):** Owns presentation only—
  generic developer portfolio, technical journal, tutorial, and resume visual
  components, native CSS layers, accessible Twig templates, and subtheme
  palettes. **Never hardcode** site-specific node bundles (`portfolio_page`,
  `journal_article`, `resume_variant`), Paragraph types, field machine names,
  Views IDs (`developer_journal`), personal branding (`<PK/>`), or site copy.
- **Consumer site layer (e.g., `zevarix/peder`):** Owns content architecture,
  custom modules, Views/display-mode configuration, Webform configuration,
  block placements, and any thin site-specific sub-subtheme glue.
- **Zero contrib module dependencies:** Do not require external contrib modules
  such as `fontawesome:fontawesome`. Use lightweight inline SVGs (GPL-2.0-or-later)
  and offline-first assets.


## 3. PHP and Drupal 11.4+ / 12 rules

All PHP files under `src/` and `tests/` (plus `.theme`/`.inc` if ever added)
must pass both **PHPCS (`Drupal`, `DrupalPractice`)** and **PHPStan Level 6**
(`mglaman/phpstan-drupal` + `phpstan-deprecation-rules`):

- Begin every PHP file with `declare(strict_types=1);`.
- Put theme hooks in `src/Hook/` using Drupal 11's `#[Hook]` attribute with
  constructor dependency injection. Never call `\Drupal::service()` or global
  static container helpers from object-oriented code.
- **Do not use `theme_get_setting()`** (deprecated in Drupal 11.3.0). Inject
  `ConfigFactoryInterface` and `ThemeManagerInterface` (or
  `Drupal\Core\Extension\ThemeSettingsProvider` for inherited core settings).
- Merge cacheability metadata explicitly via
  `CacheableMetadata::createFromRenderArray($variables)->addCacheableDependency($config)->applyTo($variables)`
  so existing tags, contexts, and max-age are never overwritten.
- Strip all transient form inputs with `$form_state->unsetValue(...)` before
  `ThemeSettingsForm::submitForm()` persists `<theme>.settings`.
- Note Drupal core CR `#3551652`: theme hooks always execute base-theme-first
  then subtheme; `#[ReorderHook]` and `#[RemoveHook]` are unsupported in themes.
- Return render arrays and use Drupal URL/translation APIs; never build raw
  untrusted HTML strings in PHP.


## 4. Configuration schema and inheritance

- `config/schema/circuitfolio.schema.yml` must explicitly inherit
  `type: coloration.settings` because Drupal does not auto-inherit theme
  config schema across base themes.
- `config/install/circuitfolio.settings.yml` must validate strictly under
  Drupal's `ConfigSchemaChecker` and round-trip cleanly via `drush cex`/`cim`.
- Do not add speculative theme settings keys until a real requirement exists.


## 5. Native modern CSS and zero-build contrib packaging

Unlike site-owned themes that compile SCSS during hosted deployment, public
Drupal.org themes installed via Composer must work immediately with **zero
build step**:

- Author modern native CSS directly in `css/` (`@layer`, CSS custom properties,
  native CSS nesting, `color-mix()`, logical properties, container queries).
- Declare cascade order cleanly in `css/tokens.css`:
  `@layer subtheme.tokens, subtheme.base, subtheme.components, subtheme.overrides;`
  so subtheme rules layer predictably on top of Coloration without `!important`.
- Consume Zevarix Themes custom properties exclusively (`--ground`, `--card`,
  `--panel`, `--ink`, `--ink-2`, `--ink-3`, `--line`, `--line-2`, `--sidebar`,
  `--sidebar-2`, `--sidebar-text`, `--side-ink`, `--side-strong`, `--side-dim`,
  `--side-line`, `--track`, `--switch-off-bg`, `--on-ink`, `--ink-hover`,
  `--detail`, `--pop-*`, 12 semantic status tokens, and `--accent` /
  `--accent-hover` / `--accent-soft`). Never hardcode palette surface or ink
  hex colors in component styles.
- Keep semantic status styling (`--red*`, `--amber*`, `--green*`, `--info*`)
  strictly separated from `--accent` and decorative `--pop-*` swatches.
- Never load remote third-party fonts via `@import url(...)` or external CDNs.
  Use system stacks or self-hosted SIL OFL 1.1 WOFF2 fonts with verbatim
  upstream license notices and a system-font fallback option.
- All stylesheets must pass Stylelint (`npm run lint:css`).


## 6. Twig templates and JavaScript

### Twig

- Presentation only: zero entity queries, service calls, access checks, or
  business logic in templates.
- Preserve Drupal `attributes`, `title_prefix`, `title_suffix`, and all core
  accessibility attributes/relationships.
- Rely on Twig autoescaping; never apply `|raw` to untrusted input.
- Invoke base Single Directory Components via render arrays
  (`'#type' => 'component', '#component' => 'coloration:appearance-switcher'`)
  so component replacements work cleanly.
- Lint all Twig templates with `composer check:twig` (`twig-cs-fixer`).

### JavaScript

- Use `Drupal.behaviors` with the supplied `context` and `once()` so repeated
  AJAX or BigPipe attachment is idempotent.
- Implement `detach()` cleanup for global listeners, `ResizeObserver`, and
  `matchMedia` subscriptions.
- Guard all `localStorage` access with `try/catch` so strict privacy modes
  degrade without uncaught exceptions.
- Declare only the Drupal core library dependencies actually used; avoid
  `core/jquery`.
- Lint all `.js`, `.mjs`, and `.yml` files with ESLint v9 flat config
  (`npm run lint:js` and `npm run lint:yaml`).


## 7. Local ↔ GitHub Actions ↔ Drupal.org GitLab CI parity

Every quality gate runs identically across all three environments and **fails
closed** (overriding Drupal.org GitLab CI's default `allow_failure: true` via
`_ALL_VALIDATE_ALLOW_FAILURE: '0'`):

| Gate | Local (`validate-local.sh`) | GitHub Actions (`ci.yml`) | Drupal.org GitLab CI (`.gitlab-ci.yml`) |
| --- | --- | --- | --- |
| Composer manifest | `composer validate --strict` | `composer validate --strict` | `composer` / `composer-lint` |
| PHP syntax | `composer lint:php` | `composer lint:php` | Covered by `phpcs` / `phpstan` |
| PHPCS (`Drupal`, `DrupalPractice`) | `composer check:php` | `composer check:php` | `phpcs` (`_PHPCS_ALLOW_FAILURE: '0'`) |
| PHPStan Level 6 | `composer stan` | `composer stan` | `phpstan` (`_PHPSTAN_ALLOW_FAILURE: '0'`) |
| Twig standards | `composer check:twig` | `composer check:twig` | Enforced in local + GitHub Actions |
| ESLint (JS + YAML) | `npm run lint:js` + `lint:yaml` | `npm run lint:js` + `lint:yaml` | `eslint` (`_ESLINT_ALLOW_FAILURE: '0'`) |
| Stylelint (CSS) | `npm run lint:css` | `npm run lint:css` | `stylelint` (`_STYLELINT_ALLOW_FAILURE: '0'`) |
| CSpell + dictionary parity | `npm run lint:spell` + parity check | `npm run lint:spell` + parity check | `cspell` (`_CSPELL_ALLOW_FAILURE: '0'`) |
| PHPUnit (D11.4/11.5/12) | `composer test:unit` | `phpunit-matrix` (PHP 8.3 & 8.5) | `phpunit` (`CURRENT`, `NEXT_MINOR`, `NEXT_MAJOR`) |
| WCAG 2.2 AA (Playwright + axe) | `npm run test:a11y` | `accessibility-playwright` | Opt-in `playwright-a11y` hook |
| Security & workflow hygiene | `git diff --check`, `actionlint`, `gitleaks`, `composer audit` | `git diff --check`, `actionlint`, `gitleaks`, `composer audit` | Enforced upstream prior to Drupal.org mirror |


## 8. Runtime cleanliness and review checklist

Before any PR or release tag is considered ready:

1. `./scripts/validate-local.sh` passes cleanly with zero warnings or bypassed
   gates.
2. Disposable Drupal runtime checks produce **zero unexplained watchdog
   (`dblog`) warnings/errors** and a clean Status Report (`hook_requirements()`).
3. Applicable WCAG 2.2 AA and ATAG 2.0 checks in
   [ACCESSIBILITY-STANDARDS.md](ACCESSIBILITY-STANDARDS.md) are verified.
4. No core, contrib, or `vendor/` files are modified.
5. Documentation matches implemented commands, paths, and current scope.
