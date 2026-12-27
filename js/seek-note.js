/* Home: pins the "looking for" sticky note in the space beside the headline's first line,
   resting on the end of "solutions." When there isn't room, it stays under the role line. */
(function () {
  var wrap = document.querySelector('.seek-wrap'), h1 = document.querySelector('.hero h1');
  if (!wrap || !h1) return;
  var inner = wrap.parentNode, nav = document.querySelector('.navbar');
  function lines() {
    var rows = [];
    Array.prototype.forEach.call(h1.querySelectorAll('.w'), function (w) {
      var r = w.getBoundingClientRect(), row = null;
      rows.forEach(function (o) { if (Math.abs(o.top - r.top) < r.height / 2) row = o; });
      if (!row) { row = { top: r.top, left: r.left, right: r.right }; rows.push(row); }
      row.left = Math.min(row.left, r.left); row.right = Math.max(row.right, r.right);
    });
    return rows.sort(function (a, b) { return a.top - b.top; });
  }
  /* try the note at full size first, then smaller, so it can stay beside the headline on narrower windows */
  var SIZES = ['', 'is-compact', 'is-mini', 'is-tiny'];
  var DROP = 10; // how far the note may settle lower onto "solutions." to clear the nav
  function place() {
    wrap.classList.remove('is-pinned', 'is-compact', 'is-mini', 'is-tiny');
    wrap.style.left = wrap.style.top = '';
    if (innerWidth < 900) return;
    var rows = lines();
    if (rows.length < 2) return;
    var box = inner.getBoundingClientRect(), note = wrap.firstElementChild;
    var navBottom = nav ? nav.getBoundingClientRect().bottom : 64;
    for (var k = 0; k < SIZES.length; k++) {
      if (SIZES[k]) wrap.classList.add(SIZES[k]);
      var w = note.offsetWidth, h = note.offsetHeight;
      var left = rows[0].right + 28, top = rows[1].top - h + 8;
      /* measured as if the page were at the very top, so being scrolled down never pushes the note under the role line */
      var fixedNav = nav && getComputedStyle(nav).position === 'fixed';
      /* leave room for the tape too: it sticks up 11px above the paper, and the nav's paper band would cover it.
         If it's only a little short, the note settles a few pixels lower onto "solutions." instead of leaving its spot */
      var clear = navBottom + 11 + 5, atTop = fixedNav ? top + scrollY : top;
      if (atTop < clear && atTop + DROP >= clear) { top += clear - atTop; atTop = clear; }
      var roomTop = atTop >= clear;
      if (left + w <= innerWidth - 24 && roomTop) {
        wrap.style.left = (left - box.left) + 'px';
        wrap.style.top = (top - box.top) + 'px';
        wrap.classList.add('is-pinned');
        return;
      }
      if (SIZES[k]) wrap.classList.remove(SIZES[k]);
    }
  }
  place();
  /* as soon as the note starts to appear (after the intro, if it plays), it flaps once, like it just got stuck to the wall.
     It starts a moment into the fade so the lift is visible, rather than waiting for the fade to finish */
  var note0 = wrap.firstElementChild;
  wrap.addEventListener('animationstart', function land(e) {
    if (e.target !== wrap) return;
    wrap.removeEventListener('animationstart', land);
    setTimeout(function () { note0.classList.add('is-flap'); }, 120);
  });
  note0.querySelector('.seek-paper').addEventListener('animationend', function (ev) { if (ev.animationName === 'noteLift') note0.classList.remove('is-flap'); });
  /* a pointer just passing over it starts the flap, and the flap finishes on its own: no need to keep the mouse on it.
     While a flap is playing, passing over again doesn't restart it */
  note0.addEventListener('pointerenter', function () { note0.classList.add('is-flap'); });
  addEventListener('resize', place);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  setTimeout(place, 1500);
  setTimeout(place, 4000);
})();
