/* Case study header <-> Work card morph between pages.
   It only plays when the piece is on screen on both pages; otherwise the pages just crossfade,
   so a card never flies in from above (e.g. leaving a scrolled case study through the nav). */
(function () {
  function prune(base) {
    var els = document.querySelectorAll('[data-vtn], [style*="view-transition-name:vt-"]'), off = {}, i, n, r, top;
    for (i = 0; i < els.length; i++) {
      // remember each name, and put it back first: a page restored by Back still has last time's pruning
      n = els[i].dataset.vtn || (els[i].dataset.vtn = els[i].style.viewTransitionName);
      els[i].style.viewTransitionName = n;
      r = els[i].getBoundingClientRect(); top = r.top - base;
      // a card, its logo line, title and pictures move as one piece: if any part is off screen, none of them morph.
      // (Pruning only the part that's off screen left a case's big title fading in place while the rest moved.)
      if (!(r.width > 0 && top + r.height > 0 && top < innerHeight)) off[n.replace(/-(brand|title|media)$/, '')] = 1;
    }
    for (i = 0; i < els.length; i++) if (off[els[i].dataset.vtn.replace(/-(brand|title|media)$/, '')]) els[i].style.viewTransitionName = 'none';
  }
  /* The nav rides above the moving cards as its own layer, so a card that sat under it (Triceratops, when Work
     is scrolled) never shows through the bar. Only during the change: a named element can't blur what's behind it. */
  function navLayer(vt) {
    var n = document.querySelector('.navbar'); if (!n || !vt) return;
    n.style.viewTransitionName = 'site-nav';
    /* case studies hide the nav and show the pill bar (css/cs-bar.css): it's its own layer too, so going in and out
       of a case study, the nav eases out as the pill eases in (and back), instead of one popping over the other */
    // The bar and X are one layer, through the box that holds them (.cs-top), above the moving banner. Not two: a pinned bar
    // and a pinned X as separate layers crash Safari's page (WebKit, tested): the case study reloaded, then wouldn't load.
    var top = document.querySelector('.cs-top'), pill = document.querySelector('.cs-bar'), cx = document.querySelector('.cs-x');   // .is-vt: solid, no frosted blur (a named layer's blur shows even while it's invisible)
    if (top) top.style.viewTransitionName = 'site-pill';
    if (pill) pill.classList.add('is-vt');
    if (cx) cx.classList.add('is-vt');
    var off = function () { n.style.viewTransitionName = ''; if (top) top.style.viewTransitionName = ''; if (pill) pill.classList.remove('is-vt'); if (cx) cx.classList.remove('is-vt'); };
    vt.finished.then(off, off);
    if (vt.ready) vt.ready.catch(off);   // a phone's toolbar sliding away mid-change cancels it: the page just appears, no console error
  }
  addEventListener('pageswap', function (e) { if (e.viewTransition) { prune(0); navLayer(e.viewTransition); } });
  // other scripts can wait for the page's opening morph to finish before doing heavy work (js/cardfx.js)
  var revealDone; window.jmRevealed = new Promise(function (r) { revealDone = r; });
  addEventListener('pagereveal', function (e) {
    window.jmVTIn = !!e.viewTransition;
    if (e.viewTransition) e.viewTransition.finished.then(revealDone, revealDone); else revealDone();
    navLayer(e.viewTransition);
    // scrolling while the new page is still morphing in fights the frozen snapshot (on iPhones the page can snap back
    // to the top): the first touch, wheel or key ends the morph, so the page you scroll is the live one
    if (e.viewTransition) {
      var vt = e.viewTransition, skip = function () { try { vt.skipTransition(); } catch (x) {} };
      ['touchstart', 'wheel', 'keydown'].forEach(function (t) { addEventListener(t, skip, { once: true, passive: true }); });
      vt.finished.then(function () { ['touchstart', 'wheel', 'keydown'].forEach(function (t) { removeEventListener(t, skip, { passive: true }); }); }, function () {});
    }
    if (!e.viewTransition || backY != null) return;
    // a link to a section (← Work goes to #projects) will land there, so measure from that section's top
    // going back/forward, the browser puts the page where the reader left it, so measure from there
    var trav = window.navigation && navigation.activation && navigation.activation.navigationType === 'traverse';
    var t = !trav && location.hash && document.getElementById(location.hash.slice(1)), base = 0;
    if (t) {
      // land on the section straight away: the site scrolls smoothly, so the browser would slide Work up from the top
      // to it, and that slide shows through the page fade (Work in a case study's bar goes to #projects)
      // and it stays pinned there while the images above it load and move it, until the reader scrolls
      var m = parseFloat(getComputedStyle(t).scrollMarginTop) || 0, root = document.documentElement, t0 = performance.now(), quit = false;
      var pin = function () { var y = Math.max(0, docTop(t) - m); if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); };
      var stopPin = function () { quit = true; root.style.scrollBehavior = ''; };
      root.style.scrollBehavior = 'auto'; pin();
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (k) { addEventListener(k, stopPin, { once: true, passive: true }); });
      (function loop() { if (quit) return; if (performance.now() - t0 > 2500) return stopPin(); pin(); requestAnimationFrame(loop); })();
      base = t.getBoundingClientRect().top - m;
    }
    prune(base);
  });

  /* ← Work (and a case study's X) returns the reader to the spot on Work they left from (the Threadit card, or the Studio band), not the top of
     the list. Work remembers its scroll when a case study or Studio is opened; ← Work then goes to Work without the
     #projects jump and Work scrolls itself back. sessionStorage, not history, so it also works in the preview. */
  var KY = 'jm-work-y', KB = 'jm-work-back', KA = 'jm-work-at';
  // an element's resting place on the page: offsets ignore the hover lift and tilt, which a measured box would include
  function docTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (x) { return null; } }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    if (document.getElementById('projects') && /(^|\/)(work\/[\w-]+|studio)(\.html)?([?#]|$)/.test(a.getAttribute('href'))) {
      ss(KY, String(Math.round(scrollY)));
      // and which card it was, and where on screen: if Work is still loading images when you come back, the card is put back there
      var card = a.closest('.pc, .mw') || a;
      ss(KA, JSON.stringify({ h: a.getAttribute('href'), t: Math.round(docTop(card) - scrollY) }));
      return;
    }
    if ((a.classList.contains('case-back') || a.classList.contains('cs-x') || a.classList.contains('st-back')) && ss(KY) != null) { ss(KB, '1'); a.href = a.href.split('#')[0]; }
  }, true);
  /* Work fetches the case studies and Studio, with their styles and scripts, once it has loaded and gone quiet. The first
     time one opened, its own styles weren't downloaded yet, and the page change sat on an empty frame while they came
     in: a dark blink in the Claude app (later case studies share those files and didn't blink). Only the files are
     fetched, into the browser's cache; nothing runs. */
  function warm() {
    var seen = {}, get = function (u) { if (seen[u]) return null; seen[u] = 1; return fetch(u, { credentials: 'same-origin' }).catch(function () {}); };
    var pages = document.querySelectorAll('#projects a[href]');
    for (var i = 0; i < pages.length; i++) {
      var h = pages[i].getAttribute('href');
      if (!/^(work\/[\w-]+|studio)\.html$/.test(h)) continue;
      (function (url) {
        var p = get(url); if (!p) return;
        p.then(function (r) { return r && r.ok ? r.text() : ''; }).then(function (t) {
          if (!t) return;
          var d = new DOMParser().parseFromString(t, 'text/html'), els = d.querySelectorAll('link[rel="stylesheet"][href], script[src]');
          for (var j = 0; j < els.length; j++) {
            var u = new URL(els[j].getAttribute('href') || els[j].getAttribute('src'), url);
            if (u.origin === location.origin) get(u.href);
          }
        }).catch(function () {});
      })(new URL(h, location.href).href);
    }
  }
  // (this script runs in the head, before Work's cards exist: look for them once the page has loaded)
  if (window.fetch && window.DOMParser) addEventListener('load', function () {
    if (document.getElementById('projects')) setTimeout(function () { (window.requestIdleCallback || function (f) { f(); })(warm, { timeout: 3000 }); }, 1200);
  });

  var backY = null;
  if (ss(KB)) { ss(KB, null); backY = +ss(KY) || 0; try { history.scrollRestoration = 'manual'; } catch (x) {} }
  if (backY != null) {
    var at = null; try { at = JSON.parse(ss(KA) || 'null'); } catch (x) {}
    var want = function () {   // where the card you left from was on screen, else the saved scroll
      var l = at && document.querySelector('#projects a[href="' + at.h.replace(/"/g, '') + '"]'), c = l && (l.closest('.pc, .mw') || l);
      return c ? Math.round(docTop(c) - at.t) : backY;
    };
    var stop = false, put = function () { if (stop) return; var y = want(); if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); }; // the site scrolls smoothly; this must not
    // while images above it are still loading, keep the card in place (until you scroll, tap or press a key)
    if (window.ResizeObserver) { var ro = new ResizeObserver(put); document.addEventListener('DOMContentLoaded', function () { ro.observe(document.body); }); setTimeout(function () { ro.disconnect(); }, 8000); }
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { stop = true; if (ro) ro.disconnect(); }, { once: true, passive: true }); });
    addEventListener('pagereveal', function (e) { put(); if (e.viewTransition) prune(want() - scrollY); });
    document.addEventListener('DOMContentLoaded', put);
    addEventListener('load', function () { put(); setTimeout(put, 120); });
  }
})();
