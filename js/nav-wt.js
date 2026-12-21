/* "Let's work together" menu: opens on click, closes on outside click or Escape.
   Email copies the address (it's shown in the row too, so it can always be read or selected). */
(function () {
  var wt = document.querySelector('[data-wt]'); if (!wt) return;
  var btn = wt.querySelector('.wt-btn'), menu = wt.querySelector('.wt-menu');
  function set(open) { wt.classList.toggle('open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  btn.addEventListener('click', function (e) { e.stopPropagation(); set(!wt.classList.contains('open')); });
  document.addEventListener('click', function (e) { if (!wt.contains(e.target)) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wt.classList.contains('open')) { set(false); btn.focus(); } });
  var email = (window.SITE && window.SITE.email) || '';
  wt.querySelectorAll('[data-email-text]').forEach(function (el) { el.textContent = email; });
  var copy = wt.querySelector('[data-copy-email]');
  if (copy) copy.addEventListener('click', function () {
    var hint = copy.querySelector('i');
    function done(ok) { copy.classList.toggle('copied', ok); hint.textContent = ok ? 'Copied ✓' : 'Select to copy'; setTimeout(function () { copy.classList.remove('copied'); hint.textContent = 'Copy'; }, 2200); }
    try { navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
  });
})();
