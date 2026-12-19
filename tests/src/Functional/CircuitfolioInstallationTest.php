<?php

declare(strict_types=1);

namespace Drupal\Tests\circuitfolio\Functional;

use Drupal\Tests\BrowserTestBase;
use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\Attributes\RunTestsInSeparateProcesses;

/**
 * Verifies Circuitfolio installs cleanly on Coloration with valid schema.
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
   * Verifies default installation inherits Coloration attributes and tokens.
   */
  public function testDefaultInstallationInheritsColorationContract(): void {
    $this->drupalGet('<front>');
    $assert = $this->assertSession();
    $assert->statusCodeEquals(200);

    $assert->elementAttributeContains('css', 'html', 'data-coloration', 'slate');
    $assert->elementAttributeContains('css', 'html', 'data-theme-preference', 'system');
    $assert->responseContains('data-coloration-tokens');
    $assert->responseContains('--accent:var(--ink)');
    $assert->responseContains('--accent-soft:color-mix(in srgb, var(--ink) 9%, var(--card))');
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
  }

}
