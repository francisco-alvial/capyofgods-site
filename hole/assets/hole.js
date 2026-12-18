/* This is just a little HOLE: la sala blanca jugable del héroe, barra, apariciones, visor, tráiler y botones de copiar. Sin dependencias. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- barra superior: clara sobre la sala, oscura en el cosmos
  var top = document.querySelector('.top');
  var bands = Array.prototype.slice.call(document.querySelectorAll('[data-tone]'));
  function tone() {
    var y = 40, t = 'none';
    for (var i = 0; i < bands.length; i++) { var r = bands[i].getBoundingClientRect(); if (r.top <= y && r.bottom > y) { t = bands[i].getAttribute('data-tone'); break; } }
    top.classList.toggle('light', t === 'light' && scrollY > 30);
    top.classList.toggle('dark', t === 'dark');
  }
  addEventListener('scroll', tone, { passive: true }); tone();

  // ---------------------------------------------------------------- apariciones
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .1 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

  // ---------------------------------------------------------------- visor de imágenes
  var lb = document.createElement('div'); lb.className = 'lb'; lb.innerHTML = '<button aria-label="Close">×</button><img alt="">';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img');
  document.querySelectorAll('[data-full]').forEach(function (el) {
    el.addEventListener('click', function () { lbImg.src = el.getAttribute('data-full'); lbImg.alt = el.getAttribute('data-alt') || ''; lb.classList.add('on'); });
  });
  lb.addEventListener('click', function () { lb.classList.remove('on'); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('on'); });

  // ---------------------------------------------------------------- tráiler: el video se carga solo al pulsar
  document.querySelectorAll('.video .play').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = document.createElement('video');
      v.src = b.getAttribute('data-src'); v.controls = true; v.autoplay = true; v.playsInline = true;
      b.parentNode.replaceChild(v, b); v.play().catch(function () {});
    });
  });

  // ---------------------------------------------------------------- carril de escalas
  var rail = document.querySelector('.rail');
  document.querySelectorAll('.rail-nav button').forEach(function (b) {
    b.addEventListener('click', function () { rail.scrollBy({ left: (b.getAttribute('data-dir') === 'next' ? 1 : -1) * rail.clientWidth * .8, behavior: 'smooth' }); });
  });

  // ---------------------------------------------------------------- copiar textos del press kit
  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var src = document.getElementById(b.getAttribute('data-copy'));
      var txt = src.innerText.trim();
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {
        var old = b.textContent; b.textContent = b.getAttribute('data-ok'); b.classList.add('ok');
        setTimeout(function () { b.textContent = old; b.classList.remove('ok'); }, 1600);
      }).catch(function () {});
    });
  });

  // ---------------------------------------------------------------- la sala blanca: el cursor es un pozo gravitatorio
  var cv = document.getElementById('lab');
  if (!cv) return;
  var cx = cv.getContext('2d');
  var hero = cv.closest('.hero');
  var T = JSON.parse(cv.getAttribute('data-i18n'));
  var hudMass = document.querySelector('.hud .mass span'), hudTier = document.querySelector('.hud .tier'), hudEaten = document.querySelector('.hud .eaten');
  var hint = document.querySelector('.hero .hint');
  var W = 0, H = 0, dpr = 1, hole = { x: 0, y: 0, r: 40, pulse: 0 }, well = { x: 0, y: 0, tx: 0, ty: 0, r: 70, on: false };
  var running = false, prey = [], nums = [], rings = [], t = 0, eaten = 0, massExp = -28.0, lastInput = -1e9, autoA = 0, shake = 0, visible = true;
  var COLS = [['#b9bbb3', '#7d8079'], ['#c9c1b6', '#857b6f'], ['#e7aea2', '#9b5d54'], ['#f2c193', '#a3703f'], ['#b8c7d8', '#62758c'], ['#cbb8dc', '#7c6696']];

  function size() {
    var r = cv.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var narrow = W < 820;
    hole.x = narrow ? W * .5 : W * .66; hole.y = narrow ? H * .52 : H * .52;
    hole.r = Math.max(26, Math.min(W, H) * (narrow ? .085 : .07));
    well.r = Math.max(56, hole.r * 1.6);
    if (!well.on) { well.x = well.tx = hole.x + hole.r * 3.2; well.y = well.ty = hole.y - hole.r * 1.2; }
    var want = Math.round(Math.min(70, Math.max(26, W * H / 16000)));
    while (prey.length < want) prey.push(spawn(true));
    prey.length = want;
  }
  function spawn(anywhere) {
    var a = Math.random() * 6.283, d, x, y, tries = 0;
    do {
      if (anywhere) { x = Math.random() * W; y = Math.random() * H; }
      else { var side = Math.random() * 4 | 0; x = side === 0 ? -20 : side === 1 ? W + 20 : Math.random() * W; y = side === 2 ? -20 : side === 3 ? H + 20 : Math.random() * H; }
      d = Math.hypot(x - hole.x, y - hole.y);
    } while (d < hole.r * 3.2 && ++tries < 20);
    var gold = Math.random() < .06, c = COLS[Math.random() * COLS.length | 0];
    var r = gold ? 6 : 3.5 + Math.pow(Math.random(), 2) * 9;
    var tx = -(y - hole.y) / (d || 1), ty = (x - hole.x) / (d || 1), sp = .12 + Math.random() * .25;
    return { x: x, y: y, vx: tx * sp, vy: ty * sp, r: r, fill: gold ? '#ffd24a' : c[0], edge: gold ? '#a86a00' : c[1], gold: gold, st: 0, rot: Math.random() * 6.28, vr: (Math.random() - .5) * .04, wob: Math.random() * 6.28, sides: Math.random() < .3 ? 5 + (Math.random() * 3 | 0) : 0 };
  }
  function input(x, y) { well.on = true; well.tx = x; well.ty = y; lastInput = t; if (hint) hint.style.opacity = '0'; }
  cv.addEventListener('mousemove', function (e) { var r = cv.getBoundingClientRect(); input(e.clientX - r.left, e.clientY - r.top); });
  cv.addEventListener('pointerdown', function (e) { var r = cv.getBoundingClientRect(); input(e.clientX - r.left, e.clientY - r.top); burst(); });
  cv.addEventListener('touchmove', function (e) { var r = cv.getBoundingClientRect(), p = e.touches[0]; input(p.clientX - r.left, p.clientY - r.top); }, { passive: true });
  cv.addEventListener('mouseleave', function () { lastInput = t - 400; });
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !running && !still) { running = true; requestAnimationFrame(frame); } }).observe(hero);
  addEventListener('resize', size);

  // Clic: Estallido. Empuja todo lo cercano al pozo hacia el hoyo.
  function burst() {
    rings.push({ x: well.x, y: well.y, r: well.r * .4, a: 1 });
    for (var i = 0; i < prey.length; i++) {
      var p = prey[i], dx = hole.x - p.x, dy = hole.y - p.y, d = Math.hypot(dx, dy) || 1;
      if (Math.hypot(p.x - well.x, p.y - well.y) < well.r * 2.2) { p.st = 2; p.vx = dx / d * 11; p.vy = dy / d * 11; }
    }
  }

  function fmtExp(e) {
    var sup = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
    return '10' + String(Math.floor(e)).split('').map(function (c) { return sup[c]; }).join('') + ' kg';
  }
  function tierName(e) { var l = T.tiers; for (var i = l.length - 1; i >= 0; i--) if (e >= l[i][0]) return l[i][1]; return l[0][1]; }
  function hudUpdate() {
    if (!hudMass) return;
    hudMass.textContent = fmtExp(massExp); hudTier.textContent = tierName(massExp);
    hudEaten.textContent = T.eaten.replace('{n}', eaten);
  }
  hudUpdate();

  function eat(p) {
    eaten++;
    var crit = p.gold || Math.random() < .12;
    var val = Math.max(1, Math.round(p.r * p.r * (1 + Math.random()) * Math.pow(10, (massExp + 28) / 6)));
    if (crit) val *= 3;
    massExp = Math.min(-2, massExp + .02 + p.r * .006 + (crit ? .05 : 0));
    hole.pulse = 1; if (crit) shake = 6;
    var a = Math.atan2(p.y - hole.y, p.x - hole.x);
    nums.push({ x: hole.x + Math.cos(a) * hole.r * 1.3, y: hole.y + Math.sin(a) * hole.r * 1.3 - 6, v: fmtNum(val) + (crit ? '!' : ''), life: 0, crit: crit, dx: Math.cos(a) * .6, sc: 0 });
    if (crit) nums.push({ x: hole.x, y: hole.y - hole.r * 2.1, v: T.crit, life: 0, crit: true, word: true, dx: 0, sc: 0 });
    if (eaten % 25 === 0) { hole.r = Math.min(hole.r * 1.04, Math.min(W, H) * .12); rings.push({ x: hole.x, y: hole.y, r: hole.r, a: 1, big: true }); }
    hudUpdate();
  }
  function fmtNum(v) {
    if (v < 1000) return String(v);
    var u = ['K', 'M', 'B', 'T', 'aa', 'ab'], i = -1;
    while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
    return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v)) + ' ' + u[i];
  }

  // Rejilla de la sala deformada por el hoyo (y un poco por el pozo): el espacio-tiempo se hunde.
  function warp(x, y) {
    var dx = hole.x - x, dy = hole.y - y, d = Math.hypot(dx, dy) || 1;
    var k = hole.r * 2.6 * Math.exp(-d / (hole.r * 3.4)); k = Math.min(k, d * .85);
    var wx = well.x - x, wy = well.y - y, wd = Math.hypot(wx, wy) || 1;
    var kw = well.on ? Math.min(well.r * .28 * Math.exp(-wd / (well.r * .9)), wd * .6) : 0;
    return [x + dx / d * k + wx / wd * kw, y + dy / d * k + wy / wd * kw];
  }
  function drawGrid() {
    var s = Math.max(40, Math.min(64, W / 26)), step = 14, i, j, p;
    cx.lineWidth = 1; cx.strokeStyle = '#d8dbcf';
    cx.beginPath();
    for (i = (hole.x % s) - s; i <= W + s; i += s) { for (j = -s; j <= H + s; j += step) { p = warp(i, j); j === -s ? cx.moveTo(p[0], p[1]) : cx.lineTo(p[0], p[1]); } }
    for (j = (hole.y % s) - s; j <= H + s; j += s) { for (i = -s; i <= W + s; i += step) { p = warp(i, j); i === -s ? cx.moveTo(p[0], p[1]) : cx.lineTo(p[0], p[1]); } }
    cx.stroke();
  }
  function drawHole() {
    var r = hole.r * (1 + hole.pulse * .08);
    // disco: espirales grises que giran
    for (var k = 0; k < 7; k++) {
      var a0 = t * .012 * (1 + k * .08) + k * .9, rr = r * (1.35 + k * .2);
      cx.strokeStyle = 'rgba(60,60,70,' + (.11 - k * .012) + ')'; cx.lineWidth = r * (.2 - k * .018); cx.lineCap = 'round';
      cx.beginPath(); cx.arc(hole.x, hole.y, rr, a0, a0 + 1.6 + k * .12); cx.stroke();
      cx.beginPath(); cx.arc(hole.x, hole.y, rr * .96, a0 + 3.3, a0 + 4.4); cx.stroke();
    }
    var g = cx.createRadialGradient(hole.x, hole.y, r * .9, hole.x, hole.y, r * 2.1);
    g.addColorStop(0, 'rgba(30,30,40,.28)'); g.addColorStop(1, 'rgba(30,30,40,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(hole.x, hole.y, r * 2.1, 0, 6.283); cx.fill();
    cx.lineWidth = Math.max(3, r * .09); cx.strokeStyle = '#f7f7f2';
    cx.beginPath(); cx.arc(hole.x, hole.y, r + cx.lineWidth * .5, 0, 6.283); cx.stroke();
    cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(40,40,50,.5)';
    cx.beginPath(); cx.arc(hole.x, hole.y, r + Math.max(3, r * .09) + 1, 0, 6.283); cx.stroke();
    var h = cx.createRadialGradient(hole.x - r * .2, hole.y - r * .2, r * .1, hole.x, hole.y, r);
    h.addColorStop(0, '#000'); h.addColorStop(.85, '#050507'); h.addColorStop(1, '#1d1d24');
    cx.fillStyle = h; cx.beginPath(); cx.arc(hole.x, hole.y, r, 0, 6.283); cx.fill();
  }
  function drawWell() {
    var a = t * .02;
    cx.save(); cx.translate(well.x, well.y);
    cx.strokeStyle = 'rgba(38,38,58,.75)'; cx.lineWidth = 2; cx.setLineDash([9, 7]); cx.lineDashOffset = -t * .6;
    cx.beginPath(); cx.arc(0, 0, well.r, 0, 6.283); cx.stroke();
    cx.setLineDash([]); cx.strokeStyle = 'rgba(38,38,58,.25)'; cx.lineWidth = 6;
    cx.beginPath(); cx.arc(0, 0, well.r * .55, a, a + 2.2); cx.stroke();
    cx.beginPath(); cx.arc(0, 0, well.r * .55, a + 3.14, a + 5.3); cx.stroke();
    cx.fillStyle = 'rgba(38,38,58,.85)'; cx.beginPath(); cx.arc(0, 0, 3.5, 0, 6.283); cx.fill();
    cx.restore();
  }
  function drawPrey(p) {
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot);
    var sq = p.st === 2 ? Math.min(2.2, 1 + Math.hypot(p.vx, p.vy) * .08) : 1;
    if (sq > 1) { cx.rotate(Math.atan2(p.vy, p.vx) - p.rot); cx.scale(sq, 1 / sq); }
    cx.fillStyle = p.fill; cx.strokeStyle = p.edge; cx.lineWidth = 1.6;
    cx.beginPath();
    if (p.sides) { for (var k = 0; k < p.sides; k++) { var a = k / p.sides * 6.283, rr = p.r * (k % 2 ? .82 : 1.05); k ? cx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : cx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } cx.closePath(); }
    else cx.arc(0, 0, p.r, 0, 6.283);
    cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.55)'; cx.beginPath(); cx.arc(-p.r * .35, -p.r * .35, p.r * .3, 0, 6.283); cx.fill();
    if (p.gold) { cx.globalAlpha = .5 + Math.sin(t * .2) * .3; cx.strokeStyle = '#ffe17a'; cx.lineWidth = 2; cx.beginPath(); cx.arc(0, 0, p.r + 4, 0, 6.283); cx.stroke(); }
    cx.restore();
  }
  function drawNums() {
    for (var i = nums.length - 1; i >= 0; i--) {
      var n = nums[i]; n.life++;
      var k = n.life / (n.word ? 70 : 55); if (k >= 1) { nums.splice(i, 1); continue; }
      n.sc += ((k < .15 ? 1.25 : 1) - n.sc) * .35;
      n.y -= n.word ? .5 : .9; n.x += n.dx;
      var fs = (n.word ? 20 : n.crit ? 30 : 22) * n.sc * Math.max(.8, Math.min(1.3, W / 1200));
      cx.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
      cx.font = '700 ' + fs + 'px Hole, system-ui, sans-serif'; cx.textAlign = 'center'; cx.lineJoin = 'round';
      cx.lineWidth = fs * .2; cx.strokeStyle = '#3a2404'; cx.strokeText(n.v, n.x, n.y);
      var g = cx.createLinearGradient(0, n.y - fs * .8, 0, n.y);
      g.addColorStop(0, n.crit ? '#fff1a8' : '#ffe58a'); g.addColorStop(1, n.crit ? '#ff9d1a' : '#ffc23a');
      cx.fillStyle = g; cx.fillText(n.v, n.x, n.y);
    }
    cx.globalAlpha = 1;
  }

  function step() {
    t++;
    hole.pulse *= .88;
    // Sin ratón ni dedo: pozo automático que pasea alrededor del hoyo (como la opción del juego).
    if (t - lastInput > 240) {
      autoA += .006;
      var R = hole.r * (3.4 + Math.sin(autoA * 2.3) * 1.1);
      well.tx = hole.x + Math.cos(autoA) * R * 1.25; well.ty = hole.y + Math.sin(autoA * 1.3) * R * .8;
      well.on = true;
      if (t % 220 === 0 && !still) burst();
    }
    well.x += (well.tx - well.x) * .2; well.y += (well.ty - well.y) * .2;
    for (var i = 0; i < prey.length; i++) {
      var p = prey[i], dx = hole.x - p.x, dy = hole.y - p.y, d = Math.hypot(dx, dy) || 1;
      var wx = well.x - p.x, wy = well.y - p.y, wd = Math.hypot(wx, wy) || 1;
      if (p.st === 0) {
        p.wob += .03; p.vx += Math.cos(p.wob) * .004 + dx / d * .0025; p.vy += Math.sin(p.wob) * .004 + dy / d * .0025;
        p.vx *= .995; p.vy *= .995;
        if (wd < well.r) p.st = 1;
      } else if (p.st === 1) {
        p.vx += wx / wd * .9; p.vy += wy / wd * .9; p.vx *= .82; p.vy *= .82;
        if (wd < 10 + p.r) { p.st = 2; var sp = 9 + Math.random() * 4, cu = (Math.random() - .5) * 3; p.vx = dx / d * sp - dy / d * cu; p.vy = dy / d * sp + dx / d * cu; }
        if (wd > well.r * 1.6) p.st = 0;
      } else {
        p.vx += dx / d * 1.1; p.vy += dy / d * 1.1; p.vx *= .96; p.vy *= .96;
      }
      p.x += p.vx; p.y += p.vy; p.rot += p.vr * (p.st === 2 ? 4 : 1);
      if (d < hole.r * .9) { eat(p); prey[i] = spawn(false); continue; }
      if (p.x < -60 || p.x > W + 60 || p.y < -60 || p.y > H + 60) prey[i] = spawn(false);
    }
    for (var j = rings.length - 1; j >= 0; j--) { var g = rings[j]; g.r += g.big ? 4 : 6; g.a -= .03; if (g.a <= 0) rings.splice(j, 1); }
    shake *= .85;
  }
  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.fillStyle = '#f4f4ec'; cx.fillRect(0, 0, W, H);
    if (shake > .3) cx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    drawGrid();
    drawHole();
    for (var j = 0; j < rings.length; j++) { var g = rings[j]; cx.strokeStyle = g.big ? 'rgba(255,190,50,' + g.a + ')' : 'rgba(38,38,58,' + g.a * .6 + ')'; cx.lineWidth = g.big ? 4 : 3; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 6.283); cx.stroke(); }
    for (var i = 0; i < prey.length; i++) drawPrey(prey[i]);
    drawWell();
    drawNums();
  }
  function frame() {
    if (!visible) { running = false; return; }
    step(); draw();
    if (!still) requestAnimationFrame(frame); else running = false;
  }
  size();
  if (document.fonts && document.fonts.load) document.fonts.load('700 20px Hole');
  running = true; frame();
})();
