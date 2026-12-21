/* Dance panel (preview only): my dance archive, laid out like a video channel.
   Each tab is a playlist (a team, or a stage like KCON LA). Playback starts only when requested;
   any video in the list can be moved into the big player. Then the playlist's photos. */
(function () {
  var root = document.querySelector('[data-dz]'), dataEl = document.getElementById('dz-data');
  if (!root || !dataEl) return;
  var teams = JSON.parse(dataEl.textContent), ti = 0, BIO = root.getAttribute('data-bio') || '';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  var each = function (sel, fn, scope) { Array.prototype.forEach.call((scope || root).querySelectorAll(sel), fn); };
  var ME = '<img src="assets/img/dance-avatar.webp" alt="">';
  var all = [].concat.apply([], teams.map(function (t) { return t.media; }));
  var NV = all.filter(function (m) { return m.k === 'yt'; }).length;
  var ICON = {
    ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/></svg>',
    pin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.4 1.6l4 4-1.3.6-2.6 2.6.3 3.1-1.2 1.2-3-3-3.5 3.5-.7-.7 3.5-3.5-3-3 1.2-1.2 3.1.3 2.6-2.6z" fill="currentColor"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  function ytThumb(id, q) { return 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/' + (q || 'maxresdefault') + '.jpg'; }
  function fallbacks(scope) {
    each('img[data-yt-thumb]', function (im) {
      if (im.dataset.fb) return; im.dataset.fb = 1;
      im.addEventListener('error', function () {
        var id = im.getAttribute('data-yt-thumb');
        if (!im.dataset.f) { im.dataset.f = 1; im.src = ytThumb(id, 'mqdefault'); } else if (im.dataset.f === '1') { im.dataset.f = 2; im.src = 'assets/img/dance-cover.webp'; }
      });
    }, scope);
  }
  function imgTag(m) { return '<img src="' + esc(m.k === 'yt' ? (m.poster || ytThumb(m.id)) : m.src) + '"' + (m.k === 'yt' ? ' data-yt-thumb="' + esc(m.id) + '"' : '') + ' alt="' + esc(m.k === 'yt' ? '' : m.alt) + '" draggable="false" loading="lazy">'; }
  function tag(name) { return '#' + name.replace(/[^A-Za-z0-9]/g, ''); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  /* rows of equal height that fill the width exactly, so every photo keeps its shape */
  function justify(el, list, opts) {
    var W = el.clientWidth; if (!W) return;
    var H = W < 620 ? opts.hs : opts.h, GAP = opts.gap, rows = [], row = [], sum = 0;
    list.forEach(function (m) {
      row.push(m); sum += m.ar;
      if (sum * H + GAP * (row.length - 1) >= W) { rows.push({ items: row, h: (W - GAP * (row.length - 1)) / sum }); row = []; sum = 0; }
    });
    if (row.length) {
      var fit = (W - GAP * (row.length - 1)) / sum, prev = rows[rows.length - 1];
      if (fit <= H * 1.25) rows.push({ items: row, h: fit });
      else if (prev) {
        var all2 = prev.items.concat(row), s2 = all2.reduce(function (a, m) { return a + m.ar; }, 0), h2 = (W - GAP * (all2.length - 1)) / s2;
        if (h2 >= H * 0.62) rows[rows.length - 1] = { items: all2, h: h2 }; else rows.push({ items: row, h: H });
      } else rows.push({ items: row, h: Math.min(fit, H * 1.25) });
    }
    el.innerHTML = rows.map(function (r, ri) {
      return '<div class="jr" style="gap:' + GAP + 'px;margin-top:' + (ri ? GAP : 0) + 'px">' + r.items.map(function (m, k) {
        return '<figure class="jt" style="width:' + (r.h * m.ar).toFixed(1) + 'px;height:' + r.h.toFixed(1) + 'px;--d:' + ((ri * 3 + k) * 55) + 'ms">' + imgTag(m) + '<figcaption>' + esc(m.cap) + '</figcaption></figure>';
      }).join('') + '</div>';
    }).join('');
  }

  /* ---------- the page ---------- */
  var words = ['Dance Archive'].concat(teams.map(function (t) { return t.name; }));
  var run = words.map(function (w, i) { return '<span' + (i % 2 ? ' class="o"' : '') + '>' + esc(w) + '</span><i aria-hidden="true">✦</i>'; }).join('');
  var tabs = teams.map(function (t, i) { return '<button type="button" class="ch-tab" role="tab" data-t="' + i + '" aria-selected="' + (i === ti) + '">' + esc(t.name) + '</button>'; }).join('');
  root.innerHTML = '<div class="ch">' +
    '<div class="ch-banner dance-stage" role="img" aria-label="Jared’s figurine dancing in three poses with blue headphones, music notes and stars"></div>' +
    '<div class="ch-head"><div class="ch-av">' + ME + '</div><div class="ch-hm"><h4>Dance Archive</h4>' +
    '<p class="ch-stats"><b>Jared Martinez</b> · ' + plural(teams.length, 'playlist') + ' · ' + plural(NV, 'video') + ' · ' + plural(all.length - NV, 'photo') + '</p><p class="ch-bio">' + esc(BIO) + '</p></div></div>' +
    '<div class="ch-tabs" role="tablist" aria-label="Playlists">' + tabs + '</div><div class="ch-body" role="tabpanel"></div></div>';
  var body = root.querySelector('.ch-body');

  /* ---------- the big player ---------- */
  var cur = null, muted = true, onScreen = false, autoPaused = false;
  function cmd(fn) {
    var fr = body.querySelector('.ch-player iframe');
    if (fr && fr.contentWindow) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*');
  }
  function mount(withSound) {
    var box = body.querySelector('.ch-player'); if (!box || !cur) return;
    var old = box.querySelector('iframe'); if (old) old.remove();
    muted = !withSound; autoPaused = false;
    var fr = document.createElement('iframe');
    fr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(cur.id) + '?autoplay=1&mute=' + (muted ? 1 : 0) + '&rel=0&modestbranding=1&playsinline=1&enablejsapi=1' + (cur.start ? '&start=' + cur.start : '');
    fr.title = cur.cap; fr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; fr.allowFullscreen = true; fr.referrerPolicy = 'strict-origin-when-cross-origin';
    fr.addEventListener('load', function () { box.classList.add('is-live'); });
    box.appendChild(fr); box.classList.add('is-on'); box.classList.toggle('is-muted', muted);
  }
  function feature(m, withSound) {
    cur = m;
    var box = body.querySelector('.ch-player');
    box.className = 'ch-player'; box.setAttribute('data-yt', m.id);
    box.innerHTML = imgTag(m) + '<button type="button" class="ch-play" aria-label="Play ' + esc(m.cap) + '"><span></span></button>' +
      '<button type="button" class="ch-unmute">' + ICON.mute + 'Tap to unmute</button>';
    fallbacks(box);
    body.querySelector('.ch-ft').textContent = m.cap;
    each('.ch-v', function (c) { var on = c.getAttribute('data-id') === m.id; c.classList.toggle('is-now', on); c.querySelector('button').setAttribute('aria-current', on ? 'true' : 'false'); }, body);
    if (withSound) mount(true);

  }

  function stopDance() {
    autoPaused = false;
    const frame = body.querySelector('.ch-player iframe');
    if (!frame) return;
    frame.remove();
    feature(cur, false);
  }
  root.closest('.cm-panel').addEventListener('hobbyleave',stopDance);
  window.addEventListener('pagehide',stopDance);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stopDance()});
  var railObserver;
  function setupRail() {
    if (railObserver) railObserver.disconnect();
    const rail = body.querySelector('.ch-vids');
    if (!rail) return;
    rail.setAttribute('aria-label',teams[ti].name + ' videos');
    rail.setAttribute('role','group');
    const nav = document.createElement('div');
    nav.className = 'dance-nav';
    rail.previousElementSibling.after(nav);
    const arrows = [-1,1].map(dir => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label',dir < 0 ? 'Previous videos' : 'More videos');
      btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>';
      btn.onclick = () => rail.scrollBy({left:dir*(rail.children[1].offsetLeft-rail.children[0].offsetLeft),behavior:reduce?'instant':'smooth'});
      nav.append(btn);
      return btn;
    });
    function sync() {
      const end = rail.scrollWidth - rail.clientWidth;
      nav.hidden = end <= 1;
      arrows[0].disabled = rail.scrollLeft <= 1;
      arrows[1].disabled = rail.scrollLeft >= end-1;
    }
    rail.addEventListener('scroll',sync,{passive:true});
    if(window.ResizeObserver) {
      railObserver = new ResizeObserver(sync);
      railObserver.observe(rail);
    }
    sync();
  }
  function show() {
    var t = teams[ti], vids = t.media.filter(function (m) { return m.k === 'yt'; }), photos = t.media.filter(function (m) { return m.k !== 'yt'; });
    each('.ch-tab', function (b) { b.setAttribute('aria-selected', +b.dataset.t === ti ? 'true' : 'false'); });
    var html = '<section class="ch-feat"><div class="ch-player"></div>' +
      '<div class="ch-fi"><p class="ch-hash">' + esc(tag(t.name)) + '</p><p class="ch-ft"></p>' +
      '<div class="ch-team"><img src="' + esc(t.logo) + '" alt=""><div><b>' + esc(t.name) + '</b><small>' + esc(t.role) + '</small></div>' +
      (t.ig ? '<a class="ch-ig" href="' + esc(t.ig) + '" target="_blank" rel="noopener noreferrer">' + ICON.ig + 'Instagram</a>' : '') + '</div>' +
      '<div class="ch-pin"><span class="ch-pav">' + ME + '</span><div><p class="ch-pby">' + ICON.pin + 'Pinned</p><p class="ch-pn">Jared Martinez</p><p class="ch-desc">' + t.desc + '</p></div></div>' +
      '</div></section>';
    if (vids.length > 1) html += '<h5 class="ch-sh">Videos <span>' + vids.length + '</span></h5><div class="ch-vids">' + vids.map(function (m) {
      return '<figure class="ch-v" data-id="' + esc(m.id) + '"><button type="button" class="ch-vt" aria-label="Play ' + esc(m.cap) + ' in the player">' + imgTag(m) +
        '<span class="ch-now" aria-hidden="true"><span class="eq"><i></i><i></i><i></i></span>Selected</span><span class="dz-play" aria-hidden="true"></span></button>' +
        '<figcaption><b>' + esc(m.cap) + '</b><small>' + esc(t.name) + '</small></figcaption></figure>';
    }).join('') + '</div>';
    if (photos.length) html += '<h5 class="ch-sh">Photos <span>' + photos.length + '</span></h5><div class="ch-photos"></div>';
    body.innerHTML = html; fallbacks(body); setupRail();
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    if (io) { io.disconnect(); io.observe(body.querySelector('.ch-player')); }
    if (vids[0]) feature(vids[0], false);
    photosGrid();
  }
  function photosGrid() {
    var g = body.querySelector('.ch-photos'); if (!g) return;
    justify(g, teams[ti].media.filter(function (m) { return m.k !== 'yt'; }), { h: 220, hs: 120, gap: 8 });
  }

  root.addEventListener('click', function (e) {
    var tb = e.target.closest('.ch-tab');
    if (tb) { if (+tb.dataset.t !== ti) { ti = +tb.dataset.t; show(); } return; }
    if (e.target.closest('.ch-play')) { mount(true); return; }
    if (e.target.closest('.ch-unmute')) { cmd('unMute'); cmd('playVideo'); muted = false; body.querySelector('.ch-player').classList.remove('is-muted'); return; }
    var vt = e.target.closest('.ch-vt');
    if (vt) {
      var id = vt.closest('.ch-v').getAttribute('data-id'), m = teams[ti].media.filter(function (x) { return x.id === id; })[0];
      if (!m) return;
      if (cur && cur.id === id && body.querySelector('.ch-player iframe')) { cmd('unMute'); cmd('playVideo'); body.querySelector('.ch-player').classList.remove('is-muted'); }
      else feature(m, true);
      var p = body.querySelector('.ch-player'), r = p.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight) window.scrollTo({ top: r.top + scrollY - 110, behavior: reduce ? 'auto' : 'smooth' });
    }
  });
  /* tabs: arrow keys move between playlists */
  root.querySelector('.ch-tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    ti = (ti + (e.key === 'ArrowRight' ? 1 : teams.length - 1)) % teams.length; show();
    root.querySelector('.ch-tab[data-t="' + ti + '"]').focus(); e.preventDefault();
  });

  /* resume previously started playback; pause when it scrolls away or the panel closes */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (en) {
    onScreen = en[0].isIntersecting;
    var box = body.querySelector('.ch-player'); if (!box || !cur || reduce) return;
    var fr = box.querySelector('iframe');
    if (onScreen) { if (fr && autoPaused) { cmd('playVideo'); autoPaused = false; } }
    else if (fr) { cmd('pauseVideo'); autoPaused = true; }
  }, { threshold: 0.5 }) : null;

  var lastW = 0;
  if ('ResizeObserver' in window) new ResizeObserver(function () {
    var w = body.clientWidth; if (!w || w === lastW) return; lastW = w; photosGrid();
  }).observe(body);
  show();
})();
