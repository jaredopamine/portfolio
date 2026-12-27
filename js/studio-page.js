/* Studio: graphic & visual work, in Fitted Rows, with Sticker filter chips.
   Opening a piece: the tile itself grows into the piece's page (a copy
   of the tile is moved and resized over the page), then the rest of the
   page rises in. Closing shrinks it back into the tile.
   The open page is laid out like the Off The Clock cards: a rail of every
   piece on the left (the open one grows), the piece on the right. */
(function () {
  var root = document.getElementById('studio');
  if (!root) return;
  var grid = root.querySelector('.sv-grid');
  var lis = [].slice.call(grid.children);
  var tiles = lis.map(function (li) { return li.querySelector('.sw-tile'); });
  var ids = tiles.map(function (t) { return t.dataset.id; });
  var n = ids.length;
  var dlg = root.querySelector('.zv');
  var body = dlg.querySelector('.zv-body');
  var ghost = dlg.querySelector('.zv-ghost');
  var railBtns = [].slice.call(dlg.querySelectorAll('.zv-list .cmo-ri'));
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var html = document.documentElement;
  var cur = 0;       // the open piece
  var busy = false;
  var two = function (k) { return (k < 9 ? '0' : '') + (k + 1); };

  /* ---------- filters ---------- */
  var fBtns = root.querySelectorAll('.sv-filters button');
  function setCat(c) {
    var shown = 0;
    fBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.cat === c)); });
    lis.forEach(function (li) {
      li.hidden = c !== 'all' && li.dataset.cats.split(' ').indexOf(c) < 0;
      if (!li.hidden) shown++;
    });
    grid.classList.toggle('is-filtered', c !== 'all');
    grid.classList.toggle('is-one', shown === 1);
    fit();
    if (typeof zfSync === 'function') zfSync(c);
  }
  var zfSync = null;
  fBtns.forEach(function (b) { b.addEventListener('click', function () { setCat(b.dataset.cat); }); });

  /* Fitted Rows: pack frames into rows that share one height and fill the width */
  function fit() {
    var W = grid.clientWidth, gap = innerWidth <= 700 ? 12 : 22, Hmax = innerWidth <= 700 ? 250 : 440;
    var shown = lis.filter(function (li) { return !li.hidden; }), rows = [], row = [], sum = 0;
    function lay(r, h) { r.forEach(function (li) { var a = +li.style.getPropertyValue('--ar'); li.style.width = Math.floor(a * h) + 'px'; li.style.setProperty('--h', Math.floor(h) + 'px'); }); }
    shown.forEach(function (li, k) {
      row.push(li); sum += +li.style.getPropertyValue('--ar');
      if ((W - gap * (row.length - 1)) / sum <= Hmax || k === shown.length - 1) { rows.push(row); row = []; sum = 0; }
    });
    // never leave one piece alone on the last row: it borrows a neighbour, and the row above may grow a bit to stay full
    var end = rows[rows.length - 1], up = rows[rows.length - 2];
    if (up && end.length === 1 && up.length > 2) end.unshift(up.pop()); else up = null;
    rows.forEach(function (r) {
      var s = r.reduce(function (t, li) { return t + +li.style.getPropertyValue('--ar'); }, 0);
      lay(r, Math.min((W - gap * (r.length - 1)) / s, r === up ? Hmax * 1.25 : Hmax));
    });
  }
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 80); });

  /* ---------- the 3D box: drag to turn, Top / Bottom, zoom ---------- */
  function wireBox(scope) {
    var stage = scope.querySelector('.bx-stage');
    if (!stage) return;
    var bx = stage.querySelector('.bx');
    var zm = stage.querySelector('.bx-zoomer');
    var btns = scope.querySelectorAll('.bx-btns button[data-face]');
    var zBtns = scope.querySelectorAll('.bx-btns button[data-zoom]');
    var z = 1, ZMIN = 1, ZMAX = 2.6, pts = {}, pinch = null;
    function zoom(nz, cx, cy) {
      nz = Math.max(ZMIN, Math.min(ZMAX, nz));
      if (cx != null) {
        var box = zm.parentNode.getBoundingClientRect();   // the unscaled box area
        var ox = Math.max(-40, Math.min(140, (cx - box.left) / box.width * 100));
        var oy = Math.max(-40, Math.min(140, (cy - box.top) / box.height * 100));
        if (z === 1) zm.style.setProperty('--bo', ox + '% ' + oy + '%');
      }
      if (nz === 1) zm.style.removeProperty('--bo');
      z = nz; zm.style.setProperty('--bz', z);
      stage.classList.toggle('is-zoomed', z > 1);
      zBtns.forEach(function (b) { b.disabled = (+b.dataset.zoom < 0 ? z <= ZMIN : z >= ZMAX); });
    }
    zBtns.forEach(function (b) { b.addEventListener('click', function () { zoom(z + (+b.dataset.zoom) * .5); }); });
    stage.addEventListener('dblclick', function (e) { zoom(z > 1 ? 1 : 2, e.clientX, e.clientY); });
    // a plain scroll over the box always moves the page; holding Ctrl (⌘ on a Mac) or pinching a trackpad zooms
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent), KEY = mac ? '⌘' : 'Ctrl';
    [].forEach.call(scope.querySelectorAll('.bx-key'), function (k) { k.textContent = KEY; });
    var tip = document.createElement('span'), tipT = 0;
    tip.className = 'bx-wheel'; tip.setAttribute('aria-hidden', 'true');
    tip.textContent = 'Hold ' + KEY + ' and scroll to zoom';
    stage.parentNode.appendChild(tip);
    function nudge() {
      tip.classList.add('is-on'); clearTimeout(tipT);
      tipT = setTimeout(function () { tip.classList.remove('is-on'); }, 1300);
    }
    stage.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) { if (Math.abs(e.deltaY) > 4 && z === 1) nudge(); return; }
      var dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      e.preventDefault();
      tip.classList.remove('is-on');
      zoom(z * Math.exp(-dy * (Math.abs(dy) >= 50 ? .0035 : .01)), e.clientX, e.clientY);   // a mouse wheel's big steps go gentler than a trackpad pinch
    }, { passive: false });
    var RX = -90, RY = 0;              // resting view: flat, looking straight down at the lid
    var rx = -56, ry = -20, rz = 0, drag = null; // it lands tilted, like the tile it flew from, then settles flat
    var tilt = function (v) { return Math.max(RX - 40, Math.min(RX + 70, v)); };
    function isTop() { var d = Math.PI / 180; return Math.cos((rx - RX) * d) * Math.cos(rz * d) > 0; }
    function draw(anim) {
      bx.style.transition = anim && !still.matches ? 'transform .8s cubic-bezier(.3,.7,.2,1)' : 'none';
      bx.style.setProperty('--rx', rx + 'deg');
      bx.style.setProperty('--ry', ry + 'deg');
      bx.style.setProperty('--rz', rz + 'deg');
      var top = isTop();
      // lying flat, the box drops its perspective so the art draws at full sharpness; it comes back once you turn it
      stage.classList.toggle('is-flat', rx === RX && ry === RY && ((rz % 180) + 180) % 180 === 0);
      // once it has settled flat on its lid, the base underneath can't be seen, so it isn't drawn
      // (its hidden edges would otherwise show through the lid as a faint line)
      clearTimeout(stage._lidT); stage.classList.remove('lid-only');
      if (top && stage.classList.contains('is-flat')) stage._lidT = setTimeout(function () { stage.classList.add('lid-only'); }, anim && !still.matches ? 820 : 0);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.face === 'front') === top)); });
    }
    function to(face) {
      var base = face === 'front' ? 0 : 180;
      rz = base + 360 * Math.round((rz - base) / 360);
      rx = RX; ry = RY;
      draw(true);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { to(b.dataset.face); }); });
    stage.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = [e.clientX, e.clientY];
      var ids2 = Object.keys(pts);
      if (ids2.length === 2) {   // two fingers: pinch to zoom
        var a = pts[ids2[0]], b = pts[ids2[1]];
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: z };
        drag = null; stage.classList.add('is-zoomed');
        return;
      }
      drag = { x: e.clientX, y: e.clientY, rx: rx, rz: rz, id: e.pointerId, moved: false };
    });
    stage.addEventListener('pointermove', function (e) {
      if (pts[e.pointerId]) pts[e.pointerId] = [e.clientX, e.clientY];
      if (pinch) {
        var ids2 = Object.keys(pts); if (ids2.length < 2) return;
        var a = pts[ids2[0]], b = pts[ids2[1]];
        zoom(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      if (!drag.moved) { drag.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (er) {} }
      rz = drag.rz + dx * 0.5;          // drag left or right to flip it over sideways
      rx = tilt(drag.rx - dy * 0.4);    // drag up or down to tilt it
      draw(false);
    });
    function end(e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) pinch = null; drag = null; }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', end);
    stage.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight') { rz += k === 'ArrowLeft' ? -20 : 20; draw(true); }
      else if (k === 'ArrowUp' || k === 'ArrowDown') { rx = tilt(rx + (k === 'ArrowUp' ? 20 : -20)); draw(true); }
      else if (k === '+' || k === '=') zoom(z + .5);
      else if (k === '-' || k === '_') zoom(z - .5);
      else return;
      e.preventDefault(); e.stopPropagation();
    });
    draw(false); zoom(1);
    function settleFlat() { if (!drag && rx === -56) to('front'); }
    if (dlg.classList.contains('is-landed')) setTimeout(settleFlat, 120);
    else { var mo = new MutationObserver(function () { if (dlg.classList.contains('is-landed')) { mo.disconnect(); setTimeout(settleFlat, 120); } }); mo.observe(dlg, { attributes: true, attributeFilter: ['class'] }); }
  }


  /* ---------- Out the Dough: a business card you drag to flip over; the little card beside the buttons swaps in the other one ---------- */
  function wireCard(scope) {
    var stage = scope.querySelector('.c3-stage'); if (!stage) return;
    var card = stage.querySelector('.c3-card'), ui = scope.querySelector('.c3-ui');
    var sides = [].slice.call(ui.querySelectorAll('[data-side]')), swap = ui.querySelector('.c3-swap');
    var fImg = stage.querySelector('.c3-front img'), bImg = stage.querySelector('.c3-back img');
    var sets = JSON.parse(stage.dataset.sets), at = 0;
    var ry = -32, rx = 14, drag = null;            // it lands at an angle, then settles flat
    function showsFront() { return Math.cos(ry * Math.PI / 180) > 0; }
    function draw(anim) {
      card.style.transition = anim && !still.matches ? 'transform .8s cubic-bezier(.3,.7,.2,1)' : 'none';
      card.style.setProperty('--ry', ry + 'deg'); card.style.setProperty('--rx', rx + 'deg');
      stage.classList.toggle('is-flat', rx === 0 && ((ry % 180) + 180) % 180 === 0);
      var f = showsFront();
      sides.forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.side === 'front') === f)); });
      stage.setAttribute('aria-label', 'The ' + sets[at].name + ' business card for Out the Dough, showing its ' + (f ? 'front' : 'back') + '. Tap or drag to flip it over.');
    }
    function to(side) { var base = side === 'front' ? 0 : 180; ry = base + 360 * Math.round((ry - base) / 360); rx = 0; draw(true); }
    sides.forEach(function (b) { b.addEventListener('click', function () { to(b.dataset.side); }); });
    swap.addEventListener('click', function () {
      var nx = 1 - at, other = sets[at];
      var go = function () {
        at = nx; fImg.src = sets[at].front; bImg.src = sets[at].back;
        swap.querySelector('img').src = other.front; swap.querySelector('span').textContent = other.name;
        swap.setAttribute('aria-label', 'Switch to the ' + other.name + ' card');
        ry = 0; rx = 0; draw(false);
      };
      if (still.matches) return go();
      // the card spins out flat, the new one spins in
      card.style.transition = 'transform .28s cubic-bezier(.5,0,.8,.4), opacity .28s';
      card.style.setProperty('--ry', (ry + 90) + 'deg'); card.style.opacity = '.0';
      setTimeout(function () {
        go(); card.style.setProperty('--ry', '-90deg'); card.getBoundingClientRect();
        card.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1), opacity .3s';
        card.style.setProperty('--ry', '0deg'); card.style.opacity = '';
      }, 280);
    });
    stage.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, ry: ry, rx: rx, id: e.pointerId, moved: false }; });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      if (!drag.moved) { drag.moved = true; try { stage.setPointerCapture(e.pointerId); } catch (er) {} }
      ry = drag.ry + dx * 0.5;
      rx = Math.max(-35, Math.min(35, drag.rx - dy * 0.3));
      draw(false);
    });
    function flip() { ry = Math.round(ry / 180) * 180 + 180; rx = 0; draw(true); }   // a half turn on, the same way every time
    function end(e) {
      if (drag && drag.moved) to(showsFront() ? 'front' : 'back');   // let go and it lands on whichever side faces you
      else if (drag && e.type === 'pointerup' && e.button === 0) flip();   // a tap or click turns it over
      drag = null;
    }
    stage.addEventListener('pointerup', end);
    stage.addEventListener('pointercancel', function () { drag = null; });   // the page scrolled instead: leave the card be
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { flip(); e.preventDefault(); e.stopPropagation(); }
    });
    draw(false);
    function settle() { if (!drag && ry === -32) to('front'); }
    if (dlg.classList.contains('is-landed')) setTimeout(settle, 120);
    else { var mo = new MutationObserver(function () { if (dlg.classList.contains('is-landed')) { mo.disconnect(); setTimeout(settle, 120); } }); mo.observe(dlg, { attributes: true, attributeFilter: ['class'] }); }
  }


  /* ---------- FEEL IT!: every card, as a Spotlight (one in front, a bar for every card under it) or a Grid ---------- */
  var DKV = 'dk-view2';
  var KWORD = { special: 'special card', wild: 'wild card', action: 'action card', number: 'number card', power: 'power-up card', event: 'event card', back: 'card back' };
  function wireDeck(scope) {
    var dk = scope.querySelector('.dk'); if (!dk) return;
    var list = dk.querySelector('.dk-list');
    var cards = [].slice.call(list.querySelectorAll('.dk-card')), heads = [].slice.call(list.querySelectorAll('.dk-h'));
    var kBtns = [].slice.call(dk.querySelectorAll('.dk-filters button')), cBtns = [].slice.call(dk.querySelectorAll('.dk-colors button'));
    var vBtns = [].slice.call(dk.querySelectorAll('.dk-views button')), colors = dk.querySelector('.dk-colors');
    var prev = dk.querySelector('.dk-prev'), next = dk.querySelector('.dk-next'), num = dk.querySelector('.dk-n');
    var tl = dk.querySelector('.dk-tl'), barsEl = dk.querySelector('.dk-bars'), tip = dk.querySelector('.dk-tipname');
    var nowN = dk.querySelector('.dk-now-n'), nowT = dk.querySelector('.dk-now-t'), shuffle = dk.querySelector('.dk-shuffle');
    var NAME = {}; heads.forEach(function (h) { NAME[h.dataset.kind] = h.querySelector('b').textContent; });
    var kRow = dk.querySelector('.dk-filters');   // phones: the kinds scroll sideways, faded at the edge until you reach the end
    if (kRow) kRow.addEventListener('scroll', function () { kRow.classList.toggle('is-end', kRow.scrollLeft + kRow.clientWidth >= kRow.scrollWidth - 4); }, { passive: true });
    var kind = 'all', color = 'all', cur = 0, view = 'spot', bars = [], runs = [], barOf = [];
    try { view = localStorage.getItem(DKV) === 'grid' ? 'grid' : 'spot'; } catch (e) {}
    function shown() { return cards.filter(function (c) { return !c.parentNode.hidden; }); }
    function press(btns, key, v) { btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset[key] === v)); }); }

    // a bar for every few cards on show: neighbors of the same kind (and color) share one, up to four to a bar
    var PER = 4;
    function buildBars() {
      var s = shown();
      barsEl.textContent = ''; runs = []; barOf = [];
      for (var i = 0; i < s.length;) {
        var k = s[i].dataset.kind, c = s[i].dataset.color || '', L = 1;
        while (i + L < s.length && s[i + L].dataset.kind === k && (s[i + L].dataset.color || '') === c) L++;
        var m = Math.ceil(L / PER), base = Math.floor(L / m), extra = L % m;
        for (var q = 0, at = i; q < m; q++) { var len = base + (q < extra ? 1 : 0); runs.push({ k: k, c: c, start: at, len: len }); at += len; }
        i += L;
      }
      bars = runs.map(function (r, n) {
        for (var x = r.start; x < r.start + r.len; x++) barOf[x] = n;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'dk-bar'; b.tabIndex = -1;
        b.dataset.k = r.k; if (r.c) b.dataset.c = r.c;
        b.dataset.i = n;
        b.setAttribute('aria-label', kindLabel(r) + ', ' + (r.len > 1 ? r.len + ' cards' : '1 card'));
        barsEl.appendChild(b);
        return b;
      });
      tl.style.setProperty('--n', bars.length);
    }
    function kindLabel(r) { return (r.c ? r.c.charAt(0).toUpperCase() + r.c.slice(1) + ' ' : '') + NAME[r.k]; }
    function wave() {        // the bar holding the card in front stands tallest; its neighbors rise with it
      var cb = barOf[cur];
      bars.forEach(function (b, i) {
        var d = i - cb, h = (28 + 34 * Math.exp(-d * d / 4)).toFixed(1);
        if (b._h === h) return;   // unchanged: leave it alone
        b._h = h; b.style.setProperty('--h', h);
        b.classList.toggle('is-cur', d === 0);
        b.tabIndex = d === 0 ? 0 : -1;
      });
      var b = bars[cb]; if (!b) return;
      var want = b.offsetLeft - tl.clientWidth / 2;               // keep it in view on narrow screens
      if (tl.scrollWidth > tl.clientWidth) tl.scrollTo({ left: want, behavior: still.matches ? 'auto' : 'smooth' });
    }
    function showTip(b) {    // the kind of card, named under the bar you're on
      if (!b) { tip.classList.remove('is-on'); return; }
      var r = runs[+b.dataset.i];
      tip.textContent = kindLabel(r);
      tip.dataset.k = r.k;
      // centered under the bar, but kept inside the timeline: the pointer moves instead, so it still points at the bar
      var mid = b.offsetLeft + b.offsetWidth / 2, half = tip.offsetWidth / 2, box = tip.offsetParent ? tip.offsetParent.clientWidth : 0;
      var x = box ? Math.max(half, Math.min(box - half, mid)) : mid;
      tip.style.left = x + 'px';
      tip.style.setProperty('--ax', (mid - x) + 'px');
      tip.classList.add('is-on');
    }
    function caption() {
      var s = shown(), c = s[cur]; if (!c) return;
      var same = s.filter(function (x) { return x.dataset.kind === c.dataset.kind; });
      nowN.textContent = c.dataset.name;
      nowT.textContent = NAME[c.dataset.kind] + ' · ' + (same.indexOf(c) + 1) + ' of ' + same.length;
    }

    function apply() {
      var colored = kind === 'all' || kind === 'action' || kind === 'number';
      colors.hidden = !colored;
      if (!colored) color = 'all';
      press(kBtns, 'kind', kind); press(cBtns, 'color', color);
      cards.forEach(function (c) {
        c.parentNode.hidden = !((kind === 'all' || c.dataset.kind === kind) && (color === 'all' || c.dataset.color === color));
      });
      heads.forEach(function (h) { h.hidden = !cards.some(function (c) { return c.dataset.kind === h.dataset.kind && !c.parentNode.hidden; }); });
      num.textContent = shown().length;
      cur = 0; snapNext = true; buildBars(); layout();
    }
    /* the grid uses small, light images; the card in front of the spotlight (and its neighbors) swap to the full-size one */
    function sharpen(c) {
      var img = c.querySelector('img');
      if (!img || img.dataset.sharp) return;
      img.dataset.sharp = '1';
      var big = new Image();
      big.src = c.dataset.lg;
      // swap only once the big image is decoded, so the card never draws blank for a frame while it moves
      (big.decode ? big.decode() : Promise.resolve()).then(function () { img.src = big.src; return img.decode ? img.decode() : null; })
        .then(function () { img.removeAttribute('style'); }, function () { img.removeAttribute('style'); });
    }
    /* Each card's place is written only when it changes. Cards more than 8 from the front are hidden and parked at 8,
       so stepping through the deck restyles the ~16 cards in view instead of all 104 (scrubbing the bars stays smooth) */
    var laidView = null, laidCur = null, snapNext = false;
    function put(c, o) {
      var li = c.parentNode, k = o === null ? '' : o;
      if (li._k === k) return;
      li._k = k;
      if (o === null) {
        ['--o', '--ao', '--sg'].forEach(function (v) { li.style.removeProperty(v); });
        li.style.visibility = ''; li.classList.remove('is-cur'); c.tabIndex = 0;
        return;
      }
      var ao = Math.abs(o);
      li.style.setProperty('--o', o); li.style.setProperty('--ao', ao); li.style.setProperty('--sg', o === 0 ? 0 : o < 0 ? -1 : 1);
      li.style.visibility = ao > 7 ? 'hidden' : '';   // cards past the faded edges aren't drawn at all
      li.classList.toggle('is-cur', o === 0);
      c.tabIndex = o === 0 ? 0 : -1;
    }
    function layout() {
      var s = shown(), n = s.length;
      if (laidView !== view) {
        laidView = view;
        dk.dataset.view = view; press(vBtns, 'view', view); snapNext = true;
        if (typeof checkDock === 'function') checkDock();
      }
      if (view !== 'spot') { cards.forEach(function (c) { put(c, null); }); return; }
      // a long jump (a far bar, Shuffle, a new filter) would slide the whole fan across, and for a moment two cards
      // stand in front side by side: there the cards take their places at once and the fan fades in instead
      var far = snapNext || laidCur === null || Math.abs(cur - laidCur) > 3;
      snapNext = false; laidCur = cur;
      if (far) dk.classList.add('dk-snap');
      var on = new Set(s);
      cards.forEach(function (c) { if (!on.has(c)) put(c, null); });   // filtered out: back to plain
      s.forEach(function (c, i) {
        var o = Math.max(-8, Math.min(8, i - cur));
        put(c, o);
        if (Math.abs(o) <= 3) sharpen(c);          // a couple ahead, so a card is already sharp by the time it reaches the front
      });
      if (far) {
        void list.offsetWidth;            // the new places land with no slide
        dk.classList.remove('dk-snap');
        if (!still.matches && !tl.classList.contains('is-scrub') && list.animate) list.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
      }
      prev.disabled = cur <= 0; next.disabled = cur >= n - 1;
      wave(); caption();
    }
    function goTo(i, focusBar) {
      var n = shown().length; if (!n) return;
      cur = Math.max(0, Math.min(n - 1, i)); layout();
      if (focusBar && bars[barOf[cur]]) bars[barOf[cur]].focus({ preventScroll: true });
    }
    kBtns.forEach(function (b) { b.addEventListener('click', function () { kind = b.dataset.kind; apply(); }); });
    cBtns.forEach(function (b) { b.addEventListener('click', function () { color = b.dataset.color; apply(); }); });
    /* in the grid, once you scroll past it, the Spotlight / Grid switch eases over to the right margin, standing upright,
       and eases back to its spot when you scroll up to it again */
    var vw = dk.querySelector('.dk-views'), dTop = dk.querySelector('.dk-top'), sc = dk.closest('.zv-body'), docked = 'inline';
    vBtns.forEach(function (b) {
      [].slice.call(b.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.textContent.trim()) { var sp = document.createElement('span'); sp.className = 'dk-vl'; sp.textContent = n.textContent.trim(); b.replaceChild(sp, n); }
      });
    });
    /* three states: in its spot, docked in the margin, or docked but tucked away once you're past the cards.
       Each change is a short fade where it already is, so it never flies across the page */
    function setDock(st) {
      if (st === docked) return;
      var was = docked; docked = st;
      var on = st !== 'inline';
      if (on && was === 'inline') dTop.style.minHeight = dTop.offsetHeight + 'px';
      vw.classList.toggle('is-docked', on);
      vw.classList.toggle('is-away', st === 'away');
      if (!on) { dTop.style.minHeight = ''; vw.style.left = ''; }
      else if (innerWidth > 760) {          // line it up under the X, in the same column
        var x = dlg.querySelector('.cmo-x'), xr = x && x.getBoundingClientRect();
        if (xr && xr.width) vw.style.left = Math.round(xr.left + xr.width / 2 - vw.offsetWidth / 2) + 'px';
      }
      if (still.matches || st === 'away' || (was !== 'inline' && on)) return;      // docked <-> away is a CSS fade
      vw.getAnimations().forEach(function (an) { an.cancel(); });
      vw.animate(on ? [{ opacity: 0, transform: 'translateX(14px)' }, { opacity: 1, transform: 'none' }]
                    : [{ opacity: 0 }, { opacity: 1 }], { duration: on ? 320 : 240, easing: 'cubic-bezier(.3,.7,.2,1)' });
    }
    function checkDock() {
      if (!sc || !dTop) return;
      var r = sc.getBoundingClientRect(), t = dTop.getBoundingClientRect(), d = dk.getBoundingClientRect();
      var past = view === 'grid' && t.bottom < r.top + 4;
      setDock(!past ? 'inline' : d.bottom > r.top + 240 ? 'docked' : 'away');
    }
    if (sc) sc.addEventListener('scroll', checkDock, { passive: true });
    vBtns.forEach(function (b) { b.addEventListener('click', function () {
      var wasDocked = docked !== 'inline';
      view = b.dataset.view; try { localStorage.setItem(DKV, view); } catch (e) {}
      layout();
      // picked from the margin: bring the cards back to the top, so the spotlight isn't left above you
      if (wasDocked && sc) sc.scrollTo({ top: sc.scrollTop + dTop.getBoundingClientRect().top - sc.getBoundingClientRect().top - 16, behavior: still.matches ? 'auto' : 'smooth' });
    }); });
    prev.addEventListener('click', function () { goTo(cur - 1); });
    next.addEventListener('click', function () { goTo(cur + 1); });
    shuffle.addEventListener('click', function () {
      var n = shown().length; if (n < 2) return;
      var r = Math.floor(Math.random() * (n - 1)); goTo(r >= cur ? r + 1 : r);
    });
    // phones: a finger swipe across the Spotlight flips one card, like the trackpad swipe below, and doesn't count as a tap
    var tS = null, tSwiped = 0;
    list.addEventListener('touchstart', function (e) {
      tS = view === 'spot' && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    list.addEventListener('touchend', function (e) {
      if (!tS) return;
      var t = e.changedTouches[0], dx = t.clientX - tS.x, dy = t.clientY - tS.y; tS = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { tSwiped = e.timeStamp; goTo(cur + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    list.addEventListener('click', function (e) {
      if (e.timeStamp - tSwiped < 450) return;
      var c = e.target.closest('.dk-card'); if (!c) return;
      var s = shown(), i = s.indexOf(c);
      if (view === 'spot' && i !== cur) { goTo(i); return; }
      zoomOpen(s, i);
    });
    list.addEventListener('keydown', function (e) {
      if (view !== 'spot' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      goTo(cur + (e.key === 'ArrowLeft' ? -1 : 1));
      var c = shown()[cur]; if (c) c.focus({ preventScroll: true });
      e.preventDefault();
    });

    // a sideways two-finger swipe flips through the Spotlight, a card per stroke, and never reaches the browser,
    // which reads a sideways swipe that scrolls nothing as Back (it was sending you to Work)
    var swX = 0, swT = 0;
    dk.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (view !== 'spot') return;
      if (e.timeStamp - swT > 220) swX = 0;   // a new swipe starts fresh
      swT = e.timeStamp;
      swX += e.deltaX * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
      while (Math.abs(swX) >= 110) { var d = swX > 0 ? 1 : -1; swX -= d * 110; goTo(cur + d); }
    }, { passive: false });

    // the bars: click one, or press and drag across them to flip through the deck
    var scrub = null;
    function barAt(x) {      // which card: the bar under the pointer, then how far across it you are
      for (var i = 0; i < bars.length; i++) {
        var r = bars[i].getBoundingClientRect();
        if (x < r.right + 3 || i === bars.length - 1) {
          var f = Math.max(0, Math.min(.999, (x - r.left) / r.width));
          return runs[i].start + Math.floor(f * runs[i].len);
        }
      }
      return 0;
    }
    barsEl.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      scrub = e.pointerId; try { barsEl.setPointerCapture(e.pointerId); } catch (er) {}
      tl.classList.add('is-scrub'); goTo(barAt(e.clientX)); showTip(bars[barOf[cur]]); e.preventDefault();
    });
    barsEl.addEventListener('pointermove', function (e) {
      if (scrub === e.pointerId) { var i = barAt(e.clientX); if (i !== cur) goTo(i); showTip(bars[barOf[cur]]); return; }
      if (e.pointerType === 'mouse') showTip(e.target.closest('.dk-bar'));
    });
    function stopScrub(e) { if (scrub !== e.pointerId) return; scrub = null; tl.classList.remove('is-scrub'); showTip(null); if (bars[barOf[cur]]) bars[barOf[cur]].focus({ preventScroll: true }); }
    barsEl.addEventListener('pointerup', stopScrub);
    barsEl.addEventListener('pointercancel', stopScrub);
    barsEl.addEventListener('pointerleave', function () { if (scrub == null) showTip(null); });
    barsEl.addEventListener('keydown', function (e) {
      var k = e.key, d = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0;
      if (d) goTo(cur + d, true);
      else if (k === 'Home') goTo(0, true);
      else if (k === 'End') goTo(shown().length - 1, true);
      else if (k === 'Enter' || k === ' ') zoomOpen(shown(), cur);
      else return;
      showTip(bars[barOf[cur]]); e.preventDefault();
    });
    barsEl.addEventListener('focusout', function () { if (scrub == null) showTip(null); });

    // a filter picked from further down the grid brings you back to the top of the cards
    var ctl = dk.querySelector('.dk-ctl');
    ctl.addEventListener('click', function (e) {
      if (view !== 'grid' || !e.target.closest('button')) return;
      var sc = dk.closest('.zv-body'), st = dk.querySelector('.dk-stage');
      if (!sc || !st) return;
      var top = st.getBoundingClientRect().top - sc.getBoundingClientRect().top;
      var off = innerWidth <= 760 ? ctl.offsetHeight + 16 : 16;
      if (top < off) sc.scrollTo({ top: sc.scrollTop + top - off, behavior: still.matches ? 'auto' : 'smooth' });
    });
    apply();
    // the Spotlight opens on Yellow 5 (a filter picked later starts from its own first card)
    var start = shown().indexOf(list.querySelector('.dk-card[data-name="Yellow 5"]'));
    if (start > 0) { cur = start; layout(); }
  }

  /* the close-up: the card grows out of its spot to the middle of the screen, and the page behind dims */
  var Z = document.createElement('div');
  Z.className = 'dk-zoom'; Z.hidden = true;
  Z.setAttribute('role', 'dialog'); Z.setAttribute('aria-modal', 'true'); Z.setAttribute('aria-label', 'Card close-up');
  Z.innerHTML = '<div class="dk-zb"></div><figure class="dk-zf"><img class="dk-zi" alt=""><figcaption class="dk-zc"><b></b><span></span></figcaption></figure>'
    + '<button type="button" class="dk-zbtn dk-zp" aria-label="Previous card"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
    + '<button type="button" class="dk-zbtn dk-zn" aria-label="Next card"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
    + '<button type="button" class="dk-zbtn dk-zx" aria-label="Close the close-up"><svg class="x-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  dlg.appendChild(Z);
  var zf = Z.querySelector('.dk-zf'), zi = Z.querySelector('.dk-zi'), zc = Z.querySelector('.dk-zc');
  var zSet = [], zI = 0, zBusy = false;
  function zTarget() {
    var ar = zi.naturalWidth ? zi.naturalHeight / zi.naturalWidth : 1125 / 825;
    var h = Math.min(innerHeight * .76, 760), w = h / ar;
    if (w > innerWidth - 120) { w = innerWidth - 120; h = w * ar; }
    if (innerWidth <= 700) { w = Math.min(innerWidth - 48, w); h = w * ar; }
    return { w: w, h: h, x: (innerWidth - w) / 2, y: (innerHeight - h) / 2 - 18 };
  }
  function zShow(i) {
    zI = i; var c = zSet[i], img = c.querySelector('img');
    var now = img.currentSrc || img.src;
    // start from this card's own small picture, which is already on screen, so the close-up never keeps showing the
    // card you looked at last while the big one loads. (Where the small card is a placeholder drawn over a background,
    // as in the preview, that background comes along.) The big one swaps in when it arrives.
    zi.style.background = /^data:/.test(now) ? img.style.background : '';
    zi.src = now;
    var big = new Image(); big.onload = function () { if (zSet[zI] === c) { zi.src = big.src; zi.style.background = ''; } }; big.src = c.dataset.lg;
    zi.alt = c.dataset.name;
    zc.querySelector('b').textContent = c.dataset.name;
    // counted within its own kind, as the Spotlight counts it ("Numbered · 26 of 40", "Business Card · 1 of 4")
    var same = zSet.filter(function (x) { return x.dataset.type === c.dataset.type; });
    zc.querySelector('span').textContent = c.dataset.type + ' · ' + (same.indexOf(c) + 1) + ' of ' + same.length;
    var t = zTarget();
    zf.style.left = t.x + 'px'; zf.style.top = t.y + 'px'; zf.style.width = t.w + 'px';
  }
  function zFrom(c) {                // the transform that puts the big card exactly over the small one
    var r = c.querySelector('img').getBoundingClientRect(), t = zTarget();
    return 'translate(' + (r.left - t.x) + 'px,' + (r.top - t.y) + 'px) scale(' + (r.width / t.w) + ')';
  }
  function zoomOpen(set, i) {
    if (zBusy) return;
    zSet = set; zShow(i);
    Z.hidden = false; dlg.classList.add('dk-zooming');
    var c = set[i];
    c.style.visibility = 'hidden';
    if (still.matches) { Z.classList.add('is-on'); Z.querySelector('.dk-zx').focus(); return; }
    zBusy = true;
    zf.style.transition = 'none'; zf.style.transform = zFrom(c);
    void zf.offsetWidth;
    Z.classList.add('is-on');
    zf.style.transition = ''; zf.style.transform = 'none';
    setTimeout(function () { zBusy = false; }, 560);
    Z.querySelector('.dk-zx').focus({ preventScroll: true });
  }
  function zoomClose() {
    if (Z.hidden || zBusy) return;
    var c = zSet[zI], r = c.getBoundingClientRect();
    var onScreen = r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && c.getClientRects().length;
    zSet.forEach(function (x) { if (x !== c) x.style.visibility = ''; });
    Z.classList.remove('is-on');
    var done = function () { Z.hidden = true; zBusy = false; dlg.classList.remove('dk-zooming'); c.style.visibility = ''; zf.style.transform = ''; zf.style.opacity = ''; c.focus({ preventScroll: true }); };
    if (still.matches) return done();
    zBusy = true;
    if (onScreen) zf.style.transform = zFrom(c); else zf.style.opacity = '0';
    setTimeout(done, 480);
  }
  function zGo(d) {
    if (zBusy) return;
    var n = zSet.length; zSet[zI].style.visibility = '';
    zShow((zI + d + n) % n);
    zSet[zI].style.visibility = 'hidden';
    if (!still.matches) zf.animate([{ opacity: 0, transform: 'translateX(' + (d * 40) + 'px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }
  Z.querySelector('.dk-zb').addEventListener('click', zoomClose);
  Z.querySelector('.dk-zx').addEventListener('click', zoomClose);
  Z.querySelector('.dk-zp').addEventListener('click', function () { zGo(-1); });
  Z.querySelector('.dk-zn').addEventListener('click', function () { zGo(1); });
  Z.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'ArrowLeft') { zGo(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { zGo(1); e.preventDefault(); }
    else if (e.key === 'Tab') {     // keep focus on the close-up's buttons
      var b = [].slice.call(Z.querySelectorAll('button')), k = b.indexOf(document.activeElement);
      b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus({ preventScroll: true }); e.preventDefault();
    }
  });
  addEventListener('resize', function () { if (!Z.hidden) zShow(zI); });

  /* ---------- opening a piece ---------- */
  function fill(i) {
    cur = i;
    body.textContent = '';
    body.appendChild(document.getElementById('d-' + ids[i]).content.cloneNode(true));
    body.scrollTop = 0;
    var t = body.querySelector('h2').textContent;
    dlg.setAttribute('aria-label', t);
    railBtns.forEach(function (b, k) {   // the open piece grows in the rail
      b.classList.toggle('is-on', k === i);
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    wireBox(body);
    wireCard(body);
    wireDeck(body);
    // the print layout art opens big, the same way the cards do
    var prints = [].slice.call(body.querySelectorAll('.fi-zoom'));
    prints.forEach(function (b, k) { b.addEventListener('click', function () { zoomOpen(prints, k); }); });
  }
  function rectOf(el) { var r = el.getBoundingClientRect(); return { top: r.top, left: r.left, width: r.width, height: r.height }; }
  function setRect(el, r, rad) {
    el.style.top = r.top + 'px'; el.style.left = r.left + 'px';
    el.style.width = r.width + 'px'; el.style.height = r.height + 'px';
    el.style.borderRadius = rad;
  }
  function radius(el) { return getComputedStyle(el).borderTopLeftRadius; }
  function prepGhost(i, fromCover) {
    ghost.innerHTML = fromCover.innerHTML;
    ghost.style.setProperty('--tint', lis[i].style.getPropertyValue('--tint'));
    var gb = ghost.querySelector('.bx'), tb = fromCover.querySelector('.bx');
    if (gb && tb) { gb.style.animation = 'none'; gb.style.transform = turnOf(tb); }
    return gb;
  }
  /* The box's angle written as rotations, never as a matrix: blending two matrices can swing the box through the camera
     for a few frames, which is what made it balloon and stretch as it flew in */
  function ease(t) { return t * t * (3 - 2 * t); }
  function turnOf(b) {
    var rz = 0, a = b.getAnimations && b.getAnimations()[0];
    if (a) {                       // the tile's slow turn: still for a while, half a turn, still, the other half
      var t = a.effect.getComputedTiming().progress || 0;
      rz = t < .3 ? 0 : t < .5 ? 180 * ease((t - .3) / .2) : t < .8 ? 180 : 180 + 180 * ease((t - .8) / .2);
      return 'rotateX(-56deg) rotateY(-20deg) rotateZ(' + rz.toFixed(2) + 'deg)';
    }
    var cs = b.style;
    return 'rotateX(' + (cs.getPropertyValue('--rx') || '-56deg') + ') rotateY(' + (cs.getPropertyValue('--ry') || '-20deg') + ') rotateZ(' + (cs.getPropertyValue('--rz') || '0deg') + ')';
  }
  function zOf(tr) { var m = /rotateZ\((-?[\d.]+)deg\)/.exec(tr); return m ? parseFloat(m[1]) : 0; }
  function restAt(tr) { var z = zOf(tr); return 'rotateX(-56deg) rotateY(-20deg) rotateZ(' + (360 * Math.round(z / 360)) + 'deg)'; }
  function settle(el, fn, ms) {
    var done = false;
    function go(e) { if (e && e.target !== el) return; if (done) return; done = true; el.removeEventListener('transitionend', go); fn(); }
    el.addEventListener('transitionend', go);
    setTimeout(go, ms);
  }

  function open(i) {
    if (busy || dlg.open) return;
    fill(i);
    dlg.showModal();
    html.classList.add('zv-lock');
    var cover = tiles[i].querySelector('.sw-cover');
    if (still.matches) { dlg.classList.add('is-in', 'is-landed'); return; }
    if (window.jmNavSwap) jmNavSwap(true);   // the page's nav eases out as the piece's pill bar eases in (js/np.js)
    busy = true;
    var hero = body.querySelector('.zv-hero');
    var from = rectOf(cover), toR = rectOf(hero);
    var gb = prepGhost(i, cover);
    setRect(ghost, from, radius(cover));
    ghost.style.setProperty('--gt', 0);
    ghost.style.visibility = 'visible';
    void ghost.offsetWidth;
    ghost.classList.add('is-go');
    setRect(ghost, toR, radius(hero));
    ghost.style.setProperty('--gt', 1);          // the box grows to the size it has in the open piece, so it doesn't jump on landing
    if (gb) { gb.style.transition = 'transform .58s cubic-bezier(.3,.7,.2,1)'; gb.style.transform = restAt(gb.style.transform); }
    dlg.classList.add('is-in');
    settle(ghost, function () {
      dlg.classList.add('is-landed');
      ghost.classList.remove('is-go');
      ghost.style.visibility = 'hidden';
      ghost.innerHTML = '';
      busy = false;
    }, 700);
  }

  function finish() {
    dlg.classList.remove('is-in', 'is-landed');
    dlg.close();
    html.classList.remove('zv-lock');
    body.textContent = '';
    busy = false;
  }
  function close() {
    if (busy || !dlg.open) return;
    var i = cur;
    var tile = tiles[i];
    var cover = tile.querySelector('.sw-cover');
    var hero = body.querySelector('.zv-hero');
    var visible = !lis[i].hidden && cover.getClientRects().length;
    if (visible) tile.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    var hr = rectOf(hero);
    var heroOn = hr.top + hr.height > 0 && hr.top < innerHeight;
    var after = function () { finish(); if (visible) tile.focus({ preventScroll: true }); };
    if (!still.matches && window.jmNavSwap) jmNavSwap(false);   // and back
    if (still.matches || !visible || !heroOn) {
      dlg.classList.remove('is-in');
      if (still.matches) return after();
      busy = true;
      return settle(dlg.querySelector('.zv-page'), after, 450);
    }
    busy = true;
    var gb = prepGhost(i, hero);
    setRect(ghost, hr, radius(hero));
    ghost.style.setProperty('--gt', 1);
    ghost.style.visibility = 'visible';
    dlg.classList.remove('is-landed');
    void ghost.offsetWidth;
    ghost.classList.add('is-go');
    setRect(ghost, rectOf(cover), radius(cover));
    ghost.style.setProperty('--gt', 0);
    var gs = ghost.querySelector('.bx-stage.is-flat');     // ease the flat, straight-down view back into the tile's angled one
    if (gs) { ghost.querySelector('.bx-zoomer').style.transition = 'perspective .42s cubic-bezier(.2,.8,.2,1)'; gs.classList.remove('is-flat'); }
    if (gb) { gb.style.transition = 'transform .58s cubic-bezier(.3,.7,.2,1)'; gb.style.transform = restAt(gb.style.transform); }
    dlg.classList.remove('is-in');
    settle(ghost, function () {
      ghost.classList.remove('is-go');
      ghost.style.visibility = 'hidden';
      ghost.innerHTML = '';
      after();
    }, 700);
  }

  function go(d, to) {
    if (busy) return;
    var i = to;
    if (to == null) { i = cur; do { i = (i + d + n) % n; } while (railBtns[i].hidden && i !== cur); }   // skip pieces the filter hides
    if (i === cur) return;
    if (to != null) d = i > cur ? 1 : -1;
    fill(i);
    body.scrollTop = 0;
    dlg.classList.add('is-landed');
    if (still.matches) return;
    var p = body.querySelector('.zv-piece');
    p.animate([{ opacity: 0, transform: 'translateX(' + (d * 36) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }

  tiles.forEach(function (t, i) {
    t.addEventListener('click', function () { open(i); });
  });
  dlg.querySelector('.zv-x').addEventListener('click', close);
  // browsers without overflow:clip: snap the popup back if anything scrolls it
  dlg.addEventListener('scroll', function () { if (dlg.scrollTop || dlg.scrollLeft) { dlg.scrollTop = 0; dlg.scrollLeft = 0; } });
  railBtns.forEach(function (b, k) { b.addEventListener('click', function () { go(0, k); }); });

  /* ---------- the filters inside an open piece: the page's chips again, across the top ----------
     Picking one filters the rail (and the page behind); if the open piece is filtered out, the first match opens. */
  var catOf = lis.map(function (li) { return li.dataset.cats.split(' '); });
  var zfTop = document.createElement('div');
  zfTop.className = 'sv-filters zf-top'; zfTop.setAttribute('role', 'group'); zfTop.setAttribute('aria-label', 'Filter the work');
  zfTop.addEventListener('scroll', function () { zfTop.classList.toggle('is-end', zfTop.scrollLeft + zfTop.clientWidth >= zfTop.scrollWidth - 4); }, { passive: true });
  fBtns.forEach(function (b) { zfTop.appendChild(b.cloneNode(true)); });
  // they sit at the top of the rail, above the pieces (the site links are in the pill bar at the top, js/np.js)
  var railEl = dlg.querySelector('.zv-rail');
  railEl.insertBefore(zfTop, railEl.firstChild);
  zfSync = function (c) {
    [].forEach.call(zfTop.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.cat === c)); });
    railBtns.forEach(function (b, k) { b.hidden = c !== 'all' && catOf[k].indexOf(c) < 0; });
    if (dlg.open && railBtns[cur].hidden) { var f = railBtns.findIndex(function (b) { return !b.hidden; }); if (f >= 0) go(0, f); }
  };
  zfTop.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setCat(b.dataset.cat); });

  dlg.addEventListener('cancel', function (e) { e.preventDefault(); if (!Z.hidden) zoomClose(); else close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.target.closest('input, textarea')) return;
    if (e.target.closest('.bx-stage, .dk')) return;
    var inRail = !!e.target.closest('.zv-list'), d = 0;
    if (e.key === 'ArrowRight' || (inRail && e.key === 'ArrowDown')) d = 1;
    if (e.key === 'ArrowLeft' || (inRail && e.key === 'ArrowUp')) d = -1;
    if (!d) return;
    go(d); e.preventDefault();
    if (inRail) railBtns[cur].focus({ preventScroll: true });
  });

  /* Out the Dough cards that flip */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('.otd-flip');
    if (!b) return;
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/show the (back|front)$/, on ? 'show the front' : 'show the back'));
  });

  fit();
})();
