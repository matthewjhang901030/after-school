/**
 * Stats page stub (M2). Full implementation in M11.
 * @namespace App.pages.stats
 */
(function () {
  'use strict';
  const App = (window.App = window.App || {});
  App.pages = App.pages || {};

  let _root = null;

  function mount(root) {
    _root = root;
    const { el } = App.dom;
    const t = App.i18n ? App.i18n.t.bind(App.i18n) : function (k) { return k; };

    root.replaceChildren(
      el('main', { className: 'page-container', role: 'main', id: 'main-content' }, [
        el('div', { className: 'page-header' }, [
          el('h1', { className: 'page-title', text: t('stats.title') }),
        ]),
        el('div', { className: 'surface-card liquid-glass' }, [
          el('p', { className: 'text-muted', style: 'margin: 0;', text: t('empty.stats') }),
        ]),
      ])
    );
  }

  function unmount() { _root = null; }

  App.pages.stats = { mount, unmount };
})();
