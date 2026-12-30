/* Below the main map: the same map in "glow" colours, fitted to its own range and smoothed slightly, and the limits of every run
   against frequency for one direction. Follows the run, frequency and direction of skymap.js. data/spectra/K.bin holds, for "group"
   sky pixels, runs x "bins" medians in equal steps of log frequency: one byte each, 0 = no data, 1..255 = log10 strain from lo to hi. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, PI = Math.PI, N = 16, sky, all, sp, cur = {}, cache = {}, ready = false;
  var RAMP = [[0, 255, 224, 160], [.18, 255, 255, 255], [.42, 138, 180, 255], [.7, 43, 87, 184], [1, 20, 29, 61]];   // low limit = bright
  var INK = { O1: '#e9a45b', O2: '#7fd0b0', O3: '#8ab4ff', all: '#ffffff' };
  var PLACES = [['Galactic Centre', 266.417, -29.008], ['Scorpius X-1', 244.979, -15.640], ['SN 1987A', 83.867, -69.270]];
  function glow(t) { t = Math.max(0, Math.min(1, t)); var i = 1; while (i < 4 && t > RAMP[i][0]) i++; var a = RAMP[i - 1], b = RAMP[i], g = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(function (k) { return Math.round(a[k] + (b[k] - a[k]) * g); }); }
  function sci(x) { var v = Math.pow(10, x), e = Math.floor(x + 1e-9); return (v / Math.pow(10, e)).toFixed(1) + ' × 10' + String(e).replace(/./g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻'; }); }
  function vec(ra, dec) { ra *= PI / 180; dec *= PI / 180; return [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)]; }

  // Mollweide, equatorial, 12h in the middle, right ascension growing to the left
  var map = $('glow'), ctx = map.getContext('2d'), W = 800, H = 400, K = 24, idx, wgt, T, Z = [], PH = [], first = [], count = [], shift = [], lat = [];
  function back(x, y) { var X = (x - W / 2) / (W / 2), Y = (H / 2 - y) / (W / 2); if (X * X + 4 * Y * Y >= 1) return null; var a = Math.asin(2 * Y); return [PI - PI * X / Math.max(1e-9, Math.cos(a)), Math.asin((2 * a + Math.sin(2 * a)) / PI)]; }
  function forth(l, z) { var lo = -PI / 2, hi = PI / 2, t; for (var n = 0; n < 40; n++) { t = (lo + hi) / 2; if (2 * t + Math.sin(2 * t) < PI * z) lo = t; else hi = t; } l = (l % (2 * PI) + 2 * PI) % (2 * PI); return [W / 2 + (PI - l) / PI * Math.cos(t) * W / 2, H / 2 - Math.sin(t) / 2 * W / 2]; }
  function prepare() {   // for each point of the picture, the sky pixels near it and their weights (Gaussian, 2.1 degrees)
    var r, j, k, z, s;
    for (r = 1; r < 4 * N; r++) {
      k = Math.min(r, 4 * N - r, N); s = .5;
      if (k < N) { z = 1 - k * k / (3 * N * N); if (r > N) z = -z; } else { z = 4 / 3 - 2 * r / (3 * N); s = .5 * ((r - N + 1) % 2); }
      first.push(Z.length); count.push(4 * k); shift.push(s); lat.push(Math.asin(z));
      for (j = 0; j < 4 * k; j++) { Z.push(z); PH.push((j + s) * PI / (2 * k)); }
    }
    idx = new Int16Array(W * H * K).fill(-1); wgt = new Float32Array(W * H * K);
    var width = 2 * Math.pow(2.1 * PI / 180, 2);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var p = back(x + .5, y + .5); if (!p) continue;
      var near = 0, got = [], sb = Math.sin(p[1]), cb = Math.cos(p[1]), at = (y * W + x) * K, sum = 0;
      while (near < lat.length - 1 && lat[near] > p[1]) near++;
      for (r = Math.max(0, near - 3); r <= Math.min(lat.length - 1, near + 2); r++) {
        var n = count[r], j0 = Math.floor(p[0] / (2 * PI) * n - shift[r]), wide = Math.min(n, 6);
        for (j = 0; j < wide; j++) { var q = first[r] + ((j0 - 2 + j) % n + n) % n; got.push([2 - 2 * (sb * Z[q] + cb * Math.sqrt(1 - Z[q] * Z[q]) * Math.cos(p[0] - PH[q])), q]); }
      }
      got.sort(function (a, b) { return a[0] - b[0]; });
      for (j = 0; j < Math.min(K, got.length); j++) { idx[at + j] = got[j][1]; sum += wgt[at + j] = Math.exp(-got[j][0] / width); }
      for (j = 0; j < K; j++) wgt[at + j] /= sum;
    }
    ready = true;
  }
  var picture;
  function paint() {   // a new run or frequency
    var info = cur.info, some = info && cur.row.some(function (b) { return b > 0; });
    $('gname').textContent = info ? info.name + ' at ' + cur.f.toFixed(3) + ' Hz' : '';
    $('gmsg').hidden = some; if (!some) { ctx.clearRect(0, 0, W, H); picture = null; $('glo').textContent = $('ghi').textContent = ''; return; }
    var step = Math.log10(info.hi / info.lo) / info.lev, base = Math.log10(info.lo), v = Array.from(cur.row, function (b) { return base + (b - .5) * step; }), list = [], k, j;
    T = new Float32Array(W * H).fill(NaN);
    for (k = 0; k < W * H; k++) if (idx[k * K] >= 0) { var t = 0; for (j = k * K; j < k * K + K && idx[j] >= 0; j++) t += wgt[j] * v[idx[j]]; T[k] = t; if (k % 7 === 0) list.push(t); }
    list.sort(function (a, b) { return a - b; }); var lo = list[Math.floor(list.length * .01)], hi = list[Math.floor(list.length * .99)];
    picture = ctx.createImageData(W, H); var tab = []; for (j = 0; j < 256; j++) tab.push(glow(j / 255));
    for (k = 0; k < W * H; k++) if (T[k] === T[k]) { var c = tab[Math.max(0, Math.min(255, Math.round((T[k] - lo) / (hi - lo) * 255)))]; picture.data.set([c[0], c[1], c[2], 255], k * 4); }
    $('glo').textContent = sci(lo); $('ghi').textContent = sci(hi); mark();
  }
  function mark() {
    if (!picture) return; ctx.putImageData(picture, 0, 0);
    var p = forth(Math.atan2(cur.v[1], cur.v[0]), cur.v[2]);
    [['#0c0f16', 6], ['#ff6b5e', 3]].forEach(function (s) { ctx.beginPath(); ctx.arc(p[0], p[1], 10, 0, 7); ctx.strokeStyle = s[0]; ctx.lineWidth = s[1]; ctx.stroke(); });
  }

  var svg = $('spec'), lines = null, X, F;
  function chart() {
    if (!lines) return;
    var w = svg.clientWidth, h = svg.clientHeight, l = 48, r = 12, t = 30, b = 44, lo = -25.5, hi = -23, o = '', LF = Math.log(sp.to / sp.from_);
    X = function (f) { return l + (w - l - r) * Math.log(f / sp.from_) / LF; }; F = function (x) { return sp.from_ * Math.exp(Math.max(0, Math.min(1, (x - l) / (w - l - r))) * LF); };
    var Y = function (v) { return t + (h - t - b) * (hi - v) / (hi - lo); };
    [20, 50, 100, 200, 500, 1000].forEach(function (f) { o += '<line class="gr" x1="' + X(f) + '" x2="' + X(f) + '" y1="' + t + '" y2="' + (h - b) + '"/><text x="' + X(f) + '" y="' + (h - b + 19) + '" text-anchor="middle">' + f + '</text>'; });
    [-25, -24, -23].forEach(function (v) { o += '<line class="gr" x1="' + l + '" x2="' + (w - r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (l - 8) + '" y="' + (Y(v) + 5) + '" text-anchor="end">' + sci(v).replace('1.0 × ', '') + '</text>'; });
    o += '<text x="' + (l + w - r) / 2 + '" y="' + (h - 4) + '" text-anchor="middle">Frequency (Hz)</text>';
    var tx = l; all.runs.forEach(function (run, i) {
      var d = '', on = false; for (var j = 0; j < sp.bins; j++) { var q = lines[i * sp.bins + j]; if (!q) { on = false; continue; } d += (on ? 'L' : 'M') + X(sp.from_ * Math.exp((j + .5) / sp.bins * LF)).toFixed(1) + ' ' + Y(sp.lo + (q - 1) / 254 * (sp.hi - sp.lo)).toFixed(1); on = true; }
      o += '<path d="' + d + '" stroke="' + INK[run.run] + '"/><text x="' + tx + '" y="16" style="fill:' + INK[run.run] + ';font-weight:600">' + run.name + '</text>'; tx += 42;
    });
    if (cur.f) o += '<line class="now" x1="' + X(cur.f) + '" x2="' + X(cur.f) + '" y1="' + t + '" y2="' + (h - b) + '"/>';
    svg.innerHTML = o;
  }
  function direction() {
    var ra = (Math.atan2(cur.v[1], cur.v[0]) * 180 / PI + 360) % 360, dec = Math.round(Math.asin(cur.v[2]) * 180 / PI), p = cur.p, place = PLACES.filter(function (q) { return sky.pixel(vec(q[1], q[2])) === p; })[0];
    $('where').textContent = (place ? place[0] : 'Selected direction') + ' (RA ' + (ra / 15).toFixed(1) + 'h, Dec ' + String(dec).replace('-', '−') + '°)';
    [].forEach.call($('places').children, function (b) { b.setAttribute('aria-pressed', !!place && b.textContent === place[0]); });
    var g = Math.floor(p / sp.group);
    if (!cache[g]) { cache[g] = sky.unpack('data/spectra/' + g + '.bin'); cache[g].catch(function () { delete cache[g]; }); }
    cache[g].then(function (a) { if (cur.p !== p) return; var n = all.runs.length * sp.bins, k = (p % sp.group) * n; lines = a.subarray(k, k + n); chart(); },
      function () { if (cur.p === p) { lines = null; svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle">The limits could not be loaded. Try again in a moment.</text>'; } });
  }

  window.addEventListener('skymap', start); if (window.skymap) start();
  function start() {
    if (sky) return; sky = window.skymap; all = sky.all; sp = all.spectra;
    PLACES.forEach(function (q) { var b = document.createElement('button'); b.textContent = q[0]; b.addEventListener('click', function () { sky.pick(vec(q[1], q[2])); }); $('places').append(b); });
    var k = $('gkey').getContext('2d'); for (var x = 0; x < 400; x++) { k.fillStyle = 'rgb(' + glow(x / 399) + ')'; k.fillRect(x, 0, 1, 1); }
    cur.v = vec(PLACES[0][1], PLACES[0][2]); cur.p = sky.pixel(cur.v);
    var seen = false, see = new IntersectionObserver(function (e) { if (!e[0].isIntersecting || seen) return; seen = true; see.disconnect(); prepare(); direction(); update(sky.state(), true); }, { rootMargin: '400px' });
    see.observe($('more'));
    function update(s, force) {
      var map2 = force || s.row !== cur.row || s.info !== cur.info, turned = s.v && s.p !== cur.p;
      cur.info = s.info; cur.row = s.row; cur.f = s.f; if (s.v) { cur.v = s.v; cur.p = s.p; }
      if (!ready || !s.row) return;
      if (map2) paint(); else if (turned) mark();
      if (turned || (force && s.v)) direction(); else chart();
    }
    sky.watch(update);
    map.addEventListener('click', function (e) { var b = map.getBoundingClientRect(), p = back((e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height); if (p) sky.pick(vec(p[0] * 180 / PI, p[1] * 180 / PI)); });
    svg.addEventListener('click', function (e) { if (F && lines) sky.go(F(e.clientX - svg.getBoundingClientRect().left)); });
    new ResizeObserver(chart).observe(svg);
  }
})();
