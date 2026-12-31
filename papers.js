/* The map of papers on the Publications tab: topics are the cell bodies, papers sit where their branches end.
   Thick branches join a topic to the wider topic it belongs to.
   k = topics of a paper, c = collaboration paper. A new paper with up to 15 authors is added from
   INSPIRE by itself (see addPapers); a new collaboration paper has to be added to the list by hand. */
(function () {
  // Topic: name, colour group (0 = gravitational waves, 1 = black holes and cosmology), place on the wide map (0 to 1),
  // the topic it branches from, one line about it, and words that sort new papers
  var TOPICS = {
    gwb: ['Gravitational-wave background', 0, .55, .47, '', 'The combined signal of all the sources too faint to be seen one by one.', /background/i],
    iso: ['Isotropic GWB', 0, .37, .36, 'gwb', 'The average level of the background, taken to be the same in every direction.', /(^|[^n])isotropic/i],
    ani: ['Anisotropic GWB', 0, .78, .40, 'gwb', 'How the background changes from one direction of the sky to another.', /anisotrop|directional/i],
    map: ['Sky map-making', 0, .93, .22, 'ani', 'Turning detector data into maps of the gravitational-wave sky.', /map-?making|sky.?map/i],
    fold: ['Folded data', 0, .77, .08, 'map', 'Folding months of data into one sidereal day, so that a search runs much faster.', /folded|folding|pystoch/i],
    asaf: ['All-sky, all-frequency', 0, .95, .50, 'ani', 'Looking in every direction and at every frequency separately.', /all-frequency|narrowband/i],
    lss: ['Large-scale structure', 0, .92, .74, 'ani', 'Comparing the background with how galaxies are spread across the sky.', /galax|large-scale structure|cross-correlation/i],
    sep: ['Component separation', 0, .53, .72, 'gwb', 'Telling apart several backgrounds that overlap in the data.', /component|separat|disentangl/i],
    ns: ['Neutron stars', 0, .78, .92, 'gwb', 'Pulsars, their small deformations and their glitches, as sources of the background.', /neutron.star|pulsar/i],
    bin: ['Compact binaries', 0, .56, .93, 'gwb', 'Merging black holes and neutron stars, seen one by one or as a background.', /binar|population|coalescence/i],
    det: ['Future detectors', 0, .37, .10, 'gwb', 'What the Einstein Telescope, LIGO-India and other new detectors could see.', /next-generation|einstein telescope|cosmic explorer|lisa|LIGO-India/i],
    noi: ['Correlated noise', 0, .56, .16, 'gwb', 'Magnetic noise that reaches distant detectors together and can look like a signal.', /noise/i],
    cos: ['Cosmology', 1, .36, .84, 'gwb', 'Dark energy, and signals from the early Universe.', /cosmolog|dark energy|early universe|inflation/i],
    qnm: ['Quasinormal modes', 1, .37, .62, 'bin', 'The ringing of a disturbed black hole. In gravitational waves it is the last part of the signal, just after two black holes merge.', /quasi-?normal|ringdown|spectroscopy/i],
    bh: ['Black hole thermodynamics', 1, .19, .33, '', 'Black holes have a temperature and an entropy, and can change phase.', /thermodynam/i],
    gtd: ['Geometrothermodynamics', 1, .10, .09, 'bh', 'Thermodynamics written as geometry: where the curvature diverges, a phase transition may occur.', /geometrothermo|thermodynamic geometry/i],
    ent: ['Entropy spectrum', 1, .06, .52, 'bh', 'Whether the entropy of a black hole comes in equal steps.', /entropy|area spectrum/i],
    mg: ['Modified gravity', 1, .20, .66, 'bh', 'Black holes in theories that change or extend general relativity.', /modified|lovelock/i],
    hor: ['Ho\u0159ava gravity', 1, .07, .86, 'mg', 'A theory that treats space and time differently at very high energies.', /ho.ava/i],
    mas: ['Massive gravity', 1, .23, .92, 'mg', 'Theories in which the graviton has a small mass. Gravitational-wave detectors can put limits on that mass.', /massive gravity/i]
  };
  // Places on a phone, where the map is tall
  var PHONE = { fold: [.12, .02], map: [.5, .05], asaf: [.9, .02], ani: [.42, .20], lss: [.92, .19], noi: [.08, .30], ns: [.92, .37], gwb: [.45, .36], iso: [.08, .47],
    sep: [.62, .50], bin: [.95, .57], det: [.30, .58], cos: [.62, .67], qnm: [.14, .70], bh: [.42, .78], ent: [.88, .79], gtd: [.14, .89], mg: [.62, .89], hor: [.92, .97], mas: [.40, 1] };
  var PAPERS = /* papers */ [
    {"y": 2026, "t": "Directional Search for Persistent Gravitational Waves: Updated Results from the Fourth Observing Run of the LIGO-Virgo-KAGRA Collaboration Using Data from April 2024 to April 2025", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Preprint", "u": "https://inspirehep.net/literature/3246318", "k": "ani asaf lss", "x": "2612.32267", "c": 1},
    {"y": 2026, "t": "Updated upper limits on the isotropic gravitational-wave background from the LIGO, Virgo, and KAGRA fourth observing run through April 2025", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 114 (2026), 124031", "u": "https://inspirehep.net/literature/3195428", "k": "iso", "x": "2608.23477", "c": 1},
    {"y": 2026, "t": "Can machine learning improve the detectability and disentanglement of the gravitational-wave background?", "a": "H. Einsle, M. A. Bizouard, T. Regimbau, M. Sakellariadou, J. Suresh", "j": "Preprint", "u": "https://inspirehep.net/literature/3186846", "k": "sep cos bin", "x": "2608.00281"},
    {"y": 2026, "t": "Detector orientation matters: Consequences for gravitational-wave background detectability", "a": "N. Christensen, J. D. Romano, M. Sakellariadou, J. Suresh", "j": "Phys. Rev. D 114 (2026), L081101", "u": "https://inspirehep.net/literature/3171013", "k": "det gwb", "x": "2606.22985"},
    {"y": 2026, "t": "Directional search for persistent gravitational waves: Results from the first part of LIGO-Virgo-KAGRA’s fourth observing run", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 114 (2026), 022001", "u": "https://inspirehep.net/literature/3071146", "k": "ani asaf", "x": "2510.17487", "c": 1},
    {"y": 2026, "t": "Upper limits on the isotropic gravitational-wave background from the first part of LIGO, Virgo, and KAGRA’s fourth observing run", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 114 (2026), 042001", "u": "https://inspirehep.net/literature/2964643", "k": "iso", "x": "2508.20721", "c": 1},
    {"y": 2026, "t": "Mock data challenge for next-generation detectors", "a": "T. Regimbau, J. Suresh", "j": "Phys. Rev. D 113 (2026), 063028", "u": "https://inspirehep.net/literature/2935177", "k": "det bin", "x": "2506.12237"},
    {"y": 2026, "t": "The Science of the Einstein Telescope", "a": "Einstein Telescope Collaboration", "j": "JCAP 03 (2026), 081", "u": "https://inspirehep.net/literature/2901213", "k": "det cos qnm", "x": "2503.12263", "c": 1},
    {"y": 2025, "t": "Euclid: From Galaxies to Gravitational Waves – Forecasting Stochastic Gravitational Wave Background Anisotropies and Their Cross-Correlation", "a": "K. Z. Yang, G. Cusin, V. Mandic, C. Scarlata, J. Suresh and the Euclid Collaboration", "j": "Preprint", "u": "https://inspirehep.net/literature/3083499", "k": "lss bin", "x": "2511.11509", "c": 1},
    {"y": 2025, "t": "Impact of correlated magnetic noise on directional stochastic gravitational-wave background searches", "a": "S. Venikoudis, F. De Lillo, K. Janssens, J. Suresh, G. Bruno", "j": "Phys. Rev. D 111 (2025), 082005", "u": "https://inspirehep.net/literature/2849581", "k": "noi ani", "x": "2411.11746"},
    {"y": 2024, "t": "Estimating astrophysical population properties using a multicomponent stochastic gravitational-wave background search", "a": "F. De Lillo, J. Suresh", "j": "Phys. Rev. D 109 (2024), 103013", "u": "https://inspirehep.net/literature/2709310", "k": "sep bin", "x": "2310.05823"},
    {"y": 2023, "t": "Measurement of the cross-correlation angular power spectrum between the stochastic gravitational wave background and galaxy overdensity", "a": "K. Z. Yang, J. Suresh, G. Cusin, S. Banagiri, N. Feist, V. Mandic, C. Scarlata, I. Michaloliakos", "j": "Phys. Rev. D 108 (2023), 043025", "u": "https://inspirehep.net/literature/2651834", "k": "lss bin", "x": "2304.07621"},
    {"y": 2023, "t": "Angular power spectra of anisotropic stochastic gravitational wave background: Developing statistical methods and analyzing data from ground-based detectors", "a": "D. Agarwal, J. Suresh, S. Mitra, A. Ain", "j": "Phys. Rev. D 108 (2023), 023011", "u": "https://inspirehep.net/literature/2636369", "k": "ani asaf", "x": "2302.12516"},
    {"y": 2023, "t": "Probing ensemble properties of vortex-avalanche pulsar glitches with a stochastic gravitational-wave background search", "a": "F. De Lillo, J. Suresh, A. Depasse, M. Sieniawska, A. L. Miller, G. Bruno", "j": "Phys. Rev. D 107 (2023), 102001", "u": "https://inspirehep.net/literature/2605900", "k": "ns", "x": "2211.16857"},
    {"y": 2023, "t": "GWTC-3: Compact Binary Coalescences Observed by LIGO and Virgo during the Second Part of the Third Observing Run", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. X 13 (2023), 041039", "u": "https://inspirehep.net/literature/1961691", "k": "bin", "x": "2111.03606", "c": 1},
    {"y": 2023, "t": "Searches for Stochastic Gravitational-wave Background: lessons from LIGO-Virgo-KAGRA's third observing run", "a": "J. Suresh", "j": "57th Rencontres de Moriond, Gravitation, 13–18", "u": "https://doi.org/10.58027/bsnq-2422", "k": "gwb"},
    {"y": 2022, "t": "Targeted search for the stochastic gravitational-wave background from the galactic millisecond pulsar population", "a": "D. Agarwal, J. Suresh, V. Mandic, A. Matas, T. Regimbau", "j": "Phys. Rev. D 106 (2022), 043019", "u": "https://inspirehep.net/literature/2068379", "k": "ns ani", "x": "2204.08378"},
    {"y": 2022, "t": "Stochastic gravitational-wave background searches and constraints on neutron-star ellipticity", "a": "F. De Lillo, J. Suresh, A. L. Miller", "j": "Mon. Not. Roy. Astron. Soc. 513 (2022), 1105", "u": "https://inspirehep.net/literature/2047587", "k": "ns iso", "x": "2203.03536"},
    {"y": 2022, "t": "Gravitational-wave geodesy: Defining false alarm probabilities with respect to correlated noise", "a": "K. Janssens, T. A. Callister, N. Christensen, M. W. Coughlin, I. Michaloliakos, J. Suresh, N. van Remortel", "j": "Phys. Rev. D 105 (2022), 082001", "u": "https://inspirehep.net/literature/1985714", "k": "noi", "x": "2112.03560"},
    {"y": 2022, "t": "All-sky, all-frequency directional search for persistent gravitational waves from Advanced LIGO’s and Advanced Virgo’s first three observing runs", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 105 (2022), 122001", "u": "https://inspirehep.net/literature/1947455", "k": "asaf fold", "x": "2110.09834", "c": 1},
    {"y": 2022, "t": "The science case for LIGO-India", "a": "M. Saleem, J. Rana, V. Gayathri, A. Vijaykumar, S. Goyal, S. Sachdev, J. Suresh, S. Sudhagar, A. Mukherjee, G. Gaur, B. Sathyaprakash, A. Pai, R. X. Adhikari, P. Ajith, S. Bose", "j": "Class. Quant. Grav. 39 (2022), 025004", "u": "https://inspirehep.net/literature/1862135", "k": "det bin mas", "x": "2105.01716"},
    {"y": 2022, "t": "Jointly setting upper limits on multiple components of an anisotropic stochastic gravitational-wave background (proceedings)", "a": "J. Suresh", "j": "56th Rencontres de Moriond, Gravitation, 51–54", "u": "https://doi.org/10.58027/1e1n-7973", "k": "ani sep"},
    {"y": 2021, "t": "Jointly setting upper limits on multiple components of an anisotropic stochastic gravitational-wave background", "a": "J. Suresh, D. Agarwal, S. Mitra", "j": "Phys. Rev. D 104 (2021), 102003", "u": "https://inspirehep.net/literature/1869091", "k": "ani sep", "x": "2106.09593"},
    {"y": 2021, "t": "Upper limits on persistent gravitational waves using folded data and the full covariance matrix from Advanced LIGO’s first two observing runs", "a": "D. Agarwal, J. Suresh, S. Mitra, A. Ain", "j": "Phys. Rev. D 104 (2021), 123018", "u": "https://inspirehep.net/literature/1864179", "k": "map fold", "x": "2105.08930"},
    {"y": 2021, "t": "Search for anisotropic gravitational-wave backgrounds using data from Advanced LIGO and Advanced Virgo’s first three observing runs", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 104 (2021), 022005", "u": "https://inspirehep.net/literature/1851731", "k": "ani fold", "x": "2103.08520", "c": 1},
    {"y": 2021, "t": "Upper limits on the isotropic gravitational-wave background from Advanced LIGO and Advanced Virgo’s third observing run", "a": "LIGO-Virgo-KAGRA Collaboration", "j": "Phys. Rev. D 104 (2021), 022004", "u": "https://inspirehep.net/literature/1843263", "k": "iso", "x": "2101.12130", "c": 1},
    {"y": 2021, "t": "Unified mapmaking for an anisotropic stochastic gravitational wave background", "a": "J. Suresh, A. Ain, S. Mitra", "j": "Phys. Rev. D 103 (2021), 083024", "u": "https://inspirehep.net/literature/1829469", "k": "map", "x": "2011.05969"},
    {"y": 2019, "t": "Stochastic gravitational wave background mapmaking using regularized deconvolution", "a": "S. Panda, S. Bhagwat, J. Suresh, S. Mitra", "j": "Phys. Rev. D 100 (2019), 043541", "u": "https://inspirehep.net/literature/1735794", "k": "map", "x": "1905.08276"},
    {"y": 2019, "t": "Component separation map-making for stochastic gravitational wave background", "a": "A. Parida, J. Suresh, S. Mitra, S. Jhingan", "j": "Preprint", "u": "https://inspirehep.net/literature/1729131", "k": "map sep", "x": "1904.05056"},
    {"y": 2019, "t": "Directional limits on persistent gravitational waves using data from Advanced LIGO's first two observing runs", "a": "LIGO Scientific and Virgo Collaborations", "j": "Phys. Rev. D 100 (2019), 062001", "u": "https://inspirehep.net/literature/1726135", "k": "ani", "x": "1903.08844", "c": 1},
    {"y": 2019, "t": "Search for the isotropic stochastic background using data from Advanced LIGO’s second observing run", "a": "LIGO Scientific and Virgo Collaborations", "j": "Phys. Rev. D 100 (2019), 061101", "u": "https://inspirehep.net/literature/1724090", "k": "iso", "x": "1903.02886", "c": 1},
    {"y": 2018, "t": "Very fast stochastic gravitational wave background map making using folded data", "a": "A. Ain, J. Suresh, S. Mitra", "j": "Phys. Rev. D 98 (2018), 024001", "u": "https://inspirehep.net/literature/1663604", "k": "map fold", "x": "1803.08285"},
    {"y": 2016, "t": "Geometrothermodynamics of BTZ black hole in new massive gravity", "a": "J. Suresh, V. C. Kuriakose", "j": "Preprint", "u": "https://inspirehep.net/literature/1471271", "k": "mas gtd", "x": "1606.06098"},
    {"y": 2016, "t": "Thermodynamics and Geometrothermodynamics of Black holes in Modified Theories of Gravity", "a": "J. Suresh", "j": "Ph.D. thesis, CUSAT", "u": "https://inspirehep.net/literature/1643140", "k": "mg bh gtd ent"},
    {"y": 2016, "t": "Entropy spectrum of BTZ black hole in massive gravity", "a": "J. Suresh, V. C. Kuriakose", "j": "Preprint", "u": "https://inspirehep.net/literature/1454195", "k": "mas ent", "x": "1605.00142"},
    {"y": 2016, "t": "Thermodynamics and Geometrothermodynamics of Charged black holes in Massive Gravity", "a": "J. Suresh, C. P. Masroor, G. Prabhakar, V. C. Kuriakose", "j": "Preprint", "u": "https://inspirehep.net/literature/1425934", "k": "mas bh gtd", "x": "1603.00981"},
    {"y": 2016, "t": "Thermodynamics of Charged Lovelock-AdS Black Holes", "a": "C. B. Prasobh, J. Suresh, V. C. Kuriakose", "j": "Eur. Phys. J. C 76 (2016), 207", "u": "https://inspirehep.net/literature/1398342", "k": "mg bh gtd", "x": "1510.04784"},
    {"y": 2015, "t": "Entropy spectrum of (1+1) dimensional stringy black holes", "a": "J. Suresh, V. C. Kuriakose", "j": "Eur. Phys. J. C 75 (2015), 214", "u": "https://inspirehep.net/literature/1340301", "k": "ent", "x": "1501.04852"},
    {"y": 2015, "t": "A unified thermodynamic picture of Hořava-Lifshitz black hole in arbitrary space time", "a": "J. Suresh, R. Tharanath, V. C. Kuriakose", "j": "JHEP 01 (2015), 019", "u": "https://inspirehep.net/literature/1309869", "k": "hor gtd", "x": "1408.0911"},
    {"y": 2015, "t": "Phase transitions and Geometrothermodynamics of Regular black holes", "a": "R. Tharanath, J. Suresh, V. C. Kuriakose", "j": "Gen. Rel. Grav. 47 (2015), 46", "u": "https://inspirehep.net/literature/1300637", "k": "bh gtd", "x": "1406.3916"},
    {"y": 2014, "t": "Thermodynamic Geometry of the Reissner-Nordström-de Sitter black hole and its extremal case", "a": "R. Tharanath, J. Suresh, N. Varghese, V. C. Kuriakose", "j": "Gen. Rel. Grav. 46 (2014), 1743", "u": "https://inspirehep.net/literature/1292780", "k": "bh gtd", "x": "1404.6789"},
    {"y": 2014, "t": "The thermodynamics and thermodynamic geometry of the Park black hole", "a": "J. Suresh, R. Tharanath, N. Varghese, V. C. Kuriakose", "j": "Eur. Phys. J. C 74 (2014), 2819", "u": "https://inspirehep.net/literature/1286437", "k": "hor gtd", "x": "1403.4710"},
    {"y": 2013, "t": "Thermodynamics and quasinormal modes of Park black hole in Hořava gravity", "a": "J. Suresh, V. C. Kuriakose", "j": "Eur. Phys. J. C 73 (2013), 2613", "u": "https://inspirehep.net/literature/1257594", "k": "hor bh qnm", "x": "1310.2011"},
    {"y": 2013, "t": "Area spectrum and thermodynamics of KS black holes in Hořava gravity", "a": "J. Suresh, V. C. Kuriakose", "j": "Gen. Rel. Grav. 45 (2013), 1877", "u": "https://inspirehep.net/literature/1244303", "k": "hor bh ent", "x": "1307.6438"},
    {"y": 2013, "t": "Modified holographic Ricci dark energy model and statefinder diagnosis in flat universe", "a": "T. K. Mathew, J. Suresh, D. Divakaran", "j": "Int. J. Mod. Phys. D 22 (2013), 1350056", "u": "https://inspirehep.net/literature/1123741", "k": "cos", "x": "1207.5886"}
  ] /* end */;

  var box = document.getElementById('net'), svg = box.querySelector('svg'), tip = box.querySelector('.tip'), info = document.getElementById('net-info'), list = document.getElementById('net-list');
  var NS = 'http://www.w3.org/2000/svg', calm = matchMedia('(prefers-reduced-motion: reduce)');
  var nodes, links, topics, W = 0, H = 0, tall = false, picked = null, over = null, drag = null, heat = 0, running = false, signals = [];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function s(tag, cls, parent) { var e = document.createElementNS(NS, tag); e.setAttribute('class', cls); parent.append(e); return e; }
  function paperLink(p) { var a = el('a', '', p.t); a.href = p.u; return a; }
  function details(p) { return p.a + ' · ' + p.j; }
  function rand(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); }   // the same every visit

  function build() {
    svg.replaceChildren(); nodes = []; links = []; topics = {}; signals = [];
    var gl = s('g', 'gl', svg), gs = s('g', 'gs', svg), gp = s('g', 'gp', svg), gt = s('g', 'gt', svg);
    Object.keys(TOPICS).forEach(function (k, i) {
      var t = TOPICS[k], n = { topic: k, name: t[0], old: t[1], links: [], vx: 0, vy: 0, i: i };
      n.count = PAPERS.filter(function (p) { return p.k.split(' ').indexOf(k) >= 0; }).length;
      n.r = k === 'gwb' ? 24 : 9 + 2.6 * Math.sqrt(n.count);
      topics[k] = n; nodes.push(n);
      n.g = s('g', 'topic' + (n.old ? ' old' : ''), gt);
      s('circle', 'glow', n.g).setAttribute('r', n.r * 2.1);
      s('path', 'soma', n.g);
      n.label = s('text', '', n.g); 
      n.g.setAttribute('tabindex', '0'); n.g.setAttribute('role', 'button');
      n.g.setAttribute('aria-label', n.name + ', ' + n.count + (n.count === 1 ? ' paper' : ' papers'));
    });
    Object.keys(TOPICS).forEach(function (k, i) {
      var up = topics[TOPICS[k][4]]; if (!up) return;
      var l = { a: up, b: topics[k], trunk: true, bend: (rand(i + 50) - .5) * .35, p: s('path', 'link trunk' + (topics[k].old ? ' old' : ''), gl) };
      links.push(l); l.a.links.push(l); l.b.links.push(l);
    });
    PAPERS.forEach(function (p, i) {
      var ks = p.k.split(' '), n = { paper: p, links: [], r: 5, vx: 0, vy: 0, i: i };
      n.old = p.y < 2017 ? 1 : 0;
      n.g = s('g', 'paper' + (n.old ? ' old' : '') + (p.c ? ' collab' : ''), gp);
      s('circle', 'hit', n.g).setAttribute('r', 13);
      s('circle', 'dot', n.g).setAttribute('r', n.r);
      nodes.push(n);
      ks.forEach(function (k) {
        var l = { a: topics[k], b: n, bend: (rand(links.length + 3) - .5) * .5 };
        l.p = s('path', 'link' + (n.old ? ' old' : ''), gl);
        links.push(l); l.a.links.push(l); n.links.push(l);
      });
    });
    nodes.forEach(bind);
    for (var i = 0; i < 3; i++) signals.push({ dot: s('circle', 'signal', gs), wait: i * 40 });
    signals.forEach(function (g) { g.dot.setAttribute('r', 2.6); g.dot.style.display = 'none'; });
  }

  // ---- Layout: papers are pulled to their topics and pushed away from each other
  function place() {
    nodes.forEach(function (n) {
      if (n.topic) {
        var t = TOPICS[n.topic];
        n.hx = tall ? 40 + PHONE[n.topic][0] * (W - 80) : 50 + t[2] * (W - 100);
        n.hy = tall ? 40 + PHONE[n.topic][1] * (H - 110) : 52 + (t[3] - .1) / .78 * (H - 130);
        n.x = n.hx; n.y = n.hy;
        var lab = n.name.split(' '); n.label.replaceChildren();
        var lines = lab.length === 1 ? lab : lab.length === 2 ? lab : [lab.slice(0, 2).join(' '), lab.slice(2).join(' ')];
        lines.forEach(function (x, i) { var u = s('tspan', '', n.label); u.setAttribute('x', 0); u.setAttribute('y', n.r + 17 + i * 16); u.textContent = x; });
        n.lw = Math.max.apply(null, lines.map(function (x) { return x.length; })) * 3.9; n.lh = lines.length * 16;
      }
    });
    nodes.forEach(function (n) {
      if (!n.paper) return;
      var x = 0, y = 0; n.links.forEach(function (l) { x += l.a.x; y += l.a.y; });
      var a = rand(n.i) * 6.283, d = n.links.length > 1 ? 14 : 46;
      n.x = x / n.links.length + Math.cos(a) * d; n.y = y / n.links.length + Math.sin(a) * d; n.vx = n.vy = 0;
    });
  }
  function step() {
    var i, j, a, b, dx, dy, d, f;
    for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) {
      a = nodes[i]; b = nodes[j]; dx = b.x - a.x; dy = b.y - a.y; d = Math.hypot(dx, dy) || .1;
      var reach = a.r + b.r + (a.paper && b.paper ? 30 : 34);
      if (d < reach) { f = (reach - d) / d * .22 * heat; push(a, -dx * f, -dy * f); push(b, dx * f, dy * f); }
      // keep papers off the topic names
      if (a.topic && b.paper) {
        var ly = a.y + a.r + 6 + a.lh / 2, ox = a.lw + 11 - Math.abs(b.x - a.x), oy = a.lh / 2 + 13 - Math.abs(b.y - ly);
        if (ox > 0 && oy > 0) { if (ox < oy) push(b, (b.x < a.x ? -1 : 1) * ox * .4, 0); else push(b, 0, (b.y < ly ? -1 : 1) * oy * .4); }
      }
    }
    links.forEach(function (l) {
      if (l.trunk) return;
      dx = l.a.x - l.b.x; dy = l.a.y - l.b.y; d = Math.hypot(dx, dy) || .1;
      f = (d - (l.b.links.length > 1 ? 66 : 58)) / d * (.07 / l.b.links.length) * heat;
      push(l.b, dx * f, dy * f); push(l.a, -dx * f * .15, -dy * f * .15);
    });
    nodes.forEach(function (n) {
      if (n.topic) push(n, (n.hx - n.x) * .08 * heat, (n.hy - n.y) * .08 * heat);
      if (n === drag) { n.vx = n.vy = 0; return; }
      n.vx *= .62; n.vy *= .62; n.x += n.vx; n.y += n.vy;
      var mx = n.topic ? n.lw + 4 : 12, my = n.topic ? n.r + n.lh + 12 : 12;
      n.x = Math.max(mx, Math.min(W - mx, n.x)); n.y = Math.max(n.topic ? n.r + 6 : 12, Math.min(H - my, n.y));
    });
    heat *= .985;
  }
  function push(n, x, y) { n.vx += x; n.vy += y; }

  // ---- Drawing
  function curve(l) {
    var a = l.a, b = l.b, dx = b.x - a.x, dy = b.y - a.y;
    l.cx = (a.x + b.x) / 2 - dy * l.bend; l.cy = (a.y + b.y) / 2 + dx * l.bend;
    var ex = l.cx - a.x, ey = l.cy - a.y, d = Math.hypot(ex, ey) || 1, w = l.trunk ? 7 : 3.6, e = l.trunk ? 2.2 : 0, m = l.trunk ? 2.6 : .9, nx = -ey / d, ny = ex / d;
    // thick at the cell body, thin at the paper
var fx = b.x - l.cx, fy = b.y - l.cy, q = Math.hypot(fx, fy) || 1, ux = -fy / q * e, uy = fx / q * e;
    l.p.setAttribute('d', 'M' + [a.x + nx * w, a.y + ny * w] + 'Q' + [l.cx + nx * m, l.cy + ny * m] + ' ' + [b.x + ux, b.y + uy] + 'L' + [b.x - ux, b.y - uy] + 'Q' + [l.cx - nx * m, l.cy - ny * m] + ' ' + [a.x - nx * w, a.y - ny * w] + 'Z');
  }
  function soma(n) {   // a round body, drawn out a little towards each branch
    var N = 40, pts = [], i;
    var dirs = n.links.map(function (l) { return Math.atan2(l.cy - n.y, l.cx - n.x); });
    for (i = 0; i < N; i++) {
      var t = i / N * 6.2832, r = n.r;
      var most = 0; dirs.forEach(function (d) { var c = Math.cos(t - d); if (c > .9) most = Math.max(most, (c - .9) * 10); });
      r *= .86 + .42 * most * most; pts.push([(Math.cos(t) * r).toFixed(1), (Math.sin(t) * r).toFixed(1)]);
    }
    n.g.querySelector('.soma').setAttribute('d', 'M' + pts.join('L') + 'Z');
  }
  function draw() {
    links.forEach(curve);
    nodes.forEach(function (n) { n.g.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')'); if (n.topic) soma(n); });
  }

  // ---- Signals wander through the network: paper, topic, paper, topic
  function fire(g) {
    var focus = over || picked, from = g.at, ls;
    if (focus && (!from || !lit(from, focus))) from = focus;
    if (!from) from = nodes[Math.floor(Math.random() * nodes.length)];
    ls = from.links.filter(function (l) { return !focus || l.on; });
    if (ls.length > 1) ls = ls.filter(function (l) { return l !== g.l; });
    g.l = ls[Math.floor(Math.random() * ls.length)]; if (!g.l) { g.at = null; g.wait = 30; return; }
    g.back = from === g.l.b; g.t = 0;
    g.dot.setAttribute('class', 'signal' + (g.l.b.old ? ' old' : ''));
  }
  function moveSignals() {
    signals.forEach(function (g) {
      if (g.wait > 0) { g.wait--; g.dot.style.display = 'none'; return; }
      if (!g.l) { fire(g); if (!g.l) return; }
      var l = g.l, len = Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y) || 1;
      g.t += 1.5 / len; var t = Math.min(1, g.t), u = g.back ? 1 - t : t, v = 1 - u;
      g.dot.setAttribute('cx', v * v * l.a.x + 2 * u * v * l.cx + u * u * l.b.x);
      g.dot.setAttribute('cy', v * v * l.a.y + 2 * u * v * l.cy + u * u * l.b.y);
      g.dot.style.display = '';
      if (g.t >= 1) {
        g.at = g.back ? l.a : l.b;
        if (g.at.topic && g.at.g.animate) g.at.g.querySelector('.glow').animate([{ opacity: .5 }, { opacity: .14 }], { duration: 900 });
        fire(g);
      }
    });
  }
  function frame() {
    if (!W || document.hidden || !box.offsetParent) { running = false; return; }
    if (heat > .04) { step(); draw(); }
    if (!calm.matches) moveSignals();
    if (heat <= .04 && calm.matches) { running = false; return; }
    requestAnimationFrame(frame);
  }
  function wake(h) { heat = Math.max(heat, h || 0); if (!running) { running = true; requestAnimationFrame(frame); } }

  // ---- Pointing and choosing
  function family(n) {   // a topic and everything that branches from it
    var out = [n]; n.links.forEach(function (l) { if (n.topic && l.trunk && l.a === n) out = out.concat(family(l.b)); }); return out;
  }
  function lit(n, f) { return n === f || n.links.some(function (l) { return l.on; }); }
  function paint() {
    var f = over || picked;
    box.classList.toggle('focus', !!f);
    var fam = f ? family(f) : [];
    links.forEach(function (l) { l.on = fam.indexOf(l.a) >= 0 || l.b === f; l.p.classList.toggle('on', l.on); });
    nodes.forEach(function (n) { n.g.classList.toggle('on', !!f && lit(n, f)); n.g.classList.toggle('picked', n === picked); });
  }
  function hover(n) {
    over = n; paint();
    if (!n || !n.paper || n === drag) { tip.hidden = true; return; }
    tip.hidden = false; tip.textContent = n.paper.t + ' (' + n.paper.y + ')';
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(0, Math.min(W - w, n.x - w / 2)) + 'px';
    tip.style.top = (n.y - h - 14 > 0 ? n.y - h - 14 : n.y + 14) + 'px';
  }
  function pick(n) {
    picked = n; paint();
    info.replaceChildren(); info.scrollTop = 0;
    if (!n) return;
    info.classList.toggle('left', n.x > W / 2);   // the card covers the side away from the choice
    var shut = el('button', 'shut', '\u00d7'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close'); shut.addEventListener('click', function () { pick(null); }); info.append(shut);
    if (n.topic) {
      var t = TOPICS[n.topic], ul = el('ul');
      info.append(el('h3', '', n.name), el('p', '', t[5]));
      steps(n.links.filter(function (l) { return l.trunk; }).map(function (l) { return l.a === n ? l.b : l.a; }));
      n.links.forEach(function (l) { if (l.trunk) return; var li = el('li'); li.append(paperLink(l.b.paper), ' ', el('span', '', l.b.paper.y)); ul.append(li); });
      info.append(ul);
    } else {
      var p = n.paper, h = el('h3'); h.append(paperLink(p));
      info.append(h, el('p', '', p.a), el('p', '', p.j));
      if (p.x) { var x = el('p'), a = el('a', '', 'arXiv:' + p.x); a.href = 'https://arxiv.org/abs/' + p.x; x.append(a); info.append(x); }
      steps(n.links.map(function (l) { return l.a; }));
    }
    if (info.offsetTop > box.offsetTop + 50) info.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });   // on a phone it sits below the map
  }
  function steps(to) {   // buttons to the neighbouring topics
    var q = el('p', 'to');
    to.forEach(function (t) { var b = el('button', '', t.name); b.type = 'button'; b.addEventListener('click', function () { pick(t); }); q.append(b); });
    info.append(q);
  }
  function bind(n) {
    n.g.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !drag) hover(n); });
    n.g.addEventListener('pointerleave', function () { if (!drag) hover(null); });
    n.g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(n); } });
    n.g.addEventListener('click', function (e) { e.stopPropagation(); if (!n.moved) pick(n === picked ? null : n); n.moved = false; });
    n.g.addEventListener('pointerdown', function (e) {
      n.moved = false;
      if (e.pointerType !== 'mouse' || e.button) return;   // on a phone, a finger scrolls the page
      e.preventDefault();
      var r = svg.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      function move(ev) {
        if (!n.moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return;
        n.moved = true; drag = n; tip.hidden = true;
        n.x = Math.max(12, Math.min(W - 12, ev.clientX - r.left)); n.y = Math.max(12, Math.min(H - 12, ev.clientY - r.top)); wake(.6); draw();
      }
      function up() { drag = null; removeEventListener('pointermove', move); removeEventListener('pointerup', up); hover(null); wake(.6); setTimeout(function () { n.moved = false; }, 0); }
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    });
  }
  svg.addEventListener('click', function () { pick(null); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && picked) pick(null); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wake(); });

  // ---- The same papers as a plain list
  function fillList() {
    list.replaceChildren.apply(list, Object.keys(TOPICS).map(function (k) {
      var d = el('div'), ul = el('ul'); d.append(el('h3', '', TOPICS[k][0]), ul);
      PAPERS.forEach(function (p) {
        if (p.k.split(' ').indexOf(k) < 0) return;
        var li = el('li'); li.append(paperLink(p), el('p', '', details(p) + (p.j.indexOf(p.y) < 0 ? ' (' + p.y + ')' : ''))); ul.append(li);
      });
      return d;
    }));
  }
  function size() {
    var w = box.clientWidth; if (!w) return;
    if (w === W) { wake(); return; }
    W = w; tall = W < 560; H = tall ? 1080 : 660;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.style.height = H + 'px';
    place(); heat = 1; for (var i = 0; i < 300; i++) step(); draw(); heat = 0; wake();
  }
  // New papers from INSPIRE, sorted by words in the title. One that fits no topic is left out until it is added above.
  window.addPapers = function (found) {
    var have = {}; PAPERS.forEach(function (p) { have[p.u] = 1; });
    found = found.filter(function (p) {
      p.k = Object.keys(TOPICS).filter(function (k) { return k !== 'gwb' && TOPICS[k][6].test(p.t); }).slice(0, 3).join(' ') || (TOPICS.gwb[6].test(p.t) ? 'gwb' : '');
      return p.k && !have[p.u];
    });
    if (!found.length) return;
    PAPERS = found.concat(PAPERS).sort(function (a, b) { return b.y - a.y; });
    pick(null); build(); fillList(); W = 0; size();
  };
  build(); fillList(); new ResizeObserver(size).observe(box);
})();
