/* Case study header <-> Work card morph between pages.
   It only plays when the piece is on screen on both pages; otherwise the pages just crossfade,
   so a card never flies in from above (e.g. leaving a scrolled case study through the nav). */
(function () {
  /* Coming from another page of this site (a page change that animates), hold the first frame until the whole page has been
     read and its scripts (footer, Ask Jared, the mascot, case study widgets) have run. Otherwise they ran mid-animation, and
     each one cost the moving card a frame. The id doesn't exist, so the hold lasts until parsing ends. A first visit isn't
     held: it shows as soon as it can. (Chrome; other browsers ignore it.) Written into the head, since only a link the page
     itself parses can hold its first frame. */
  try {
    var act = window.navigation && navigation.activation, fr = act && act.from && act.from.url;
    if (fr && new URL(fr).origin === location.origin && document.readyState === 'loading')
      document.write('<link rel="expect" href="#jm-parsed" blocking="render">');
  } catch (x) {}
  /* Phones get the lighter change from before: a card, its logo line, its title and its art as one picture (4 layers).
     Every line of text and every phone as its own layer, captured on both pages, was too much for an iPhone's memory:
     closing a case study reloaded the page or left it unable to load. Desktop gets every line and phone (css/theme-toggle.css). */
  var LITE = '(max-width:760px)';
  function lname(n) {
    var lite = matchMedia(LITE).matches;
    if (/-media$/.test(n)) return lite ? n : 'none';
    if (!lite) return n;
    return n.replace(/-[wc]1$/, '-brand').replace(/-[wc]2$/, '-title').replace(/^.*-[wcp]\d$/, 'none');
  }
  function prune(base) {
    // on phones the art box is its own layer again (it has no name in the HTML: on desktop each phone in it moves on its own)
    if (matchMedia(LITE).matches) [].forEach.call(document.querySelectorAll('.pc-media'), function (m) {
      var c = m.parentNode && m.parentNode.closest('[data-vtn], [style*="view-transition-name"]'), cn = c && (c.dataset.vtn || c.style.viewTransitionName);
      if (cn && /^vt-[a-z]+$/.test(cn) && !m.dataset.vtn) m.dataset.vtn = cn + '-media';
    });
    // (any spelling: once a hover effect writes to a card's style, the browser rewrites it as "view-transition-name: vt-...")
    var els = [].filter.call(document.querySelectorAll('[data-vtn], [style*="view-transition-name"]'), function (el) { return el.dataset.vtn || /^vt-/.test(el.style.viewTransitionName); }), off = {}, i, n, m, r, top;
    for (i = 0; i < els.length; i++) {
      // remember each name, and put it back first: a page restored by Back still has last time's pruning
      n = els[i].dataset.vtn || (els[i].dataset.vtn = els[i].style.viewTransitionName);
      m = lname(n);
      els[i].style.viewTransitionName = m;
      if (m === 'none') continue;
      r = els[i].getBoundingClientRect(); top = r.top - base;
      if (!r.width && !r.height && /-[wc]\d$/.test(n)) continue;   // a line of text that's hidden here (← Work on a case study) is just left out, not a reason to drop the card's morph
      // a card, its text and pictures move as one piece: if any part is off screen, none of them morph.
      // (Pruning only the part that's off screen left a case's big title fading in place while the rest moved.)
      if (!(r.width > 0 && top + r.height > 0 && top < innerHeight)) off[n.replace(/-([wcp]\d|media)$/, '')] = 1;
    }
    for (i = 0; i < els.length; i++) if (off[els[i].dataset.vtn.replace(/-([wcp]\d|media)$/, '')]) els[i].style.viewTransitionName = 'none';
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
  /* Only the card being opened (or returned to) takes part. The other cards on Work would otherwise fade out as layers of
     their own, drawn over the one that's growing; left out, they fade with the rest of the page underneath it. */
  var clicked = null;   // the link just clicked, for browsers that don't say where a page change goes
  function slugOf(u) { var m = /\/work\/([\w-]+?)(\.html)?([?#]|$)/.exec(u || ''); return m ? m[1] : null; }
  function from() { return (window.navigation && navigation.activation && navigation.activation.from && navigation.activation.from.url) || document.referrer; }
  function isWork(u) { try { return /(\/|\/index(\.html)?|\/home(\.html)?)$/.test(new URL(u, location.href).pathname); } catch (x) { return false; } }
  // the other page of this change: on Work, the case study it goes to or came from; on a case study, whether it's Work.
  // Anything else (About, Collection...) has nothing to morph with, so every card layer is dropped and the pages just crossfade.
  // Not knowing (no referrer, a Back press) keeps the morph: Work then uses the card it last opened (KA, below)
  function keep(u) {
    if (document.getElementById('projects')) {
      var last = null; if (!u) try { last = JSON.parse(ss(KA) || 'null'); } catch (x) {}
      only(slugOf(u) || slugOf(last && last.h) || '-');
    } else if (u && !isWork(u)) only('-');
  }
  function only(slug) {
    if (!slug) return;
    var els = document.querySelectorAll('[data-vtn]');
    for (var i = 0; i < els.length; i++) { var n = els[i].dataset.vtn; if (/^vt-/.test(n) && n !== 'vt-' + slug && n.indexOf('vt-' + slug + '-') !== 0) els[i].style.viewTransitionName = 'none'; }
  }
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    prune(0);
    keep((e.activation && e.activation.entry && e.activation.entry.url) || clicked);
    navLayer(e.viewTransition);
  });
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
    keep(from());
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
    clicked = a.href;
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
    addEventListener('pagereveal', function (e) { put(); if (e.viewTransition) { prune(want() - scrollY); keep(from()); } });
    document.addEventListener('DOMContentLoaded', put);
    addEventListener('load', function () { put(); setTimeout(put, 120); });
  }
})();
