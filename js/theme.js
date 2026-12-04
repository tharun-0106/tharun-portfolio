/* =================================================================
   theme.js — light / dark toggle
   - remembers the visitor's choice (localStorage)
   - follows the OS setting until a choice is made
   - circular "ink spill" reveal using the View Transitions API
   - keyboard shortcut: T
   ================================================================= */
(function () {
  var root = document.documentElement;
  var toggle = document.getElementById('themeToggle');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY = 'portfolio-theme';

  function setMeta(theme) {
    if (metaTheme) metaTheme.setAttribute('content', theme === 'light' ? '#f4f2ec' : '#0a0a0b');
  }

  function applyTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    setMeta(theme);
    if (persist) { try { localStorage.setItem(KEY, theme); } catch (e) {} }
    document.dispatchEvent(new CustomEvent('themechange', { detail: theme }));
  }

  function switchTheme(x, y) {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (!document.startViewTransition || reduceMotion) { applyTheme(next, true); return; }

    var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    var transition = document.startViewTransition(function () { applyTheme(next, true); });
    transition.ready.then(function () {
      root.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    });
  }

  function fromToggle() {
    var b = toggle.getBoundingClientRect();
    switchTheme(b.left + b.width / 2, b.top + b.height / 2);
  }

  setMeta(root.getAttribute('data-theme'));
  toggle.addEventListener('click', fromToggle);

  document.addEventListener('keydown', function (e) {
    if (e.key !== 't' && e.key !== 'T') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target;
    var tag = (t.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || t.isContentEditable) return;
    fromToggle();
  });

  window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'light' : 'dark', false);
  });
})();
