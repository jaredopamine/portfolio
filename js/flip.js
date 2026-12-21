(function () {
  var el = document.querySelector('.role-flip'); if (!el) return;
  var face = el.querySelector('span'), alt = el.getAttribute('data-alt'), busy = false, hover = false;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.classList.add('role-type');
  var caret = document.createElement('i'); caret.className = 'rt-caret'; caret.setAttribute('aria-hidden', 'true'); el.appendChild(caret);
  function render(title) {
    const link = document.createElement('a');
    const start = title.lastIndexOf(' ') + 1;
    link.textContent = title.slice(start);
    link.href = link.textContent === '#include' ? 'https://www.instagram.com/includedavis/?hl=en' : 'https://hackdavis.io/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    face.replaceChildren(title.slice(0, start),link);
  }
  function retype() {
    if (busy) return;
    var from = face.textContent, to = alt; alt = from;
    if (reduce) { render(to); return; }
    busy = true; el.classList.remove('is-hold'); el.classList.add('is-typing');
    var i = from.length, j = 0;
    (function del() {
      if (i > 0) { face.textContent = from.slice(0, --i); setTimeout(del, 26 + Math.random() * 18); }
      else setTimeout(type, 240);
    })();
    function type() {
      if (j < to.length) { face.textContent = to.slice(0, ++j); setTimeout(type, 52 + Math.random() * 46); }
      else { render(to); el.classList.remove('is-typing'); el.classList.add('is-hold'); setTimeout(function () { el.classList.remove('is-hold'); busy = false; }, 1300); }
    }
  }
  el.onmouseenter = () => hover = true;
  el.onmouseleave = () => hover = false;
  el.onclick = e => { if (!e.target.closest('a')) retype(); };
  /* now and then, while the line is on screen, it retypes on its own */
  if (!('IntersectionObserver' in window)) return;
  var seen = false, timer = 0;
  function later() { clearTimeout(timer); timer = setTimeout(maybe, 5500 + Math.random() * 4000); }
  function maybe() {
    if (seen && !el.matches(":focus-within") && !hover && !busy && !document.hidden && !document.documentElement.classList.contains('gate-on')) retype();
    if (seen) later();
  }
  new IntersectionObserver(function (es) {
    seen = es[0].isIntersecting;
    if (seen) later(); else clearTimeout(timer);
  }, { threshold: 0.6 }).observe(el);
})();
