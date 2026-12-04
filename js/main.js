/* =================================================================
   main.js — page plumbing
   preloader · nav (scroll state, tuck, active pill) · mobile menu ·
   reveal-on-scroll · stat counters · local clock · contact helpers
   ================================================================= */
(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Stagger indices for CSS (chips, tools, giant letters) ---------- */
  document.querySelectorAll('.chips, .toolbox, .footer-giant').forEach(function (group) {
    Array.prototype.forEach.call(group.querySelectorAll('.chip, .tool, .ch'), function (el, i) {
      el.style.setProperty('--i', i);
    });
  });
  document.querySelectorAll('.hero-name .ch').forEach(function (el, i) { el.style.setProperty('--i', i); });

  /* ---------- Preloader ---------- */
  var preloader = document.getElementById('preloader');
  var heroName = document.querySelector('.hero-name');

  function start() {
    root.classList.remove('is-loading');
    root.classList.add('loaded');
    document.dispatchEvent(new Event('site:ready'));
    var letters = heroName ? heroName.querySelectorAll('.ch').length : 0;
    setTimeout(function () { if (heroName) heroName.classList.add('intro-done'); }, 1200 + letters * 55);
  }

  if (!preloader || root.classList.contains('no-preload') || reduceMotion) {
    if (preloader) preloader.remove();
    start();
  } else {
    var countEl = document.getElementById('preloaderCount');
    var t0 = performance.now(), DURATION = 1700;
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var fontsDone = false;
    fontsReady.then(function () { fontsDone = true; });
    setTimeout(function () { fontsDone = true; }, 3000); // never wait forever

    (function tick(now) {
      var p = Math.min((now - t0) / DURATION, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      var shown = Math.floor(eased * (fontsDone ? 100 : 92));
      countEl.textContent = shown;
      preloader.style.setProperty('--p', shown / 100);
      if (shown < 100) { requestAnimationFrame(tick); return; }
      try { sessionStorage.setItem('preloaded', '1'); } catch (e) {}
      setTimeout(function () {
        preloader.classList.add('done');
        setTimeout(start, 250);
        setTimeout(function () { preloader.remove(); }, 1200);
      }, 200);
    })(t0);
  }

  /* ---------- Nav: scrolled state, tuck away on scroll-down, progress, active pill ---------- */
  var nav = document.getElementById('nav');
  var progress = document.getElementById('progress');
  var links = Array.prototype.slice.call(document.querySelectorAll('#navLinks a'));
  var pill = document.getElementById('navPill');
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  var lastY = window.scrollY, ticking = false;
  var fabWrap = document.getElementById('fabWrap');
  var fab = document.getElementById('toTop');
  var fabPct = document.getElementById('fabPct');

  fab.addEventListener('click', function () {
    fab.classList.remove('launch'); void fab.offsetWidth; fab.classList.add('launch');
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    setTimeout(function () { fab.blur(); }, 400);
  });

  function movePill(link) {
    if (!link) { pill.style.opacity = 0; return; }
    var listRect = pill.parentElement.getBoundingClientRect();
    var r = link.getBoundingClientRect();
    pill.style.width = r.width + 'px';
    pill.style.transform = 'translateX(' + (r.left - listRect.left) + 'px)';
    pill.style.opacity = 1;
  }

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 20);
    var menuOpen = document.body.classList.contains('menu-open');
    nav.classList.toggle('tucked', !menuOpen && y > 400 && y > lastY + 2);
    if (y < lastY - 2 || y < 400) nav.classList.remove('tucked');
    lastY = y;

    var h = document.documentElement.scrollHeight - innerHeight;
    var ratio = h > 0 ? Math.min(y / h, 1) : 0;
    progress.style.transform = 'scaleX(' + ratio + ')';
    fab.style.setProperty('--p', ratio.toFixed(4));
    fabPct.textContent = Math.round(ratio * 100) + '%';
    fabWrap.classList.toggle('show', y > innerHeight * 0.6);

    var current = null;
    sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= innerHeight * 0.35) current = i; });
    links.forEach(function (a, i) { a.classList.toggle('active', i === current); });
    movePill(current === null ? null : links[current]);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Mobile menu ---------- */
  var menuBtn = document.getElementById('menuBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    mobileMenu.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) nav.classList.remove('tucked');
  }
  menuBtn.addEventListener('click', function () { setMenu(!document.body.classList.contains('menu-open')); });
  mobileMenu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Reveal on scroll ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      io.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .section-head, .contact-big, .footer-giant, .toolbox').forEach(function (el) { io.observe(el); });

  /* ---------- Count-up stats (after the intro) ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var fmt = function (v) { return v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }); };
    if (reduceMotion) { el.textContent = fmt(target); return; }
    var t0 = null, dur = 2000;
    (function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      el.textContent = fmt(target * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  document.addEventListener('site:ready', function () {
    setTimeout(function () { document.querySelectorAll('[data-count]').forEach(countUp); }, 700);
  });

  /* ---------- Local clock (IST) ---------- */
  var clock = document.getElementById('clock');
  var fmtTime;
  try { fmtTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }); } catch (e) {}
  function tick() { if (fmtTime) clock.textContent = 'Coimbatore, IN · ' + fmtTime.format(new Date()) + ' IST'; }
  tick(); setInterval(tick, 1000);

  /* ---------- Copy email ---------- */
  var EMAIL = 'imtharun01@gmail.com';
  var copyBtn = document.getElementById('copyBtn');
  copyBtn.addEventListener('click', function () {
    var label = copyBtn.querySelector('span');
    var done = function () {
      copyBtn.classList.add('copied');
      label.textContent = 'Copied!';
      setTimeout(function () { copyBtn.classList.remove('copied'); label.textContent = 'Copy'; }, 2000);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(done, function () { location.href = 'mailto:' + EMAIL; });
    else location.href = 'mailto:' + EMAIL;
  });

  /* ---------- Contact form → opens the visitor's email app ---------- */
  document.getElementById('contactForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = this.elements;
    var name = f.namedItem('name').value.trim();
    var subject = f.namedItem('subject').value.trim() || 'Hello from your portfolio';
    var msg = f.namedItem('message').value.trim();
    if (!name || !msg) { (name ? f.namedItem('message') : f.namedItem('name')).focus(); return; }
    location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(msg + '\n\n— ' + name);
  });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
