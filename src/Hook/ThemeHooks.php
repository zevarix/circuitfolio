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
    $variables['circuitfolio_site_name'] = is_string($siteName) && $siteName !== ''
      ? $siteName
      : 'Circuitfolio';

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

}
