/* Off The Clock: a tile opens its section in a full-screen layer, right where the reader is.
   Split layout: a rail of every hobby on the left (the open one grows into a poster),
   the section on the right. Pick another hobby in the rail to switch without closing.
   Opening "deals" the four tiles into the rail; closing deals them back onto the page.
   Backups: cmo-v6-5styles-backup.js (all five open styles + picker), cmo-v3-circle-backup.js, cmo-v2-4styles-backup.js. */
(function () {
  'use strict';
  var tiles = [].slice.call(document.querySelectorAll('.cm-tile')); if (!tiles.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.22,1,.36,1)', DIM = 'saturate(.8) brightness(.78)', SH = '0 20px 50px -20px rgba(0,0,0,.45)', SH0 = '0 0 0 0 rgba(0,0,0,0)'; /* matches .cmo-ri:not(.is-on) img */
  function info(t) {
    var img = t.querySelector('img'), b = t.querySelector('.cm-cap b'), s = t.querySelector('.cm-cap small');
    return { key: t.dataset.cm, src: img.currentSrc || img.src, title: b ? b.textContent : '', sub: s ? s.textContent : '' };
  }

  // ---- the layer --------------------------------------------------------
  var L = document.createElement('div');
  L.className = 'cmo'; L.hidden = true;
  L.innerHTML =
    '<div class="cmo-dim"></div>' +
    '<div class="cmo-card" role="dialog" aria-modal="true" aria-labelledby="cmo-t" tabindex="-1">' +
      '<nav class="cmo-rail" aria-label="Off The Clock">' + tiles.map(function (t, i) {
        var d = info(t);
        return '<button class="cmo-ri" type="button" data-i="' + i + '"><img src="' + d.src + '" alt="" draggable="false">' +
          '<span class="cmo-rc"><b>' + d.title + '</b><small>' + d.sub + '</small></span></button>';
      }).join('') + '</nav>' +
      '<div class="cmo-main">' +
        '<h2 id="cmo-t" class="cmo-t"></h2>' +
        '<div class="cmo-body"></div>' +
      '</div>' +
      '<button class="cmo-x" type="button" aria-label="Close"><svg class="x-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
    '</div>';
  document.body.appendChild(L);
  var card = L.querySelector('.cmo-card'), main = L.querySelector('.cmo-main'), body = L.querySelector('.cmo-body'),
      rail = L.querySelector('.cmo-rail'), items = [].slice.call(rail.querySelectorAll('.cmo-ri')), title = L.querySelector('#cmo-t'),
      dim = L.querySelector('.cmo-dim'), xBtn = L.querySelector('.cmo-x');

  var idx = -1, busy = false, home = null, ghosts = [], extra = [];

  function rect(el) { return el.getBoundingClientRect(); }
  function anim(el, frames, ms, ease, delay) { return el.animate(frames, { duration: reduce ? 1 : ms, delay: reduce ? 0 : (delay || 0), easing: ease || EASE, fill: 'both' }); }
  function done(a) { return new Promise(function (res) { a.onfinish = res; a.oncancel = res; }); }
  function all(list) { return Promise.all(list.map(done)); }
  function box(r) { return { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }; }

  // Deal: a stand-in that carries the image, the shading and both captions, so nothing blinks out mid-flight
  function dealGhost(j, r, rad) {
    var g = items[j].cloneNode(true), cap = tiles[j].querySelector('.cm-cap');
    g.classList.add('cmo-ghost'); g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1; g.removeAttribute('aria-current');
    if (cap) { /* the caption keeps the page tile's own dark band, so it fades with the caption instead of popping in at the end */
      var cc = cap.cloneNode(true), cs = getComputedStyle(cap);
      ['backgroundImage', 'backgroundColor', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'top', 'right', 'bottom', 'left', 'textShadow'].forEach(function (k) { cc.style[k] = cs[k]; });
      g.appendChild(cc);
    }
    /* both shadings as real layers (the rail's starts higher up the card than the page tile's), so they can blend into each other in flight */
    var img0 = g.querySelector('img'), sr = document.createElement('span'), stl = document.createElement('span');
    sr.className = 'cmo-gs cmo-gs-r'; stl.className = 'cmo-gs cmo-gs-t'; img0.after(sr, stl);
    /* copy the exact shading the real rail card and page tile use, so the hand-off at either end doesn't change how dark they look */
    var gr = getComputedStyle(items[j], '::after').backgroundImage, gt = getComputedStyle(tiles[j], '::after').backgroundImage;
    if (gr && gr !== 'none') sr.style.backgroundImage = gr;
    if (gt && gt !== 'none') stl.style.backgroundImage = gt;
    Object.assign(g.style, box(r)); g.style.borderRadius = rad; document.body.appendChild(g); ghosts.push(g);
    var rc = g.querySelector('.cmo-rc');
    return { el: g, img: img0, rc: rc, cap: g.querySelector('.cm-cap'), sr: sr, st: stl, rcOp: rc ? +getComputedStyle(rc).opacity : 1 };
  }
  function capSwap(d, toRail, ms, delay) {
    var a = toRail ? 1 : 0, b = 1 - a, ease = 'ease-in-out'; /* a: tile caption at the start, b: at the end */
    if (d.cap) anim(d.cap, [{ opacity: a }, { opacity: a, offset: 0.3 }, { opacity: b, offset: 0.54 }, { opacity: b }], ms, ease, delay);
    /* shading: page tile at the start, rail at the end (or the other way when closing), blended across the whole flight */
    anim(d.st, [{ opacity: a }, { opacity: a, offset: 0.1 }, { opacity: b, offset: 0.9 }, { opacity: b }], ms, ease, delay);
    anim(d.sr, [{ opacity: b }, { opacity: b, offset: 0.1 }, { opacity: a, offset: 0.9 }, { opacity: a }], ms, ease, delay);
    if (d.rc) anim(d.rc, [{ opacity: b * d.rcOp }, { opacity: b * d.rcOp, offset: 0.46 }, { opacity: a * d.rcOp, offset: 0.72 }, { opacity: a * d.rcOp }], ms, ease, delay);
  }
  function settle() { /* swap ghosts for the real rail in one frame, with no fade */
    L.classList.add('is-land'); clearGhosts(); L.classList.remove('is-deal'); void L.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { L.classList.remove('is-land'); }); });
  }
  function clearGhosts() { ghosts.forEach(function (g) { g.remove(); }); ghosts = []; }
  function radius(el) { return getComputedStyle(el).borderRadius; }
  function nudge() { window.dispatchEvent(new Event('resize')); }
  function full() { return { left: 0, top: 0, width: innerWidth, height: innerHeight }; }
  function bgColor() { /* the layer's real background, so the fade ends on exactly the colour it settles on */
    var c = card.style.backgroundColor; card.style.backgroundColor = '';
    var m = getComputedStyle(card).backgroundColor.match(/[\d.]+/g); card.style.backgroundColor = c;
    return m && m.length >= 3 ? m.slice(0, 3).join(',') : (document.documentElement.classList.contains('jm-dark') ? '18,18,20' : '255,255,255');
  }
  // everything on the page behind the layer (used by Push)
  function pageEls() { return [].filter.call(document.body.children, function (n) { return n !== L && n.tagName !== 'SCRIPT' && !n.classList.contains('cmo-ghost') && getComputedStyle(n).display !== 'none'; }); }

  function lock(on) {
    var sb = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.toggle('cmo-lock', on);
    document.documentElement.style.paddingRight = on && sb > 0 ? sb + 'px' : '';
  }

  // move a section into the layer (and back home when done)
  function fill(i) {
    var t = tiles[i], p = document.getElementById('cm-' + t.dataset.cm);
    home = { panel: p, parent: p.parentNode, next: p.nextSibling };
    p.hidden = false; body.appendChild(p);
    enter(p, idx < 0 ? 420 : 120);   // opening waits for the layer's content to show (mainIn), switching for the slide
    title.textContent = info(t).title;
    items.forEach(function (it, j) { it.classList.toggle('is-on', j === i); it.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    tiles.forEach(function (o, j) { o.classList.toggle('is-away', j === i); o.setAttribute('aria-expanded', j === i ? 'true' : 'false'); });
    idx = i;
  }
  // the panel's media eases in piece by piece (css/theme-toggle.css, .is-enter); js/dz.js calls it on a tab change too
  function enter(p, wait, tab) {
    if (reduce) return;
    p.style.setProperty('--d0', wait + 'ms');
    p.classList.remove('is-enter'); p.classList.toggle('is-tab', !!tab); void p.offsetWidth; p.classList.add('is-enter');
    clearTimeout(p._enter); p._enter = setTimeout(function () { p.classList.remove('is-enter'); }, wait + 1200);
  }
  window.jmPanelEnter = enter;
  function stopPanel() {
    if (home) home.panel.dispatchEvent(new Event('hobbyleave'));
  }
  function unfill() {
    if (!home) return;
    stopPanel();
    home.panel.hidden = true; home.parent.insertBefore(home.panel, home.next); home = null;
  }
  function mainIn(delay, from) { return anim(main, [{ opacity: 0, transform: from || 'translateY(26px)' }, { opacity: 1, transform: 'none' }], 560, EASE, delay); }

  // ---- open / close ---------------------------------
  var OPEN = {
    // the four tiles fly off the page and stack themselves into the rail
    deal: function (i) {
      var bgc = bgColor();
      L.classList.add('is-deal');
      tiles.forEach(function (t) { t.classList.add('is-away'); });
      var list = [anim(card, [{ backgroundColor: 'rgba(' + bgc + ',0)' }, { backgroundColor: 'rgba(' + bgc + ',1)' }], 520, 'ease-out')];
      tiles.forEach(function (t, j) {
        var r = rect(t), to = rect(items[j]), on = j === i, delay = 70 * Math.abs(j - i);
        var d = dealGhost(j, r, '20px');
        var mid = { left: (r.left + to.left) / 2, top: (r.top + to.top) / 2 - 40, width: (r.width + to.width) / 2, height: (r.height + to.height) / 2 };
        list.push(anim(d.el, [
          Object.assign(box(r), { borderRadius: '20px', transform: 'rotate(0deg)', boxShadow: SH }),
          Object.assign(box(mid), { borderRadius: '20px', transform: 'rotate(' + (j % 2 ? 4 : -4) + 'deg)', boxShadow: SH, offset: 0.5 }),
          Object.assign(box(to), { borderRadius: radius(items[j]), transform: 'rotate(0deg)', boxShadow: SH0 })
        ], 820, 'cubic-bezier(.5,0,.2,1)', delay));
        anim(d.img, [{ filter: 'saturate(1) brightness(1)', transform: 'none' }, { filter: on ? 'saturate(1) brightness(1)' : DIM, transform: 'none' }], 820, 'ease-in-out', delay);
        capSwap(d, true, 820, delay);
      });
      mainIn(520); anim(xBtn, [{ opacity: 0 }, { opacity: 1 }], 300, 'ease-out', 600);
      if (window.jmNavSwap) jmNavSwap(true);   // the page's nav eases out as the layer's pill bar eases in (js/np.js)
      return all(list).then(function () {
        settle();
        tiles.forEach(function (t, j) { t.classList.toggle('is-away', j === i); });
      });
    },

  };
  var CLOSE = {
    deal: function (i) {
      var bgc = bgColor(), list = [];
      L.classList.add('is-deal');
      tiles.forEach(function (t) { t.classList.add('is-away'); });
      anim(main, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(20px)' }], 220, 'ease-in');
      anim(xBtn, [{ opacity: 1 }, { opacity: 0 }], 200);
      // the pill bar leaves with the X, and the page's nav eases back in as the layer clears (js/np.js)
      if (window.jmNavSwap) jmNavSwap(false);
      list.push(anim(card, [{ backgroundColor: 'rgba(' + bgc + ',1)' }, { backgroundColor: 'rgba(' + bgc + ',0)' }], 520, 'ease-in', 200));
      tiles.forEach(function (t, j) {
        var r = rect(t), from = rect(items[j]), on = j === i, delay = 120 + 60 * Math.abs(j - i);
        var d = dealGhost(j, from, radius(items[j]));
        var mid = { left: (r.left + from.left) / 2, top: (r.top + from.top) / 2 - 40, width: (r.width + from.width) / 2, height: (r.height + from.height) / 2 };
        list.push(anim(d.el, [
          Object.assign(box(from), { borderRadius: radius(items[j]), transform: 'rotate(0deg)', boxShadow: SH0 }),
          Object.assign(box(mid), { borderRadius: '20px', transform: 'rotate(' + (j % 2 ? -4 : 4) + 'deg)', boxShadow: SH, offset: 0.5 }),
          Object.assign(box(r), { borderRadius: '20px', transform: 'rotate(0deg)', boxShadow: SH0 })
        ], 760, 'cubic-bezier(.5,0,.2,1)', delay));
        anim(d.img, [{ filter: on ? 'saturate(1) brightness(1)' : DIM, transform: 'none' }, { filter: 'saturate(1) brightness(1)', transform: 'none' }], 760, 'ease-in-out', delay);
        capSwap(d, false, 760, delay);
      });
      return all(list);
    }
  };

  function cleanup() {
    L.getAnimations({ subtree: true }).forEach(function (a) { if (a.animationName !== 'otcIn') a.cancel(); });   // the panel's own entrance finishes by itself
    extra.forEach(function (n) { n.getAnimations().forEach(function (a) { a.cancel(); }); });
    extra = []; clearGhosts(); card.style.opacity = '';
    L.classList.remove('is-deal', 'is-land');
  }

  function open(i) {
    if (busy || idx > -1) return; busy = true;
    fill(i);
    L.dataset.open = 'deal'; L.hidden = false; lock(true); main.scrollTop = 0;
    nudge();
    requestAnimationFrame(function () {
      OPEN.deal(i).then(function () {
        setTimeout(function () {
          cleanup(); busy = false; card.focus({ preventScroll: true }); nudge();
        }, reduce ? 0 : 300);
      });
    });
  }

  // switch hobby inside the layer: the rail item grows into the poster, the section slides over
  function go(i) {
    if (busy || i === idx || idx < 0) return; busy = true;
    stopPanel();
    var dir = i > idx ? 1 : -1;
    items.forEach(function (it, j) { it.classList.toggle('is-on', j === i); });
    var out = anim(body, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(' + (-18 * dir) + 'px)' }], 180, 'ease-in');
    done(out).then(function () {
      unfill(); fill(i); main.scrollTop = 0; nudge();
      out.cancel();
      return done(anim(body, [{ opacity: 0, transform: 'translateY(' + (28 * dir) + 'px)' }, { opacity: 1, transform: 'none' }], 460));
    }).then(function () {
      body.getAnimations().forEach(function (a) { a.cancel(); });
      busy = false; nudge();
    });
  }

  function close(kb) {
    if (busy || idx < 0) return; kb = kb === true; busy = true;
    var i = idx, t = tiles[i];
    stopPanel();
    CLOSE.deal(i).then(function () {
      L.hidden = true; cleanup();
      unfill(); lock(false);
      /* put the tiles back in one frame: without this the "selected" ring and the + icon
         animate back from their open state for 0.4s, which read as a dark outline flashing */
      tiles.forEach(function (o) { o.classList.add('cm-snap'); o.classList.remove('is-away'); o.setAttribute('aria-expanded', 'false'); });
      void t.offsetWidth;
      requestAnimationFrame(function () { requestAnimationFrame(function () { tiles.forEach(function (o) { o.classList.remove('cm-snap'); }); }); });
      try { t.focus({ preventScroll: true, focusVisible: !!kb }); } catch (e) { t.focus({ preventScroll: true }); }
      idx = -1; busy = false;
    });
  }

  tiles.forEach(function (t, i) { t.addEventListener('click', function () { open(i); }); });
  items.forEach(function (it, i) { it.addEventListener('click', function () { go(i); }); });
  xBtn.addEventListener('click', function (e) { close(e.detail === 0); }); /* detail 0: pressed with the keyboard */
  document.addEventListener('keydown', function (e) {
    if (idx < 0) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key === 'Tab') { // keep focus inside the layer
      var f = [].filter.call(card.querySelectorAll('a[href],button,input,[tabindex]:not([tabindex="-1"]),video[controls],iframe'), function (n) { return n.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === card)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });
})();
/* team chips inside a panel: show one community row at a time */
(function () {
  document.querySelectorAll('.cm-chips').forEach(function (bar) {
    var chips = Array.prototype.slice.call(bar.querySelectorAll('.cm-chip'));
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        chips.forEach(function (o) {
          var on = o === c; o.setAttribute('aria-selected', on ? 'true' : 'false');
          var row = document.getElementById(o.getAttribute('aria-controls')); if (row) row.hidden = !on;
        });
        requestAnimationFrame(function () { window.dispatchEvent(new Event('resize')); });
      });
    });
  });
})();

// Keep direct links to the collection working after the layout previews.
window.addEventListener('load', () => {
  const dance = location.hash === "#dance"
  if (!dance && !location.hash.startsWith('#boxes-')) return
  const tile = document.querySelector(dance ? '.cm-tile[data-cm="dance"]' : '.cm-tile[data-cm="blind"]')
  if (!tile) return
  tile.scrollIntoView({block:'center',behavior:'instant'})
  tile.click()
})
