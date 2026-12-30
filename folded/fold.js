/* The sketch beside the introduction: time runs up a spiral, one turn for each sidereal day, with gaps where a detector was off.
   Folding drops every day onto one ring. The gaps are made up. */
(function () {
  var c = document.getElementById('fold'), b = document.getElementById('foldb'), PI = Math.PI, p = 0, folded = false, raf;   // p: 0 apart, 1 folded
  var ON = [[[0, .18], [.25, .5], [.62, 1]], [[0, .05], [.12, .33], [.4, .78], [.9, 1]], [[0, .2], [.3, .55], [.66, 1]], [[0, .1], [.16, .42], [.58, .88], [.93, 1]]];
  function draw() {
    var s = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, x = c.getContext('2d'); c.width = W * s; c.height = H * s; x.scale(s, s);
    var R = Math.min(W / 2 - 58, 175), ry = R * .2, cx = W / 2 + 14, foot = H - ry - 26, step = 27, first = foot - 2 * ry - 14;
    function at(t, y) { var a = 2 * PI * t + PI / 2; return [cx + R * Math.sin(a), y + ry * Math.cos(a)]; }   // time runs left to right on the near side, as on the cylinders
    function arc(t0, t1, y, w, alpha, colour) {
      x.lineWidth = w; x.lineCap = 'butt'; x.globalAlpha = alpha;
      for (var n = Math.ceil((t1 - t0) * 120), i = 0; i < n; i++) { var u = t0 + (t1 - t0) * i / n, v = t0 + (t1 - t0) * Math.min(n, i + 1.3) / n, A = at(u, y(u)), B = at(v, y(v)); x.strokeStyle = colour || 'hsl(' + (235 - 235 * u) + ' 85% 62%)'; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); }
      x.globalAlpha = 1;
    }
    var flat = function () { return foot; };
    arc(0, 1, flat, 1.5, .5, '#a4aab8');
    ON.forEach(function (day, n) {
      var spiral = function (t) { return first - (n + t) * step; }, q = Math.max(0, Math.min(1, p * 1.9 - n * .3)); q = q * q * (3 - 2 * q);
      day.forEach(function (g) { arc(g[0], g[1], spiral, 3, 1); if (q) arc(g[0], g[1], function (t) { return spiral(t) * (1 - q) + foot * q; }, 4.5, 1); });
    });
    x.font = '14px "Source Sans 3",sans-serif'; x.fillStyle = x.strokeStyle = '#a4aab8'; x.textBaseline = 'middle'; x.lineWidth = 1;
    var X = cx - R - 16; x.textAlign = 'right';
    for (var n = 0; n < 4; n++) { var y = first - (n + .5) * step; x.beginPath(); x.moveTo(X, y); x.lineTo(X - 5, y); x.stroke(); x.fillText(n, X - 9, y); }   // the left edge is half a day into each turn
    x.save(); x.translate(X - 34, first - 2 * step); x.rotate(-PI / 2); x.textAlign = 'center'; x.fillText('Sidereal day', 0, 0); x.restore();
    x.textAlign = 'center'; x.fillText('Sidereal time \u2192', cx, foot + ry + 15); x.fillText('Time \u2192', cx, foot - ry - 16);
  }
  function go(to) {
    folded = to; b.textContent = to ? 'Unfold' : 'Fold'; cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { p = +to; draw(); return; }
    var last; raf = requestAnimationFrame(function tick(now) { var d = last ? (now - last) / 2600 : 0; last = now; p = Math.max(0, Math.min(1, p + (to ? d : -d * 1.6))); draw(); if (p !== +to) raf = requestAnimationFrame(tick); });
  }
  b.addEventListener('click', function () { go(!folded); });
  addEventListener('resize', draw); draw(); if (document.fonts) document.fonts.ready.then(draw);
  setTimeout(function () { if (!folded) go(true); }, 1500);
})();
