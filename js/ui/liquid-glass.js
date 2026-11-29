/**
 * WWDC25 Liquid Glass interactive optical layer (file:// classic IIFE).
 * - Pointer-tracked inner illumination (--px / --py) on .liquid-glass / .liquid-glass-thick
 * - Sliding .liquid-lens-pill indicator for floating dock & desktop rail
 * - Adaptive scrolled shadow (.is-over-content) on fixed glass chrome
 * - Morph-in-place popover helper (App.glass.bindPopover)
 * - Blur token setter (--lg-blur, 2–20px) & Calm Mode attribute sync (data-calm-mode)
 * @namespace App.glass
 */
(function () {
  'use strict';

  const App = (window.App = window.App || {});
  let _initialized = false;
  let _activeSurface = null;

  const MIN_BLUR = 2;
  const MAX_BLUR = 20;
  const DEFAULT_BLUR = 7;

  function clampBlur(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return DEFAULT_BLUR;
    return Math.max(MIN_BLUR, Math.min(MAX_BLUR, n));
  }

  /**
   * Apply blur value in px to :root (--lg-blur).
   * @param {number} px
   * @returns {number} clamped value
   */
  function applyBlur(px) {
    const clamped = clampBlur(px);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--lg-blur', clamped + 'px');
    }
    return clamped;
  }

  /**
   * Sync Calm Mode (安心模式) attribute on <html> so CSS & JS disable
   * .tube-breath, .dust-drift, and 3D card tilt immediately.
   * @param {boolean} enabled
   */
  function applyCalmMode(enabled) {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.setAttribute('data-calm-mode', enabled ? 'true' : 'false');
    }
  }

  /**
   * Returns true if animations/3D tilt should be suppressed (Calm Mode or reduced motion).
   * @returns {boolean}
   */
  function isMotionReduced() {
    if (typeof document !== 'undefined' && document.documentElement) {
      if (document.documentElement.getAttribute('data-calm-mode') === 'true') return true;
    }
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    }
    return false;
  }

  /**
   * Update sliding .liquid-lens-pill geometry inside any dock container.
   * @param {HTMLElement} container  Element containing .liquid-lens-pill and items
   * @param {HTMLElement|null} activeEl  Currently active button/link
   */
  function positionLens(container, activeEl) {
    if (!container) return;
    const pill = container.querySelector('.liquid-lens-pill');
    if (!pill) return;
    if (!activeEl) {
      pill.classList.remove('is-ready');
      return;
    }
    const cRect = container.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    if (!aRect || (aRect.width === 0 && aRect.height === 0)) {
      pill.classList.remove('is-ready');
      return;
    }
    const x = Math.round(aRect.left - cRect.left);
    const y = Math.round(aRect.top - cRect.top);
    pill.style.width = Math.round(aRect.width) + 'px';
    pill.style.height = Math.round(aRect.height) + 'px';
    pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    pill.classList.add('is-ready');
  }

  /**
   * Sync the main app navigation dock's sliding .liquid-lens-pill.
   */
  function syncNavLens() {
    if (typeof document === 'undefined') return;
    const navItems = document.getElementById('nav-items');
    if (!navItems) return;
    const active = navItems.querySelector('.nav-link.is-active');
    positionLens(navItems, active);
  }

  /**
   * Bind a trigger button and a .morph-popover element for accessible toggle,
   * Esc close, and outside-click close.
   * @param {HTMLElement} triggerEl
   * @param {HTMLElement} popoverEl
   * @returns {{ open: () => void, close: () => void, toggle: () => void, destroy: () => void }}
   */
  function bindPopover(triggerEl, popoverEl) {
    let isOpen = false;

    function open() {
      isOpen = true;
      popoverEl.classList.add('is-open');
      popoverEl.setAttribute('aria-hidden', 'false');
      triggerEl.setAttribute('aria-expanded', 'true');
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      popoverEl.classList.remove('is-open');
      popoverEl.setAttribute('aria-hidden', 'true');
      triggerEl.setAttribute('aria-expanded', 'false');
    }

    function toggle() {
      if (isOpen) close();
      else open();
    }

    function onTriggerClick(ev) {
      ev.stopPropagation();
      toggle();
    }

    function onDocClick(ev) {
      if (!isOpen) return;
      if (!popoverEl.contains(ev.target) && !triggerEl.contains(ev.target)) {
        close();
      }
    }

    function onDocKey(ev) {
      if (isOpen && ev.key === 'Escape') {
        close();
        if (typeof triggerEl.focus === 'function') triggerEl.focus();
      }
    }

    triggerEl.setAttribute('aria-expanded', 'false');
    popoverEl.setAttribute('aria-hidden', 'true');
    triggerEl.addEventListener('click', onTriggerClick);
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onDocKey);

    return {
      open,
      close,
      toggle,
      destroy() {
        triggerEl.removeEventListener('click', onTriggerClick);
        document.removeEventListener('click', onDocClick);
        document.removeEventListener('keydown', onDocKey);
      },
    };
  }

  function _updateScrollShadow() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const scrolled = (window.scrollY || 0) > 12;
    const nav = document.getElementById('app-nav');
    const hud = document.getElementById('game-hud');
    if (nav) nav.classList.toggle('is-over-content', scrolled);
    if (hud) hud.classList.toggle('is-over-content', scrolled);
  }

  function _onPointerMove(ev) {
    const target = ev.target && ev.target.closest
      ? ev.target.closest('.liquid-glass, .liquid-glass-thick, .flashcard-face')
      : null;

    if (_activeSurface && _activeSurface !== target) {
      _activeSurface.classList.remove('is-pointer-active');
    }
    _activeSurface = target;
    if (!target) return;

    const rect = target.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return;
    const x = Math.max(0, Math.min(rect.width, ev.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
    target.style.setProperty('--px', Math.round(x) + 'px');
    target.style.setProperty('--py', Math.round(y) + 'px');
    target.classList.add('is-pointer-active');
  }

  function _onPointerLeave() {
    if (_activeSurface) {
      _activeSurface.classList.remove('is-pointer-active');
      _activeSurface = null;
    }
  }

  /**
   * Initialize global pointer lighting, scroll shadow, and resize lens sync once.
   */
  function init() {
    if (_initialized || typeof document === 'undefined') return;
    _initialized = true;

    document.addEventListener('pointermove', _onPointerMove, { passive: true });
    document.addEventListener('pointerdown', _onPointerMove, { passive: true });
    document.addEventListener('pointerleave', _onPointerLeave, { passive: true });

    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', _updateScrollShadow, { passive: true });
      window.addEventListener('resize', syncNavLens, { passive: true });
      _updateScrollShadow();
    }
  }

  App.glass = {
    MIN_BLUR,
    MAX_BLUR,
    DEFAULT_BLUR,
    clampBlur,
    applyBlur,
    applyCalmMode,
    isMotionReduced,
    positionLens,
    syncNavLens,
    bindPopover,
    init,
  };
})();
