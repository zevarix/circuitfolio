import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const blockingImpacts = new Set(['serious', 'critical']);
const routes = (process.env.A11Y_ROUTES ?? '/,/user/login')
  .split(',')
  .map((route) => route.trim())
  .filter(Boolean);

function formatViolations(violations) {
  return violations
    .map((violation) => {
      const targets = violation.nodes.flatMap((node) => node.target).join(', ');
      return `${violation.id} (${violation.impact}): ${violation.help}\n  ${targets}`;
    })
    .join('\n\n');
}

async function openRoute(page, path) {
  const response = await page.goto(path, { waitUntil: 'networkidle' });
  expect(response, `${path} should return an HTTP response`).not.toBeNull();
  expect(response.ok(), `${path} returned ${response.status()}`).toBeTruthy();
}

async function assertNoAxeBlockingFindings(page, label) {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  const blocking = results.violations.filter((violation) =>
    blockingImpacts.has(violation.impact),
  );
  expect(
    blocking,
    formatViolations(blocking) ||
      `${label} has zero serious/critical axe findings`,
  ).toEqual([]);
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const clientWidth = root.clientWidth;
    const scrollWidth = Math.max(root.scrollWidth, body?.scrollWidth ?? 0);
    const overflowers = [...document.querySelectorAll('body *')]
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => rect.left < -1 || rect.right > clientWidth + 1)
      .slice(0, 12)
      .map(({ element, rect }) => ({
        tag: element.tagName.toLowerCase(),
        id: element.id || null,
        className:
          typeof element.className === 'string' ? element.className : null,
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      }));

    return { clientWidth, scrollWidth, overflowers };
  });

  expect(
    metrics.scrollWidth,
    `${label} caused horizontal overflow: ${JSON.stringify(metrics.overflowers)}`,
  ).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

for (const route of routes) {
  test.describe(`Route ${route}`, () => {
    for (const mode of ['light', 'dark']) {
      test(`passes WCAG 2.2 AA axe-core scan in ${mode} mode`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: mode });
        await openRoute(page, route);

        const rootAttrs = await page.evaluate(() => {
          const root = document.documentElement;
          const styles = getComputedStyle(root);
          return {
            theme: root.dataset.theme ?? null,
            coloration: root.dataset.coloration ?? null,
            ground: styles.getPropertyValue('--ground').trim(),
            ink: styles.getPropertyValue('--ink').trim(),
          };
        });

        expect(
          rootAttrs.coloration,
          `${route} must expose a data-coloration attribute on <html>`,
        ).toBeTruthy();
        expect(
          rootAttrs.theme,
          `${route} should resolve data-theme to ${mode}`,
        ).toBe(mode);
        expect(rootAttrs.ground, '--ground token must be defined').not.toBe('');
        expect(rootAttrs.ink, '--ink token must be defined').not.toBe('');

        await assertNoAxeBlockingFindings(page, `${route} (${mode})`);
      });
    }

    for (const viewport of [
      { label: '320px narrow reflow', width: 320, height: 800 },
      { label: '640px 200%-zoom reflow', width: 640, height: 900 },
      { label: '1280px desktop', width: 1280, height: 800 },
    ]) {
      test(`reflows without horizontal scroll at ${viewport.label}`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await openRoute(page, route);
        await assertNoHorizontalOverflow(page, `${route} at ${viewport.label}`);
      });
    }

    test('keeps focused interactive elements unobscured by sticky headers (WCAG 2.4.11)', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await openRoute(page, route);

      const skipLink = page
        .locator('a.skip-link, a[href="#main-content"]')
        .first();
      if ((await skipLink.count()) > 0) {
        await skipLink.focus();
        await expect(skipLink).toBeFocused();
      }

      const focusables = page.locator(
        'main a[href], main button:not([disabled]), main input:not([type="hidden"]):not([disabled]), main select:not([disabled]), main textarea:not([disabled])',
      );
      const sampleCount = Math.min(await focusables.count(), 6);

      for (let i = 0; i < sampleCount; i += 1) {
        const target = focusables.nth(i);
        if (!(await target.isVisible())) {
          continue;
        }
        await target.focus();
        const obscured = await page.evaluate(() => {
          const active = document.activeElement;
          if (!active) {
            return false;
          }
          const rect = active.getBoundingClientRect();
          const stickyHeaders = [...document.querySelectorAll('header')].filter(
            (el) => {
              const pos = getComputedStyle(el).position;
              return pos === 'sticky' || pos === 'fixed';
            },
          );
          return stickyHeaders.some((header) => {
            const hRect = header.getBoundingClientRect();
            return (
              hRect.height > 0 &&
              rect.top < hRect.bottom - 1 &&
              rect.bottom <= hRect.bottom + 1
            );
          });
        });

        expect(
          obscured,
          `Focused element #${i} on ${route} must not be completely obscured by a sticky header`,
        ).toBe(false);
      }
    });

    test('degrades cleanly when browser storage is blocked', async ({
      page,
    }) => {
      const pageErrors = [];
      page.on('pageerror', (error) => {
        pageErrors.push(error.message);
      });

      await page.addInitScript(() => {
        const blocked = () => {
          throw new DOMException('Storage access denied', 'SecurityError');
        };
        Object.defineProperty(window, 'localStorage', {
          configurable: true,
          get: blocked,
        });
      });

      await openRoute(page, route);
      expect(
        pageErrors,
        `${route} must not throw uncaught errors when localStorage is blocked`,
      ).toEqual([]);

      const rootColoration = await page.evaluate(
        () => document.documentElement.dataset.coloration ?? null,
      );
      expect(rootColoration).toBeTruthy();
    });

    test('honors prefers-reduced-motion without breaking layout', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openRoute(page, route);
      await assertNoHorizontalOverflow(page, `${route} with reduced-motion`);
    });

    test('supports live palette switching, mode toggles, and mobile drawer keyboard escape', async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openRoute(page, route);

      const drawerBtn = page.locator('[data-cf-drawer-open]');
      await expect(drawerBtn).toBeVisible();
      await drawerBtn.click();
      await expect(page.locator('#cf-rail')).toHaveAttribute(
        'data-drawer-open',
        'true',
      );

      // Switch palette inside docked bench.
      const paletteSelect = page.locator('[data-zevarix-palette-select]');
      await expect(paletteSelect).toBeVisible();
      await paletteSelect.selectOption('titanium-caliper');
      await expect(page.locator('html')).toHaveAttribute(
        'data-coloration',
        'titanium-caliper',
      );

      // Switch appearance mode to dark inside docked bench.
      await page.locator('[data-zevarix-mode="dark"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

      // Escape closes drawer and restores focus to trigger.
      await page.keyboard.press('Escape');
      await expect(page.locator('#cf-rail')).toHaveAttribute(
        'data-drawer-open',
        'false',
      );
      await expect(drawerBtn).toBeFocused();
    });
  });
}
