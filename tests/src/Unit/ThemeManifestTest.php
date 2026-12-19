<?php

declare(strict_types=1);

namespace Drupal\Tests\circuitfolio\Unit;

use PHPUnit\Framework\Attributes\Group;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Yaml\Yaml;

/**
 * Verifies design-independent packaging and schema contracts for Circuitfolio.
 */
#[Group('circuitfolio')]
final class ThemeManifestTest extends TestCase {

  /**
   * Returns the absolute theme root directory path.
   */
  private function themeRoot(): string {
    return dirname(__DIR__, 3);
  }

  /**
   * Verifies circuitfolio.info.yml declares Coloration base and safe regions.
   */
  public function testThemeInfoContract(): void {
    $info = Yaml::parseFile($this->themeRoot() . '/circuitfolio.info.yml');
    $this->assertIsArray($info);
    $this->assertSame('Circuitfolio', $info['name'] ?? NULL);
    $this->assertSame('theme', $info['type'] ?? NULL);
    $this->assertSame('coloration', $info['base theme'] ?? NULL);
    $this->assertSame('^11.4 || ^12', $info['core_version_requirement'] ?? NULL);
    $this->assertArrayNotHasKey('dependencies', $info);

    $regions = $info['regions'] ?? [];
    $this->assertIsArray($regions);
    foreach ([
      'branding',
      'primary_navigation',
      'highlighted',
      'help',
      'content',
      'footer',
      'breadcrumb',
    ] as $region) {
      $this->assertArrayHasKey($region, $regions);
    }
  }

  /**
   * Verifies declared CSS library assets exist on disk with zero build step.
   */
  public function testLibraryAssetsExist(): void {
    $libraries = Yaml::parseFile($this->themeRoot() . '/circuitfolio.libraries.yml');
    $this->assertIsArray($libraries);
    $this->assertArrayHasKey('global', $libraries);
    $this->assertArrayHasKey('print', $libraries);
    $this->assertArrayHasKey('appearance-override', $libraries);

    foreach ($libraries as $library_name => $definition) {
      $this->assertIsArray($definition, "Library {$library_name} must be an array.");
      foreach (($definition['css'] ?? []) as $group) {
        foreach (array_keys($group) as $relative_path) {
          $this->assertFileExists($this->themeRoot() . '/' . $relative_path);
        }
      }
      foreach (array_keys($definition['js'] ?? []) as $relative_path) {
        $this->assertFileExists($this->themeRoot() . '/' . $relative_path);
      }
    }
  }

  /**
   * Verifies config schema inherits cleanly from coloration.settings.
   */
  public function testConfigSchemaInheritance(): void {
    $schema = Yaml::parseFile($this->themeRoot() . '/config/schema/circuitfolio.schema.yml');
    $this->assertIsArray($schema);
    $this->assertSame('coloration.settings', $schema['circuitfolio.settings']['type'] ?? NULL);

    $defaults = Yaml::parseFile($this->themeRoot() . '/config/install/circuitfolio.settings.yml');
    $this->assertIsArray($defaults);
    $this->assertSame('en', $defaults['langcode'] ?? NULL);
    $this->assertSame('system', $defaults['zevarix']['default_mode'] ?? NULL);
    $this->assertIsArray($defaults['zevarix']['enabled_palettes'] ?? NULL);
    $this->assertNotEmpty($defaults['zevarix']['enabled_palettes']);
  }

  /**
   * Verifies composer.json matches Drupal.org contrib theme requirements.
   */
  public function testComposerManifest(): void {
    $raw = file_get_contents($this->themeRoot() . '/composer.json');
    $this->assertIsString($raw);
    $composer = json_decode($raw, TRUE, 512, JSON_THROW_ON_ERROR);
    $this->assertIsArray($composer);
    $this->assertSame('drupal/circuitfolio', $composer['name'] ?? NULL);
    $this->assertSame('drupal-theme', $composer['type'] ?? NULL);
    $this->assertSame('GPL-2.0-or-later', $composer['license'] ?? NULL);
    $this->assertSame('^1.0', $composer['require']['drupal/coloration'] ?? NULL);
    $this->assertSame('>=8.3', $composer['require']['php'] ?? NULL);
    $this->assertArrayNotHasKey('version', $composer);
  }

}
