/* Case study header <-> Work card morph between pages.
   It only plays when the piece is on screen on both pages; otherwise the pages just crossfade,
   so a card never flies in from above (e.g. leaving a scrolled case study through the nav). */
(function () {
  function prune(base) {
    var els = document.querySelectorAll('[data-vtn], [style*="view-transition-name:vt-"]');
    for (var i = 0; i < els.length; i++) {
      // remember each name, and put it back first: a page restored by Back still has last time's pruning
      var n = els[i].dataset.vtn || (els[i].dataset.vtn = els[i].style.viewTransitionName);
      els[i].style.viewTransitionName = n;
      var r = els[i].getBoundingClientRect(), top = r.top - base;
      if (!(r.width > 0 && top + r.height > 0 && top < innerHeight)) els[i].style.viewTransitionName = 'none';
    }
  }
  /* The nav rides above the moving cards as its own layer, so a card that sat under it (Triceratops, when Work
     is scrolled) never shows through the bar. Only during the change: a named element can't blur what's behind it. */
  function navLayer(vt) {
    var n = document.querySelector('.navbar'); if (!n || !vt) return;
    n.style.viewTransitionName = 'site-nav';
    var off = function () { n.style.viewTransitionName = ''; };
    vt.finished.then(off, off);
    if (vt.ready) vt.ready.catch(off);   // a phone's toolbar sliding away mid-change cancels it: the page just appears, no console error
  }
  addEventListener('pageswap', function (e) { if (e.viewTransition) { prune(0); navLayer(e.viewTransition); } });
  addEventListener('pagereveal', function (e) {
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
    if (t) base = t.getBoundingClientRect().top - (parseFloat(getComputedStyle(t).scrollMarginTop) || 0);
    prune(base);
  });

  /* ← Work returns the reader to the spot on Work they left from (the Threadit card, or the Studio band), not the top of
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
    if ((a.classList.contains('case-back') || a.classList.contains('st-back')) && ss(KY) != null) { ss(KB, '1'); a.href = a.href.split('#')[0]; }
  }, true);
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
