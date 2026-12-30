/* Sky map explorer. data/runs.json lists the runs and the shared colour range. Each run's folder holds N.bin: "rows" frequency bins x 3072
   HEALPix pixels (nside 16, ring order, phi = RA), one byte each, zlib-compressed: 0 = no data, 1..lev = equal log steps from the run's lo to hi.
   The combined map (run "all") is made from LIGO-G2102029 and lies directly in data/. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, NP = 3072, NS = 16, PI = Math.PI;
  var VIR = '440154470d6048186a482374472e7c4538824241863e4a893a548c365d8d32658e2e6d8e2b758e287d8e25848e228c8d1f948c1e9c8920a38625ab822eb37c3aba7648c16e58c7656ccd5a7fd34e93d741a8db34c0df25d5e21aeae51afde725'.match(/../g).map(function (h) { return parseInt(h, 16); });   // matplotlib viridis, 32 steps
  function viridis(t) { t = Math.max(0, Math.min(1, t)) * 31; var i = Math.min(30, Math.floor(t)), g = t - i; return [0, 1, 2].map(function (k) { return Math.round(VIR[i * 3 + k] * (1 - g) + VIR[i * 3 + 3 + k] * g); }); }
  var TAB = [];   // colour of each level of this run; the highest 0.1% of all values share the last one
  var all, info, want = 200, bin, row = null, pix, base, W, H, cache = {};
  var proj = 'mollweide', gal = false, lon0 = PI, lat0 = 0, zoom = 1, px = 0, py = 0, hover = -1, picked = -1;   // the view
  var map = $('map'), ctx = map.getContext('2d'), V = new Float64Array(3);

  function ang2pix(z, phi) {   // HEALPix, ring order
    var za = Math.abs(z), tt = ((phi / (PI / 2)) % 4 + 4) % 4;
    if (za <= 2 / 3) {
      var a = NS * (0.5 + tt), b = NS * z * 0.75, jp = Math.floor(a - b), jm = Math.floor(a + b);
      var ir = NS + 1 + jp - jm, s = 1 - (ir & 1), ip = ((jp + jm - NS + s + 1) >> 1) % (4 * NS);
      return 2 * NS * (NS - 1) + (ir - 1) * 4 * NS + (ip < 0 ? ip + 4 * NS : ip);
    }
    var tp = tt - Math.floor(tt), t = NS * Math.sqrt(3 * (1 - za)), j1 = Math.floor(tp * t), j2 = Math.floor((1 - tp) * t);
    var r = j1 + j2 + 1, i = Math.floor(tt * r) % (4 * r);
    return z > 0 ? 2 * r * (r - 1) + i : NP - 2 * r * (r + 1) + i;
  }
  // Rows: equatorial J2000 unit vector -> galactic
  var G = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  function toEq(v) { var a = v[0], b = v[1], c = v[2]; for (var i = 0; i < 3; i++) v[i] = G[0][i] * a + G[1][i] * b + G[2][i] * c; }
  function toGal(v) { var a = v[0], b = v[1], c = v[2]; for (var i = 0; i < 3; i++) v[i] = G[i][0] * a + G[i][1] * b + G[i][2] * c; }
  function round() { return proj === 'orthographic' || proj === 'gnomonic'; }
  function unit() { return (proj === 'orthographic' ? H / 2 - 4 : proj === 'gnomonic' ? H / 2 : W / 2 - 2) * zoom; }
  function centre() { return gal ? 0 : PI; }

  function sky(sx, sy) {   // canvas point -> V, a unit vector in the shown coordinates. Longitude grows to the left, as seen on the sky.
    var U = unit(), x = (sx - W / 2 - px) / U, y = (H / 2 + py - sy) / U, l, sb, q;
    if (round()) {
      var Z;
      if (proj === 'orthographic') { q = x * x + y * y; if (q > 1) return false; Z = Math.sqrt(1 - q); }
      else { Z = 1 / Math.sqrt(1 + x * x + y * y); x *= Z; y *= Z; }
      var s = Math.sin(lat0), c = Math.cos(lat0);
      sb = y * c + Z * s; l = lon0 - Math.atan2(x, Z * c - y * s);
    } else if (proj === 'mollweide') {
      if (x * x + 4 * y * y > 1) return false;
      var t = Math.asin(2 * y);
      sb = (2 * t + Math.sin(2 * t)) / PI; l = centre() - PI * x / Math.max(1e-9, Math.cos(t));
    } else if (proj === 'hammer') {
      if (x * x + 4 * y * y > 1) return false;
      var X = 2 * Math.SQRT2 * x, Y = 2 * Math.SQRT2 * y, z = Math.sqrt(1 - X * X / 16 - Y * Y / 4);
      sb = z * Y; l = centre() - 2 * Math.atan2(z * X, 2 * (2 * z * z - 1));
    } else {
      if (Math.abs(x) > 1 || Math.abs(y) > .5) return false;
      sb = Math.sin(y * PI); l = centre() - x * PI;
    }
    var cb = Math.sqrt(Math.max(0, 1 - sb * sb)); V[0] = cb * Math.cos(l); V[1] = cb * Math.sin(l); V[2] = sb;
    return true;
  }
  function screen(v) {   // the other way round
    var U = unit(), b = Math.asin(Math.max(-1, Math.min(1, v[2]))), l = Math.atan2(v[1], v[0]), cb = Math.cos(b), x, y, d;
    if (round()) {
      d = lon0 - l; var s = Math.sin(lat0), c = Math.cos(lat0), Z = v[2] * s + cb * Math.cos(d) * c;
      if (Z < (proj === 'gnomonic' ? .05 : 0)) return null;
      x = cb * Math.sin(d); y = v[2] * c - cb * Math.cos(d) * s;
      if (proj === 'gnomonic') { x /= Z; y /= Z; }
    } else {
      d = centre() - l; d -= 2 * PI * Math.round(d / (2 * PI));
      if (proj === 'hammer') { var D = Math.sqrt(1 + cb * Math.cos(d / 2)); x = cb * Math.sin(d / 2) / D; y = .5 * v[2] / D; }
      else if (proj === 'mollweide') {   // solve 2t + sin 2t = PI sin b by halving
        var lo = -PI / 2, hi = PI / 2, t; for (var n = 0; n < 40; n++) { t = (lo + hi) / 2; if (2 * t + Math.sin(2 * t) < PI * v[2]) lo = t; else hi = t; }
        x = d / PI * Math.cos(t); y = Math.sin(t) / 2;
      } else { x = d / PI; y = b / PI; }
    }
    return [W / 2 + px + x * U, H / 2 + py - y * U];
  }
  function at(l, b) { return [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)]; }
  function pixel() { var v = V; if (gal) toEq(v); return ang2pix(v[2], Math.atan2(v[1], v[0])); }

  function layout() {
    map.style.aspectRatio = round() ? '3/2' : '2/1'; map.style.touchAction = round() || zoom > 1 ? 'none' : 'pan-y';
    W = Math.round(map.clientWidth * Math.min(2, devicePixelRatio || 1)); H = Math.round(map.clientHeight / map.clientWidth * W); map.width = W; map.height = H;
    project();
  }
  var fine;
  function project(quick) {   // quick: a coarser picture while the view is moving
    var st = quick ? 2 : 1;
    pix = new Int16Array(W * H).fill(-1);
    for (var y = 0; y < H; y += st) for (var x = 0; x < W; x += st) if (sky(x + st / 2, y + st / 2)) {
      var p = pixel(), k = y * W + x; pix[k] = p;
      if (quick) { if (x + 1 < W) pix[k + 1] = p; if (y + 1 < H) { pix[k + W] = p; if (x + 1 < W) pix[k + W + 1] = p; } }
    }
    clearTimeout(fine); if (quick) fine = setTimeout(project, 150);
    draw();
  }
  function draw() {
    if (!row) return;
    base = ctx.createImageData(W, H);
    var d = new Uint32Array(base.data.buffer), C = [0xff4c403c];
    TAB.forEach(function (c) { C.push((255 << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0); });
    for (var k = 0; k < pix.length; k++) if (pix[k] >= 0) d[k] = C[row[pix[k]]];
    if (picked >= 0) for (k = 0; k < pix.length; k++) if (pix[k] === picked && (pix[k - 2] !== picked || pix[k + 2] !== picked || pix[k - 2 * W] !== picked || pix[k + 2 * W] !== picked)) d[k] = 0xffffffff;
    paint(); tell(); if (watcher) watcher(state());
  }
  var watcher; function state() { return { info: info, row: row, f: info && freq(bin), p: picked, v: picked >= 0 ? pickedAt : null }; }   // for glow.js
  function paint() {
    if (!base) return;
    ctx.putImageData(base, 0, 0);
    if (hover >= 0) { ctx.fillStyle = 'rgba(255,255,255,.75)'; for (var y = 0, k = 0; y < H; y++) for (var x = 0; x < W; x++, k++) if (pix[k] === hover) { var x0 = x; while (x + 1 < W && pix[k + 1] === hover) { x++; k++; } ctx.fillRect(x0, y, x - x0 + 1, 1); } }
    lines();
  }
  function curve(f, colour, width) {   // f(t), t from 0 to 1, gives a vector in the shown coordinates
    ctx.beginPath(); ctx.strokeStyle = colour; ctx.lineWidth = width * W / map.clientWidth;
    for (var i = 0, last = null; i <= 240; i++) {
      var p = screen(f(i / 240));
      if (p && last && Math.hypot(p[0] - last[0], p[1] - last[1]) < W * zoom / 5) ctx.lineTo(p[0], p[1]); else if (p) ctx.moveTo(p[0], p[1]);
      last = p;
    }
    ctx.stroke();
  }
  function lines() {
    var i, soft = 'rgba(225,228,235,.32)', T = 2 * PI;
    for (i = 0; i < 12; i++) (function (l) { curve(function (t) { return at(l, (t - .5) * PI * 5 / 6); }, soft, 1); })(i * PI / 6);
    for (i = -75; i <= 75; i += 25) if (i) (function (b) { curve(function (t) { return at(centre() + (t - .5) * T * .9999, b); }, soft, 1); })(i * PI / 180);
    curve(function (t) { if (!gal) return at(PI + (t - .5) * T * .9999, 0); var v = at(t * T, 0); toGal(v); return v; }, '#ff6b5e', 2);
    curve(function (t) { if (gal) return at((t - .5) * T * .9999, 0); var v = at(t * T, 0); toEq(v); return v; }, '#8ec5ff', 2);
    var fs = Math.round(13 * W / map.clientWidth); ctx.font = '600 ' + fs + 'px "Source Sans 3",sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = fs / 4; ctx.strokeStyle = 'rgba(12,15,22,.8)'; ctx.fillStyle = '#fff';
    for (i = 0; i < 12; i += round() ? 1 : 3) {
      if (!round() && i === (gal ? 6 : 0)) continue;   // sits on the edge of the flat maps
      var p = screen(at(i * PI / 6, 0)); if (!p) continue;
      var t = gal ? i * 30 + '°' : i * 2 + 'h'; ctx.strokeText(t, p[0], p[1] - fs * .5); ctx.fillText(t, p[0], p[1] - fs * .5);
    }
  }
  function where(v, p) {   // v in the shown coordinates
    var l = (Math.atan2(v[1], v[0]) / PI * 180 + 360) % 360, b = (Math.asin(v[2]) * 180 / PI).toFixed(0).replace('-', '−').replace('−0', '0');
    return (gal ? 'l ' + l.toFixed(0) + '°, b ' + b + '°' : 'RA ' + (l / 15).toFixed(1) + 'h, Dec ' + b + '°') + (row[p] ? ': limit about ' + sci(strain(row[p])) : ': no data');
  }
  var hoverAt, pickedAt;   // equatorial vectors
  function shown(v) { v = [v[0], v[1], v[2]]; if (gal) toGal(v); return v; }
  function tell() {
    $('at').textContent = hover >= 0 && row ? where(shown(hoverAt), hover) : ' ';
    $('sel').textContent = picked >= 0 && row ? 'Selected: ' + where(shown(pickedAt), picked) : '';
  }
  function strain(b) { return info.lo * Math.pow(info.hi / info.lo, (b - .5) / info.lev); }
  function sci(v) { var e = Math.floor(Math.log10(v)); return (v / Math.pow(10, e)).toFixed(1) + ' × 10' + String(e).replace(/./g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻'; }); }
  function freq(i) { return info.f0 + i * info.df; }
  function frac(i) { return Math.log(freq(i) / info.f0) / Math.log(freq(info.n - 1) / info.f0); }
  function toBin(t) { return Math.round(info.f0 * (Math.pow(freq(info.n - 1) / info.f0, t) - 1) / info.df); }
  function gap(i) { for (var g = 0; g < info.gaps.length; g++) if (i >= info.gaps[g][0] && i < info.gaps[g][1]) return info.gaps[g]; return null; }

  function unpack(url) { return fetch(url).then(function (r) { if (!r.ok) throw r.status; return new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(); }).then(function (a) { return new Uint8Array(a); }); }
  function chunk(path, n) {
    var c = path + '/' + n;
    if (!cache[c]) { cache[c] = unpack(c + '.bin'); cache[c].catch(function () { delete cache[c]; }); }
    return cache[c];
  }
  function say(t) { $('msg').hidden = !t; $('msg').textContent = t || ''; map.style.opacity = t ? .15 : 1; }
  var timer;
  function go(i, from) {
    bin = i = Math.max(0, Math.min(info.n - 1, i));
    var f = freq(i), g = gap(i), me = info;
    if (from !== 'run') want = f;
    if (from !== 'num') $('num').value = f.toFixed(info.df < .1 ? 3 : 2);
    if (from !== 'f') $('f').value = Math.round(4000 * frac(i));
    $('f').setAttribute('aria-valuetext', f.toFixed(2) + ' Hz');
    $('cur').style.top = 100 * (1 - frac(i)) + '%';
    $('what').textContent = info.name + ' at ' + f.toFixed(info.df < .1 ? 3 : 2) + ' Hz';
    clearTimeout(timer);
    if (g) { row = new Uint8Array(NP); draw(); say('No map here: ' + (g[1] - g[0] > 1 ? freq(g[0]).toFixed(1) + ' to ' + freq(g[1] - 1).toFixed(1) + ' Hz was' : 'this frequency was') + ' left out because of detector noise.'); return; }
    var c = Math.floor(i / info.rows);
    timer = setTimeout(function () {   // wait a moment while the slider is moving
      chunk(me.path, c).then(function (a) { if (bin !== i || info !== me) return; var k = (i % info.rows) * NP; row = a.subarray(k, k + NP); say(''); draw(); try { history.replaceState(null, '', '#' + me.run + '-' + f.toFixed(5).replace(/\.?0+$/, '')); } catch (e) {} },
        function () { if (bin === i && info === me) say('This map could not be loaded. Try again in a moment.'); });
    }, cache[me.path + '/' + c] ? 0 : 60);
  }
  function step(d) { var i = bin + d, g; while ((g = gap(i))) i = d > 0 ? g[1] : g[0] - 1; if (i >= 0 && i < info.n) go(i); }

  function use(name) {   // switch run, staying at the same frequency
    info = all.runs.filter(function (r) { return r.run === name; })[0] || all.runs[all.runs.length - 1];
    TAB = []; for (var l = 1; l <= info.lev; l++) TAB.push(viridis(Math.log(strain(l) / all.lo) / Math.log(all.top / all.lo)));
    row = null;
    [].forEach.call($('runs').children, function (b) { b.setAttribute('aria-pressed', b.textContent === info.name); });
    $('mx').style.backgroundImage = 'url(' + (info.run === 'all' ? '' : info.path + '/') + 'matrix.png)';
    $('num').min = info.f0; $('num').max = freq(info.n - 1); $('num').step = 'any';
    $('ticks').textContent = '';
    [20, 50, 100, 200, 500, 1000].forEach(function (f) { if (f < info.f0 || f > freq(info.n - 1)) return; var s = document.createElement('span'); s.textContent = f; s.style.top = 100 * (1 - frac((f - info.f0) / info.df)) + '%'; $('ticks').append(s); });
    go(Math.round((want - info.f0) / info.df), 'run');
  }

  fetch('data/runs.json').then(function (r) { return r.json(); }).then(function (o) {
    all = o;
    all.runs.forEach(function (r) { var b = document.createElement('button'); b.textContent = r.name; b.addEventListener('click', function () { use(r.run); }); $('runs').append(b); });
    layout();
    var n = $('num');
    var k = $('key').getContext('2d'); for (var q = 0; q < 400; q++) { k.fillStyle = 'rgb(' + viridis(q / 399) + ')'; k.fillRect(q, 0, 1, 1); }
    var top = o.top;
    for (var e = Math.ceil(Math.log10(o.lo)); e <= Math.log10(top); e++) { var s = document.createElement('span'); s.textContent = sci(Math.pow(10, e) * 1.0000001).replace('1.0 × ', ''); s.style.left = 100 * (e - Math.log10(o.lo)) / Math.log10(top / o.lo) + '%'; $('kt').append(s); }

    $('f').addEventListener('input', function () { go(toBin(this.value / 4000), 'f'); });
    n.addEventListener('change', function () { if (n.value) go(Math.round((n.value - info.f0) / info.df)); });
    $('prev').addEventListener('click', function () { step(-1); }); $('next').addEventListener('click', function () { step(1); });
    var mx = $('mx'), pick = function (e) { var r = mx.getBoundingClientRect(); go(toBin(1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)))); };
    mx.addEventListener('pointerdown', function (e) { mx.setPointerCapture(e.pointerId); pick(e); });
    mx.addEventListener('pointermove', function (e) { if (e.buttons) pick(e); });

    var pts = {}, moved, pinch, wait;
    function soon() { if (!wait) wait = requestAnimationFrame(function () { wait = 0; project(true); }); }
    function setZoom(z, x, y) {   // keep the point under x, y where it is
      z = Math.max(round() ? .6 : 1, Math.min(12, z)); var g = z / zoom;
      if (!round()) { x = x === undefined ? W / 2 : x; y = y === undefined ? H / 2 : y; px = (px + W / 2 - x) * g + x - W / 2; py = (py + H / 2 - y) * g + y - H / 2; }
      zoom = z; map.style.touchAction = round() || zoom > 1 ? 'none' : 'pan-y'; keep(); soon();
    }
    function keep() { if (round()) { px = py = 0; return; } var X = W / 2 * (zoom - 1), Y = H / 2 * (zoom - 1); px = Math.max(-X, Math.min(X, px)); py = Math.max(-Y, Math.min(Y, py)); }
    function drag(dx, dy) {   // canvas pixels
      if (round()) { var U = unit(); lon0 += dx / U; lat0 = Math.max(-PI / 2, Math.min(PI / 2, lat0 + dy / U)); } else { px += dx; py += dy; keep(); }
      soon();
    }
    function reset() { zoom = 1; px = py = 0; lon0 = centre(); lat0 = 0; hover = -1; layout(); }
    function spot(e) { var b = map.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; }
    function find(e) { var s = spot(e); if (!sky(s[0], s[1])) return null; var p = pixel(); return { p: p, v: [V[0], V[1], V[2]] }; }
    map.addEventListener('pointerdown', function (e) { pts[e.pointerId] = spot(e); moved = Object.keys(pts).length > 1; pinch = 0; map.setPointerCapture(e.pointerId); });
    map.addEventListener('pointermove', function (e) {
      var o = pts[e.pointerId], n = spot(e), ids = Object.keys(pts);
      if (!o) { if (e.pointerType === 'mouse') { var f = find(e), h = f ? f.p : -1; hoverAt = f && f.v; if (h !== hover) { hover = h; paint(); } tell(); } return; }
      if (ids.length === 2) {
        pts[e.pointerId] = n; var a = pts[ids[0]], b = pts[ids[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) setZoom(zoom * d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; return;
      }
      if (!moved && Math.hypot(n[0] - o[0], n[1] - o[1]) < 8) return;
      moved = true; hover = -1; pts[e.pointerId] = n; drag(n[0] - o[0], n[1] - o[1]);
    });
    map.addEventListener('pointerup', function (e) {
      if (!moved && pts[e.pointerId]) { var f = find(e); if (f && f.p !== picked) { picked = f.p; pickedAt = f.v; } else picked = -1; hover = -1; draw(); }
      delete pts[e.pointerId]; pinch = 0;
    });
    map.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    map.addEventListener('pointerleave', function () { if (hover >= 0) { hover = -1; paint(); tell(); } });
    map.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var s = spot(e); setZoom(zoom * Math.exp(-e.deltaY * .01), s[0], s[1]); }, { passive: false });
    map.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!k) return;
      e.preventDefault(); drag(k[0] * W / 20, k[1] * W / 20);
    });
    $('in').addEventListener('click', function () { setZoom(zoom * 1.5); }); $('out').addEventListener('click', function () { setZoom(zoom / 1.5); });
    $('reset').addEventListener('click', reset);
    $('proj').addEventListener('change', function () { proj = this.value; reset(); });
    $('coord').addEventListener('change', function () { gal = this.value === 'galactic'; reset(); });
    proj = $('proj').value; gal = $('coord').value === 'galactic'; reset();
    addEventListener('resize', layout);
    var h = location.hash.slice(1).split('-'); if (h.length < 2) h = ['all', h[0]];   // older links hold only a frequency
    want = parseFloat(h[1]) || 200.125; use(h[0]);
    function pixelOf(v) { return ang2pix(v[2], Math.atan2(v[1], v[0])); }
    window.skymap = { all: all, ang2pix: ang2pix, pixel: pixelOf, unpack: unpack, state: state, watch: function (f) { watcher = f; },
      pick: function (v) { picked = pixelOf(v); pickedAt = v; draw(); }, go: function (f) { go(Math.round((f - info.f0) / info.df)); }, test: function () {   // largest round-trip error over all views, in canvas pixels
      var worst = 0, n = 0; for (var y = 5; y < H; y += 17) for (var x = 5; x < W; x += 17) if (sky(x, y)) { var p = screen(V); if (p) { worst = Math.max(worst, Math.hypot(p[0] - x, p[1] - y)); n++; } } return [n, worst]; } };
    dispatchEvent(new Event('skymap'));
  }).catch(function () { say('The maps could not be loaded.'); });
})();
