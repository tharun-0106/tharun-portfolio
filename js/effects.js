/* =================================================================
   effects.js — the "feel" layer
   custom cursor · magnetic buttons · rolling button labels ·
   interactive dot field · hero parallax + letter wave ·
   scroll-velocity marquee · card glow + 3D tilt ·
   text scramble · scroll-lit paragraph
   ================================================================= */
(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- Rolling button labels (text slides up on hover) ---------- */
  document.querySelectorAll('.btn').forEach(function (btn) {
    Array.prototype.slice.call(btn.childNodes).forEach(function (node) {
      if (node.nodeType !== 3 || !node.textContent.trim()) return;
      var text = node.textContent.trim();
      var outer = document.createElement('span');
      outer.className = 'btn-label';
      var inner = document.createElement('span');
      inner.textContent = text;
      inner.setAttribute('data-text', text);
      outer.appendChild(inner);
      btn.replaceChild(outer, node);
    });
    // Fill circle grows from where the pointer entered
    btn.addEventListener('pointerenter', function (e) {
      var r = btn.getBoundingClientRect();
      btn.style.setProperty('--bx', (e.clientX - r.left) + 'px');
      btn.style.setProperty('--by', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Hero letter wave on hover ---------- */
  var heroName = document.querySelector('.hero-name');
  if (heroName) {
    heroName.querySelectorAll('.ch').forEach(function (ch) {
      ch.addEventListener('pointerenter', function () {
        if (!heroName.classList.contains('intro-done') || reduceMotion) return;
        ch.classList.remove('wave');
        void ch.offsetWidth;
        ch.classList.add('wave');
      });
      ch.addEventListener('animationend', function (e) {
        if (e.animationName === 'charWave') ch.classList.remove('wave');
      });
    });
  }

  if (reduceMotion) return; // everything below is pure motion

  /* ---------- Custom cursor ---------- */
  if (finePointer) {
    var dot = document.createElement('div');
    var ring = document.createElement('div');
    var label = document.createElement('span');
    dot.className = 'cursor';
    ring.className = 'cursor-ring';
    ring.appendChild(label);
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    var mx = -100, my = -100, rx = -100, ry = -100;
    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      root.classList.add('has-cursor');
    }, { passive: true });
    document.addEventListener('pointerleave', function () { root.classList.remove('has-cursor'); });
    window.addEventListener('pointerdown', function () { ring.classList.add('down'); });
    window.addEventListener('pointerup', function () { ring.classList.remove('down'); });

    (function loop() {
      rx = lerp(rx, mx, 0.18); ry = lerp(ry, my, 0.18);
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)' + (ring.classList.contains('down') ? ' scale(.85)' : '');
      requestAnimationFrame(loop);
    })();

    document.addEventListener('pointerover', function (e) {
      var target = e.target.closest('[data-cursor], a, button, .layer, .apex-corner, input, textarea');
      ring.classList.remove('hover', 'label');
      dot.classList.remove('hidden');
      if (!target) return;
      var text = target.getAttribute('data-cursor');
      if (text) {
        label.textContent = text;
        ring.classList.add('label');
        dot.classList.add('hidden');
      } else if (!target.matches('input, textarea')) {
        ring.classList.add('hover');
      }
    });
  }

  /* ---------- Magnetic elements ---------- */
  if (finePointer) {
    document.querySelectorAll('.magnetic').forEach(function (el) {
      var strength = parseFloat(el.getAttribute('data-strength') || '0.35');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * strength;
        var y = (e.clientY - (r.top + r.height / 2)) * strength;
        el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------- Hero: spotlight + interactive dot field ---------- */
  var hero = document.getElementById('hero');
  var spot = document.getElementById('heroSpot');
  var canvas = document.getElementById('heroCanvas');
  var pointer = { x: -9999, y: -9999 };

  hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    spot.style.setProperty('--mx', pointer.x + 'px');
    spot.style.setProperty('--my', pointer.y + 'px');
  });
  hero.addEventListener('pointerleave', function () { pointer.x = pointer.y = -9999; });

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dots = [], W = 0, H = 0, dpr = 1, heroVisible = true;
    var colors = {};
    var GAP = 30, RADIUS = 150;

    function readColors() {
      var cs = getComputedStyle(root);
      colors.text = cs.getPropertyValue('--text').trim();
      colors.accent = cs.getPropertyValue('--accent').trim();
      colors.dim = root.getAttribute('data-theme') === 'light' ? 'rgba(24,22,16,' : 'rgba(255,255,255,';
    }

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.offsetWidth; H = hero.offsetHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      var gap = W < 600 ? 26 : GAP;
      for (var y = gap / 2; y < H; y += gap) {
        for (var x = gap / 2; x < W; x += gap) {
          dots.push({ bx: x, by: y, x: x, y: y, s: 0 });
        }
      }
    }

    function frame(t) {
      if (heroVisible) {
        ctx.clearRect(0, 0, W, H);
        var time = t * 0.0006;
        var hot = [];
        ctx.beginPath();
        for (var i = 0; i < dots.length; i++) {
          var d = dots[i];
          var dx = d.bx - pointer.x, dy = d.by - pointer.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          var tx = d.bx, ty = d.by, ts = 0;
          if (dist < RADIUS) {
            var f = 1 - dist / RADIUS;
            var push = f * f * 26;
            tx += (dx / (dist || 1)) * push;
            ty += (dy / (dist || 1)) * push;
            ts = f;
          }
          d.x = lerp(d.x, tx, 0.14); d.y = lerp(d.y, ty, 0.14); d.s = lerp(d.s, ts, 0.14);
          if (d.s > 0.05) { hot.push(d); continue; }
          var wave = 0.5 + 0.5 * Math.sin(time * 3 + d.bx * 0.012 + d.by * 0.018);
          var r = 0.7 + wave * 0.5;
          ctx.moveTo(d.x + r, d.y);
          ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
        }
        ctx.fillStyle = colors.dim + '0.16)';
        ctx.fill();

        ctx.fillStyle = colors.accent;
        for (var j = 0; j < hot.length; j++) {
          var h = hot[j];
          ctx.globalAlpha = 0.25 + h.s * 0.75;
          ctx.beginPath();
          ctx.arc(h.x, h.y, 1 + h.s * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      requestAnimationFrame(frame);
    }

    readColors(); build();
    window.addEventListener('resize', build);
    document.addEventListener('themechange', function () { setTimeout(readColors, 0); });
    new IntersectionObserver(function (es) { heroVisible = es[0].isIntersecting; }).observe(hero);
    requestAnimationFrame(frame);
  }

  /* ---------- Hero parallax on scroll ---------- */
  var heroBottom = document.querySelector('.hero-bottom');
  function heroParallax() {
    var y = window.scrollY;
    if (y > innerHeight * 1.2) return;
    if (heroName) {
      heroName.style.transform = 'translate3d(0,' + (y * 0.35) + 'px,0)';
      heroName.style.opacity = clamp(1 - y / (innerHeight * 0.9), 0, 1);
    }
    if (heroBottom) heroBottom.style.transform = 'translate3d(0,' + (y * 0.12) + 'px,0)';
  }
  window.addEventListener('scroll', heroParallax, { passive: true });

  /* ---------- Scroll-velocity marquee ---------- */
  var marquee = document.querySelector('.marquee');
  if (marquee) {
    var track = marquee.querySelector('.marquee-track');
    var group = marquee.querySelector('.marquee-group');
    var mxPos = 0, dir = -1, lastY = window.scrollY, skew = 0, boost = 0, mVisible = true;
    new IntersectionObserver(function (es) { mVisible = es[0].isIntersecting; }).observe(marquee);
    (function tick() {
      var y = window.scrollY, dy = y - lastY; lastY = y;
      if (dy !== 0) dir = dy > 0 ? -1 : 1;
      boost = lerp(boost, Math.min(Math.abs(dy), 80), 0.1);
      skew = lerp(skew, clamp(-dy * 0.25, -12, 12), 0.12);
      if (mVisible) {
        var gw = group.offsetWidth;
        mxPos += (0.7 + boost * 0.35) * dir;
        if (mxPos <= -gw) mxPos += gw;
        if (mxPos > 0) mxPos -= gw;
        track.style.transform = 'translate3d(' + mxPos + 'px,0,0) skewX(' + skew + 'deg)';
      }
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- Pointer-follow glow + 3D tilt ---------- */
  document.querySelectorAll('.work, .stat').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--x', (e.clientX - r.left) + 'px');
      el.style.setProperty('--y', (e.clientY - r.top) + 'px');
    });
  });
  if (finePointer) {
    document.querySelectorAll('.work-media').forEach(function (m) {
      m.addEventListener('pointermove', function (e) {
        var r = m.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        m.style.setProperty('--rx', (-py * 10).toFixed(2) + 'deg');
        m.style.setProperty('--ry', (px * 12).toFixed(2) + 'deg');
      });
      m.addEventListener('pointerleave', function () {
        m.style.setProperty('--rx', '0deg');
        m.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Text scramble (section labels decode when revealed) ---------- */
  var GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEFabcdef';
  function scramble(el) {
    var final = el.getAttribute('data-text') || el.textContent;
    el.setAttribute('data-text', final);
    var queue = [];
    for (var i = 0; i < final.length; i++) {
      var start = Math.floor(i * 0.9 + Math.random() * 8);
      queue.push({ to: final[i], start: start, end: start + 6 + Math.floor(Math.random() * 10) });
    }
    var frameN = 0;
    (function update() {
      var out = '', done = 0;
      for (var j = 0; j < queue.length; j++) {
        var q = queue[j];
        if (frameN >= q.end || q.to === ' ') { out += q.to; done++; }
        else if (frameN >= q.start) out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        else out += ' ';
      }
      el.textContent = out;
      frameN++;
      if (done < queue.length) requestAnimationFrame(update);
    })();
  }
  var scrambleIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      scramble(en.target);
      scrambleIO.unobserve(en.target);
    });
  }, { threshold: 0.8 });
  document.querySelectorAll('[data-scramble]').forEach(function (el) { scrambleIO.observe(el); });

  /* ---------- Scroll-lit paragraph (words light up as you read) ---------- */
  var lit = document.querySelector('[data-scroll-lit]');
  if (lit) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span');
            s.className = 'w';
            s.textContent = part;
            frag.appendChild(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    })(lit);
    var words = lit.querySelectorAll('.w');
    function lightUp() {
      var r = lit.getBoundingClientRect();
      var p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.3), 0, 1);
      var n = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('lit', i < n);
    }
    window.addEventListener('scroll', lightUp, { passive: true });
    lightUp();
  }
})();
