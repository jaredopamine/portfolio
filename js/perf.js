/* Looping animations (shimmer text, the footer glow, bobbing doodles) pause while they are off screen
   and pick up again when they scroll back in, so the page isn't repainting things nobody can see. */
(function () {
  if (!('IntersectionObserver' in window) || !document.getAnimations) return;
  var watched = new WeakSet(), offscreen = new WeakSet();
  function loops(el) {
    return el.getAnimations().filter(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      return t && t.iterations === Infinity && a.effect.target === el;
    });
  }
  function set(el, on) {
    loops(el).forEach(function (a) {
      if (on) { if (a.playState === 'paused' && a.__jmOff) { a.play(); a.__jmOff = false; } }
      else if (a.playState === 'running') { a.pause(); a.__jmOff = true; }
    });
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) offscreen.delete(e.target); else offscreen.add(e.target);
      set(e.target, e.isIntersecting);
    });
  }, { rootMargin: '160px 0px' });
  function watch(el) {
    if (!el || el.nodeType !== 1) return;
    if (watched.has(el)) { if (offscreen.has(el)) set(el, false); return; }   // a loop that restarted while off screen
    watched.add(el); io.observe(el);
  }
  function scan() {
    document.getAnimations().forEach(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      if (t && t.iterations === Infinity) watch(a.effect.target);
    });
  }
  document.addEventListener('animationstart', function (e) { watch(e.target); }, true);
  scan(); window.addEventListener('load', scan); setTimeout(scan, 2500);
})();
