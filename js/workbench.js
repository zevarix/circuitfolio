/**
 * @file
 * Circuitfolio Precision Workbench interactive behaviors.
 *
 * Provides:
 * - Accessible mobile slide-over rail drawer (Escape, backdrop, focus return).
 * - Dynamic sticky-bar scroll-padding synchronization (WCAG 2.4.11).
 * - Contextual document outline & section spy in the persistent rail.
 * - Accessible code-block copy buttons with polite Drupal.announce() feedback.
 * - Keyboard-accessible scrollable wrappers for wide data tables.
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
    attach(context, settings) {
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
        const railScroll = shell.querySelector('.cf-rail__scroll');
        const main = shell.querySelector('#main-content');
        const hasNativeToc = Boolean(
          main?.querySelector('nav[aria-label="On this page"], .toc'),
        );
        if (tocSection && tocList && main && !hasNativeToc) {
          const depth =
            main.getAttribute('data-cf-rail-toc-depth') === '3'
              ? 'h2, h3'
              : 'h2';
          const headings = Array.from(main.querySelectorAll(depth)).filter(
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
            const spyItems = [];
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
              spyItems.push({ id: heading.id, heading, link });
            });
            tocSection.hidden = false;

            let activeId = null;
            let rafId = 0;

            const keepLinkVisible = (link) => {
              if (
                !railScroll ||
                railScroll.scrollHeight <= railScroll.clientHeight
              ) {
                return;
              }
              const containerRect = railScroll.getBoundingClientRect();
              const itemRect = link.getBoundingClientRect();
              const pad = 20;
              if (itemRect.top < containerRect.top + pad) {
                railScroll.scrollTop -= containerRect.top + pad - itemRect.top;
              } else if (itemRect.bottom > containerRect.bottom - pad) {
                railScroll.scrollTop +=
                  itemRect.bottom - (containerRect.bottom - pad);
              }
            };

            const setCurrent = (nextId, scrollRail = true) => {
              if (!nextId || nextId === activeId) {
                return;
              }
              activeId = nextId;
              let activeLink = null;
              spyItems.forEach((item) => {
                if (item.id === activeId) {
                  item.link.setAttribute('aria-current', 'location');
                  activeLink = item.link;
                } else {
                  item.link.removeAttribute('aria-current');
                }
              });
              if (scrollRail && activeLink) {
                keepLinkVisible(activeLink);
              }
            };

            const getThreshold = () => {
              const rootStyle = getComputedStyle(document.documentElement);
              const displace =
                parseFloat(
                  rootStyle.getPropertyValue('--drupal-displace-offset-top'),
                ) || 0;
              const headerOffset =
                parseFloat(
                  rootStyle.getPropertyValue('--cf-header-scroll-padding'),
                ) || 0;
              return (
                displace +
                headerOffset +
                Math.min(140, Math.round(window.innerHeight * 0.2))
              );
            };

            const updateSpy = () => {
              rafId = 0;
              const atBottom =
                window.innerHeight + window.scrollY >=
                document.documentElement.scrollHeight - 4;
              if (atBottom) {
                setCurrent(spyItems[spyItems.length - 1].id);
                return;
              }
              const threshold = getThreshold();
              let current = spyItems[0].id;
              for (let i = 0; i < spyItems.length; i += 1) {
                if (
                  spyItems[i].heading.getBoundingClientRect().top <= threshold
                ) {
                  current = spyItems[i].id;
                } else {
                  break;
                }
              }
              setCurrent(current);
            };

            const scheduleSpy = () => {
              if (!rafId) {
                rafId = window.requestAnimationFrame(updateSpy);
              }
            };

            const onHashChange = () => {
              const hashId = window.location.hash.slice(1);
              if (hashId && spyItems.some((item) => item.id === hashId)) {
                setCurrent(hashId);
              }
              scheduleSpy();
            };

            window.addEventListener('scroll', scheduleSpy, { passive: true });
            window.addEventListener('resize', scheduleSpy, { passive: true });
            window.addEventListener('hashchange', onHashChange);

            cleanups.push(() => {
              window.removeEventListener('scroll', scheduleSpy);
              window.removeEventListener('resize', scheduleSpy);
              window.removeEventListener('hashchange', onHashChange);
              if (rafId) {
                window.cancelAnimationFrame(rafId);
              }
            });

            updateSpy();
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
        settings?.enableCopyButton === true ||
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

      // 4. Keyboard-accessible scrollable wrappers for wide tables.
      const tables = once('circuitfolio-table-scroll', 'main table', context);
      tables.forEach((table) => {
        if (
          table.closest(
            '.cf-table-wrap, .journal-table-wrap, .tabledrag-processed, form',
          ) ||
          table.hasAttribute('data-cf-no-scroll-wrap')
        ) {
          return;
        }
        const wrap = document.createElement('div');
        wrap.className = 'cf-table-wrap';
        table.parentNode.insertBefore(wrap, table);
        wrap.appendChild(table);

        const captionText = table.querySelector('caption')?.textContent?.trim();
        const label = captionText
          ? Drupal.t('Scrollable table: @caption', { '@caption': captionText })
          : Drupal.t('Scrollable data table');

        const syncScrollable = () => {
          const overflows = wrap.scrollWidth > wrap.clientWidth + 1;
          if (overflows) {
            wrap.setAttribute('tabindex', '0');
            wrap.setAttribute('role', 'region');
            wrap.setAttribute('aria-label', label);
          } else {
            wrap.removeAttribute('tabindex');
            wrap.removeAttribute('role');
            wrap.removeAttribute('aria-label');
          }
        };

        syncScrollable();
        if (typeof window.ResizeObserver === 'function') {
          const observer = new window.ResizeObserver(syncScrollable);
          observer.observe(wrap);
          observer.observe(table);
          wrap._cfCleanup = () => observer.disconnect();
        }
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
      root.querySelectorAll('.cf-shell, .cf-table-wrap').forEach((node) => {
        if (typeof node._cfCleanup === 'function') {
          node._cfCleanup();
          delete node._cfCleanup;
        }
      });
      once.remove('circuitfolio-shell', '.cf-shell', context);
      once.remove('circuitfolio-code-copy', 'main pre', context);
      once.remove('circuitfolio-table-scroll', 'main table', context);
    },
  };
})(Drupal, once);
