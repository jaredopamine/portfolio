/* Phone menu: the toggle opens the links as a panel under the navbar. */
(function () {
  'use strict';
  var bar = document.querySelector('.navbar');
  var btn = bar && bar.querySelector('.nav-toggle');
  if (!btn) return;
  function set(open) {
    bar.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { set(!bar.classList.contains('is-open')); });
  bar.querySelectorAll('.nav-links a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  /* tapping anywhere outside the open menu closes it */
  document.addEventListener('click', function (e) { if (bar.classList.contains('is-open') && !bar.contains(e.target)) set(false); });
  /* the dimmed page under the menu belongs to the navbar: a tap there closes the menu without also opening whatever was under it */
  bar.addEventListener('click', function (e) { if (e.target === bar && bar.classList.contains('is-open')) set(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 720) set(false); });
})();
