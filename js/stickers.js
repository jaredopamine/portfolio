/* Sticker scrapbook (preview only).
   - End of each case study: peel off that study's sticker to collect it.
   - Nav: "Stickers" tab with a count.
   - stickers.html: a scrapbook diary of what you've collected; drag stickers to rearrange.
   Collection lives in this browser only (localStorage). */
(function () {
  'use strict';

  // ---- sticker art: die-cut PNGs made from each project's own artwork ------
  // file size [w, h] and on-page width (px) for each sticker image
  var SIZE = {
    triceratops: [220, 360, 150], 'threadit-tag': [476, 236, 250], 'threadit-closet': [470, 413, 240],
    'threadit-phone': [336, 568, 150], 'threadit-sketch': [537, 371, 270]
  };
  // Threadit sticker options (preview only: pick one, then this picker goes away)
  var TH = [['tag', 'Stitched Tag', 'Threadit Tag'], ['closet', 'Closet Trio', 'Closet Trio'], ['phone', 'Closet Screen', 'Closet Screen'], ['sketch', 'Crazy 8s Sketch', 'Crazy 8s Sketch']];
  var th = 'tag';
  try { var thv = localStorage.getItem('jm-stk-th'); if (TH.some(function (o) { return o[0] === thv; })) th = thv; } catch (e) {}
  function file(id) { return id === 'threadit' ? 'threadit-' + th : id; }
  function wide(id) { return SIZE[file(id)][2]; }
  function art(id, cut) { // cut: the dashed cut-line left behind once it's peeled
    var f = file(id);
    return '<img src="' + root + 'assets/img/stk-' + f + (cut ? '-cut' : '') + '.webp" alt="" width="' + SIZE[f][0] + '" height="' + SIZE[f][1] + '" draggable="false" decoding="async">';
  }
  function thPicker() {
    var d = document.createElement('div'); d.className = 'stk-pick'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Threadit sticker (preview only)');
    d.innerHTML = '<span class="stk-pick-k">Threadit Sticker <em>Preview Only</em></span>' + TH.map(function (o) {
      return '<button type="button" data-v="' + o[0] + '" aria-pressed="' + (o[0] === th) + '">' + o[1] + '</button>';
    }).join('');
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.dataset.v === th) return;
      try { localStorage.setItem('jm-stk-th', b.dataset.v); } catch (er) {}
      location.reload();
    });
    return d;
  }
  var STK = [
    { id: 'triceratops', name: 'Flash Sale Dino', from: 'Davis Triceratops', url: 'work/triceratops.html' },
    { id: 'threadit', name: 'Threadit Tag', from: 'Threadit', url: 'work/threadit.html' }
  ];
  STK[1].name = TH.filter(function (o) { return o[0] === th; })[0][2];
  var KEY = 'jm-stickers', POS = 'jm-stk-pos';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function read(k) { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function got() { return read(KEY); }
  function count() { var g = got(); return STK.filter(function (s) { return g[s.id]; }).length; }
  function day(iso) { var d = new Date(iso); return isNaN(d) ? '' : MO[d.getMonth()] + ' ' + d.getDate(); }
  function byId(id) { return STK.filter(function (s) { return s.id === id; })[0]; }

  // ---- nav tab ------------------------------------------------------------
  var navLink = document.querySelector('.nav-links .nav-link[href$="stickers.html"]');
  function badge(bump) {
    if (!navLink) return;
    var b = navLink.querySelector('.nav-stk');
    if (!b) { b = document.createElement('span'); b.className = 'nav-stk'; navLink.appendChild(b); }
    var n = count(); b.textContent = n; b.hidden = !n;
    b.setAttribute('aria-label', n + ' collected');
    if (bump && !reduce) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
  }
  badge(false);
  var onBook = /stickers\.html$/.test(location.pathname);
  if (navLink && onBook) navLink.setAttribute('aria-current', 'page');
  var root = (function () { var sc = document.querySelector('script[src$="js/stickers.js"]'); return sc ? sc.getAttribute('src').replace('js/stickers.js', '') : ''; })();

  // ---- end of a case study ------------------------------------------------
  var m = location.pathname.match(/work\/(triceratops|threadit)\.html$/) || location.pathname.match(/work\/(triceratops|threadit)\b/);
  if (m) endCard(byId(m[1]));

  function endCard(s) {
    var main = document.querySelector('main'); if (!main || !s) return;
    var sec = document.createElement('section');
    sec.className = 'stk-end'; sec.setAttribute('aria-label', s.name + ' sticker');
    sec.innerHTML =
      '<div class="stk-spot stk-' + s.id + '" style="--w:' + wide(s.id) + 'px">' +
        '<span class="stk-ghost" aria-hidden="true">' + art(s.id, true) + '</span>' +
        '<button class="stk-peel" type="button" aria-label="Peel off the ' + s.name + ' sticker"><span class="stk-art">' + art(s.id) + '</span></button>' +
      '</div>' +
      '<p class="stk-line"><span class="stk-tip">Peel it off</span><a class="stk-go" href="' + root + 'doodle-board.html">Leave me a chalk drawing before you go <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></a></p>';
    var tail = main.querySelector('.tail');
    if (tail) tail.parentNode.insertBefore(sec, tail); else main.appendChild(sec);
    if (s.id === 'threadit') sec.insertBefore(thPicker(), sec.firstChild);

    var peel = sec.querySelector('.stk-peel');
    function state() { var g = !!got()[s.id]; sec.classList.toggle('is-got', g); peel.hidden = g; }
    state();

    // grab it and pull it off the page, or just click
    var drag = null;
    peel.addEventListener('pointerdown', function (e) {
      if (sec.classList.contains('is-got')) return;
      drag = { x: e.clientX, y: e.clientY, k: 0 }; peel.setPointerCapture(e.pointerId); sec.classList.add('is-peeling');
    });
    peel.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.k = Math.max(0, Math.min(1, Math.hypot(dx, dy) / 140));
      peel.style.setProperty('--k', drag.k.toFixed(3));
      peel.style.setProperty('--dx', (dx * 0.35).toFixed(1) + 'px');
      peel.style.setProperty('--dy', (dy * 0.35).toFixed(1) + 'px');
    });
    function release() {
      if (!drag) return; var k = drag.k; drag = null; sec.classList.remove('is-peeling');
      if (k > 0.55 || k < 0.04) collect(); // a long pull, or a plain click
      else { peel.style.setProperty('--k', '0'); peel.style.setProperty('--dx', '0px'); peel.style.setProperty('--dy', '0px'); }
    }
    peel.addEventListener('pointerup', release); peel.addEventListener('pointercancel', release);
    peel.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); collect(); } });
    peel.addEventListener('click', function (e) { if (e.detail === 0) collect(); }); // keyboard-triggered click

    var busy = false;
    function collect() {
      if (busy || sec.classList.contains('is-got')) return; busy = true;
      var g = got(); g[s.id] = { t: new Date().toISOString() }; write(KEY, g); document.dispatchEvent(new CustomEvent('jm:peel', { detail: s.id }));
      var from = peel.querySelector('.stk-art').getBoundingClientRect();
      var cuLink = document.querySelector('.navbar .nav-logo'), target = cuLink && cuLink.offsetParent ? cuLink : document.querySelector('.nav-toggle') || cuLink;
      var to = target ? target.getBoundingClientRect() : { left: innerWidth - 60, top: 20, width: 40, height: 20 };
      var fly = peel.querySelector('.stk-art').cloneNode(true); fly.className = 'stk-fly';
      Object.assign(fly.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
      document.body.appendChild(fly); peel.style.visibility = 'hidden'; sec.classList.add('is-gone');
      var dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
      var a = fly.animate([
        { transform: 'none', offset: 0 },
        { transform: 'translate(0,-26px) rotate(-10deg) scale(1.12)', offset: 0.28 },
        { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 80) + 'px) rotate(140deg) scale(.6)', offset: 0.65 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(300deg) scale(.08)', opacity: 0.9, offset: 1 }
      ], { duration: reduce ? 1 : 1150, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' });
      a.onfinish = function () {
        fly.remove(); peel.style.visibility = ''; peel.style.setProperty('--k', '0');
        sec.classList.remove('is-gone'); state(); badge(true); busy = false;
        sec.querySelector('.stk-go').focus({ preventScroll: true });
      };
    }
  }

  // ---- scrapbook page -------------------------------------------------------
  var book = document.querySelector('[data-stk-book]');
  if (book) { book.parentNode.insertBefore(thPicker(), book); buildBook(book); }

  function buildBook(el) {
    var g = got(), pos = read(POS);
    var cnt = document.querySelector('[data-stk-count]');
    var n = count();
    if (cnt) cnt.innerHTML = '<b>' + n + '</b> of ' + STK.length + ' collected';
    var today = new Date();
    var pages = [
      { cls: 'stk-l', head: '<p class="stk-date">' + MO[today.getMonth()] + ' ' + today.getFullYear() + '</p><h2 class="stk-dh">my sticker diary</h2><p class="stk-dn">one sticker for every case study you finish reading ✿</p>', items: [STK[0]] },
      { cls: 'stk-r', head: '', items: [STK[1], null] }
    ];
    el.innerHTML = '<div class="stk-spine" aria-hidden="true"></div>' + pages.map(function (pg, pi) {
      return '<div class="stk-pg ' + pg.cls + '"><span class="stk-tape t' + (pi + 1) + '" aria-hidden="true"></span>' + pg.head +
        '<div class="stk-slots">' + pg.items.map(function (s, si) {
          if (!s) return '<div class="stk-slot is-soon"><div class="stk-hole" aria-hidden="true"><span>?</span></div><p class="stk-cap">next case study…<br><small>coming soon</small></p></div>';
          var have = g[s.id];
          return '<div class="stk-slot' + (have ? ' is-have' : ' is-locked') + '" data-id="' + s.id + '">' +
            (have ? '<div class="stk-it" style="--w:' + wide(s.id) + 'px" tabindex="0" role="img" aria-label="' + s.name + ' sticker, drag to move">' + art(s.id) + '</div>'
                  : '<div class="stk-hole" style="--w:' + wide(s.id) + 'px" aria-hidden="true">' + art(s.id, true) + '</div>') +
            '<p class="stk-cap">' + (have
              ? '<b>' + s.name + '</b> · from ' + s.from + '<br><small>collected ' + day(have.t) + ' · <a href="' + root + s.url + '">read again</a></small>'
              : '<b>???</b><br><small>finish <a href="' + root + s.url + '">' + s.from + '</a> to peel this one</small>') + '</p></div>';
        }).join('') + '</div></div>';
    }).join('');

    // stickers can be nudged around the page; spots are remembered
    [].forEach.call(el.querySelectorAll('.stk-it'), function (it) {
      var id = it.parentNode.dataset.id, p = pos[id] || { x: 0, y: 0, r: id === 'triceratops' ? -6 : 5 };
      function apply() { it.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + p.r + 'deg)'; }
      apply();
      var d = null;
      it.addEventListener('pointerdown', function (e) {
        d = { x: e.clientX - p.x, y: e.clientY - p.y }; it.setPointerCapture(e.pointerId); it.classList.add('is-drag');
      });
      it.addEventListener('pointermove', function (e) {
        if (!d) return;
        var lim = it.closest('.stk-pg').getBoundingClientRect(), r = it.getBoundingClientRect();
        p.x = Math.max(-r.width * 0.6, Math.min(lim.width * 0.6, e.clientX - d.x));
        p.y = Math.max(-r.height * 0.6, Math.min(lim.height * 0.5, e.clientY - d.y)); apply();
      });
      function end() { if (!d) return; d = null; it.classList.remove('is-drag'); pos[id] = p; write(POS, pos); }
      it.addEventListener('pointerup', end); it.addEventListener('pointercancel', end);
      it.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!k) return;
        e.preventDefault(); p.x += k[0]; p.y += k[1]; apply(); pos[id] = p; write(POS, pos);
      });
    });

    var reset = document.querySelector('[data-stk-reset]');
    if (reset) reset.addEventListener('click', function () {
      if (!confirm('Remove all your stickers and start over?')) return;
      write(KEY, {}); write(POS, {}); buildBook(el); badge(false);
    });
  }
})();
