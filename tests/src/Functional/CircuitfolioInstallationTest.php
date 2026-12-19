<?php

declare(strict_types=1);

namespace Drupal\Tests\circuitfolio\Functional;

use Drupal\Tests\BrowserTestBase;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Verifies Circuitfolio 2.0 installs cleanly on Coloration with Concept B UI.
 */
#[Group('circuitfolio')]
#[RunTestsInSeparateProcesses]
final class CircuitfolioInstallationTest extends BrowserTestBase {

  /**
   * {@inheritdoc}
   */
  protected $defaultTheme = 'circuitfolio';

  /**
   * {@inheritdoc}
   */
  protected static $modules = ['system', 'user'];

  /**
   * Verifies default installation renders Workbench shell and palettes.
   */
  public function testDefaultInstallationInheritsColorationContract(): void {
    $this->drupalGet('<front>');
    $assert = $this->assertSession();
    $assert->statusCodeEquals(200);

    // Default palette resolves to bundled Concept B Drafting Vellum.
    $assert->elementAttributeContains('css', 'html', 'data-coloration', 'drafting-vellum');
    $assert->elementAttributeContains('css', 'html', 'data-theme-preference', 'system');
    $assert->elementAttributeContains('css', 'html', 'data-coloration-choices', 'titanium-caliper');
    $assert->responseContains('data-coloration-tokens');
    $assert->responseContains('--ground:#eef2f6');
    $assert->responseContains('--sidebar:#16263a');
    $assert->responseContains('--accent:var(--ink)');
    $assert->responseContains('--accent-soft:color-mix(in srgb, var(--ink) 9%, var(--card))');

    // Precision Workbench shell landmarks and docked appearance bench render.
    $assert->elementExists('css', 'aside#cf-rail.cf-rail');
    $assert->elementExists('css', '[data-cf-drawer-open]');
    $assert->elementExists('css', '.cf-rail-bench [data-zevarix-mode-group]');
    $assert->elementExists('css', '.cf-rail-bench [data-zevarix-palette-select]');
    $assert->elementExists('css', 'main#main-content');
  }

  /**
   * Verifies Circuitfolio inherits Coloration theme settings cleanly.
   */
  public function testThemeSettingsFormInheritance(): void {
    $admin = $this->drupalCreateUser(['administer themes']);
    $this->drupalLogin($admin);

    $this->drupalGet('admin/appearance/settings/circuitfolio');
    $assert = $this->assertSession();
    $assert->statusCodeEquals(200);
    $assert->pageTextContains('Coloration & Zevarix Themes palettes');
    $assert->pageTextContains('Drafting Vellum');
    $assert->pageTextContains('Titanium Caliper');
  }

}
