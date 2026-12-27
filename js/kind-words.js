/* Kind words. Moves to the next quote every 7 seconds while it's on screen. It waits while the mouse is on the quote or the
   keyboard is in it, and stops for good once you pick a face, swipe, or open a full quote. Reduced motion: never moves by itself. */
(function () {
  var tm = document.querySelector('.tm'); if (!tm) return;
  function all(s) { return [].slice.call(tm.querySelectorAll(s)); }
  var qs = all('.tm-q'), faces = all('.tm-face'), stage = tm.querySelector('.tm-stage'), n = qs.length, i = 0;
  var calm = matchMedia('(prefers-reduced-motion:reduce)'), why = { off: true, hover: false, key: false }, stopped = false;
  function sync() { tm.classList.toggle('is-live', !stopped && !calm.matches); tm.classList.toggle('is-paused', why.off || why.hover || why.key); }
  function stop() { stopped = true; sync(); }
  function setOpen(q, open) {
    var b = q.querySelector('.tm-more');
    q.classList.toggle('is-open', open); b.setAttribute('aria-expanded', String(open)); b.querySelector('span').textContent = open ? 'Show Less' : 'Read Full Quote';
  }
  function go(k, d) {
    k = (k + n) % n; if (k === i) return;
    tm.style.setProperty('--d', d || (k > i ? 1 : -1));
    var nu = qs[k], old = qs[i];
    qs.forEach(function (q) { q.classList.remove('is-out'); });
    nu.style.transition = 'none'; void nu.offsetWidth; nu.style.transition = '';
    setOpen(old, false);
    old.classList.remove('is-on'); old.classList.add('is-out'); old.setAttribute('aria-hidden', 'true');
    nu.classList.add('is-on'); nu.removeAttribute('aria-hidden');
    faces.forEach(function (f, j) { f.classList.toggle('is-on', j === k); f.setAttribute('aria-current', String(j === k)); });
    i = k;
  }
  qs.forEach(function (q) { q.querySelector('.tm-more').addEventListener('click', function () { stop(); setOpen(q, !q.classList.contains('is-open')); }); });
  faces.forEach(function (f, j) {
    f.addEventListener('click', function () { stop(); go(j); });
    f.querySelector('.tm-t').addEventListener('animationend', function () { if (j === i) go(i + 1, 1); });
  });
  stage.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { why.hover = true; sync(); } });
  stage.addEventListener('pointerleave', function () { why.hover = false; sync(); });
  stage.addEventListener('focusin', function (e) { why.key = e.target.matches(':focus-visible'); sync(); });
  stage.addEventListener('focusout', function () { why.key = false; sync(); });
  stage.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); stop(); go(i + d, d); if (e.target.classList.contains('tm-face')) faces[i].focus(); } });
  var sx = null, sy = 0;
  stage.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } }, { passive: true });
  stage.addEventListener('pointercancel', function () { sx = null; });
  stage.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 45 && Math.abs(dx) > 1.3 * Math.abs(dy)) { stop(); go(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { why.off = !es[es.length - 1].isIntersecting; sync(); }, { threshold: .35 }).observe(stage); else why.off = false;
  sync();
  /* the faces under the intro come down here */
  var peek = document.querySelector('.tm-peek'), h = tm.querySelector('.tm-h');
  if (peek) peek.addEventListener('click', function (e) { e.preventDefault(); h.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' }); h.focus({ preventScroll: true }); });
})();
