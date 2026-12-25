/* Design panel (preview only): a Figma-style file. Each community is a page; its content sits inside one frame,
   listed as a layer tree. The visitor gets their own "You" cursor, and Jared is in the file too: his cursor
   says hello with cursor chat, then drifts between frames showing what he has selected (in his own colour). */
(function () {
  var root = document.querySelector('[data-fc]'), dataEl = document.getElementById('fc-data');
  if (!root || !dataEl) return;
  var teams = JSON.parse(dataEl.textContent);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  var I = {
    file: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="2.5"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/></svg>',
    down: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 3 7.5 6l-3 3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    move: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5 12.5 7l-4 1.2-1.6 4.1z" fill="currentColor"/></svg>',
    hand: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 8.4V3.6a1 1 0 0 1 2 0v3.6m0-4.4a1 1 0 0 1 2 0v4.4m0-3.6a1 1 0 0 1 2 0v4.6m0-2.6a1 1 0 0 1 2 0v3.4c0 2.6-1.8 4.4-4.3 4.4H8c-1.4 0-2.4-.6-3.2-1.7L2.9 9.3a1 1 0 0 1 1.5-1.3z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    frame: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 1v10M8.5 1v10M1 3.5h10M1 8.5h10" stroke="currentColor" stroke-width="1.1" fill="none"/></svg>',
    image: '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.1"/><path d="m2.4 9.2 2.7-3 1.9 2 1.2-1.2 1.6 1.8" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/><circle cx="8" cy="4.2" r=".9" fill="currentColor"/></svg>',
    text: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2.5h8M6 2.5V10" stroke="currentColor" stroke-width="1.3" fill="none"/></svg>',
    note: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2h8v5.5L7.5 10H2z M7.5 10V7.5H10" stroke="currentColor" stroke-width="1.1" fill="none" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="2.5" width="9" height="7" rx="1.5" stroke="currentColor" stroke-width="1.1" fill="none"/><path d="M5 4.6v2.8L7.4 6z" fill="currentColor"/></svg>',
    ig: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
    cursor: '<svg viewBox="0 0 20 22" aria-hidden="true"><path d="M2 1.5 17 9.6l-6.6 1.8-3.1 6.4z" fill="currentColor" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>',
    person: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5.6" r="2.7" fill="currentColor"/><path d="M2.8 14c.6-2.8 2.7-4.3 5.2-4.3s4.6 1.5 5.2 4.3" fill="currentColor"/></svg>'
  };
  var pages = teams.map(function (t, i) { return '<li><button type="button" data-p="' + i + '">' + esc(t.name) + '</button></li>'; }).join('');

  const mediaObserver = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting && target.isConnected && !reduce) target.play().catch(err => { if (err && err.name === 'NotAllowedError' && target.isConnected) target.controls = true; });   // a phone that won't autoplay (Low Power Mode): let it be started by hand
      else target.pause();
    }
  });
  root.innerHTML =
    '<div class="fc-top"><div class="fc-fileb"><button type="button" class="fc-file" aria-haspopup="true" aria-expanded="false">' + I.file + '<span class="fc-path"><span class="fc-root">Off The Clock <i>/</i> </span><b></b></span>' + I.down + '</button>' +
    '<div class="fc-menu" hidden><div class="fc-mh">Pages</div><ul>' + pages + '</ul></div></div>' +
    '<div class="fc-right"><span class="fc-av fc-av-j" title="Jared (owner)">J</span><span class="fc-av fc-av-you" title="You">' + I.person + '</span>' +
    '<button class="fc-present" type="button"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>Present</button></div></div>' +
    '<div class="fc-body"><aside class="fc-side" aria-label="Pages and layers"><div class="fc-lh">Pages</div><ul class="fc-pages">' + pages + '</ul>' +
    '<div class="fc-lh fc-lh2">Layers</div><ul class="fc-tree"></ul></aside>' +
    '<div class="fc-view" tabindex="0" aria-label="Design canvas. Drag to look around; pick a layer to jump to it."><div class="fc-world"></div>' +
    '<div class="fc-you" aria-hidden="true"><div class="fc-ci">' + I.cursor + '<span class="fc-tag">You</span></div></div>' +
    '<div class="fc-tools" role="toolbar" aria-label="Canvas tools"><button type="button" data-tool="move" aria-pressed="true" aria-label="Move tool">' + I.move + '</button>' +
    '<button type="button" data-tool="hand" aria-pressed="false" aria-label="Hand tool">' + I.hand + '</button><span class="fc-sep"></span>' +
    '<button type="button" data-z="-" aria-label="Zoom out">−</button><button type="button" class="fc-zv" data-z="fit" aria-label="Zoom to fit">100%</button><button type="button" data-z="+" aria-label="Zoom in">+</button></div>' +
    '<div class="fc-pnav" hidden><button type="button" data-p="-1" aria-label="Previous frame">‹</button><span aria-live="polite"></span><button type="button" data-p="1" aria-label="Next frame">›</button><button type="button" data-p="x" class="fc-exit">Exit</button></div>' +
    '</div></div>';

  var body = root.querySelector('.fc-body'), view = root.querySelector('.fc-view'), world = root.querySelector('.fc-world'), tree = root.querySelector('.fc-tree');
  var pathB = root.querySelector('.fc-path b'), zv = root.querySelector('.fc-zv'), pnav = root.querySelector('.fc-pnav');
  var fileBtn = root.querySelector('.fc-file'), menu = root.querySelector('.fc-menu'), you = root.querySelector('.fc-you');
  var cam = { x: 0, y: 0, z: 1 }, items = [], sec = null, sel = null, jsel = null, tool = 'move', present = -1, cur, curT = 0, timers = [], greeted = false;

  function apply(fly) {
    world.classList.toggle('fly', !!fly && !reduce);
    world.style.transform = 'translate(' + cam.x + 'px,' + cam.y + 'px) scale(' + cam.z + ')';
    world.style.setProperty('--iz', (1 / cam.z).toFixed(4));
    zv.textContent = Math.round(cam.z * 100) + '%';
    var g = 22 * cam.z; while (g < 11) g *= 2; // the dot grid moves with the canvas
    view.style.backgroundSize = g + 'px ' + g + 'px'; view.style.backgroundPosition = cam.x + 'px ' + cam.y + 'px';
  }
  function box(it) { return { x0: it.x, y0: it.y - 28, x1: it.x + it.w, y1: it.y + it.h }; }
  function frameTo(b, pad, maxZ, fly) {
    var vw = view.clientWidth, vh = view.clientHeight; if (!vw || !vh) return;
    var bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    cam.z = Math.min((vw - pad * 2) / bw, (vh - pad * 2 - 40) / bh, maxZ);
    cam.x = (vw - bw * cam.z) / 2 - b.x0 * cam.z; cam.y = (vh - 40 - bh * cam.z) / 2 - b.y0 * cam.z;
    apply(fly);
  }
  function narrow() { return view.clientWidth > 0 && view.clientWidth < 600; }
  function fit(fly) {
    if (!sec) return;
    var b = box(sec);
    if (narrow()) {
      var pad = 14, z = Math.min(1, (view.clientWidth - pad * 2) / (b.x1 - b.x0));
      body.style.height = Math.round((b.y1 - b.y0) * z + pad * 2 + 70) + 'px';
      cam.z = z; cam.x = pad - b.x0 * z; cam.y = pad - b.y0 * z; apply(fly); return;
    }
    body.style.height = ''; frameTo(b, 36, 1, fly);
  }
  function zoomAt(f, px, py, fly) {
    var z = Math.max(0.15, Math.min(3, cam.z * f)); px = px == null ? view.clientWidth / 2 : px; py = py == null ? view.clientHeight / 2 : py;
    cam.x = px - (px - cam.x) * (z / cam.z); cam.y = py - (py - cam.y) * (z / cam.z); cam.z = z; apply(fly);
  }

  /* where things go inside the frame */
  function layoutNarrow(t) {
    var out = [], W = 460, G = 22;
    out.push({ kind: 'text', name: 'Title', x: 0, y: 0, w: W, h: 160 });
    out.push({ kind: 'note', name: 'Sticky note', x: 0, y: 190, w: W, h: 260 });
    var cols = [{ x: 0, y: 0 }, { x: (W + G) / 2, y: 0 }], cw = (W - G) / 2;
    t.media.forEach(function (it) {
      var c = cols[0].y <= cols[1].y ? cols[0] : cols[1], h = Math.round(cw / it.ar);
      out.push({ kind: 'frame', m: it, name: it.cap, x: c.x, y: c.y, w: cw, h: h, top0: c.y }); c.y += h + 48;
    });
    return out;
  }
  function layout(t) {
    if (narrow()) return layoutNarrow(t);
    var out = [], m = t.media;
    out.push({ kind: 'text', name: 'Title', x: 0, y: 0, w: 680, h: 120 });
    out.push({ kind: 'note', name: 'Sticky note', x: 0, y: 170, w: 330, h: 300 });
    var vid = m.filter(function (x) { return x.k === 'vid'; })[0], rest = m.filter(function (x) { return x !== vid; });
    var px = 360;
    if (vid) { var vw = vid.ar < 0.6 ? 250 : 300; out.push({ kind: 'frame', m: vid, name: vid.cap, x: 380, y: 170, w: vw, h: Math.round(vw / vid.ar) }); px = 380 + vw + 80; }
    var cols = [{ x: px, y: 30 }, { x: px + 410, y: 150 }];
    rest.forEach(function (it, i) {
      var c = cols[0].y <= cols[1].y ? cols[0] : cols[1];
      var w = it.ar >= 1 ? 360 : 250, h = Math.round(w / it.ar);
      out.push({ kind: 'frame', m: it, name: it.cap, x: c.x + (360 - w) / 2 + (i % 2 ? 14 : -10), y: c.y, w: w, h: h });
      c.y += h + 78;
    });
    return out;
  }
  function mediaHTML(m) {
    if (m.k === 'img') return '<img src="' + esc(m.src) + '" alt="' + esc(m.alt) + '" draggable="false" loading="lazy">';
    if (m.k === 'vid') return '<video muted loop playsinline preload="none" poster="' + esc(m.poster) + '">' + m.src.map(function (s) { return '<source src="' + esc(s[0]) + '" type="' + esc(s[1]) + '">'; }).join('') + '</video>';
    return '<a class="x-vid" href="https://www.youtube.com/watch?v=' + esc(m.id) + '" data-yt="' + esc(m.id) + '" target="_blank" rel="noopener noreferrer" aria-label="Play: ' + esc(m.cap) + '"><img src="https://i.ytimg.com/vi/' + esc(m.id) + '/hqdefault.jpg" alt="" draggable="false"><span class="x-play" aria-hidden="true"></span></a>';
  }
  function iconFor(it) { return it.kind === 'text' ? I.text : it.kind === 'note' ? I.note : it.kind === 'sec' ? I.frame : (it.m.k === 'img' ? I.image : I.play); }

  function placeNarrow() {
    if (items.length < 2 || !narrow()) return;
    items[1].y = items[0].y + items[0].h + 56; items[1].el.style.top = items[1].y + 'px';
    var base = items[1].y + items[1].h + 64;
    items.forEach(function (it) { if (it.top0 != null) { it.y = base + it.top0; it.el.style.top = it.y + 'px'; } });
  }
  function measure() {
    items.forEach(function (it) {
      if (it.kind !== 'frame' && it.el.offsetHeight) { it.h = it.el.offsetHeight; it.el.querySelector('.fc-dims').textContent = it.w + ' × ' + it.h; }
    });
  }
  /* the community's frame wraps everything on the page */
  function placeSection() {
    var b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }, P = narrow() ? 40 : 64;
    items.forEach(function (it) { b.x0 = Math.min(b.x0, it.x); b.y0 = Math.min(b.y0, it.y - 26); b.x1 = Math.max(b.x1, it.x + it.w); b.y1 = Math.max(b.y1, it.y + it.h); });
    sec.x = b.x0 - P; sec.y = b.y0 - P; sec.w = b.x1 - b.x0 + P * 2; sec.h = b.y1 - b.y0 + P * 2;
    var s = sec.el.style; s.left = sec.x + 'px'; s.top = sec.y + 'px'; s.width = sec.w + 'px'; s.height = sec.h + 'px';
    sec.el.querySelector('.fc-dims').textContent = Math.round(sec.w) + ' × ' + Math.round(sec.h);
  }

  function build(ti) {
    var t = teams[ti]; curT = ti; clearTimers(); root.classList.toggle('is-narrow', narrow()); sel = null; jsel = null; present = -1; root.classList.remove('is-present'); pnav.hidden = true;
    pathB.textContent = t.name;
    Array.prototype.forEach.call(root.querySelectorAll('[data-p]'), function (b) { if (b.closest('.fc-pages, .fc-menu')) b.classList.toggle('on', +b.dataset.p === ti); });
    items = layout(t);
    var handles = '<i class="fc-h tl"></i><i class="fc-h tr"></i><i class="fc-h bl"></i><i class="fc-h br"></i><span class="fc-dims"></span>';
    var html = '<div class="fc-sec" data-i="sec"><span class="fc-label">' + I.frame + '<span>' + esc(t.name) + '</span></span>' + handles + '</div>';
    items.forEach(function (it, i) {
      var st = 'left:' + it.x + 'px;top:' + it.y + 'px;width:' + it.w + 'px;' + (it.kind === 'frame' ? 'height:' + it.h + 'px;' : '') + '--d:' + (i * 70) + 'ms';
      if (it.kind === 'text') html += '<div class="fc-item fc-text" data-i="' + i + '" style="' + st + '"><span class="fc-label">' + I.text + 'Title</span><div class="fc-tt"><img src="' + esc(t.logo) + '" alt=""><h4>' + esc(t.name) + '</h4>' +
        (t.ig ? '<a class="fc-ig" href="' + esc(t.ig) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(t.name) + ' on Instagram">' + I.ig + '</a>' : '') + '</div><p>' + esc(t.role) + '</p>' + handles + '</div>';
      else if (it.kind === 'note') html += '<div class="fc-item fc-note" data-i="' + i + '" style="' + st + '"><span class="fc-label">' + I.note + 'Sticky note</span><div class="fc-nb"><p>' + t.desc + '</p><span class="fc-by">Jared</span></div>' + handles + '</div>';
      else html += '<figure class="fc-item fc-frame' + (it.m.k !== 'img' ? ' is-vid' : '') + '" data-i="' + i + '" style="' + st + '"><figcaption class="fc-label">' + iconFor(it) + '<span>' + esc(it.name) + '</span></figcaption><div class="fc-fill">' + mediaHTML(it.m) + '</div>' + handles + '</figure>';
    });
    html += '<div class="fc-cur" aria-hidden="true"><div class="fc-ci">' + I.cursor + '<span class="fc-tag"><b>Jared</b><span class="fc-chat"></span></span></div></div>';
    mediaObserver.disconnect();
    world.querySelectorAll('video').forEach(video => video.pause());
    world.innerHTML = html;
    world.querySelectorAll('video').forEach(video => {
      if (reduce) video.controls = true;
      mediaObserver.observe(video);
    });
    cur = world.querySelector('.fc-cur');
    sec = { kind: 'sec', name: t.name, el: world.querySelector('.fc-sec') };
    items.forEach(function (it, i) { it.el = world.querySelector('[data-i="' + i + '"]'); });
    items.forEach(function (it) {
      var d = it.el.querySelector('.fc-dims');
      var setD = function (w, h) { d.textContent = Math.round(w) + ' × ' + Math.round(h); };
      if (it.kind === 'frame' && it.m.k === 'img') setD(it.m.w, it.m.h);
      else if (it.kind === 'frame' && it.m.k === 'vid') { var v = it.el.querySelector('video'); setD(it.w, it.h); v.addEventListener('loadedmetadata', function () { if (v.videoWidth) setD(v.videoWidth, v.videoHeight); }); }
      else setD(it.w, it.el.offsetHeight || it.h);
      if (it.kind !== 'frame') it.h = it.el.offsetHeight || it.h;
    });
    placeNarrow(); placeSection();
    // layers: the frame, with everything inside it nested underneath
    tree.innerHTML = '<li class="fc-node open"><div class="fc-rowwrap"><button type="button" class="fc-tw" aria-expanded="true" aria-label="Collapse ' + esc(t.name) + '">' + I.chev + '</button>' +
      '<button type="button" class="fc-row root" data-i="sec">' + I.frame + '<span>' + esc(t.name) + '</span></button></div><ul>' +
      items.map(function (it, i) { return '<li><button type="button" class="fc-row" data-i="' + i + '">' + iconFor(it) + '<span>' + esc(it.name) + '</span></button></li>'; }).join('') + '</ul></li>';
    root.classList.remove('in'); void root.offsetWidth; root.classList.add('in');
    fit(false);
    jared();
  }

  function itemFor(k) { return k === 'sec' ? sec : items[+k]; }
  function select(it, fly) {
    if (sel) sel.el.classList.remove('is-sel');
    sel = it || null;
    Array.prototype.forEach.call(tree.querySelectorAll('.fc-row'), function (b) { b.classList.toggle('on', !!it && itemFor(b.dataset.i) === it); });
    if (!it) return;
    it.el.classList.add('is-sel');
    if (fly) { if (it === sec) fit(true); else frameTo(box(it), 60, 1.25, true); }
  }

  /* ---------- Jared, the other person in the file ---------- */
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function jMove(it, instant) {
    if (!cur || !it) return;
    cur.classList.toggle('still', !!instant || reduce);
    cur.style.transform = 'translate(' + (it.x + it.w * (narrow() ? 0.18 : 0.72)) + 'px,' + (it.y + Math.min(it.h, 380) * 0.7) + 'px)';
    if (jsel) jsel.el.classList.remove('is-jsel');
    jsel = it.kind === 'frame' ? it : null; if (jsel) jsel.el.classList.add('is-jsel');
  }
  function say(msg) {
    if (!cur) return;
    var c = cur.querySelector('.fc-chat'); c.textContent = msg || '';
    cur.classList.toggle('chatting', !!msg);
  }
  function onScreen() { var r = view.getBoundingClientRect(); return view.offsetParent && r.bottom > 0 && r.top < innerHeight; }
  function jared() {
    var f = items.filter(function (it) { return it.kind === 'frame'; }), head = items[0];
    jMove(head, true); say('');
    var script = greeted
      ? [[head, 'This is my ' + teams[curT].name + ' page', 2600]]
      : [[head, 'Hey, welcome to my file! 👋', 3200], [f[0] || head, 'Click a frame to take a closer look', 3400], [f[1] || head, 'or hit Present to flip through ▶', 3400]];
    var k = 0;
    (function step() {
      if (!onScreen()) { later(step, 600); return; }   // wait until the canvas is actually being looked at
      if (k < script.length) {
        var s = script[k++]; greeted = true;
        jMove(s[0]); later(function () { say(s[1]); }, reduce ? 0 : 700);
        later(step, s[2] + 700); return;
      }
      say('');
      if (reduce || !f.length) return;
      var n = 0;
      (function wander() { if (present < 0 && onScreen()) jMove(f[n++ % f.length]); later(wander, 5200); })();
    })();
  }

  /* ---------- the visitor's own cursor ---------- */
  if (fine) {
    root.classList.add('has-you');
    view.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = view.getBoundingClientRect(), over = e.target.closest('.fc-tools, .fc-pnav, a, button');
      you.style.transform = 'translate(' + (e.clientX - r.left) + 'px,' + (e.clientY - r.top) + 'px)';
      // presenting hides the drawn cursor, so the real one comes back
      you.classList.toggle('on', !over && tool === 'move' && present < 0);
      view.classList.toggle('native', !!over || tool !== 'move' || present >= 0);
    });
    view.addEventListener('pointerleave', function () { you.classList.remove('on'); });
  }

  /* ---------- panning, selecting, zooming ---------- */
  var drag = null;
  view.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('.fc-tools, .fc-pnav, a, button')) return;
    if (present >= 0) return; // presenting: only the arrows and keys move between frames; the hidden canvas doesn't react
    drag = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, moved: false, id: e.pointerId, target: e.target };
  });
  view.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; try { view.setPointerCapture(e.pointerId); } catch (_) {} root.classList.add('is-drag'); world.classList.remove('fly'); }
    if (drag.moved) { cam.x = drag.cx + dx; cam.y = drag.cy + dy; apply(false); }
  });
  function endDrag(e) {
    if (!drag) return;
    if (!drag.moved && tool === 'move' && e.type === 'pointerup') {
      var el = drag.target.closest('.fc-item, .fc-sec');
      /* clicking a frame zooms in on it, like picking it in the layers list;
         clicking empty canvas while something is selected zooms back out to the whole page */
      if (el) select(itemFor(el.dataset.i), true);
      else { var had = !!sel; select(null); if (had) fit(true); }
    }
    drag = null; root.classList.remove('is-drag');
  }
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  view.addEventListener('wheel', function (e) {
    if (!(e.ctrlKey || e.metaKey)) return; // plain scrolling keeps scrolling the page
    if (present >= 0) { e.preventDefault(); return; }
    e.preventDefault();
    var r = view.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top, false);
  }, { passive: false });
  root.querySelector('.fc-tools').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) {
      tool = b.dataset.tool; root.classList.toggle('tool-hand', tool === 'hand');
      Array.prototype.forEach.call(root.querySelectorAll('[data-tool]'), function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
    } else if (b.dataset.z === 'fit') fit(true);
    else zoomAt(b.dataset.z === '+' ? 1.25 : 0.8, null, null, true);
  });

  /* ---------- pages and layers ---------- */
  root.querySelector('.fc-side').addEventListener('click', function (e) {
    var tw = e.target.closest('.fc-tw');
    if (tw) { var n = tw.closest('.fc-node'), open = !n.classList.contains('open'); n.classList.toggle('open', open); tw.setAttribute('aria-expanded', open); return; }
    var row = e.target.closest('.fc-row'); if (row) { select(itemFor(row.dataset.i), true); return; }
    var pg = e.target.closest('.fc-pages button'); if (pg && +pg.dataset.p !== curT) build(+pg.dataset.p);
  });
  function setMenu(open) { menu.hidden = !open; fileBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  fileBtn.addEventListener('click', function (e) { e.stopPropagation(); setMenu(menu.hidden); });
  menu.addEventListener('click', function (e) { var b = e.target.closest('button[data-p]'); if (!b) return; setMenu(false); if (+b.dataset.p !== curT) build(+b.dataset.p); });
  document.addEventListener('click', function (e) { if (!menu.hidden && !e.target.closest('.fc-fileb')) setMenu(false); });

  /* ---------- Present: one frame at a time, like clicking through a prototype ---------- */
  function frames() { return items.filter(function (it) { return it.kind === 'frame'; }); }
  function show(k) {
    var f = frames(); if (!f.length) return;
    present = (k + f.length) % f.length; var it = f[present];
    f.forEach(function (o) { o.el.classList.toggle('is-cur', o === it); });
    pnav.querySelector('span').textContent = (present + 1) + ' / ' + f.length + ' · ' + it.name;
    select(it); frameTo(box(it), 30, 2, true);
  }
  function exitPresent() { present = -1; root.classList.remove('is-present'); pnav.hidden = true; select(null); fit(true); }
  root.querySelector('.fc-present').addEventListener('click', function () {
    if (present >= 0) { exitPresent(); return; }
    root.classList.add('is-present'); pnav.hidden = false; view.classList.add('native'); you.classList.remove('on');
    // phones: the canvas is made tall enough to show the whole file, which would leave the slide and its arrows below
    // the screen; presenting, it fits the screen instead and scrolls up into view (Exit puts the tall canvas back)
    if (narrow()) {
      var sc = root.closest('.cmo-main') || document.scrollingElement, top = root.querySelector('.fc-top').offsetHeight;
      var room = (sc === document.scrollingElement ? innerHeight : sc.clientHeight) - top - 24;
      body.style.height = Math.max(320, Math.min(640, room)) + 'px';
      var dy = root.getBoundingClientRect().top - (sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top) - 12;
      sc.scrollTo({ top: sc.scrollTop + dy, behavior: reduce ? 'auto' : 'smooth' });
    }
    show(0); view.focus({ preventScroll: true });
  });
  pnav.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p === 'x') exitPresent(); else show(present + (+b.dataset.p));
  });
  view.addEventListener('keydown', function (e) {
    if (present < 0) { if (e.key === 'Escape') select(null); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(present + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(present - 1); }
    else if (e.key === 'Escape') exitPresent();
  });

  /* the panel starts hidden, so fit once it has a size, and lay out again if the canvas changes between wide and narrow */
  var lastW = 0, wasNarrow = false;
  if ('ResizeObserver' in window) new ResizeObserver(function () {
    var w = view.clientWidth; if (!w || w === lastW) return; lastW = w;
    if (narrow() !== wasNarrow) { wasNarrow = narrow(); build(curT); return; }
    measure(); placeNarrow(); placeSection();
    if (present >= 0) show(present); else if (!sel) fit(false);
  }).observe(view);
  build(0);
})();
