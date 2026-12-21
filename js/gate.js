/* Opening screen: plays on a fresh visit, skips when arriving from another page of the site,
   and any click, key, scroll or tap skips it straight to the page.
   When it plays to the end, the mark flies up into the nav logo's spot in the top left. */
(function () {
  var g = document.getElementById('jm-gate'), r = document.documentElement;
  if (!g) return;
  if (r.classList.contains('gate-skip')) { g.remove(); return; }
  r.classList.add('gate-on');
  try { sessionStorage.setItem('jm-gate-seen', '1'); } catch (e) {}
  var done = false, t;
  function fade(fast) {
    g.classList.add('out');
    setTimeout(function () { r.classList.remove('gate-on'); }, fast ? 0 : 140);
    setTimeout(function () { g.remove(); }, 650);
  }
  function fly() {
    var from = g.querySelector('svg'), to = document.querySelector('.nav-logo svg'), hey = g.querySelector('.ghey');
    if (!from || !to || !from.animate) return false;
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    if (!b.width || b.bottom < 0) return false;
    var s = b.width / a.width, dx = b.left - a.left, dy = b.top - a.top, D = 900, E = 'cubic-bezier(.65,0,.25,1)';
    r.classList.add('gate-fly');
    r.classList.remove('gate-on');                       // the page starts its own intro underneath
    from.style.transformOrigin = '0 0';
    from.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }], { duration: D, easing: E, fill: 'forwards' });
    if (hey) hey.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px)' }], { duration: 260, easing: 'ease', fill: 'forwards' });
    g.animate([{ backgroundColor: getComputedStyle(g).backgroundColor }, { backgroundColor: 'rgba(0,0,0,0)' }], { duration: D * .7, delay: 120, easing: 'ease', fill: 'forwards' });
    g.style.pointerEvents = 'none';
    setTimeout(function () { r.classList.remove('gate-fly'); g.remove(); }, D + 30);
    return true;
  }
  function end(fast) {
    if (done) return; done = true; clearTimeout(t);
    if (fast || !fly()) fade(fast);
  }
  t = setTimeout(end, 3190);
  ['click', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { end(true); }, { once: true, passive: true });
  });
})();
