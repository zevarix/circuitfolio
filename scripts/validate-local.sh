#!/usr/bin/env bash
# One-command local parity validator for drupal/circuitfolio.
# Mirrors GitHub Actions (.github/workflows/ci.yml) and Drupal.org GitLab CI (.gitlab-ci.yml).
#
# Usage:
#   ./scripts/validate-local.sh                # Full local check (PHP + JS/CSS/YAML/CSpell + parity)
#   ./scripts/validate-local.sh --syntax-only  # Zero-install syntax & parity checks (JSON/YAML/JS/PHP/bash)
#   ./scripts/validate-local.sh --parity-only  # Verify .cspell.json <-> .gitlab-ci.yml _CSPELL_WORDS parity
#   ./scripts/validate-local.sh --with-a11y    # Also run Playwright WCAG 2.2 AA suite (needs A11Y_BASE_URL)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

MODE="full"
WITH_A11Y=0

for arg in "$@"; do
  case "$arg" in
    --syntax-only)
      MODE="syntax"
      ;;
    --parity-only)
      MODE="parity"
      ;;
    --with-a11y)
      WITH_A11Y=1
      ;;
    -h|--help)
      sed -n '2,10p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

step() {
  printf '\n==> %s\n' "$1"
}

check_cspell_parity() {
  step "Checking .cspell.json <-> .gitlab-ci.yml _CSPELL_WORDS parity"
  python3 - <<'PY'
import json
import re
import sys

with open(".cspell.json", "r", encoding="utf-8") as fh:
    cspell_words = sorted(set(json.load(fh).get("words", [])))

with open(".gitlab-ci.yml", "r", encoding="utf-8") as fh:
    gitlab_text = fh.read()

match = re.search(r"^\s*_CSPELL_WORDS:\s*['\"]([^'\"]+)['\"]", gitlab_text, re.MULTILINE)
if not match:
    print("ERROR: _CSPELL_WORDS not found in .gitlab-ci.yml", file=sys.stderr)
    sys.exit(1)

gitlab_words = sorted(set(match.group(1).split()))

if cspell_words != gitlab_words:
    only_cspell = sorted(set(cspell_words) - set(gitlab_words))
    only_gitlab = sorted(set(gitlab_words) - set(cspell_words))
    print("ERROR: CSpell dictionary mismatch between .cspell.json and .gitlab-ci.yml!", file=sys.stderr)
    if only_cspell:
        print(f"  Only in .cspell.json: {only_cspell}", file=sys.stderr)
    if only_gitlab:
        print(f"  Only in .gitlab-ci.yml: {only_gitlab}", file=sys.stderr)
    sys.exit(1)

print(f"OK: {len(cspell_words)} CSpell words match exactly between .cspell.json and .gitlab-ci.yml.")
PY
}

check_syntax() {
  step "Validating JSON syntax"
  while IFS= read -r -d '' file; do
    python3 -m json.tool "$file" > /dev/null
    printf '  JSON OK: %s\n' "$file"
  done < <(find . -maxdepth 3 \( -path './node_modules' -o -path './vendor' \) -prune -o -name '*.json' -print0)

  step "Validating YAML syntax"
  while IFS= read -r -d '' file; do
    if command -v ruby >/dev/null 2>&1; then
      ruby -ryaml -e 'YAML.safe_load(File.read(ARGV[0]), aliases: true)' "$file"
    elif python3 -c "import yaml" >/dev/null 2>&1; then
      python3 -c "import sys, yaml; yaml.safe_load(open(sys.argv[1], encoding='utf-8'))" "$file"
    else
      echo "ERROR: Neither ruby nor PyYAML is available to validate YAML." >&2
      exit 1
    fi
    printf '  YAML OK: %s\n' "$file"
  done < <(find . -maxdepth 4 \( -path './node_modules' -o -path './vendor' \) -prune -o \( -name '*.yml' -o -name '*.yaml' \) -print0)

  step "Validating JavaScript / ESM syntax"
  while IFS= read -r -d '' file; do
    node --check "$file"
    printf '  JS OK: %s\n' "$file"
  done < <(find . -maxdepth 4 \( -path './node_modules' -o -path './vendor' \) -prune -o \( -name '*.js' -o -name '*.mjs' \) -print0)

  step "Validating PHP syntax"
  while IFS= read -r -d '' file; do
    php -l "$file" >/dev/null
    printf '  PHP OK: %s\n' "$file"
  done < <(find . -maxdepth 5 \( -path './node_modules' -o -path './vendor' \) -prune -o \( -name '*.php' -o -name '*.inc' -o -name '*.theme' \) -print0)

  step "Validating Shell syntax"
  while IFS= read -r -d '' file; do
    bash -n "$file"
    printf '  SH OK: %s\n' "$file"
  done < <(find ./scripts -name '*.sh' -print0 2>/dev/null || true)

  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    step "Checking git whitespace hygiene"
    git diff --check
  fi
}

check_cspell_parity

if [ "$MODE" = "parity" ]; then
  echo "Parity checks passed."
  exit 0
fi

check_syntax

if [ "$MODE" = "syntax" ]; then
  echo "Syntax and parity checks passed."
  exit 0
fi

step "Running Composer & PHP quality gates (PHPCS, PHPStan, Twig, PHPUnit)"
if ! command -v composer >/dev/null 2>&1; then
  echo "ERROR: composer is required for full validation (or run with --syntax-only)." >&2
  exit 1
fi
composer validate --strict
composer check

step "Running Node.js frontend quality gates (ESLint, YAML, Stylelint, CSpell)"
if [ ! -d "node_modules" ]; then
  echo "ERROR: node_modules not installed. Run 'npm install --ignore-scripts' first." >&2
  exit 1
fi
npm run check

if command -v actionlint >/dev/null 2>&1; then
  step "Running actionlint on GitHub Actions workflows"
  actionlint
else
  printf '\n[info] actionlint not installed locally (enforced in GitHub Actions CI).\n'
fi

if command -v gitleaks >/dev/null 2>&1; then
  step "Running gitleaks secret scan"
  gitleaks detect --source . --no-git --redact
else
  printf '\n[info] gitleaks not installed locally (enforced in GitHub Actions CI).\n'
fi

if [ "$WITH_A11Y" -eq 1 ] || [ -n "${A11Y_BASE_URL:-}" ]; then
  step "Running Playwright + axe-core WCAG 2.2 AA checks"
  npm run test:a11y
else
  printf '\n[info] Skipping Playwright browser suite (set A11Y_BASE_URL or pass --with-a11y to run).\n'
fi

printf '\nAll Circuitfolio local parity checks passed.\n'
