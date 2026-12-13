(() => {
  'use strict';

  const forceTopIfNoHash = () => {
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  };

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  forceTopIfNoHash();
  window.addEventListener('DOMContentLoaded', forceTopIfNoHash);
  window.addEventListener('load', () => {
    forceTopIfNoHash();
    window.setTimeout(forceTopIfNoHash, 50);
  });
  window.addEventListener('pageshow', forceTopIfNoHash);

  // Smooth-scroll in-page anchor links without polluting URL hash (so "Open external browser" always opens at top)
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;
      event.preventDefault();
      if (targetId === '#inicio') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.getElementById('site-header');
  const motionToggle = document.getElementById('motion-toggle');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const toastEl = document.getElementById('toast');

  // 1. Generate subtle starfield particles
  const starfield = document.getElementById('starfield');
  if (starfield) {
    const fragment = document.createDocumentFragment();
    const starCount = 42;
    for (let i = 0; i < starCount; i++) {
      const star = document.createElement('span');
      star.className = 'star';
      star.style.left = `${(i * 37 + 13) % 100}%`;
      star.style.top = `${(i * 53 + 7) % 100}%`;
      star.style.setProperty('--twinkle-dur', `${3 + (i % 5)}s`);
      if (i % 3 === 0) {
        star.style.width = '3px';
        star.style.height = '3px';
      }
      fragment.appendChild(star);
    }
    starfield.appendChild(fragment);
  }

  // 2. Sticky header scroll state
  const updateHeaderOnScroll = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  // 3. Motion Pause / Play toggle (WCAG 2.2.2 compliance for persistent ambient animations)
  if (motionToggle) {
    let paused = false;
    motionToggle.addEventListener('click', () => {
      paused = !paused;
      document.body.classList.toggle('motion-paused', paused);
      const icon = motionToggle.querySelector('.motion-icon');
      const label = motionToggle.querySelector('.motion-label');
      if (icon) icon.textContent = paused ? '▶' : '⏸';
      if (label) label.textContent = paused ? 'Animar' : 'Pausar';
      motionToggle.setAttribute(
        'aria-label',
        paused ? 'Ativar animações decorativas' : 'Pausar animações decorativas'
      );
    });
  }

  // 4. Mobile drawer toggle
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isExpanded = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isExpanded));
      mobileDrawer.hidden = isExpanded;
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileDrawer.hidden = true;
      });
    });
  }

  // 5. Scroll reveal fallback for browsers without native CSS scroll-driven animations
  const supportsViewTimeline = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  if (!supportsViewTimeline && !prefersReducedMotion) {
    const revealItems = document.querySelectorAll('.reveal-on-scroll');
    revealItems.forEach((el) => el.classList.add('js-reveal-pending'));

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('js-reveal-pending');
            entry.target.classList.add('js-reveal-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealItems.forEach((el) => observer.observe(el));
  }

  // 6b. Depth-emerge reveal for Jornadas header ("vem de trás")
  const depthHeaders = document.querySelectorAll('.section-header-depth');
  if (depthHeaders.length > 0 && !prefersReducedMotion) {
    depthHeaders.forEach((el) => el.classList.add('js-depth-pending'));
    const depthObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('js-depth-pending');
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    depthHeaders.forEach((el) => depthObserver.observe(el));
  }

  // 7. Smooth Number pop-in on metric counters
  const setDigits = (group, str) => {
    group.classList.remove('is-animating');
    group.replaceChildren();
    const chars = str.split('');
    chars.forEach((ch, i) => {
      const span = document.createElement('span');
      span.className = 't-digit';
      span.textContent = ch === ' ' ? '\u00A0' : ch;
      if (i === chars.length - 2) span.dataset.stagger = '1';
      else if (i === chars.length - 1) span.dataset.stagger = '2';
      group.appendChild(span);
    });
    void group.offsetHeight;
    group.classList.add('is-animating');
  };

  const counters = document.querySelectorAll('.counter');
  if (counters.length > 0 && !prefersReducedMotion) {
    const counterObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            const target = el.dataset.target || '';
            const prefix = el.dataset.prefix || '';
            const suffix = el.dataset.suffix || '';
            window.setTimeout(() => {
              setDigits(el, `${prefix}${target}${suffix}`);
            }, 260);
            obs.unobserve(el);
          }
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach((counter) => counterObserver.observe(counter));
  }

  // 8. Category filtering for Programas & Conteúdos
  const filterButtons = document.querySelectorAll('.filter-btn');
  const programCards = document.querySelectorAll('.program-card');

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      programCards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.hidden = !match;
        if (match) {
          card.classList.remove('js-reveal-pending');
          card.classList.add('js-reveal-visible', 'filter-revealed');
        }
      });
    });
  });

  // 9. Copy-to-clipboard for Disparos e Avisos number
  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2600);
  };

  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        showToast(`Número ${text} copiado!`);
      } catch {
        showToast(`Número oficial: ${text}`);
      }
    });
  });

  // 9. Animated Lotus Logo (exact petal bloom + rays + glow)
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const wide = 'M200 220C166 206 160 172 200 120C240 172 234 206 200 220Z';
  const mid = 'M200 220C168 202 164 168 200 124C236 168 232 202 200 220Z';
  const nar = 'M200 220C170 200 166 160 200 112C234 160 230 200 200 220Z';
  const big = 'M200 220C176 196 172 158 200 102C228 158 224 196 200 220Z';
  const small = 'M200 220C184 205 182 178 200 150C218 178 216 205 200 220Z';
  const petalLayers = [
    [wide, -80, -24, 0],
    [wide, 80, 24, 0],
    [mid, -54, -16, 0.18],
    [mid, 54, 16, 0.18],
    [nar, -28, -8, 0.36],
    [nar, 28, 8, 0.36],
    [big, 0, 0, 0.54],
    [small, 0, 0, 0.72]
  ];
  const rayLens = [30, 18, 38, 22, 34, 16, 42];

  document.querySelectorAll('[data-lotus]').forEach((lotus) => {
    const pg = lotus.querySelector('.lotus-petals');
    const rg = lotus.querySelector('.lotus-rays');
    if (!pg || !rg) return;

    petalLayers.forEach((l) => {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', l[0]);
      p.setAttribute('class', 'lotus-p');
      p.style.cssText = `--a:${l[1]}deg;--c:${l[2]}deg;--d:${l[3]}s`;
      pg.appendChild(p);
    });

    let n = 0;
    for (let a = -84; a <= 84; a += 12) {
      const len = rayLens[n % rayLens.length];
      const ln = document.createElementNS(SVG_NS, 'line');
      ln.setAttribute('x1', '200');
      ln.setAttribute('y1', '90');
      ln.setAttribute('x2', '200');
      ln.setAttribute('y2', String(90 - len));
      ln.setAttribute('pathLength', '1');
      ln.setAttribute('class', 'lotus-r');
      ln.style.cssText = `transform:rotate(${a}deg);--rd:${0.8 + (Math.abs(a) / 84) * 0.7}s`;
      rg.appendChild(ln);
      n++;
    }

    const triggerTarget = lotus.closest('.brand-logo') || lotus;
    let pointerType = '';
    const setOpen = (v) => {
      lotus.classList.toggle('open', v);
      triggerTarget.classList.toggle('is-blooming', v);
      if (lotus.tagName === 'BUTTON') {
        lotus.setAttribute('aria-pressed', String(v));
      }
    };

    // Bloom open automatically on load (PC & mobile) and stay open
    requestAnimationFrame(() => {
      window.setTimeout(() => setOpen(true), 120);
    });

    if (lotus.tagName === 'BUTTON') {
      triggerTarget.addEventListener('pointerdown', (e) => {
        pointerType = e.pointerType;
      });
      triggerTarget.addEventListener('click', () => {
        if (pointerType !== 'mouse') setOpen(!lotus.classList.contains('open'));
      });
    }
  });

  // 10. WhatsApp FAB click ripple animation
  const whatsappFab = document.querySelector('.whatsapp-fab');
  if (whatsappFab) {
    whatsappFab.addEventListener('click', () => {
      whatsappFab.classList.remove('is-clicked');
      void whatsappFab.offsetWidth;
      whatsappFab.classList.add('is-clicked');
    });
    whatsappFab.addEventListener('animationend', () => {
      whatsappFab.classList.remove('is-clicked');
    });
  }
  // 11. Light / Dark theme toggle
  const THEME_KEY = 'paula-correia-theme';
  const themeButtons = [
    document.getElementById('theme-toggle'),
    document.getElementById('theme-toggle-mobile')
  ].filter(Boolean);

  const applyTheme = (theme) => {
    const isLight = theme === 'light';
    if (isLight) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    themeButtons.forEach((btn) => {
      btn.setAttribute(
        'aria-label',
        isLight ? 'Alternar para tema escuro' : 'Alternar para tema claro'
      );
      btn.setAttribute('aria-pressed', String(isLight));
    });
  };

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === 'light') applyTheme('light');
  } catch {
    // Ignore storage access errors
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTheme = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(THEME_KEY, nextTheme);
      } catch {
        // Ignore storage access errors
      }
    });
  });
})();
