/**
 * @file
 * Circuitfolio 2.0 Precision Workbench interactive behaviors.
 *
 * Provides:
 * - Accessible mobile slide-over rail drawer (Escape, backdrop, focus return).
 * - Dynamic sticky-bar scroll-padding synchronization (WCAG 2.4.11).
 * - Contextual document outline & section spy in the persistent rail.
 * - Accessible code-block copy buttons with polite Drupal.announce() feedback.
 */
((Drupal, once) => {
  const DESKTOP_QUERY = '(min-width: 64rem)';

  function slugify(text, used) {
    const base =
      text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'section';
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate) || document.getElementById(candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    return candidate;
  }

  Drupal.behaviors.circuitfolioWorkbench = {
    attach(context) {
      // 1. Mobile drawer & sticky header offset (document-level shell).
      const shells = once('circuitfolio-shell', '.cf-shell', context);
      shells.forEach((shell) => {
        const rail = shell.querySelector('#cf-rail');
        const openBtn = shell.querySelector('[data-cf-drawer-open]');
        const closeBtn = shell.querySelector('[data-cf-drawer-close]');
        const backdrop = shell.querySelector('[data-cf-drawer-backdrop]');
        const mobileBar = shell.querySelector('.cf-mobile-bar');
        const cleanups = [];

        if (rail && openBtn && backdrop) {
          const media = window.matchMedia(DESKTOP_QUERY);

          const syncInert = () => {
            rail.inert = !media.matches && rail.dataset.drawerOpen !== 'true';
          };

          const setOpen = (isOpen, restoreFocus = false) => {
            const effectiveOpen = !media.matches && isOpen;
            rail.dataset.drawerOpen = effectiveOpen ? 'true' : 'false';
            backdrop.dataset.visible = effectiveOpen ? 'true' : 'false';
            syncInert();
            openBtn.setAttribute(
              'aria-expanded',
              effectiveOpen ? 'true' : 'false',
            );
            document.body.style.overflow = effectiveOpen ? 'hidden' : '';

            if (effectiveOpen) {
              if (closeBtn) {
                closeBtn.focus();
              }
              if (typeof Drupal.announce === 'function') {
                Drupal.announce(Drupal.t('Navigation drawer opened.'));
              }
            } else if (restoreFocus) {
              openBtn.focus();
              if (typeof Drupal.announce === 'function') {
                Drupal.announce(Drupal.t('Navigation drawer closed.'));
              }
            }
          };

          syncInert();

          const onOpenClick = () => setOpen(true, false);
          const onCloseClick = () => setOpen(false, true);
          const onBackdropClick = () => setOpen(false, true);
          const onKeydown = (event) => {
            if (event.key === 'Escape' && rail.dataset.drawerOpen === 'true') {
              setOpen(false, true);
            }
          };
          const onMediaChange = () => {
            if (media.matches && rail.dataset.drawerOpen === 'true') {
              setOpen(false, false);
            } else {
              syncInert();
            }
          };
          const onRailClick = (event) => {
            const target = event.target;
            if (
              target instanceof Element &&
              target.closest('a[href]') &&
              rail.dataset.drawerOpen === 'true'
            ) {
              setOpen(false, false);
            }
          };

          openBtn.addEventListener('click', onOpenClick);
          if (closeBtn) {
            closeBtn.addEventListener('click', onCloseClick);
          }
          backdrop.addEventListener('click', onBackdropClick);
          document.addEventListener('keydown', onKeydown);
          media.addEventListener('change', onMediaChange);
          rail.addEventListener('click', onRailClick);

          cleanups.push(() => {
            openBtn.removeEventListener('click', onOpenClick);
            if (closeBtn) {
              closeBtn.removeEventListener('click', onCloseClick);
            }
            backdrop.removeEventListener('click', onBackdropClick);
            document.removeEventListener('keydown', onKeydown);
            media.removeEventListener('change', onMediaChange);
            rail.removeEventListener('click', onRailClick);
            rail.inert = false;
            document.body.style.overflow = '';
          });
        }

        if (mobileBar && typeof ResizeObserver === 'function') {
          const syncOffset = () => {
            const height = mobileBar.getBoundingClientRect().height;
            const viewportHeight = document.documentElement.clientHeight;
            const inFlow = height > 0 && height * 4 >= viewportHeight;
            mobileBar.classList.toggle('cf-mobile-bar--in-flow', inFlow);
            const padding = !inFlow && height > 0 ? Math.ceil(height + 16) : 16;
            document.documentElement.style.setProperty(
              '--cf-header-scroll-padding',
              `${padding}px`,
            );
          };
          syncOffset();
          const ro = new ResizeObserver(syncOffset);
          ro.observe(mobileBar);
          window.addEventListener('resize', syncOffset);
          cleanups.push(() => {
            ro.disconnect();
            window.removeEventListener('resize', syncOffset);
            mobileBar.classList.remove('cf-mobile-bar--in-flow');
          });
        }

        // 2. Contextual Document Outline & Section Spy inside the rail.
        const tocSection = shell.querySelector('[data-cf-rail-toc]');
        const tocList = shell.querySelector('[data-cf-rail-toc-list]');
        const main = shell.querySelector('#main-content');
        const hasNativeToc = Boolean(
          main?.querySelector('nav[aria-label="On this page"], .toc'),
        );
        if (tocSection && tocList && main && !hasNativeToc) {
          const headings = Array.from(main.querySelectorAll('h2, h3')).filter(
            (h) =>
              !h.closest('.visually-hidden') &&
              !h.querySelector('a[href]') &&
              !h.closest(
                '.views-row, .cf-node--teaser, .journal-card, .tutorial-card, .project-card',
              ) &&
              h.textContent.trim(),
          );
          if (headings.length >= 2) {
            const usedIds = new Set();
            const linksById = new Map();
            tocList.textContent = '';

            headings.forEach((heading) => {
              if (!heading.id) {
                heading.id = slugify(heading.textContent.trim(), usedIds);
              }
              const li = document.createElement('li');
              const link = document.createElement('a');
              link.href = `#${heading.id}`;
              link.textContent = heading.textContent.trim();
              link.className =
                heading.tagName === 'H3'
                  ? 'cf-rail-toc__link cf-rail-toc__link--sub'
                  : 'cf-rail-toc__link';
              li.appendChild(link);
              tocList.appendChild(li);
              linksById.set(heading.id, link);
            });
            tocSection.hidden = false;

            if (typeof IntersectionObserver === 'function') {
              const setCurrent = (id) => {
                linksById.forEach((link, key) => {
                  if (key === id) {
                    link.setAttribute('aria-current', 'location');
                  } else {
                    link.removeAttribute('aria-current');
                  }
                });
              };
              const io = new IntersectionObserver(
                (entries) => {
                  const visible = entries.find((entry) => entry.isIntersecting);
                  if (visible && visible.target.id) {
                    setCurrent(visible.target.id);
                  }
                },
                { rootMargin: '-15% 0px -70% 0px', threshold: 0 },
              );
              headings.forEach((heading) => io.observe(heading));
              cleanups.push(() => io.disconnect());
            }
          } else {
            tocSection.hidden = true;
          }
        }

        shell._cfCleanup = () => {
          cleanups.forEach((fn) => fn());
        };
      });

      // 3. Accessible code block copy buttons (skip when HighlightJS copy owns them).
      const hasExternalCodeCopy =
        typeof window.CopyButtonPlugin === 'function' ||
        Boolean(
          document.querySelector(
            'script[src*="highlightjs-copy"], link[href*="highlightjs-copy"]',
          ),
        );
      const codeBlocks = once('circuitfolio-code-copy', 'main pre', context);
      codeBlocks.forEach((pre, index) => {
        if (
          hasExternalCodeCopy ||
          !pre.querySelector('code') ||
          pre.closest('.hljs-copy-wrapper') ||
          pre.querySelector('.hljs-copy-button') ||
          pre.querySelector('code.hljs') ||
          pre.hasAttribute('data-cf-no-copy')
        ) {
          return;
        }
        const wrapper = document.createElement('div');
        wrapper.className = 'cf-code-wrap';
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'cf-code-copy';
        button.textContent = Drupal.t('Copy');
        button.setAttribute(
          'aria-label',
          Drupal.t('Copy code block @num', { '@num': index + 1 }),
        );
        button.addEventListener('click', () => {
          const text = pre.textContent || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(
              () => {
                button.textContent = Drupal.t('Copied');
                if (typeof Drupal.announce === 'function') {
                  Drupal.announce(Drupal.t('Code copied to clipboard.'));
                }
                window.setTimeout(() => {
                  button.textContent = Drupal.t('Copy');
                }, 1800);
              },
              () => {
                button.textContent = Drupal.t('Copy failed');
              },
            );
          }
        });
        wrapper.insertBefore(button, pre);
      });
    },

    detach(context, settings, trigger) {
      if (trigger !== 'unload') {
        return;
      }
      const root = context === document ? document : context;
      if (!root || typeof root.querySelectorAll !== 'function') {
        return;
      }
      root.querySelectorAll('.cf-shell').forEach((shell) => {
        if (typeof shell._cfCleanup === 'function') {
          shell._cfCleanup();
          delete shell._cfCleanup;
        }
      });
      once.remove('circuitfolio-shell', '.cf-shell', context);
      once.remove('circuitfolio-code-copy', 'main pre', context);
    },
  };
})(Drupal, once);
