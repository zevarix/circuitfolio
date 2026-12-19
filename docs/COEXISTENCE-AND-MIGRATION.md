# Coexistence and Migration Plan (`zevarix/peder` Proving Ground)

This document defines how **Circuitfolio 2.0** (`drupal/circuitfolio:^2.0`)
and **Coloration** (`drupal/coloration:^1.0`) are proved on `zevarix/peder`
(`pederklockmann.com`) alongside existing **Circuitfolio 1.0** without
disrupting production, weakening repository governance, or leaking site-specific
assumptions into public Drupal.org packages.


## 1. Core coexistence invariants

1. **Production `main` stays untouched on Circuitfolio 1.0 until Peder signs
   off:** `web/themes/custom/circuitfolio/`, `config/sync/circuitfolio.settings.yml`,
   `config/sync/block.block.circuitfolio_*.yml`, and `scripts/custom-assets.json`
   remain completely intact on `main` throughout the proving ground.
2. **Install new contrib themes into `web/themes/contrib/` via Composer:**
   - Pre-release proving ground: consume `drupal/coloration` and
     `drupal/circuitfolio` via Composer `path` repositories (local Lando) or
     GitHub `vcs` repositories (`develop`/`staging` CI).
   - Post-publication (`M4+`): switch cleanly to standard `packages.drupal.org`
     constraints (`"drupal/coloration": "^1.0"`, `"drupal/circuitfolio": "^2.0"`).
3. **Zero collision with `zevarix/peder`'s Sass asset pipeline:**
   - `scripts/custom-assets.mjs` only polices `web/themes/custom/` and
     `web/modules/custom/`.
   - Because both Coloration and Circuitfolio 2.0 ship native modern CSS under
     `web/themes/contrib/` with zero Sass compilation step, `npm run verify:css`
     and hosted exact-SHA asset materialization require **zero changes** during
     coexistence!
4. **Strict site-layer separation:**
   - Circuitfolio 1.0 contains ~53 `zevarix/peder`-coupled Twig templates and
     `ThemeHooks.php` bindings (`portfolio_page`, `developer_journal`,
     `tutorial`, `resume_variant`, `<PK/>` branding).
   - Circuitfolio 2.0 stays 100% site-agnostic. Any `zevarix/peder`-specific
     field/View/Paragraph mappings live in `zevarix/peder`'s `config/sync/`
     display modes, custom modules (`resume_content`, `developer_journal`), or
     a thin site-owned sub-subtheme (`web/themes/custom/peder_folio` with
     `base theme: circuitfolio`).


## 2. Handling the `circuitfolio` machine-name collision

Drupal cannot simultaneously load two enabled themes with the identical machine
name `circuitfolio` (`web/themes/custom/circuitfolio` silently shadows
`web/themes/contrib/circuitfolio`).

**Recommended strategy (aligned with `zevarix/peder` branch isolation):**

- **Stage 1 — Base theme proof on `develop` alongside Circuitfolio 1.0:**
  Install `drupal/coloration` into `web/themes/contrib/coloration` first while
  `web/themes/custom/circuitfolio` remains the active default theme on
  `develop`, `staging`, and `main`. Zero machine-name conflict.
- **Stage 2 — Branch-isolated Circuitfolio 2.0 cutover on `develop` → `staging`:**
  On the migration feature branch targeting `develop`, replace
  `web/themes/custom/circuitfolio` with Composer-managed
  `web/themes/contrib/circuitfolio` (`drupal/circuitfolio:^2.0`) plus the thin
  `peder_folio` site adapter (if needed), while **`main` remains completely
  untouched on Circuitfolio 1.0**.
- Because `zevarix/peder` enforces strict `PR -> develop -> staging -> main`
  isolation, `dev.pederklockmann.com` and `stage.pederklockmann.com` prove
  Circuitfolio 2.0 end-to-end against real content while production
  `pederklockmann.com` continues running Circuitfolio 1.0 undisturbed.


## 3. 1:1 Block placement mapping (`config/sync/block.block.*.yml`)

Circuitfolio 2.0 preserves **all 6** Circuitfolio 1.0 region machine names
(`branding`, `primary_navigation`, `highlighted`, `help`, `content`, `footer`)
alongside standard collapsible community regions (`utility`, `breadcrumb`,
`hero`, `sidebar_first`, `sidebar_second`, `footer_bottom`).

Every existing `zevarix/peder` block maps 1:1 with zero region-mismatch churn:

