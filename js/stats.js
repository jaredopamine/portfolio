/* Views and likes for each case study, kept in the artifact's shared store: one record per person
   who viewed and one per person who liked, so the counts are people, not page loads. Reading time
   is written into the page at build time. If the store isn't available here, the live counts hide. */
(function () {
  var els = Array.prototype.slice.call(document.querySelectorAll('.stat-row[data-case]'));
  if (!els.length) return;
  function show(on) { els.forEach(function (r) { r.querySelectorAll('.live').forEach(function (p) { p.dataset.state = on ? 'on' : 'off'; }); }); }
  show(false);
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // write a count; if it changed, roll only the digits that differ (odometer)
  function slot(a, c, down) {
    var o = document.createElement('span'); o.className = 'roll' + (down ? ' down' : '');
    var i = document.createElement('span'), x = document.createElement('span'), y = document.createElement('span');
    x.textContent = a; y.textContent = c; i.appendChild(x); i.appendChild(y); o.appendChild(i); return o;
  }
  function roll(b, n) {
    var next = Number(n).toLocaleString('en-US'), prev = b.dataset.v;
    b.dataset.v = next;
    if (!prev || prev === '\u2013' || still) { b.textContent = next; return; }
    if (prev === next) return;
    var down = n < (parseInt(prev.replace(/,/g, ''), 10) || 0);
    b.textContent = '';
    if (prev.length === next.length) {
      for (var k = 0; k < next.length; k++) {
        if (prev[k] === next[k]) b.appendChild(document.createTextNode(next[k]));
        else b.appendChild(slot(prev[k], next[k], down));
      }
    } else b.appendChild(slot(prev, next, down));
    setTimeout(function () { if (b.dataset.v === next) b.textContent = next; }, 650);
  }
  if (!window.claude || typeof window.claude.use !== 'function') return;
  (async function () {
    var db = await window.claude.use('db'), user = await window.claude.use('user');
    if (!db || !user) return;
    var uid = null; try { uid = await user.id(); } catch (e) {}
    if (!uid) return;
    var cases = {};
    els.forEach(function (r) { (cases[r.dataset.case] = cases[r.dataset.case] || []).push(r); });
    Object.keys(cases).forEach(function (c) {
      var rows = cases[c], liked = false, busy = false, got = false;
      var timer = setTimeout(function () { if (!got) rows.forEach(function (r) { r.querySelectorAll('.live b').forEach(function (b) { if (b.textContent === '') b.textContent = '–'; }); }); }, 10000);
      function paint(sel, n) { rows.forEach(function (r) { var b = r.querySelector(sel + ' b'); if (b) roll(b, n); }); }
      db.collection('views-' + c).onSnapshot(function (s) { got = true; clearTimeout(timer); show(true); paint('.stat-views', s.docs.length); }, function () {});
      db.collection('likes-' + c).onSnapshot(function (s) {
        got = true; clearTimeout(timer); show(true);
        liked = s.docs.some(function (d) { return d.id === uid; });
        paint('.stat-heart', s.docs.length);
        rows.forEach(function (r) {
          var btn = r.querySelector('button.stat-like'); if (btn) btn.setAttribute('aria-pressed', liked ? 'true' : 'false');
          var h = r.querySelector('.stat-heart'); if (h) h.dataset.liked = liked ? 'true' : 'false';
        });
      }, function () {});
      // a case study page counts one view per person, written once
      if (rows.some(function (r) { return r.hasAttribute('data-count-view'); })) {
        var ref = db.doc('views-' + c + '/' + uid);
        ref.get().then(function (s) { if (!s.exists && !(s.metadata && s.metadata.fromCache)) return ref.set({ at: Date.now() }); }).catch(function () {});
      }
      rows.forEach(function (r) {
        var btn = r.querySelector('button.stat-like'); if (!btn) return;
        btn.addEventListener('click', function () {
          if (busy) return; busy = true;
          var ref = db.doc('likes-' + c + '/' + uid), next = !liked;
          btn.setAttribute('aria-pressed', next ? 'true' : 'false');
          if (next) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
          (next ? ref.set({ at: Date.now() }) : ref.delete()).catch(function () { btn.setAttribute('aria-pressed', liked ? 'true' : 'false'); })
            .then(function () { busy = false; });
        });
      });
    });
  })();
})();
