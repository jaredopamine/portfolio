/* Binder: renders pages of 3x3 sleeves from a card list, shows two pages at a time (one on phones),
   and turns a page over in 3D around the spine. Arrows, the buttons, or a swipe turn pages. */
(function () {
  var root = document.querySelector('[data-binder]'); if (!root) return;
  var cards = []; try { cards = JSON.parse(root.getAttribute('data-cards') || '[]'); } catch (e) {}
  var PAGES = parseInt(root.getAttribute('data-pages'), 10) || 6, PER = 9;
  var book = root.querySelector('.bnd-book'), L = root.querySelector('.bnd-left'), R = root.querySelector('.bnd-right');
  var prev = root.querySelector('.bnd-prev'), next = root.querySelector('.bnd-next'), count = root.querySelector('.bnd-count');
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var single = window.matchMedia('(max-width:700px)');
  var at = 0, busy = false;   // at = index of the left page (spread) or the shown page (single)

  function pageHTML(i) {
    if (i < 0 || i >= PAGES) return '';
    var h = '';
    for (var k = 0; k < PER; k++) {
      var c = cards[i * PER + k];
      if (c) {
        var im = document.createElement('img'); im.src = c.src; im.alt = c.alt || ''; im.loading = 'lazy'; im.draggable = false;
        h += '<div class="bnd-sl card">' + im.outerHTML + '</div>';
      } else h += '<div class="bnd-sl empty" data-slot="' + String(i * PER + k + 1).padStart(2,'0') + '" aria-label="Empty sleeve"></div>';
    }
    return h + '<span class="bnd-num">' + (i + 1) + '</span>';
  }
  function step() { return single.matches ? 1 : 2; }
  function paint() {
    if (single.matches) { R.innerHTML = pageHTML(at); L.innerHTML = ''; }
    else { if (at % 2) at -= 1; L.innerHTML = pageHTML(at); R.innerHTML = pageHTML(at + 1); }
    prev.disabled = at <= 0; next.disabled = at + step() >= PAGES;
    L.classList.toggle('turn-back',!prev.disabled)
    R.classList.toggle('turn-next',!next.disabled)
    count.textContent = single.matches ? 'Page ' + (at + 1) + ' of ' + PAGES : 'Pages ' + (at + 1) + '–' + (at + 2) + ' of ' + PAGES;
  }
  function leafAt(side) {
    var b = book.getBoundingClientRect(), r = (side === 'right' ? R : L).getBoundingClientRect();
    var lf = document.createElement('div'); lf.className = 'bnd-leaf';
    lf.style.left = (r.left - b.left) + 'px'; lf.style.width = r.width + 'px';
    var spineX = single.matches ? 0 : (side === 'right' ? -(r.left - (b.left + b.width / 2)) : (b.left + b.width / 2) - r.left);
    lf.style.transformOrigin = (side === 'right' ? spineX : spineX) + 'px 50%';
    return lf;
  }
  function face(html, cls, radius) {
    return '<div class="bnd-face ' + cls + '"><div class="bnd-page ' + radius + '">' + html + '</div><div class="bnd-shade"></div></div>';
  }
  function turn(dir) {
    if (busy) return;
    var to = at + dir * step(); if (to < 0 || to >= PAGES) return;
    if (still) { at = to; paint(); return; }
    busy = true;
    var lf;
    if (single.matches) {
      // one page: the shown page lifts off to the left (forward) or the previous page swings back in
      lf = leafAt('right'); lf.style.transformOrigin = '0 50%';
      if (dir > 0) { lf.innerHTML = face(pageHTML(at), 'front', 'bnd-right'); R.innerHTML = pageHTML(to); }
      else { lf.innerHTML = face(pageHTML(to), 'front', 'bnd-right'); }
      book.appendChild(lf);
      var kf = dir > 0 ? [{ transform: 'rotateY(0deg)', opacity: 1 }, { transform: 'rotateY(-160deg)', opacity: 0 }]
                       : [{ transform: 'rotateY(-160deg)', opacity: 0 }, { transform: 'rotateY(0deg)', opacity: 1 }];
      lf.animate(kf, { duration: 700, fill:'forwards',easing:'cubic-bezier(.45,.05,.25,1)' }).onfinish = function () { lf.remove(); at = to; paint(); busy = false; };
      return;
    }
    if (dir > 0) {
      // forward: the right page turns over to the left; its back is the next spread's left page
      lf = leafAt('right');
      lf.innerHTML = face(pageHTML(at + 1), 'front', 'bnd-right') + face(pageHTML(at + 2), 'back', 'bnd-left');
      R.innerHTML = pageHTML(at + 3);
    } else {
      // back: the left page turns over to the right; its back is the previous spread's right page
      lf = leafAt('left');
      lf.innerHTML = face(pageHTML(at), 'front', 'bnd-left') + face(pageHTML(at - 1), 'back', 'bnd-right');
      L.innerHTML = pageHTML(at - 2);
    }
    book.appendChild(lf);
    var deg = dir > 0 ? -180 : 180;
    lf.querySelectorAll('.bnd-shade').forEach(function (s, i) {
      s.style.background = i ? 'linear-gradient(90deg,rgba(0,0,0,.18),transparent 60%)' : 'linear-gradient(270deg,rgba(0,0,0,.18),transparent 60%)';
      s.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 900 });
    });
    // Switch layers exactly at the edge-on frame, in eased rotation space.
    lf.animate([{transform:'rotateY(0deg)',zIndex:4},
      {offset:.4999,zIndex:4},{offset:.5,zIndex:2},
      {transform:'rotateY('+deg+'deg)',zIndex:2}], { duration: 900, fill:'forwards',easing:'cubic-bezier(.45,.05,.25,1)' })
      .onfinish = function () { lf.remove(); at = to; paint(); busy = false; };
  }
  prev.addEventListener('click', function () { turn(-1); });
  next.addEventListener('click', function () { turn(1); });
  root.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); turn(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); turn(-1); } });
  var sx = null,swiped=false;
  L.onclick=()=>{if(!swiped&&!single.matches)turn(-1)};
  R.onclick=e=>{if(!swiped)turn(single.matches&&e.clientX<R.getBoundingClientRect().left+R.offsetWidth/2?-1:1)};
  R.onpointermove=e=>{if(single.matches){
    const left=e.clientX<R.getBoundingClientRect().left+R.offsetWidth/2;
    R.classList.toggle('turn-back',left&&!prev.disabled);
    R.classList.toggle('turn-next',!left&&!next.disabled)
  }};
  book.addEventListener('pointerdown', function (e) { swiped=false; sx = e.clientX; });
  book.addEventListener('pointerup', function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; swiped=Math.abs(dx)>40;if (swiped) turn(dx < 0 ? 1 : -1); });
  (single.addEventListener ? single.addEventListener('change', paint) : single.addListener(paint));
  paint();
})();
