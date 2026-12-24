(function () {
  var el = document.querySelector('.role-flip'); if (!el) return;
  var face = el.querySelector('span'), alt = el.getAttribute('data-alt'), busy = false, hover = false;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.classList.add('role-type');
  var caret = document.createElement('i'); caret.className = 'rt-caret'; caret.setAttribute('aria-hidden', 'true'); el.appendChild(caret);
  var first = face.querySelector('img.rt-logo'), root = first ? first.getAttribute('src').replace(/logo-[^/]*$/, '') : 'assets/img/';
  var wrap = null, nameNode = null;
  /* load both logos with the page, so the #include one is ready the moment its name is typed */
  var logos = {};
  [['hd', 'logo-hackdavis.webp'], ['inc', 'logo-include.webp']].forEach(function (l) {
    var im = new Image(); im.className = 'rt-logo' + (l[0] === 'inc' ? ' rt-inc' : ''); im.alt = ''; im.src = root + l[1];
    if (im.decode) im.decode().catch(function () {});
    logos[l[0]] = im;
  });
  /* draws the first n keystrokes of a title. The org's logo is typed as its own keystroke, right before
     its name (so a title is one step longer than its text), and is deleted the same way after the name. */
  function steps(title) { return title.length + 1; }
  function paint(title, n, done) {
    var start = title.lastIndexOf(' ') + 1, org = title.slice(start), inc = org === '#include';
    if (n <= start) { wrap = null; face.textContent = title.slice(0, n); return; }
    n--; // the logo took one keystroke
    if (!wrap || wrap.dataset.org !== org) {
      wrap = document.createElement('a'); wrap.dataset.org = org;
      var logo = logos[inc ? 'inc' : 'hd']; // already loaded, so it shows on the same frame as the first letter
      nameNode = document.createTextNode('');
      wrap.append(logo, nameNode);
      face.replaceChildren(title.slice(0, start), wrap);
    }
    nameNode.data = org.slice(0, n - start);
    if (done) {
      wrap.href = inc ? 'https://www.instagram.com/includedavis/?hl=en' : 'https://hackdavis.io/';
      wrap.target = '_blank';
      wrap.rel = 'noopener noreferrer';
    } else ['href', 'target', 'rel'].forEach(function (a) { wrap.removeAttribute(a); });
  }
  /* the line starts with HackDavis already in the page: adopt it, so its logo isn't redrawn */
  (function () {
    var a = face.querySelector('a'); if (!a || !first) return;
    wrap = a; wrap.dataset.org = a.textContent; nameNode = a.lastChild;
  })();
  function render(title) { paint(title, steps(title), true); }
  function retype() {
    if (busy) return;
    var from = face.textContent, to = alt; alt = from;
    if (reduce) { render(to); return; }
    busy = true; el.classList.remove('is-hold'); el.classList.add('is-typing');
    var i = steps(from), j = 0, total = steps(to);
    (function del() {
      if (i > 0) { paint(from, --i); setTimeout(del, 26 + Math.random() * 18); }
      else setTimeout(type, 240);
    })();
    function type() {
      if (j < total) { paint(to, ++j); setTimeout(type, (j === to.lastIndexOf(' ') + 2 ? 210 : 52) + Math.random() * 46); } // the logo keystroke waits for its fill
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
