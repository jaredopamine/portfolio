/* The site nav inside the full-screen layers: the Off The Clock cards (about.html) and an open Studio piece (studio.html).
   Your logo and the four page links sit at the top of the layer's left rail, above the cards, so the content on the right keeps its place.
   On phones the rail is a strip across the top, so the links move to a small dock at the bottom that tucks away while you scroll down. */
(function () {
  'use strict';
  var links = [].slice.call(document.querySelectorAll('.navbar .nav-links .nav-link:not(.nav-contact-m)')).slice(0, 4)
    .map(function (a) { return { href: a.getAttribute('href'), text: a.textContent.trim() }; });
  if (!links.length) return;
  // in the rail, Doodle Board comes before Collection
  var di = links.findIndex(function (l) { return /doodle-board/.test(l.href); }), ci = links.findIndex(function (l) { return /collection\.html/.test(l.href); });
  if (di > ci && ci >= 0) links.splice(ci, 0, links.splice(di, 1)[0]);
  var here = location.pathname.split('/').pop() || 'index.html';
  if (here.indexOf('.') < 0) here += '.html';                // the live site drops .html from addresses
  if (here === 'studio.html') here = 'index.html';   // Studio lives under Work, the way Off The Clock lives under About
  var face = document.querySelector('.navbar .portrait');
  function list(cls) {
    return '<ul class="' + cls + '">' + links.map(function (l) {
      return '<li><a href="' + l.href + '"' + (l.href === here ? ' aria-current="page"' : '') + '>' + l.text + '</a></li>';
    }).join('') + '</ul>';
  }
  function el(tag, cls, inner, attrs) { var n = document.createElement(tag); n.className = cls; n.innerHTML = inner; for (var k in (attrs || {})) n.setAttribute(k, attrs[k]); return n; }

  function mount(rail, dockHost, scroller) {
    if (!rail || rail.querySelector('.np-rail')) return;
    var logo = '<a class="np-logo" href="index.html" aria-label="Jared Martinez, Work">' + (face ? '<img src="' + face.getAttribute('src') + '" alt="" width="30" height="30">' : '') + '<span>Jared Martinez</span></a>';
    rail.insertBefore(el('div', 'np-rail', logo + list('np-rlist')), rail.firstChild);
    var dock = el('nav', 'np-dock', list('np-dlist'), { 'aria-label': 'Site' });
    dockHost.appendChild(dock);
    var last = 0;
    scroller.addEventListener('scroll', function () {
      var y = scroller.scrollTop;
      if (y > last + 6 && y > 120) dock.classList.add('is-tucked'); else if (y < last - 6 || y < 120) dock.classList.remove('is-tucked');
      last = y;
    }, { passive: true });
  }

  var zv = document.querySelector('.zv');
  if (zv) { mount(zv.querySelector('.zv-rail'), zv.querySelector('.zv-main'), zv.querySelector('.zv-body')); return; }
  var tries = 0;
  (function wait() {   // the Off The Clock layer is built by cm.js
    var card = document.querySelector('.cmo-card');
    if (card) mount(card.querySelector('.cmo-rail'), card, card.querySelector('.cmo-main'));
    else if (tries++ < 50) setTimeout(wait, 100);
  })();
})();
