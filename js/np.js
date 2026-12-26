/* The site nav inside the full-screen layers: the Off The Clock cards (about.html) and an open Studio piece (studio.html).
   It's the same pill bar as on the case studies (css/cs-bar.css): the four page links, at the top, lined up with the X.
   Desktop: centered over the content column. Phones: at the top left, beside the X, above the strip of cards.
   jmNavSwap(true/false) is called by cm.js and studio-page.js as a layer opens and closes: the page's nav eases out
   as the pill eases in, and the reverse. */
(function () {
  'use strict';
  var links = [].slice.call(document.querySelectorAll('.navbar .nav-links .nav-link:not(.nav-contact-m)')).slice(0, 4)
    .map(function (a) { return { href: a.getAttribute('href'), text: a.textContent.trim() }; });
  if (!links.length) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function bar() {
    var n = document.createElement('nav');
    n.className = 'np-bar'; n.setAttribute('aria-label', 'Site');
    var ul = document.createElement('ul');
    links.forEach(function (l) {
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = l.href; a.textContent = l.text; li.appendChild(a); ul.appendChild(li);
    });
    n.appendChild(ul);
    return n;
  }
  function mount(host) { if (host && !host.querySelector('.np-bar')) host.appendChild(bar()); }

  /* the page nav out and the pill in (opening), or back (closing) */
  var nav = document.querySelector('.navbar'), running = [];
  var OUT = 'cubic-bezier(.4,0,1,1)', IN = 'cubic-bezier(.22,1,.36,1)';
  window.jmNavSwap = function (opening) {
    running.forEach(function (a) { a.cancel(); }); running = [];
    if (reduce) return;
    var pill = document.querySelector('.np-bar');
    if (opening) {
      if (nav) running.push(nav.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -10px' }], { duration: 240, easing: OUT, fill: 'forwards' }));
      if (pill) running.push(pill.animate([{ opacity: 0, translate: '0 -14px', scale: '.96' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 500, delay: 140, easing: IN, fill: 'backwards' }));
    } else {
      if (pill) running.push(pill.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -10px' }], { duration: 220, easing: OUT, fill: 'forwards' }));
      if (nav) running.push(nav.animate([{ opacity: 0, translate: '0 -12px' }, { opacity: 1, translate: '0 0' }], { duration: 500, delay: 160, easing: IN, fill: 'backwards' }));
    }
  };

  var zv = document.querySelector('.zv');
  if (zv) { mount(zv.querySelector('.zv-page')); return; }
  var tries = 0;
  (function wait() {   // the Off The Clock layer is built by cm.js
    var card = document.querySelector('.cmo-card');
    if (card) mount(card);
    else if (tries++ < 50) setTimeout(wait, 100);
  })();
})();
