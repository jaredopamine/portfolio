/* Footer (preview only): cursor light on the card dots and the big name, copy email, back to top */
(function () {
  var ft = document.querySelector('.ft'); if (!ft) return;
  var lit = Array.prototype.slice.call(ft.querySelectorAll('[data-ft-glow]'));
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches, queued = null;
  if (fine) {
    ft.addEventListener('pointermove', function (e) {
      var wait = !!queued; queued = e; if (wait) return;
      requestAnimationFrame(function () {
        var ev = queued; queued = null;
        lit.forEach(function (el) {
          var r = el.getBoundingClientRect(), mx = (ev.clientX - r.left) / r.width * 100, my = (ev.clientY - r.top) / r.height * 100;
          el.style.setProperty('--mx', mx.toFixed(1) + '%'); el.style.setProperty('--my', my.toFixed(1) + '%');
          var near = ev.clientY > r.top - 140 && ev.clientY < r.bottom + 140;
          el.classList.toggle('is-lit', near);
        });
      });
    }, { passive: true });
    ft.addEventListener('pointerleave', function () { lit.forEach(function (el) { el.classList.remove('is-lit'); }); });
  }
  var y = ft.querySelector('[data-ft-year]'); if (y) y.textContent = new Date().getFullYear();
  var mail = (window.SITE && window.SITE.email || '').trim();
  var mt = ft.querySelector('[data-ft-mail]'); if (mt && mail) mt.textContent = mail;
  var copy = ft.querySelector('[data-ft-copy]');
  if (copy) {
    if (!mail) copy.hidden = true;
    var tip = copy.querySelector('.ft-tip'), tt;
    copy.addEventListener('click', function () {
      var done = function () { copy.classList.add('is-done'); tip.textContent = 'Copied!'; clearTimeout(tt); tt = setTimeout(function () { copy.classList.remove('is-done'); tip.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(mail).then(done, function () { tip.textContent = mail; }); else tip.textContent = mail;
    });
  }
  var top = ft.querySelector('[data-ft-top]');
  if (top) top.addEventListener('click', function () { var rm = matchMedia('(prefers-reduced-motion: reduce)').matches; scrollTo({ top: 0, behavior: rm ? 'auto' : 'smooth' }); });
})();

/* Footer headline: the blank word rolls letter by letter to the next step of the process */
(function () {
  var sw = document.querySelector('[data-ft-swap]'); if (!sw) return;
  var words = sw.getAttribute('data-ft-swap').split(','), i = 0;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (rm || !sw.animate) return;
  var EASE = 'cubic-bezier(.7,0,.2,1)', DUR = 560, STEP = 34, GAP = 2800;
  function build(word) {
    var w = document.createElement('span'); w.className = 'ft-w';
    word.split('').forEach(function (ch) { var l = document.createElement('span'); l.className = 'ft-l'; l.textContent = ch === " " ? "\u00a0" : ch; w.appendChild(l); });
    return w;
  }
  function paint(w, word) {
    return w.offsetWidth;
  }
  function setup() {
    sw.innerHTML = ''; ghost = document.createElement('span'); ghost.className = 'ft-ghost'; ghost.textContent = words[0]; sw.appendChild(ghost);
    var w = build(words[0]); sw.appendChild(w); sw.classList.add('is-ready');
    sw.style.width = paint(w, words[0]) + 'px';
  }
  var busy = false, ghost;
  function next() {
    if (busy) return; busy = true;
    var old = sw.querySelector('.ft-w'), fromW = old.offsetWidth;
    i = (i + 1) % words.length; var word = words[i], nw = build(word); sw.appendChild(nw);
    var toW = paint(nw, word); ghost.textContent = word;
    sw.animate([{ width: fromW + 'px' }, { width: toW + 'px' }], { duration: DUR + STEP * Math.max(old.children.length, nw.children.length), easing: EASE });
    sw.style.width = toW + 'px';
    Array.prototype.forEach.call(old.children, function (l, k) {
      l.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-140%)', opacity: .2 }], { duration: DUR, delay: k * STEP, easing: EASE, fill: "forwards" });
    });
    var last;
    Array.prototype.forEach.call(nw.children, function (l, k) {
      last = l.animate([{ transform: 'translateY(140%)' }, { transform: 'translateY(0)' }], { duration: DUR, delay: 60 + k * STEP, easing: EASE, fill: 'backwards' });
    });
    var end = function () { if (old.parentNode) old.remove(); busy = false; };
    if (last) last.onfinish = end; else end();
  }
  var timer = null, seen = false;
  function loop() { clearTimeout(timer); timer = setTimeout(function () { if (seen && !document.hidden) next(); loop(); }, GAP); }
  function start() {
    setup();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { threshold: .5 }).observe(sw);
    else seen = true;
    sw.parentNode.addEventListener('mouseenter', function () { next(); loop(); });
    loop();
    var rw; addEventListener('resize', function () { clearTimeout(rw); rw = setTimeout(function () { if (busy) return; var w = sw.querySelector('.ft-w'); sw.style.width = paint(w, words[i]) + 'px'; }, 150); });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
