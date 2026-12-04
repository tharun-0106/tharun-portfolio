/* =================================================================
   projects.js — live behaviour for each project mockup
   01 LedgerLine terminal · 02 Apex Atlas HUD · 03 AI RAG chat ·
   04 Ambient mixer · 05 Clipr counters
   ================================================================= */
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function rand(seed) { // small deterministic PRNG so mockups look the same every load
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }
  function whenVisible(el, cb) {
    var state = { visible: false };
    new IntersectionObserver(function (es) {
      state.visible = es[0].isIntersecting;
      if (state.visible && cb) cb();
    }, { threshold: 0.2 }).observe(el);
    return state;
  }

  /* ---------- Clicking a mockup opens the project's primary link ---------- */
  document.querySelectorAll('.work-media').forEach(function (media) {
    media.addEventListener('click', function (e) {
      if (e.target.closest('.layer, .apex-corner')) return;
      var link = media.closest('.work').querySelector('.work-links a');
      if (link) window.open(link.href, '_blank', 'noopener');
    });
  });

  /* ---------- 01 LedgerLine: chaos feed + hash-chain backdrop ---------- */
  var term = document.getElementById('termLines');
  if (term) {
    var faults = ['psp.timeout', 'api.crash.post_rpc', 'psp.webhook_dup', 'relay.crash', 'client.retry', 'psp.500_after_success', 'broker.partition', 'psp.webhook_out_of_order', 'api.crash.pre_rpc', 'journal.tamper', 'client.concurrent_dup', 'sweeper.delay'];
    var lines = [];
    for (var i = 0; i < 14; i++) {
      var seed = 487 + i;
      var mode = seed % 2 ? 'rowlock' : 'singlewriter';
      var f = faults[i % faults.length];
      var n = 140 + ((seed * 37) % 60);
      lines.push('<p><span class="t-dim">seed ' + seed + '/500</span> <span class="t-acc">' + mode + '</span> inject <span class="t-warn">' + f + '</span></p>');
      if (f === 'journal.tamper') {
        lines.push('<p><span class="t-dim">  └</span> <span class="t-red">hash mismatch @ seg 12</span> → tamper <span class="t-ok">detected ✓</span></p>');
      } else {
        lines.push('<p><span class="t-dim">  └</span> ' + n + ' faults · invariants I1–I8 <span class="t-ok">✓ ok</span> · linearizable <span class="t-ok">✓</span></p>');
      }
    }
    var html = lines.join('');
    term.innerHTML = html + html; // duplicated for a seamless loop
  }

  var ticks = document.getElementById('ledgerTicks');
  if (ticks) {
    var r1 = rand(42), hex = '0123456789abcdef', rows = [];
    function h(len) { var s = ''; for (var k = 0; k < len; k++) s += hex[Math.floor(r1() * 16)]; return s; }
    for (var row = 0; row < 40; row++) rows.push(h(8) + ' → ' + h(8) + '   dr ' + h(4) + '  cr ' + h(4) + '   ' + h(12));
    ticks.textContent = rows.join('\n');
  }

  /* ---------- 02 Apex Atlas: countdown + corner inspector ---------- */
  var cd = document.getElementById('apexCountdown');
  if (cd) {
    var cdEnd = Date.now() + (5 * 86400 + 14 * 3600 + 22 * 60 + 41) * 1000;
    var cdTick = function () {
      var s = Math.max(0, Math.floor((cdEnd - Date.now()) / 1000));
      cd.textContent = pad(Math.floor(s / 86400)) + 'd ' + pad(Math.floor(s % 86400 / 3600)) + 'h ' + pad(Math.floor(s % 3600 / 60)) + 'm ' + pad(s % 60) + 's';
    };
    cdTick(); setInterval(cdTick, 1000);
  }

  var corners = Array.prototype.slice.call(document.querySelectorAll('.apex-corner'));
  var hud = document.getElementById('apexCornerInfo');
  if (corners.length && hud) {
    var info = [
      'T1 · RIGHT · MEDIUM', 'T2 · RIGHT · SHARP', 'T3 · LEFT · HAIRPIN', 'T4 · RIGHT · FAST',
      'T5 · LEFT · MEDIUM', 'T6 · RIGHT · SHARP', 'T7 · LEFT · FAST'
    ];
    var current = 1, hovering = false;
    var setHot = function (idx) {
      corners.forEach(function (c, j) { c.classList.toggle('hot', j === idx); });
      hud.textContent = info[idx] || '';
      current = idx;
    };
    corners.forEach(function (c, idx) {
      c.addEventListener('pointerenter', function () { hovering = true; setHot(idx); });
      c.addEventListener('pointerleave', function () { hovering = false; });
    });
    setHot(1);
    if (!reduceMotion) setInterval(function () { if (!hovering) setHot((current + 1) % corners.length); }, 1700);
  }

  /* ---------- 03 AI Investment Analyst: retrieval + streamed answer ---------- */
  var aiMedia = document.querySelector('.v-ai');
  if (aiMedia) {
    var svg = document.getElementById('aiScatter');
    var qEl = document.getElementById('aiQ');
    var retEl = document.getElementById('aiRet');
    var aEl = document.getElementById('aiA');
    var NS = 'http://www.w3.org/2000/svg';

    // Embedding-space scatter: random points plus a cluster around the query
    var r2 = rand(7), pts = [], QX = 262, QY = 40; // kept inside the visible (cropped) area
    for (var p = 0; p < 54; p++) pts.push({ x: 10 + r2() * 380, y: 10 + r2() * 280 });
    for (var c = 0; c < 9; c++) pts.push({ x: QX + (r2() - 0.5) * 80, y: QY + (r2() - 0.3) * 40 });
    pts.forEach(function (pt) { pt.d = Math.hypot(pt.x - QX, pt.y - QY); });
    var nearest = pts.slice().sort(function (a, b) { return a.d - b.d; }).slice(0, 5);

    nearest.forEach(function (pt) {
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', QX); line.setAttribute('y1', QY);
      line.setAttribute('x2', pt.x); line.setAttribute('y2', pt.y);
      line.setAttribute('class', 'edge');
      svg.appendChild(line);
    });
    pts.forEach(function (pt) {
      var dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); dot.setAttribute('r', 2.2);
      dot.setAttribute('class', 'pt' + (nearest.indexOf(pt) > -1 ? ' cand' : ''));
      svg.appendChild(dot);
    });
    var ringEl = document.createElementNS(NS, 'circle');
    ringEl.setAttribute('cx', QX); ringEl.setAttribute('cy', QY); ringEl.setAttribute('r', 5); ringEl.setAttribute('class', 'q-ring');
    var qDot = document.createElementNS(NS, 'circle');
    qDot.setAttribute('cx', QX); qDot.setAttribute('cy', QY); qDot.setAttribute('r', 4); qDot.setAttribute('class', 'q');
    svg.appendChild(ringEl); svg.appendChild(qDot);

    var QUESTION = 'Which sectors drew the most seed funding this quarter?';
    var SOURCES = [['news · funding roundup', 0.91], ['rss · startup headlines', 0.88], ['pdf · VC quarterly report', 0.84], ['growthlist · seed rounds', 0.79], ['csv · funding dataset', 0.76]];
    var ANSWER = 'Across 5 retrieved sources, seed activity clusters in fintech and climate tech, mostly led by early-stage funds [1][3]. AI infrastructure is climbing fastest quarter-on-quarter [2].';

    var aiState = whenVisible(aiMedia);
    var running = false;

    var renderAnswer = function (text, withCursor) {
      aEl.innerHTML = text.replace(/\[(\d)\]/g, '<span class="cite">$1</span>') + (withCursor ? '<span class="cursor-blink"></span>' : '');
    };

    var showFinal = function () {
      qEl.textContent = QUESTION;
      retEl.innerHTML = '';
      renderAnswer(ANSWER, false);
      svg.classList.add('retrieving');
      svg.querySelectorAll('.cand').forEach(function (d) { d.classList.add('near'); });
    };

    var runLoop = async function () {
      if (running) return;
      running = true;
      while (true) {
        while (!aiState.visible) await sleep(400);
        // reset
        qEl.textContent = ''; retEl.innerHTML = ''; aEl.innerHTML = '';
        svg.classList.remove('retrieving');
        svg.querySelectorAll('.cand').forEach(function (d) { d.classList.remove('near'); });
        await sleep(600);

        // 1 · user types the question
        for (var i = 1; i <= QUESTION.length; i++) { qEl.textContent = QUESTION.slice(0, i); await sleep(28); }
        await sleep(450);

        // 2 · retrieval from the FAISS index
        retEl.innerHTML = '<div class="ai-ret-head"><span>faiss.search(k=5)</span><span>cos</span></div>';
        svg.classList.add('retrieving');
        var rows = SOURCES.map(function (s) {
          var row = document.createElement('div');
          row.className = 'ai-ret-row';
          row.innerHTML = '<span>' + s[0] + '</span><span class="bar"><b></b></span><span class="s">' + s[1].toFixed(2) + '</span>';
          retEl.appendChild(row);
          return row;
        });
        var cands = svg.querySelectorAll('.cand');
        for (var r = 0; r < rows.length; r++) {
          rows[r].classList.add('show');
          rows[r].querySelector('b').style.width = (SOURCES[r][1] * 100) + '%';
          if (cands[r]) cands[r].classList.add('near');
          await sleep(220);
        }
        await sleep(700);

        // 3 · stream the grounded answer
        var words = ANSWER.split(' '), out = '';
        for (var w = 0; w < words.length; w++) {
          out += (w ? ' ' : '') + words[w];
          renderAnswer(out, true);
          await sleep(55 + Math.random() * 60);
        }
        renderAnswer(ANSWER, false);
        await sleep(4200);
      }
    };

    if (reduceMotion) showFinal(); else runLoop();
  }

  /* ---------- 04 Ambient Studio: sleep timer, toggles, volume drift ---------- */
  var amb = document.getElementById('ambientClock');
  if (amb) {
    var left = 24 * 60 + 59;
    setInterval(function () {
      left = left > 0 ? left - 1 : 25 * 60;
      amb.textContent = '00:' + pad(Math.floor(left / 60)) + ':' + pad(left % 60);
    }, 1000);
  }
  var layers = document.querySelectorAll('.layer');
  layers.forEach(function (l) {
    l.addEventListener('click', function (e) { e.stopPropagation(); l.classList.toggle('on'); });
  });
  if (!reduceMotion && layers.length) {
    setInterval(function () { // "natural volume drift", like the real app
      layers.forEach(function (l) {
        if (!l.classList.contains('on')) return;
        var vol = l.querySelector('.vol');
        var base = parseFloat(vol.getAttribute('data-base') || vol.style.getPropertyValue('--v')) || 50;
        vol.setAttribute('data-base', base);
        vol.style.setProperty('--v', Math.max(5, Math.min(95, base + (Math.random() - 0.5) * 14)) + '%');
      });
    }, 1400);
  }

  /* ---------- 05 Clipr: live click counters ---------- */
  var counters = document.querySelectorAll('.clipr-row');
  if (counters.length && !reduceMotion) {
    setInterval(function () {
      var row = counters[Math.floor(Math.random() * counters.length)];
      var n = row.querySelector('.n'), bar = row.querySelector('.bar b');
      var val = parseInt(n.textContent, 10) + 1 + Math.floor(Math.random() * 3);
      n.textContent = val;
      n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
      bar.style.setProperty('--w', Math.min(96, val / 5) + '%');
    }, 1300);
  }
})();
