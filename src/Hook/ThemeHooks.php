<?php

declare(strict_types=1);

namespace Drupal\circuitfolio\Hook;

use Drupal\Core\Config\ConfigFactoryInterface;
use Drupal\Core\Hook\Attribute\Hook;

/**
 * Provides theme preprocess hooks for the Circuitfolio Precision Workbench.
 */
final readonly class ThemeHooks {

  /**
   * Constructs a ThemeHooks instance.
   */
  public function __construct(
    private ConfigFactoryInterface $configFactory,
  ) {}

  /**
   * Implements hook_preprocess_page().
   *
   * Exposes a safe site name fallback for the compact mobile instrument bar
   * when no site branding block is placed, and attaches the subtheme appearance
   * override library when the Coloration switcher is active.
   *
   * @param array<string, mixed> $variables
   *   Page template variables.
   */
  #[Hook('preprocess_page')]
  public function preprocessPage(array &$variables): void {
    $siteConfig = $this->configFactory->get('system.site');
    $siteName = $siteConfig->get('name');
    $resolvedName = is_string($siteName) && $siteName !== ''
      ? $siteName
      : 'Circuitfolio';
    $variables['circuitfolio_site_name'] = $resolvedName;
    $variables['circuitfolio_brand_mark'] = self::computeBrandMark($resolvedName);

    $siteSlogan = $siteConfig->get('slogan');
    $variables['circuitfolio_site_slogan'] = is_string($siteSlogan)
      ? $siteSlogan
      : '';

    if (!empty($variables['coloration_switcher'])) {
      $attachments = $variables['#attached'] ?? [];
      if (!is_array($attachments)) {
        $attachments = [];
      }
      $libraries = $attachments['library'] ?? [];
      if (!is_array($libraries)) {
        $libraries = [];
      }
      $libraries[] = 'circuitfolio/appearance-override';
      $attachments['library'] = $libraries;
      $variables['#attached'] = $attachments;
    }
  }

  /**
   * Implements hook_preprocess_block().
   *
   * Exposes multi-word initials for the site branding monogram plate.
   *
   * @param array<string, mixed> $variables
   *   Block template variables.
   */
  #[Hook('preprocess_block')]
  public function preprocessBlock(array &$variables): void {
    if (($variables['plugin_id'] ?? '') !== 'system_branding_block') {
      return;
    }
    $siteName = $variables['site_name'] ?? $this->configFactory->get('system.site')->get('name');
    if (is_string($siteName) && $siteName !== '') {
      $variables['circuitfolio_brand_mark'] = self::computeBrandMark($siteName);
    }
  }

  /**
   * Computes a concise two-character monogram from a site name.
   *
   * Strips subtitles after common separators (em-dash, en-dash, pipe, colon,
   * spaced hyphen) and derives initials from the first two primary words
   * (for example, "Peder Klockmann — Application Developer" becomes "PK").
   */
  public static function computeBrandMark(string $siteName): string {
    $trimmed = trim($siteName);
    if ($trimmed === '') {
      return 'CF';
    }

    $parts = preg_split('/\s*(?:—|–|\||:|\s-\s)\s*/u', $trimmed, 2);
    $primary = trim($parts[0] ?? $trimmed);
    $words = preg_split('/[^\p{L}\p{N}]+/u', $primary, -1, PREG_SPLIT_NO_EMPTY);
    if (!is_array($words) || $words === []) {
      return 'CF';
    }

    if (count($words) >= 2) {
      return mb_strtoupper(mb_substr($words[0], 0, 1) . mb_substr($words[1], 0, 1));
    }

    return mb_strtoupper(mb_substr($words[0], 0, 2));
  }

}
