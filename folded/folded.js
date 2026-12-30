/* Folded data on cylinders. data/info.json: nt sidereal-time columns x nf rows, equal log steps in frequency from f0 to f1,
   and one greyscale PNG per run (top row = f1): 0 = no data (grey, or see-through with the notches on), 1..255 = equal log steps from lo to hi. 
   notch: rows [first, one past last] hidden by the switch, from the notch list of the sky maps. Made by build.py. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, PI = Math.PI, DAY = 23 + 56 / 60 + 4.1 / 3600;
  var VIR = '440154470d6048186a482374472e7c4538824241863e4a893a548c365d8d32658e2e6d8e2b758e287d8e25848e228c8d1f948c1e9c8920a38625ab822eb37c3aba7648c16e58c7656ccd5a7fd34e93d741a8db34c0df25d5e21aeae51afde725'.match(/../g).map(function (h) { return parseInt(h, 16); });   // matplotlib viridis, 32 steps
  function viridis(t) { t = Math.max(0, Math.min(1, t)) * 31; var i = Math.min(30, Math.floor(t)), g = t - i; return [0, 1, 2].map(function (k) { return Math.round(VIR[i * 3 + k] * (1 - g) + VIR[i * 3 + 3 + k] * g); }); }
  var LINE = ['#e8a33d', '#6fb7ff', '#ff7d8a', '#9ddf7a'], GREY = [96, 102, 118];
  var info, runs, u = 0, tilt = .42, picked = 0, playing = false, notched = false;   // u: sidereal time facing you, 0 to 1
  var RY = 1.55;   // cylinder height over its radius
  function rad(w) { return Math.min(.4 * w, w / 2 - 56); }   // radius for a canvas w wide, leaving room for the axis

  var VS = 'attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}';
  // Seen from far away: each canvas point meets the near wall, or the far wall through the open top or an empty row.
  var FS = 'precision highp float;varying vec2 q;uniform sampler2D d,c;uniform vec2 px,k;uniform float u,e,h,cut;' +
    'vec4 wall(vec2 s,float D,float g){float z=(s.y+D*sin(e))/cos(e);if(abs(z)>h)return vec4(0.);' +
    'float v=texture2D(d,vec2(fract(u+atan(s.x,D)/6.2831853),.5-z/(2.*h))).r;' +
    'if(v<.002)return cut>.5?vec4(0.):vec4(vec3(0.376,0.400,0.463)*g,1.);return vec4(texture2D(c,vec2((v*255.-.5)/255.,.5)).rgb*g,1.);}' +
    'vec4 one(vec2 s){if(abs(s.x)>=1.)return vec4(0.);float D=sqrt(1.-s.x*s.x);vec4 n=wall(s,D,1.);return n.a>0.?n:wall(s,-D,.8);}' +
    'void main(){vec4 a=vec4(0.);for(int i=0;i<3;i++)for(int j=0;j<3;j++)a+=one(q*k+(vec2(float(i),float(j))-1.)/3.*px);gl_FragColor=a/9.;}';

  function setup(r) {
    var gl = r.gl = r.c.getContext('webgl', { premultipliedAlpha: true, antialias: false }); if (!gl) return false;
    var P = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) { var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(P, o); });
    gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return false;
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    r.loc = {}; ['d', 'c', 'px', 'k', 'u', 'e', 'h', 'cut'].forEach(function (n) { r.loc[n] = gl.getUniformLocation(P, n); });
    var T = [];
    function tex(unit, w, h, f, data, m) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, T[unit] = T[unit] || gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, f, gl.UNSIGNED_BYTE, data); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x, m); }); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE); }); }
    var pal = new Uint8Array(255 * 3); for (var i = 0; i < 255; i++) pal.set(viridis(i / 254), i * 3);
    r.send = function () { tex(0, info.nt, info.nf, gl.LUMINANCE, r.lev, gl.NEAREST); };
    r.send(); tex(1, 255, 1, gl.RGB, pal, gl.LINEAR);
    gl.uniform1i(r.loc.d, 0); gl.uniform1i(r.loc.c, 1);
    return true;
  }
  function fit(c) { var s = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * s), h = Math.round(c.clientHeight * s); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return s; }
  function hm(x) { var m = Math.round((x - Math.floor(x)) * DAY * 60) % 1436; return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; }
  function fz(f) { return Math.log(f / info.f0) / Math.log(info.f1 / info.f0); }   // 0 at the bottom, 1 at the top

  function cylinder(r) {
    var s = fit(r.c), W = r.c.width, H = r.c.height, h = RY / 2, gl = r.gl, R = rad(W / s) * s;
    if (gl) {
      gl.viewport(0, 0, W, H); gl.uniform2f(r.loc.k, W / 2 / R, H / 2 / R); gl.uniform2f(r.loc.px, 1 / R, 1 / R);
      gl.uniform1f(r.loc.u, u); gl.uniform1f(r.loc.e, tilt); gl.uniform1f(r.loc.h, h); gl.uniform1f(r.loc.cut, notched ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    fit(r.o); var x = r.o.getContext('2d'); x.clearRect(0, 0, W, H);
    x.font = 13 * s + 'px "Source Sans 3",sans-serif'; x.fillStyle = '#a4aab8'; x.strokeStyle = '#a4aab8'; x.lineWidth = s;
    function pt(a, z) { return [W / 2 + R * Math.sin(a), H / 2 - R * (z * Math.cos(tilt) - Math.cos(a) * Math.sin(tilt))]; }
    x.textAlign = 'right'; x.textBaseline = 'middle';
    [20, 50, 100, 200, 500, 1000].forEach(function (f) {
      var t = fz(f); if (t < 0 || t > 1) return; var p = pt(-PI / 2, (t - .5) * RY);
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] - 5 * s, p[1]); x.stroke(); x.fillText(f, p[0] - 8 * s, p[1]);
    });
    x.save(); x.translate(10 * s, H / 2); x.rotate(-PI / 2); x.textAlign = 'center'; x.fillText('Frequency (Hz)', 0, 0); x.restore();
    x.textAlign = 'center';
    for (var i = 0; i < 24; i += 2) {   // hours round the foot, the near half only
      var a = (i / DAY - u) * 2 * PI; a -= 2 * PI * Math.round(a / 2 / PI); if (Math.abs(a) > 1.35) continue;
      var p = pt(a, -RY / 2); x.globalAlpha = Math.min(1, (1.35 - Math.abs(a)) * 4);
      x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0], p[1] + 6 * s); x.stroke(); x.fillText(i + 'h', p[0], p[1] + 15 * s);
    }
    x.globalAlpha = 1;
  }

  // The two flat plots share these axes: frequency on a log scale
  function frame(c, L, B) {
    var s = fit(c), x = c.getContext('2d'); x.setTransform(s, 0, 0, s, 0, 0); var W = c.width / s, H = c.height / s; x.clearRect(0, 0, W, H);
    x.font = '14px "Source Sans 3",sans-serif'; x.fillStyle = '#a4aab8'; x.strokeStyle = '#2b3140'; x.lineWidth = 1;
    return { x: x, W: W, H: H, l: L, t: 8, w: W - L - 8, h: H - B - 8 };
  }
  var flatBox;
  function flat() {
    var r = runs[picked], b = flatBox = frame($('flat'), 48, 44), x = b.x; if (!r.pic) return;
    x.imageSmoothingQuality = 'high'; x.drawImage(r.pic, b.l, b.t, b.w, b.h);
    x.textAlign = 'right'; x.textBaseline = 'middle';
    [20, 50, 100, 200, 500, 1000].forEach(function (f) { var t = fz(f); if (t >= 0 && t <= 1) x.fillText(f, b.l - 7, b.t + b.h * (1 - t)); });
    x.textAlign = 'center'; for (var i = 0; i < 24; i += 4) x.fillText(i + 'h', b.l + b.w * i / DAY, b.t + b.h + 13);
    x.fillText('Sidereal time (frequency in Hz upwards)', b.l + b.w / 2, b.H - 8);
    var X = b.l + b.w * u; x.fillStyle = '#000'; x.fillRect(X - 2, b.t, 4, b.h); x.fillStyle = '#fff'; x.fillRect(X - 1, b.t, 2, b.h);
  }
  function spectrum() {
    var b = frame($('spec'), 56, 44), x = b.x, lo = 1e9, hi = 0, dec = Math.log10(info.hi / info.lo) / 255;
    runs.forEach(function (r) { if (r.all) r.all.forEach(function (v) { if (v) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }); });
    if (!hi) return; lo -= 6; hi += 6;
    function Y(v) { return b.t + b.h * (1 - (v - lo) / (hi - lo)); }
    x.textBaseline = 'middle';
    for (var e = Math.ceil(Math.log10(info.lo) + lo * dec); e <= Math.log10(info.lo) + hi * dec; e++) { var y = Y((e - Math.log10(info.lo)) / dec + .5); x.beginPath(); x.moveTo(b.l, y); x.lineTo(b.l + b.w, y); x.stroke(); x.textAlign = 'right'; x.fillText(ten(e), b.l - 7, y); }
    x.textAlign = 'center'; [20, 50, 100, 200, 500, 1000].forEach(function (f) { var t = fz(f); if (t < 0 || t > 1) return; var X = b.l + b.w * t; x.beginPath(); x.moveTo(X, b.t); x.lineTo(X, b.t + b.h); x.stroke(); x.fillText(f, X, b.t + b.h + 13); });
    x.fillText('Frequency (Hz)', b.l + b.w / 2, b.H - 8);
    x.lineWidth = 1.4; x.lineJoin = 'round';
    runs.forEach(function (r, n) { if (!r.med) return; x.strokeStyle = LINE[n]; x.beginPath(); var on = false; r.med.forEach(function (v, j) { if (!v) { on = false; return; } var X = b.l + b.w * (1 - (j + .5) / info.nf); if (on) x.lineTo(X, Y(v)); else x.moveTo(X, Y(v)); on = true; }); x.stroke(); });
  }
  function ten(e) { return '10' + String(e).replace(/./g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[c] || '⁻'; }); }

  var want;
  function draw() { if (!want) want = requestAnimationFrame(function () { want = 0; runs.forEach(function (r) { if (r.lev) cylinder(r); }); flat(); $('now').textContent = 'Facing you: ' + hm(u) + ' sidereal time'; if (document.activeElement !== $('t') || playing) $('t').value = u * 8616; }); }
  function set(x) { u = x - Math.floor(x); draw(); }
  var last;
  function tick(now) { if (!playing) return; if (last) set(u + Math.min(100, now - last) / 45000); last = now; requestAnimationFrame(tick); }   // one day in 45 s
  function play(on) { if (on === playing) return; playing = on; last = 0; $('play').textContent = on ? 'Pause' : 'Turn'; $('play').setAttribute('aria-pressed', on); if (on) requestAnimationFrame(tick); }

  function medians(lev) {   // of each row over the day, in levels; 0 where less than a fifth of the day has data
    var out = [], i, j; for (j = 0; j < info.nf; j++) { var h = new Uint32Array(256), t = 0; for (i = 0; i < info.nt; i++) h[lev[j * info.nt + i]]++; var half = (info.nt - h[0]) / 2; if (half < info.nt * .1) { out.push(0); continue; } for (i = 1; t + h[i] < half; i++) t += h[i]; out.push(i + (half - t) / h[i] - .5); }
    return out;
  }
  function cut(r) {   // apply the notches, or put the data back, in everything drawn from this run
    r.lev = r.raw.slice(); r.med = r.all.slice();
    if (notched) info.notch.forEach(function (g) { r.lev.fill(0, g[0] * info.nt, g[1] * info.nt); r.med.fill(0, g[0], g[1]); });
    var x = r.pic.getContext('2d'), p = x.createImageData(info.nt, info.nf), d = new Uint32Array(p.data.buffer), T = [notched ? 0 : (255 << 24 | GREY[2] << 16 | GREY[1] << 8 | GREY[0]) >>> 0], i;
    for (i = 0; i < 255; i++) { var q = viridis(i / 254); T.push((255 << 24 | q[2] << 16 | q[1] << 8 | q[0]) >>> 0); }
    for (i = 0; i < d.length; i++) d[i] = T[r.lev[i]];
    x.putImageData(p, 0, 0); if (r.send) r.send();
  }
  function load(r, n) {
    return fetch('data/' + r.img).then(function (a) { if (!a.ok) throw a.status; return a.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: 'none' }); }).then(function (im) {
      var c = document.createElement('canvas'), N = info.nt * info.nf, i; c.width = info.nt; c.height = info.nf;
      var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      var d = x.getImageData(0, 0, info.nt, info.nf).data; r.raw = new Uint8Array(N); for (i = 0; i < N; i++) r.raw[i] = d[i * 4];
      r.pic = c; r.all = medians(r.raw); cut(r);
      r.w.textContent = setup(r) ? '' : 'This browser cannot draw the cylinder. The flat map below shows the same data.';
      draw(); spectrum();
    }).catch(function () { r.w.textContent = 'This run could not be loaded.'; });
  }

  fetch('data/info.json').then(function (r) { return r.json(); }).then(function (o) {
    info = o; runs = o.runs; notched = $('notch').checked; $('note').innerHTML = o.note;
    runs.forEach(function (r, n) {
      var f = document.createElement('figure'), b = document.createElement('div'), k = document.createElement('figcaption'), m = document.createElement('small');
      b.className = 'cyl'; b.tabIndex = 0; b.setAttribute('role', 'img'); b.setAttribute('aria-label', r.name + ' on a cylinder. Arrow keys turn and tilt it.');
      r.c = document.createElement('canvas'); r.o = document.createElement('canvas'); r.w = document.createElement('div'); r.w.className = 'wait'; r.w.textContent = 'Loading…';
      b.append(r.c, r.o, r.w); k.textContent = r.name; m.textContent = r.when; f.append(k, m, b); $('cyls').append(f);
      var at = null;
      b.addEventListener('pointerdown', function (e) { at = [e.clientX, e.clientY]; b.setPointerCapture(e.pointerId); play(false); });
      b.addEventListener('pointermove', function (e) { if (!at) return; tilt = Math.max(0, Math.min(1.1, tilt + (e.clientY - at[1]) / 200)); set(u - (e.clientX - at[0]) / rad(b.clientWidth) / 2 / PI); at = [e.clientX, e.clientY]; });
      ['pointerup', 'pointercancel'].forEach(function (t) { b.addEventListener(t, function () { at = null; }); });
      b.addEventListener('keydown', function (e) { var d = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); play(false); tilt = Math.max(0, Math.min(1.1, tilt + d[1] * .08)); set(u + d[0] / 48); });
      var p = document.createElement('button'); p.textContent = r.name; p.setAttribute('aria-pressed', n === picked); p.addEventListener('click', function () { picked = n; [].forEach.call($('pick').children, function (q, i) { q.setAttribute('aria-pressed', i === n); }); draw(); }); $('pick').append(p);
      var l = document.createElement('span'), i = document.createElement('i'); i.style.background = LINE[n]; l.append(i, r.name); $('leg').append(l);
    });
    var g = document.createElement('span'); g.textContent = 'Lower means quieter detectors and more days averaged'; $('leg').append(g);
    var x = $('key').getContext('2d'); for (var q = 0; q < 400; q++) { x.fillStyle = 'rgb(' + viridis(q / 399) + ')'; x.fillRect(q, 0, 1, 1); }
    var A = Math.log10(o.lo), B = Math.log10(o.hi); for (var e = Math.ceil(A); e <= B; e++) { var s = document.createElement('span'); s.textContent = ten(e); s.style.left = 100 * (e - A) / (B - A) + '%'; $('kt').append(s); }
    $('kt').insertAdjacentHTML('afterend', '<small>' + o.quantity + '</small>');
    $('t').addEventListener('input', function () { play(false); set(Math.min(.99999, this.value / 8616)); });
    $('notch').addEventListener('change', function () { notched = this.checked; runs.forEach(function (r) { if (r.raw) cut(r); }); draw(); spectrum(); });
    $('play').addEventListener('click', function () { play(!playing); });
    var F = $('flat'), go = function (e) { var r = F.getBoundingClientRect(); play(false); set(Math.max(0, Math.min(.99999, (e.clientX - r.left - flatBox.l) / flatBox.w))); };
    F.addEventListener('pointerdown', function (e) { F.setPointerCapture(e.pointerId); go(e); }); F.addEventListener('pointermove', function (e) { if (e.buttons) go(e); });
    addEventListener('resize', function () { draw(); spectrum(); });
    var h = parseFloat(location.hash.slice(1)); if (h >= 0) u = (h / DAY) % 1;
    Promise.all(runs.map(load)).then(function () { if (!(h >= 0) && !matchMedia('(prefers-reduced-motion:reduce)').matches) play(true); });
  }).catch(function () { $('cyls').textContent = 'The data could not be loaded.'; });
})();
