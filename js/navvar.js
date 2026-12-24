/* Left-side nav variations (preview only): a small switcher to compare layouts on every page.
   The choice is remembered in this browser. On screens under 961px every option falls back to the top bar. */
(function () {
  var R = document.documentElement, nav = document.querySelector('.navbar'); if (!nav) return;
  var OPTS = [['top', 'Top Bar'], ['rail', 'Icon Rail'], ['side', 'Sidebar'], ['pill', 'Floating Pill'], ['edit', 'Editorial']];
  var IC = {
    home: '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
    stickers: '<path d="M14.5 20H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7.5z"/><path d="M14.5 20v-3.5a2 2 0 0 1 2-2H20"/>',
    about: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.8 20c.9-3.6 3.7-5.6 7.2-5.6s6.3 2 7.2 5.6"/>',
    curios: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16"/><circle cx="12" cy="12" r="2.2"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  var n = 0;
  Array.prototype.forEach.call(nav.querySelectorAll('.nav-links .nav-link:not(.nav-contact-m)'), function (a) {
    var key = (a.getAttribute('href') || '').replace(/^.*\//, '').replace('.html', '');
    if (key === 'index' || key === '') key = 'home';
    // wrap the label text so each layout can place it
    Array.prototype.slice.call(a.childNodes).forEach(function (c) {
      if (c.nodeType === 3 && c.textContent.trim()) { var s = document.createElement('span'); s.className = 'nv-lb'; s.textContent = c.textContent.trim(); a.replaceChild(s, c); }
    });
    if (IC[key]) a.insertAdjacentHTML('afterbegin', '<i class="nv-ic">' + svg(key) + '</i>');
    a.insertAdjacentHTML('afterbegin', '<b class="nv-n">' + ('0' + (++n)).slice(-2) + '</b>');
    var here = location.pathname.replace(/\/$/, '/index.html').split('/').pop() || 'index.html';
    if (here.indexOf('.') < 0) here += '.html';
    if ((a.getAttribute('href') || '').split('/').pop() === here && !a.hasAttribute('aria-current')) a.classList.add('nv-here');
  });
  var wtb = nav.querySelector('.wt-btn'); if (wtb) wtb.insertAdjacentHTML('afterbegin', '<i class="nv-ic nv-wt">' + svg('mail') + '</i>');
  var links = nav.querySelector('.nav-links');
  if (links) links.insertAdjacentHTML('afterend', '<div class="nv-now" aria-label="Currently"><span class="nv-now-k">Currently</span><p><b>UI/UX Director</b><span>HackDavis</span></p><p><b>Design Lead</b><span>#include</span></p></div>');

  var box = document.createElement('div'); box.className = 'nv-switch'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Nav layout (preview only)');
  box.innerHTML = '<span class="nv-switch-k">Nav Layout <em>Preview Only</em></span>' + OPTS.map(function (o) { return '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
  document.body.appendChild(box);
  function set(v, save) {
    if (v === 'top') R.removeAttribute('data-nav'); else R.setAttribute('data-nav', v);
    Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.v === v); });
    if (save) try { localStorage.setItem('jm-navvar', v); } catch (e) {}
    window.dispatchEvent(new Event('resize'));
  }
  box.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) set(b.dataset.v, true); });
  set(R.getAttribute('data-nav') || 'top', false);
})();
