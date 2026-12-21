/* Dot grid on the project cards and case study headers.
   - Text stays clear: every line of text gets a dot-free zone whose edge is roughened with noise,
     so it reads as a natural thinning, not a cut-out box.
   - Elsewhere, soft organic patches of the grid are missing too, so the clear zones belong to the pattern.
   - Each dot has its own shade, from light to darker.
   - Near the cursor the remaining dots brighten and grow a little; the clear zones never light up. */
(function () {
  var cards = Array.prototype.slice.call(document.querySelectorAll('.pc'));
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TEXT = '.pc-brand, .pc-title, .pc-desc, .case-back';
  var BOXES = '.pc-stats li, .stat-pill';
  var MEDIA = '.pc-media';

  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function noise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function smooth(e0, e1, x) { var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

  cards.forEach(function (card, ci) {
    var cv = card.querySelector('.pc-dots'); if (!cv) return;
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, GAP = 17, R = 150, dots = [];
    var rgb, glow, DOT_BASE, DOT_RANGE;
    /* each card glows toward its own color: a deeper green on the light card, near-white on the dark one */
    var hero = card.classList.contains('case-hero');
    /* resting dots: stronger than before; a touch more on the near-black Threadit card, where lavender reads faint */
    function colors() {
      var cs = getComputedStyle(card);
      rgb = (cs.getPropertyValue('--pc-dot') || '120,120,120').trim().split(',').map(Number);
      glow = (cs.getPropertyValue('--pc-glow') || '255,255,255').trim().split(',').map(Number);
      var darkCard = cs.getPropertyValue('--pc-dark').trim() === '1';
      DOT_BASE = darkCard ? 0.2 : 0.17; DOT_RANGE = darkCard ? 0.36 : 0.34;
    }
    colors();
    window.addEventListener('pc-recolor', function () { colors(); build(); draw(); });   // the preview's card color picker
    var FADE = hero ? [14, 86] : [8, 56];   // how far the clear zone around text fades out
    var mediaRect = null;
    /* a pattern of its own for every card and header: the seed comes from the project, plus a different offset for headers */
    var key = (card.className.match(/pc-(tri|th)\b/) || ['', 'x' + ci])[0] + (card.classList.contains('case-hero') ? '-hero' : '-card');
    var seed = 0; for (var q = 0; q < key.length; q++) seed = (seed * 31 + key.charCodeAt(q)) % 997;
    seed = 3.1 + seed / 7.7;
    var mx = -999, my = -999, amt = 0, target = 0, raf = 0;

    function textRects() {
      var cr = card.getBoundingClientRect(), out = [];
      function push(r) { if (r.width && r.height) out.push([r.left - cr.left, r.top - cr.top, r.right - cr.left, r.bottom - cr.top]); }
      card.querySelectorAll(TEXT).forEach(function (el) {
        var rg = document.createRange(); rg.selectNodeContents(el);
        Array.prototype.forEach.call(rg.getClientRects(), push);
      });
      card.querySelectorAll(BOXES).forEach(function (el) { push(el.getBoundingClientRect()); });
      var md = card.querySelector(MEDIA), mr = md && md.getBoundingClientRect();
      mediaRect = mr && mr.width ? [mr.left - cr.left, mr.top - cr.top, mr.right - cr.left, mr.bottom - cr.top] : null;
      return out;
    }
    function build() {
      var rects = textRects(); dots = [];
      for (var y = GAP / 2; y < H; y += GAP) for (var x = GAP / 2; x < W; x += GAP) {
        var near = 1e9;
        for (var i = 0; i < rects.length; i++) {
          var r = rects[i], dx = Math.max(r[0] - x, 0, x - r[2]), dy = Math.max(r[1] - y, 0, y - r[3]);
          var d = Math.sqrt(dx * dx + dy * dy); if (d < near) near = d;
        }
        var jitter = (noise(x / 38 + seed, y / 38 - seed) - 0.5) * 40;      // rough edge around text
        var clear = Math.pow(smooth(FADE[0], FADE[1], near + jitter), hero ? 1.25 : 1.1);
        var patch = smooth(hero ? 0.27 : 0.30, hero ? 0.43 : 0.46, noise(x / 150 + seed * 2, y / 150 + seed)); // organic gaps elsewhere
        var inMedia = 1;
        if (mediaRect) { var mdx = Math.max(mediaRect[0] - x, 0, x - mediaRect[2]), mdy = Math.max(mediaRect[1] - y, 0, y - mediaRect[3]);
          inMedia = smooth(6, 40, Math.sqrt(mdx * mdx + mdy * mdy) + jitter * 0.4); }   // never over the mockup
        var m = clear * patch * inMedia;
        if (m < 0.03) continue;
        var shade = DOT_BASE + Math.pow(hash(x * 0.37 + seed, y * 0.91), 1.3) * DOT_RANGE;   // light to darker
        dots.push([x, y, shade * m, m]);
      }
    }
    function size() {
      var r = card.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 1.5);   // 1.5x is still sharp for 3px dots and keeps each canvas about half the memory
      W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      build(); draw();
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < dots.length; i++) {
        var p = dots[i], d = Math.hypot(p[0] - mx, p[1] - my), f = d < R ? Math.pow(1 - d / R, 2) * amt * p[3] : 0;
        var w = Math.min(1, f * 1.15);   // near the cursor the dot shifts toward the card's glow color
        ctx.fillStyle = 'rgba(' + Math.round(rgb[0] + (glow[0] - rgb[0]) * w) + ',' + Math.round(rgb[1] + (glow[1] - rgb[1]) * w) + ',' + Math.round(rgb[2] + (glow[2] - rgb[2]) * w) + ',' + Math.min(0.95, p[2] + f * 0.7).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p[0], p[1], 1.55 + f * 1.1, 0, 6.283); ctx.fill();
      }
    }
    function tick() {
      amt += (target - amt) * 0.16; draw();
      if (Math.abs(target - amt) > 0.01) raf = requestAnimationFrame(tick); else { amt = target; draw(); raf = 0; }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    if (!reduce) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; target = 1;
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); kick(); });
      });
      card.addEventListener('pointerleave', function () { target = 0; kick(); });
    }
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(card); else window.addEventListener('resize', size);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    size();
  });
})();