| Circuitfolio 1.0 Block Config | Plugin | Preserved Region | Target Block Config (Direct `circuitfolio` 2.0 / `peder_folio`) | Notes |
| --- | --- | --- | --- | --- |
| `block.block.circuitfolio_site_branding.yml` | `system_branding_block` | `branding` | Same ID (or `peder_folio_site_branding`) | `use_site_name: true`, `use_site_logo: false` |
| `block.block.circuitfolio_main_menu.yml` | `system_menu_block:main` | `primary_navigation` | Same ID (or `peder_folio_main_menu`) | Reuses `main` menu (`level: 1`, `depth: 2`, `expand_all_items: true`) |
| `block.block.circuitfolio_messages.yml` | `system_messages_block` | `highlighted` | Same ID (or `peder_folio_messages`) | Weight `-5` |
| `block.block.circuitfolio_help.yml` | `help_block` | `help` | Same ID (or `peder_folio_help`) | Weight `0` |
| `block.block.circuitfolio_local_tasks.yml` | `local_tasks_block` | `content` | Same ID (or `peder_folio_local_tasks`) | Weight `-10` (primary + secondary tabs) |
| `block.block.circuitfolio_content.yml` | `system_main_block` | `content` | Same ID (or `peder_folio_content`) | Weight `0` |
| `block.block.circuitfolio_footer_menu.yml` | `system_menu_block:footer` | `footer` | Same ID (or `peder_folio_footer_menu`) | Reuses `footer` menu (`level: 1`, `depth: 1`) |

> **Region alignment note:** `drupal/coloration` uses neutral base region names
> (`header`, `primary_menu`, etc.), while `circuitfolio.info.yml` deliberately
> declares `branding` and `primary_navigation` so Circuitfolio 1.0 block
> placements remain 1:1 compatible. Circuitfolio 2.0's `page.html.twig` (authored
> after Phase 2 visual approval) renders all 12 declared regions and collapses
> unused regions cleanly without empty wrapper markup.


## 4. Phased rollout and Peder-only production governance

All `zevarix/peder` changes must obey `Docs/Technical/Peder-Repository-Governance.md`:

| Phase | Branch / Environment | Actions | Mandatory Gate |
| --- | --- | --- | --- |
| **Phase A: Local Proving** | Feature branch + local Lando / SQLite | Require `drupal/coloration` + `drupal/circuitfolio` via Composer; enable themes; map `circuitfolio.settings.yml` to Zevarix Themes schema; run `drush cex` and inspect full config diff. | `Tools/Validate-Project.ps1` green; `drush cim` clean on fresh SQLite fixture. |
| **Phase B: Real-Content Acceptance** | Feature branch → PR to `develop` | Verify real portfolio, Career/Experience, Developer Journal, Tutorials, Resume/CV (4 print layouts), and Contact Webform across light, dark, and multiple Zevarix palettes. | Canonical `Validate Drupal project` CI + Playwright WCAG 2.2 AA suite (320/640/1280px, contrast, focus-not-obscured, blocked storage) + zero unexplained watchdog warnings/errors + clean Status Report. |
| **Phase C: Development & Staging Proving** | Squash merge to `develop` → `Promote develop to staging` | Verify `dev.pederklockmann.com` and `stage.pederklockmann.com` with cold/warm caches, real content, and manual keyboard/screen-reader review. | `deployment/development=success` and `deployment/staging=success` on exact SHA. |
| **Phase D: Production Activation (Peder-Only)** | **Only Peder** runs `Actions -> Promote staging to production` from `develop` | `main` has no standing bypass actor; agents, automation, and collaborators **must never** advance `main` or weaken governance rules. | Peder's explicit visual & accessibility sign-off on staging + exact-SHA chained attestation (`deployment/production=success`). |
| **Phase E: Post-Soak Cleanup** | Separate follow-up PR to `develop` | After a stable production soak, switch Composer repositories to `packages.drupal.org`, remove any retired `scripts/custom-assets.json` entries for Circuitfolio 1.0, and remove `drupal/fontawesome` if no longer referenced anywhere in `zevarix/peder`. | Full CI + clean `drush cex`/`cim` round-trip. |


## 5. Rollback procedure

Because content, entities, menus, Views, and Webforms remain completely
unchanged in the database (theme switching affects only code and exported
config):

1. **Before production promotion (`develop` / `staging`):** Revert the
   cutover PR on `develop` and re-promote to `staging`. Zero database restore
   is required.
2. **After production promotion (if a regression appears during soak):**
   Revert the cutover commit via a normal PR to `develop` -> `staging` ->
   Peder-initiated `Promote staging to production`, restoring
   `web/themes/custom/circuitfolio/` and Circuitfolio 1.0 config cleanly with
   `drush cim && drush cr`. Database content remains intact throughout.
