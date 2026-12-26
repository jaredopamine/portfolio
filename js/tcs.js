/* Case study layout (preview only): reading mode, section nav, key experiences, ask panel */
(function () {
  'use strict';
  var root = document.getElementById('tcs'); if (!root) return;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 860px)');
  var secs = $$('[data-sec]', root), links = $$('.tcs-toc a', root), active = 0;

  /* section nav */
  function visible(el) { return el.offsetParent !== null || el.getClientRects().length > 0; }
  function spy() {
    var mid = innerHeight * 0.36, a = 0;
    secs.forEach(function (s, i) { if (visible(s) && s.getBoundingClientRect().top < mid) a = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) {
      for (var j = secs.length - 1; j >= 0; j--) if (visible(secs[j])) { a = Math.max(a, j); break; }
    }
    active = a;
    links.forEach(function (l) { l.classList.toggle('is-on', l.getAttribute('href') === '#' + secs[a].id); });
  }

  /* tablets and phones (css/cs-bar.css): mark the Full / TL;DR strip once it's stuck under the top bar */
  var side = root.querySelector('.tcs-side');
  if (side && root.querySelector('.cs-bar')) {
    // and once the page has scrolled at all, a solid band sits behind the floating bar so nothing passes under it
    var stuckRaf = 0, stuck = function () { stuckRaf = 0; side.classList.toggle('is-stuck', side.getBoundingClientRect().top <= (parseFloat(getComputedStyle(side).top) || 0) + 1); document.body.classList.toggle('cs-scrolled', scrollY > 2); };
    addEventListener('scroll', function () { if (!stuckRaf) stuckRaf = requestAnimationFrame(stuck); }, { passive: true });
    addEventListener('resize', stuck); stuck();
  }

  /* Full / TL;DR */
  var btns = $$('.tcs-mode button', root);
  function setMode(m, keep) {
    var anchor = secs[active], off = anchor ? anchor.getBoundingClientRect().top : 0;
    root.classList.toggle('is-tldr', m === 'tldr');
    btns.forEach(function (b) { b.setAttribute('aria-checked', b.dataset.mode === m ? 'true' : 'false'); });
    try { localStorage.setItem('tcs-mode', m); } catch (e) {}
    if (keep && anchor && scrollY > 200) {
      var i = secs.indexOf(anchor);
      while (i > 0 && !visible(secs[i])) i--;
      var t = secs[i].getBoundingClientRect().top + scrollY - (secs[i] === anchor ? off : 110);
      window.scrollTo({ top: Math.max(0, t), behavior: 'instant' });
    }
    sizeShots(); spy();
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode, true); }); });
  try { if (localStorage.getItem('tcs-mode') === 'tldr') setMode('tldr', false); } catch (e) {}

  /* copy link */
  $$('[data-copy-link]', root).forEach(function (b) {
    b.addEventListener('click', function () {
      var label = b.querySelector('span'), url = location.href.split('#')[0];
      var done = function () { label.textContent = 'Copied'; setTimeout(function () { label.textContent = 'Copy Link'; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
    });
  });

  /* tall screenshots pan down on hover: how far each one can travel */
  var shots = $$('.tcs-shot:not(.is-paper)', root);
  function sizeShots() { shots.forEach(function (s) { s.style.setProperty('--sh', s.clientHeight + 'px'); }); }

  /* key experiences: click a row to swap the preview (no scroll-through) */
  var kx = root.querySelector('[data-kx]'), items = [], rows = [], cur = 0, kxIn = false;
  function kxVideos() {
    items.forEach(function (it, j) {
      var v = it.querySelector('video'); if (!v) return;
      var on = !reduce && (mobile.matches ? v._seen : (kxIn && j === cur));
      if (on) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
    });
  }
  function kxSet(i, focus) {
    cur = i;
    rows.forEach(function (r, j) { r.classList.toggle('is-on', j === i); var b = r.querySelector('button'); b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; if (focus && j === i) b.focus(); });
    items.forEach(function (it, j) { it.classList.toggle('is-on', j === i); });
    kxVideos();
  }
  if (kx) {
    items = $$('.tcs-kx-item', kx); rows = $$('.tcs-kx-list li', kx);
    rows.forEach(function (r, i) {
      var it = items[i]; if (!it) return;
      it.setAttribute('data-title', r.querySelector('b').firstChild.textContent.trim());
      it.setAttribute('data-desc', r.querySelector('span').textContent);
      var b = r.querySelector('button');
      b.addEventListener('click', function () { kxSet(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); kxSet((i + 1) % rows.length, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); kxSet((i - 1 + rows.length) % rows.length, true); }
      });
    });
    new IntersectionObserver(function (es) { kxIn = es[0].isIntersecting; kxVideos(); }, { threshold: 0.2 }).observe(kx);
    var vio = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target._seen = e.isIntersecting; }); kxVideos(); }, { threshold: 0.3 });
    $$('video', kx).forEach(function (v) { vio.observe(v); });
    kxSet(0);
  }

  /* AI Summarize panel: answers written from the case study, shown like a chat assistant */
  var C = window.TCS_ASK || {}, SUM_Q = C.sumQ, A = C.A || {}, START = C.start || [], ROUTES = C.routes || [];
  var ask = document.getElementById('tcs-ask'), log = ask && ask.querySelector('.tcs-ask-log'), welcome = ask && ask.querySelector('.tcs-ask-welcome');
  var form = ask && ask.querySelector('form'), input = ask && ask.querySelector('input'), busy = false, lastFocus = null, started = false, token = 0;
  var push = window.matchMedia('(min-width: 1100px)');
  var ICON_DOC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12.5h5M9.5 15.5h5"/></svg>';
  var ICON_GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="m9 15 6-6m0 4.5V9h-4.5"/></svg>';
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function chipList(keys, sm) {
    var box = el('div', 'tcs-ask-chips' + (sm ? ' is-sm' : ''));
    keys.forEach(function (k) { var b = el('button'); b.type = 'button'; b.textContent = A[k].q; b.addEventListener('click', function () { send(A[k].q, k); }); box.appendChild(b); });
    return box;
  }
  function atBottom() { return log.scrollHeight - log.scrollTop - log.clientHeight < 60; }
  function scrollLog(force) { if (force || atBottom()) log.scrollTop = log.scrollHeight; }
  function typeOut(node, my, done) {
    var nodes = [], w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
    while (w.nextNode()) nodes.push(w.currentNode);
    var parts = nodes.map(function (n) { var t = n.nodeValue; n.nodeValue = ''; return t.split(/(\s+)/); });
    var blocks = Array.prototype.slice.call(node.children); blocks.forEach(function (b) { b.style.display = 'none'; });
    var ni = 0, pi = 0;
    function show(n) { var b = n.parentNode; while (b && b.parentNode !== node) b = b.parentNode; if (b && b.style.display) b.style.display = ''; }
    (function step() {
      if (my !== token) return;
      for (var k = 0; k < 2 && ni < nodes.length; k++) {
        if (pi >= parts[ni].length) { ni++; pi = 0; k--; continue; }
        show(nodes[ni]); nodes[ni].nodeValue += parts[ni][pi++];
      }
      scrollLog();
      if (ni < nodes.length) setTimeout(step, 24); else done();
    })();
  }
  function wire(node) {
    var r = node.querySelector('[data-ask-resume]'), src = document.querySelector('.wt-item[data-site="resume"]');
    if (r && src) r.href = src.href;
    var wt = node.querySelector('[data-ask-wt]');
    if (wt) wt.addEventListener('click', function () { close(); var b = document.querySelector('.wt-btn'); if (b && b.offsetParent) setTimeout(function () { scrollTo({ top: 0, behavior: 'smooth' }); b.click(); }, 300); else { var f = document.getElementById('footer'); if (f) setTimeout(function () { f.scrollIntoView({ behavior: 'smooth' }); }, 300); } });  // no nav on case studies: go to the footer's contact links
  }
  function card() {
    var cd = C.card || {}, c = el('a', 'tcs-ask-card', '<img alt=""><span><b></b><i></i></span>' + ICON_GO);
    var img = c.querySelector('img'), logo = document.querySelector('.case-hero .pc-brand img');
    c.querySelector('b').textContent = cd.title || ''; c.querySelector('i').textContent = cd.sub || '';
    if (logo && cd.img) img.src = logo.src.replace(/[^\/]*$/, cd.img); c.href = '#top';
    c.addEventListener('click', function (e) { e.preventDefault(); if (!push.matches) close(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    return c;
  }
  function send(text, key) {
    if (busy || !text.trim()) return;
    busy = true; started = true; var my = ++token; document.dispatchEvent(new CustomEvent('jm:ask'));
    if (!key) { for (var i = 0; i < ROUTES.length; i++) if (ROUTES[i][1].test(text)) { key = ROUTES[i][0]; break; } }
    welcome.hidden = true;
    $$('.tcs-ask-chips.is-sm', log).forEach(function (c) { c.remove(); });
    log.appendChild(el('p', 'tcs-msg is-q')).textContent = text;
    var status = el('div', 'tcs-status', '<span class="tcs-grid" aria-hidden="true">' + new Array(10).join('<i></i>') + '</span><span class="tcs-status-t">Thinking…</span>');
    log.appendChild(status); scrollLog(true);
    var T = reduce ? [0, 0, 0] : [900, 900, 350];
    setTimeout(function () {
      if (my !== token) return;
      status.querySelector('.tcs-status-t').textContent = key ? 'Getting the details right…' : 'Checking the case study…';
      setTimeout(function () {
        if (my !== token) return;
        status.className = 'tcs-step'; status.innerHTML = ICON_DOC + (C.step || 'Read the case study');
        setTimeout(function () {
          if (my !== token) return;
          var a = el('div', 'tcs-msg is-a', key ? A[key].a : '<p>I can only answer questions about this project. Try one of these:</p>');
          log.appendChild(a); wire(a);
          var finish = function () {
            if (my !== token) return;
            if (key && !A[key].nocard) log.appendChild(card());
            log.appendChild(chipList(key ? A[key].next : START.slice(0, 4), true));
            scrollLog(); busy = false;
          };
          if (reduce) finish(); else typeOut(a, my, finish);
        }, T[2]);
      }, T[1]);
    }, T[0]);
  }
  function setPush(on) { document.documentElement.classList.toggle('tcs-push', on && push.matches); }
  function open(autoSummary) {
    if (!ask) return;
    lastFocus = document.activeElement;
    ask.hidden = false; void ask.offsetWidth; ask.classList.add('is-open'); setPush(true);
    $$('[data-ask-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    if (autoSummary && !started) send(SUM_Q, 'summary');
    else setTimeout(function () { if (!mobile.matches) input.focus({ preventScroll: true }); }, 250);
  }
  function close() {
    if (!ask || !ask.classList.contains('is-open')) return;
    ask.classList.remove('is-open'); setPush(false);
    $$('[data-ask-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }
  function reset() { token++; $$('.tcs-msg,.tcs-status,.tcs-step,.tcs-ask-card,.tcs-ask-chips.is-sm', log).forEach(function (m) { m.remove(); }); busy = false; started = false; welcome.hidden = false; input.value = ''; input.focus({ preventScroll: true }); }
  if (ask) {
    welcome.appendChild(chipList(START));
    $$('[data-ask-open]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); b.addEventListener('click', function (e) { e.stopPropagation(); ask.classList.contains('is-open') ? close() : open(true); }); });
    ask.querySelector('[data-ask-close]').addEventListener('click', close);
    ask.querySelector('[data-ask-reset]').addEventListener('click', reset);
    form.addEventListener('submit', function (e) { e.preventDefault(); var t = input.value; input.value = ''; send(t); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    document.addEventListener('click', function (e) { if (push.matches || !e.target.isConnected) return; if (ask.classList.contains('is-open') && !ask.contains(e.target) && !e.target.closest('[data-ask-open]')) close(); });
    push.addEventListener && push.addEventListener('change', function () { setPush(ask.classList.contains('is-open')); });
  }

  var queued = false;
  function onScroll() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; spy(); }); }
  function onResize() { sizeShots(); onScroll(); kxVideos(); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onResize);
  addEventListener('load', onResize);
  $$('img', root).forEach(function (im) { if (!im.complete) im.addEventListener('load', sizeShots, { once: true }); });
  onResize();
})();
