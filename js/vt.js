/* Case study header <-> Work card morph between pages.
   It only plays when the piece is on screen on both pages; otherwise the pages just crossfade,
   so a card never flies in from above (e.g. leaving a scrolled case study through the nav). */
(function () {
  function prune(base) {
    var els = document.querySelectorAll('[style*="view-transition-name:vt-"]');
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect(), top = r.top - base;
      if (!(r.width > 0 && top + r.height > 0 && top < innerHeight)) els[i].style.viewTransitionName = 'none';
    }
  }
  addEventListener('pageswap', function (e) { if (e.viewTransition) prune(0); });
  addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    // a link to a section (← Work goes to #projects) will land there, so measure from that section's top
    var t = location.hash && document.getElementById(location.hash.slice(1)), base = 0;
    if (t) base = t.getBoundingClientRect().top - (parseFloat(getComputedStyle(t).scrollMarginTop) || 0);
    prune(base);
  });
})();
