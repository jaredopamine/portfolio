/* Doodle Board: a FigJam-style shared canvas.
   Everyone draws or writes on one board. Each item is signed with its maker's name and time,
   the sidebar lists everything (newest first), and picking an item flies the camera to it.
   Storage: the preview's shared database when the page runs in Claude; on the live site, the site's own
   /api/board (functions/api/board.js on Cloudflare); if neither answers, this browser only.
   Safety: word filter on names and notes, an hourly limit, a size cap, Report (hides an item after
   two reports until Jared reviews it), and Jared can remove or keep anything. */
(function () {
  'use strict';
  var root = document.getElementById('board');
  if (!root) return;
  var intro = document.getElementById('db-intro'), foot = document.getElementById('db-foot');
  var mm = function (q) { return window.matchMedia ? matchMedia(q).matches : false; };
  var reduce = mm('(prefers-reduced-motion: reduce)'), fine = mm('(hover: hover) and (pointer: fine)');
  var SHEET = '(max-width: 860px), (max-height: 500px) and (orientation: landscape) and (pointer: coarse)';   // where the list is a slide-up sheet

  // ---------- constants
  var INKS = [['Graphite', '#34312c'], ['Clay', '#953d22'], ['Pine', '#42665a'], ['Denim', '#405990'], ['Marigold', '#c98a1b']];
  var SIZES = [[2, 'Fine'], [4, 'Medium'], [9, 'Bold']];
  var PEOPLE = ['#c2410c', '#15803d', '#1d4ed8', '#7e22ce', '#be185d', '#0f766e', '#a16207', '#4338ca'];
  var LS = 'jm-board-v1', LS_NAME = 'jm-author', LS_RATE = 'jm-board-rate';
  var LS_UID = 'jm-board-id', LS_TOK = 'jm-board-tok', LS_MOD = 'jm-board-mod', LS_JOINED = 'jm-board-joined';
  var MAX_BYTES = 200000, MAX_ENTRIES = 200, RATE = 40, HIDE_AT = 2, TEXT_W = 300, TEXT_MIN = 48, TEXT_MAX = 640, MAX_NOTE = 140; // text: one size, wraps at TEXT_W
  var MINZ = 0.08, MAXZ = 5;
  var STARTER_AT = Date.UTC(2026, 11, 1);
  var STARTERS = [
    { id: 'box', k: 'd', at: STARTER_AT, bb: { x: -304, y: -79, w: 138, h: 152 }, s: [{ c: 1, w: 4, d: 'M-290 40l-4 -88 64 -21 53 21 -3 86 -62 25z M-294 -48l54 22 63 -22 M-240 -26l-2 89 M-265 -59l54 22 -1 27 13 -4 1 -27 -53 -22 M-271 3q0 -15 12 -9t-3 19v5 M-262 28l0 1' }] },
    { id: 'cat', k: 'd', at: STARTER_AT + 1, bb: { x: -78, y: -64, w: 156, h: 114 }, s: [{ c: 0, w: 4, d: 'M-50 14 Q-66 -38 -33 -23 L-37 -55 Q-13 -49 -4 -32 L22 -34 42 -57 41 -20 Q76 37 1 42 Q-42 46 -50 14 M-23 0v5 M21 -2v5 M-5 11q4 9 10 0 M-38 7l-32 -5 M-37 16l-30 8 M39 7l32 -8 M40 16l31 5' }] },
    { id: 'flower', k: 'd', at: STARTER_AT + 2, bb: { x: 140, y: -100, w: 182, h: 200 }, s: [{ c: 2, w: 4, d: 'M211 -33 C180 -83 241 -98 239 -41 C267 -87 306 -45 255 -21 C318 -33 303 24 250 4 C285 45 225 63 228 14 C207 64 161 35 202 0 C144 9 156 -50 211 -33 M234 -15a10 10 0 1 1 -1 -1 M227 35q-3 35 19 60 M234 72q12 -34 46 -26q-11 25 -46 26' }] }
  ];
  // Word filter (ROT13 so the list doesn't sit in plain text). Long roots match anywhere; short ones as whole words.
  var rot = function (s) { return s.replace(/[a-z]/g, function (c) { return String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97); }); };
  var BAD_ANY = 'shpx fuvg phag avtt ovgpu juber ergneq snttbg cbea chffl jnax qvyqb uvgyre xvyylbhefrys pbpxfhpx zbgures'.split(' ').map(rot);
  var BAD_WORD = 'snt sntf fcvp puvax xvxr qvpx pbpx phz encr encrq encvfg fyhg gvgf ahqr ahqrf xlf xzf frk frkl nff nffubyr cravf anmv'.split(' ').map(rot);
  var RESERVED = /jared|owner|admin|moderator|claude/i;

  // ---------- helpers
  var esc = function (s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var num = function (v, lo, hi) { v = +v; return isFinite(v) ? clamp(v, lo, hi) : 0; };
  var now = function () { return Date.now(); };
  var rid = function () { return Math.random().toString(36).slice(2, 10) + (now() % 1e4).toString(36); };
  var hash = function (s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
  var lsGet = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  function squash(s) {
    return String(s).toLowerCase().replace(/[0@4]/g, function (c) { return c === '0' ? 'o' : 'a'; }).replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't');
  }
  function clean(s) {
    var t = squash(s), flat = t.replace(/[^a-z]/g, '');
    for (var i = 0; i < BAD_ANY.length; i++) if (flat.indexOf(BAD_ANY[i]) > -1) return false;
    var words = t.split(/[^a-z]+/);
    for (var j = 0; j < words.length; j++) if (BAD_WORD.indexOf(words[j]) > -1) return false;
    return true;
  }
  function ago(t) {
    if (!t) return '';
    var s = Math.max(0, (now() - t) / 1000);
    if (s < 45) return 'just now';
    if (s < 3600) return Math.round(s / 60) + 'm ago';
    if (s < 86400) return Math.round(s / 3600) + 'h ago';
    if (s < 86400 * 7) return Math.round(s / 86400) + 'd ago';
    return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }
  function fullTime(t) { try { return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  var inkIndex = function (c) { c = +c; return c >= 0 && c < INKS.length ? c | 0 : 0; };
  var noteIndex = inkIndex; // text (k 'n', the old sticky note) is written in one of the pen inks
  var sizeOk = function (w) { w = +w; return SIZES.some(function (s) { return s[0] === w; }) ? w : 4; };

  // ---------- data: sanitize anything that comes from storage or other visitors
  function parsePts(p) {
    if (typeof p !== 'string' || p.length > 16000 || !/^[-\d. ]+$/.test(p)) return null;
    var a = p.trim().split(/ +/).map(Number);
    if (a.length < 2 || a.length % 2) return null;
    for (var i = 0; i < a.length; i++) if (!isFinite(a[i]) || Math.abs(a[i]) > 1e5) return null;
    return a;
  }
  function cleanEntry(o) {
    if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(o.id)) return null;
    var at = num(o.at, 0, 9e15), u = num(o.u, 0, 9e15) || at;
    if (o.k === 'n') {
      var t = typeof o.t === 'string' ? o.t.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, MAX_NOTE) : '';
      if (!t.trim()) return null;
      var tw = +o.w ? Math.round(num(o.w, TEXT_MIN, TEXT_MAX)) : 0; // a box width set by resizing; none = fits its text
      var ne = { id: o.id, k: 'n', at: at, u: u, x: num(o.x, -1e5, 1e5), y: num(o.y, -1e5, 1e5), t: t, c: noteIndex(o.c) };
      if (tw) ne.w = tw;
      return ne;
    }
    if (o.k === 'd' && Array.isArray(o.s)) {
      var s = [];
      for (var i = 0; i < o.s.length && s.length < 80; i++) {
        var st = o.s[i], p = st && parsePts(st.p);
        if (p) s.push({ p: p, c: inkIndex(st.c), w: sizeOk(st.w) });
      }
      if (!s.length) return null;
      return { id: o.id, k: 'd', at: at, u: u, tx: num(o.tx, -1e5, 1e5), ty: num(o.ty, -1e5, 1e5), s: s };
    }
    return null;
  }
  function cleanName(n) {
    n = typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '';
    return n;
  }
  function cleanDoc(d) {
    var out = { name: cleanName(d && d.name), e: [] };
    if (d && Array.isArray(d.e)) for (var i = 0; i < d.e.length && out.e.length < MAX_ENTRIES; i++) { var e = cleanEntry(d.e[i]); if (e) out.e.push(e); }
    return out;
  }
  var KEY_RE = /^[\w-]{1,80}:[a-z0-9]{3,16}$/;
  var keyList = function (a, max) { return Array.isArray(a) ? a.filter(function (k) { return typeof k === 'string' && KEY_RE.test(k); }).slice(0, max) : []; };
  var fmt = function (v) { return String(Math.round(v * 2) / 2); };
  function serialize(list) {
    return list.map(function (e) {
      if (e.k === 'n') { var o = { id: e.id, k: 'n', at: e.at, u: e.u, x: Math.round(e.x), y: Math.round(e.y), t: e.t, c: e.c }; if (e.w) o.w = Math.round(e.w); return o; }
      return { id: e.id, k: 'd', at: e.at, u: e.u, tx: Math.round(e.tx), ty: Math.round(e.ty), s: e.s.map(function (s) { return { p: s.p.map(fmt).join(' '), c: s.c, w: s.w }; }) };
    });
  }

  // ---------- geometry
  function bbox(e) {
    if (e.bb) return e.bb;
    if (e.k === 'n') return { x: e.x, y: e.y, w: e.w || e._w || TEXT_W, h: e._h || 32 };
    if (e._bb) return e._bb;
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, pad = 0;
    e.s.forEach(function (s) {
      pad = Math.max(pad, s.w / 2 + 2);
      for (var i = 0; i < s.p.length; i += 2) { var x = s.p[i], y = s.p[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    });
    return (e._bb = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 });
  }
  function worldBox(it, fast) { // fast: never measure the page (used while culling)
    var b = bbox(it.e), dx = it.e.k === 'd' ? (it.e.tx || 0) : 0, dy = it.e.k === 'd' ? (it.e.ty || 0) : 0;
    if (it.e.k === 'n' && !fast && it.el && it.el.isConnected) { it.e._h = it.el.offsetHeight || it.e._h; it.e._w = it.el.offsetWidth || it.e._w; b = bbox(it.e); }
    return { x: b.x + dx, y: b.y + dy, w: Math.max(b.w, 1), h: Math.max(b.h, 1) };
  }
  function smooth(p) {
    if (p.length <= 4) { var x = p[0], y = p[1], x2 = p[2] != null ? p[2] : x + 0.01, y2 = p[3] != null ? p[3] : y; return 'M' + x + ' ' + y + 'L' + x2 + ' ' + y2; }
    var d = 'M' + p[0] + ' ' + p[1];
    for (var i = 2; i < p.length - 2; i += 2) {
      var mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2;
      d += 'Q' + p[i] + ' ' + p[i + 1] + ' ' + fmt(mx) + ' ' + fmt(my);
    }
    return d + 'L' + p[p.length - 2] + ' ' + p[p.length - 1];
  }
  function simplify(p, eps) { // Ramer-Douglas-Peucker on a flat [x,y,...] list
    var n = p.length / 2;
    if (n < 3) return p;
    var keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
    var stack = [[0, n - 1]];
    while (stack.length) {
      var r = stack.pop(), a = r[0], b = r[1], ax = p[a * 2], ay = p[a * 2 + 1], bx = p[b * 2], by = p[b * 2 + 1];
      var dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9, best = 0, bi = -1;
      for (var i = a + 1; i < b; i++) {
        var dist = Math.abs(dy * p[i * 2] - dx * p[i * 2 + 1] + bx * ay - by * ax) / L;
        if (dist > best) { best = dist; bi = i; }
      }
      if (best > eps && bi > 0) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
    }
    var out = [];
    for (var j = 0; j < n; j++) if (keep[j]) out.push(p[j * 2], p[j * 2 + 1]);
    return out;
  }
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  function strokeHit(s, x, y, r) {
    var p = s.p;
    if (p.length === 2) return Math.hypot(x - p[0], y - p[1]) <= r + s.w / 2;
    for (var i = 0; i < p.length - 2; i += 2) if (segDist(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= r + s.w / 2) return true;
    return false;
  }

  // ---------- chrome
  var I = {
    file: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1.2"/><rect x="9" y="2" width="5" height="5" rx="2.5"/><rect x="2" y="9" width="5" height="5" rx="1.2"/><rect x="9" y="9" width="5" height="5" rx="1.2"/></svg>',
    pick: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 2.5 12.5 7l-4 1.2-1.6 4.1z" fill="currentColor"/></svg>',
    hand: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.2 8.4V3.6a1 1 0 0 1 2 0v3.6m0-4.4a1 1 0 0 1 2 0v4.4m0-3.6a1 1 0 0 1 2 0v4.6m0-2.6a1 1 0 0 1 2 0v3.4c0 2.6-1.8 4.4-4.3 4.4H8c-1.4 0-2.4-.6-3.2-1.7L2.9 9.3a1 1 0 0 1 1.5-1.3z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>',
    pen: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.6 2.6a1.6 1.6 0 0 1 2.3 2.3L6 11.8l-3.2.9.9-3.2z" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/><path d="m9.4 3.8 2.3 2.3" stroke="currentColor" stroke-width="1.25"/></svg>',
    note: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.2V2.8h10v1.4M8 2.8v10.4M6.2 13.2h3.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>', // a T, like FigJam's text tool
    erase: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 2.9a1.5 1.5 0 0 1 2.1 0l1.8 1.8a1.5 1.5 0 0 1 0 2.1L7.4 12.5H4.6L2.9 10.8a1.5 1.5 0 0 1 0-2.1z M5.6 6.5l3.9 3.9 M7.4 12.5h6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
    undo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 4 2.5 7l3 3M3 7h6.5a3.5 3.5 0 0 1 0 7H7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    redo: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 4l3 3-3 3M13 7H6.5a3.5 3.5 0 0 0 0 7H9" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    play: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>'
  };
  var TOOLS = [['pick', 'Select', 'V'], ['hand', 'Hand', 'H'], ['pen', 'Pen', 'P'], ['note', 'Text', 'T'], ['erase', 'Eraser', 'E']];
  root.innerHTML =
    '<div class="db-top"><div class="db-file">' + I.file + '<span class="db-path"><b>Doodle Board</b></span><span class="db-live local">This Browser</span></div>' +
    '<div class="db-right"><div class="db-avs" role="group" aria-label="People on this board"></div>' +
    '<button type="button" class="db-me" aria-haspopup="dialog" aria-expanded="false"><span class="db-av"></span><span></span></button>' +
    '<button type="button" class="db-listbtn" aria-expanded="false">List</button>' +
    '<button type="button" class="db-tour">' + I.play + 'Tour</button></div>' +
    '<div class="db-pop" role="dialog" aria-label="Your name" hidden><label for="db-name">Your name</label><input id="db-name" maxlength="24" autocomplete="nickname" placeholder="e.g. Sam">' +
    '<p>Shown next to everything you add. Use a first name or a nickname.</p><p class="db-err" hidden></p><div class="db-pop-row"><button type="button" data-a="x">Cancel</button><button type="button" class="go" data-a="ok">Save</button></div></div></div>' +
    '<div class="db-body"><aside class="db-side" aria-label="Everything on the board"><div class="db-lh">Board <small></small></div>' +
    '<div class="db-seg" role="group" aria-label="Show"><button type="button" data-f="all" aria-pressed="true">Everyone</button><button type="button" data-f="me" aria-pressed="false">Yours</button></div>' +
    '<ul class="db-list"></ul><div class="db-side-foot"></div></aside>' +
    '<div class="db-view" tabindex="0" aria-label="Drawing board. Pick something in the list to fly to it. Keys: V select, H hand, P pen, T text, E eraser, left and right arrows for previous and next.">' +
    '<div class="db-world"></div><svg class="db-live-ink" aria-hidden="true"></svg>' +
    '<div class="db-sel" hidden><i></i><i></i><i></i><i></i><b></b></div><div class="db-sel hov" hidden></div><div class="db-cur" aria-hidden="true"></div>' +
    '<div class="db-pnav"><button type="button" data-n="-1" aria-label="Previous item">‹</button><span aria-live="polite"></span><button type="button" data-n="1" aria-label="Next item">›</button><button type="button" class="db-exit" hidden>Exit</button></div>' +
    '<p class="db-hi">Leave a message or a doodle!<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M8 4c10 6 16 16 15 32"/><path d="m15 30 8 8 7-10"/></svg></p>' +
    '<div class="db-sub off" role="toolbar" aria-label="Tool options"></div>' +
    '<div class="db-tools" role="toolbar" aria-label="Tools">' + TOOLS.map(function (t) { return '<button type="button" data-tool="' + t[0] + '" aria-pressed="false" aria-label="' + t[1] + ' (' + t[2] + ')" data-tip="' + t[1] + '  ' + t[2] + '">' + I[t[0]] + '</button>'; }).join('') +
    '<span class="db-sep db-hide-s"></span><button type="button" data-a="undo" aria-label="Undo" data-tip="Undo" disabled>' + I.undo + '</button><button type="button" data-a="redo" aria-label="Redo" data-tip="Redo" disabled>' + I.redo + '</button></div>' +
    '<div class="db-zoom"><button type="button" data-z="-" aria-label="Zoom out">−</button><button type="button" class="db-zv" data-z="fit" aria-label="Zoom to fit everything" title="Fit all (Shift+1)">100%</button><button type="button" data-z="+" aria-label="Zoom in">+</button></div>' +
    '<output class="db-hint" role="status"></output><div class="db-wheel" aria-hidden="true"><span>Click the board first, or use ⌘/Ctrl + scroll to zoom</span></div></div></div>';

  var $ = function (s) { return root.querySelector(s); };
  root.querySelector('.db-view').addEventListener('scroll', function () { if (this.scrollLeft || this.scrollTop) { this.scrollLeft = 0; this.scrollTop = 0; } });
  var view = $('.db-view'), world = $('.db-world'), liveInk = $('.db-live-ink'), selEl = $('.db-sel:not(.hov)'), hovEl = $('.db-sel.hov'), curEl = $('.db-cur');
  var list = $('.db-list'), countEl = $('.db-lh small'), sideFoot = $('.db-side-foot'), avs = $('.db-avs'), meBtn = $('.db-me'), pop = $('.db-pop'), nameIn = $('#db-name');
  var pnavText = $('.db-pnav span'), exitBtn = $('.db-exit'), sub = $('.db-sub'), tools = $('.db-tools'), zv = $('.db-zv'), hintEl = $('.db-hint'), wheelEl = $('.db-wheel');
  var hiNote = $('.db-hi'), liveBadge = $('.db-live'), listBtn = $('.db-listbtn'), tourBtn = $('.db-tour');

  // ---------- state
  var cam = { x: 0, y: 0, z: 1 }, tool = 'pen', ink = 0, size = 4, noteC = 0, filter = 'all';
  var db = null, uid = 'me', owner = false, shared = false, ready = false, modReady = false, repReady = false;
  var me = { name: cleanName(lsGet(LS_NAME) || ''), e: [] }, others = {}, mod = { owner: '', keep: [], hide: [], pick: [] }, reports = {}, myReports = [], likesBy = {}, myLikes = [];
  var items = [], byKey = {}, nodes = {}, rows = {}, sel = null, hov = null, touched = false, firstData = false, loadT = 0;
  var undoS = [], redoS = [], lastStroke = { key: '', t: 0 }, conf = {}, delPending = {};
  var toastT = 0, hintT = 0, flyRaf = 0, tourT = 0, touring = false, engaged = false;

  try { var cached = JSON.parse(lsGet(LS) || 'null'); if (cached) { me.e = cleanDoc(cached).e; (cached.conf || []).forEach(function (id) { conf[id] = 1; }); } } catch (e) {}

  // ---------- people
  function colorFor(id) {
    var isJared = id === 'starter' || (id === uid && owner) || (!!mod.owner && id === mod.owner);
    return isJared ? 'var(--db-me)' : PEOPLE[hash(id) % PEOPLE.length];
  }
  function nameFor(id, raw) {
    if (id === 'starter') return 'Jared';
    if (id === uid) return owner ? 'Jared' : (me.name || 'You');
    if (mod.owner && id === mod.owner) return 'Jared';
    var n = cleanName(raw);
    if (!n || RESERVED.test(n) || !clean(n)) return 'Anonymous';
    return n;
  }
  var initial = function (n) { var m = String(n).match(/[A-Za-z0-9]/); return m ? m[0].toUpperCase() : '?'; };

  // ---------- build the visible list
  function likeCount(key) { var n = 0; for (var u in likesBy) if (u !== key.split(':')[0] && likesBy[u].indexOf(key) > -1) n++; return n; }
  function reportCount(key) { var n = 0; for (var u in reports) if (reports[u].indexOf(key) > -1) n++; return n; }
  function collect() {
    var out = [];
    STARTERS.forEach(function (e) { out.push({ key: 'starter:' + e.id, uid: 'starter', e: e, own: false, starter: true }); });
    var add = function (id, doc, own) {
      doc.e.forEach(function (e) {
        var key = id + ':' + e.id, hidden = mod.hide.indexOf(key) > -1, reps = reportCount(key), flagged = reps >= HIDE_AT && mod.keep.indexOf(key) < 0;
        if (hidden && !owner) return;
        if (!own && !owner && (flagged || myReports.indexOf(key) > -1)) return;
        if (!own && e.k === 'n' && !clean(e.t)) return; // other people's notes go through the word filter too
        out.push({ key: key, uid: id, e: e, own: own, reps: reps, hidden: hidden, flagged: flagged && !own });
      });
    };
    add(uid, me, true);
    for (var id in others) if (id !== uid) add(id, others[id], false);
    out.sort(function (a, b) { return a.e.at - b.e.at || (a.key < b.key ? -1 : 1); });
    out.forEach(function (it) {
      it.name = nameFor(it.uid, it.own ? me.name : others[it.uid] && others[it.uid].name); it.color = colorFor(it.uid);
      it.likes = it.starter ? 0 : likeCount(it.key); it.liked = myLikes.indexOf(it.key) > -1; it.pick = !it.starter && mod.pick.indexOf(it.key) > -1;
    });
    return out;
  }

  // ---------- render
  function inkVar(c) { return 'var(--i' + inkIndex(c) + ')'; }
  function sig(it) { var e = it.e; return [e.u, e.tx, e.ty, e.x, e.y, e.w, e.t, e.c, e.s ? e.s.length : 0, it.name, it.hidden, it.flagged, it.reps, it.likes, it.pick].join('|'); }
  function drawNode(it) {
    var e = it.e, el;
    if (e.k === 'n') {
      el = document.createElement('div');
      el.className = 'db-e db-text'; // written straight on the board; its maker shows in the tag, like a drawing
      el.style.left = e.x + 'px'; el.style.top = e.y + 'px';
      el.style.color = inkVar(e.c);
      if (e.w) { el.style.width = e.w + 'px'; el.style.maxWidth = 'none'; }
      var txt = document.createElement('span'); txt.className = 'db-tx'; txt.textContent = e.t;
      el.appendChild(txt);
    } else {
      var b = bbox(e), NS = 'http://www.w3.org/2000/svg';
      el = document.createElementNS(NS, 'svg');
      el.setAttribute('class', 'db-e db-d');
      el.setAttribute('viewBox', b.x + ' ' + b.y + ' ' + b.w + ' ' + b.h);
      el.setAttribute('width', b.w); el.setAttribute('height', b.h);
      el.setAttribute('aria-hidden', 'true');
      el.style.left = b.x + 'px'; el.style.top = b.y + 'px';
      if (e.tx || e.ty) el.style.transform = 'translate(' + e.tx + 'px,' + e.ty + 'px)';
      e.s.forEach(function (s) {
        var p = document.createElementNS(NS, 'path');
        p.setAttribute('d', s.d || smooth(s.p));
        p.setAttribute('stroke-width', s.w);
        p.style.stroke = inkVar(s.c);
        el.appendChild(p);
      });
    }
    el.setAttribute('data-k', it.key);
    if (it.hidden || it.flagged) el.classList.add('dim');
    return el;
  }
  function animateIn(it, slow) {
    var el = it.el;
    if (!el || reduce) return;
    if (it.e.k === 'n') { el.classList.add('fresh'); setTimeout(function () { el.classList.remove('fresh'); }, 700); return; }
    var paths = el.querySelectorAll('path'), total = 0, lens = [];
    for (var i = 0; i < paths.length; i++) { var L = paths[i].getTotalLength ? paths[i].getTotalLength() : 0; lens.push(L); total += L; }
    if (!total) return;
    var dur = clamp(total / (slow ? 520 : 900), 0.5, slow ? 2.6 : 1.4), t = 0;
    for (var j = 0; j < paths.length; j++) {
      var d = dur * lens[j] / total;
      paths[j].style.strokeDasharray = lens[j] + ' ' + lens[j];
      paths[j].style.setProperty('--len', lens[j]);
      paths[j].style.setProperty('--dur', Math.max(d, 0.08) + 's');
      paths[j].style.setProperty('--dl', t + 's');
      t += d;
    }
    el.classList.remove('fresh'); void el.getBoundingClientRect(); el.classList.add('fresh');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('fresh'); for (var k = 0; k < paths.length; k++) paths[k].style.strokeDasharray = ''; }, (t + 0.2) * 1000);
  }
  function render(opts) {
    opts = opts || {};
    var prev = byKey, next = collect(), map = {}, fresh = [];
    items = next;
    next.forEach(function (it) {
      map[it.key] = it;
      var n = nodes[it.key];
      if (n) it.el = n.el;
      if (opts.announce && !prev[it.key]) fresh.push(it);
    });
    for (var k in nodes) if (!map[k]) { if (nodes[k].el.parentNode) world.removeChild(nodes[k].el); delete nodes[k]; }
    byKey = map;
    cull();
    if (sel && !map[sel]) sel = null;
    if (hov && !map[hov]) hov = null;
    renderList(opts.announce ? map : null, prev);
    renderPeople();
    overlay();
    syncNav();
    // the welcome note shows until you've added something of your own
    hiNote.classList.toggle('off', items.some(function (it) { return it.own; }));
    var replay = firstData || fresh.length <= 30; // a big first load appears at once instead of redrawing everything
    fresh.forEach(function (it) { if (!it.own) { if (replay && it.el && it.el.isConnected) animateIn(it); if (firstData) toast(it); } });
    return fresh;
  }
  // Only items in or near the view live on the page; the rest wait, already built, until the camera gets close.
  function cull() {
    var W = vw(), H = vh(), m = 0.6, r = { x: (-cam.x - W * m) / cam.z, y: (-cam.y - H * m) / cam.z, w: W * (1 + 2 * m) / cam.z, h: H * (1 + 2 * m) / cam.z };
    var idx = 0, added = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], b = worldBox(it, true), n = nodes[it.key];
      var want = it.key === sel || (editing && n && n.el === editing.el) || !(b.x > r.x + r.w || b.x + b.w < r.x || b.y > r.y + r.h || b.y + b.h < r.y);
      if (!want) { if (n && n.el.parentNode) world.removeChild(n.el); continue; }
      var s = sig(it);
      if (!n || (n.sig !== s && !(editing && n.el === editing.el))) {
        var el = drawNode(it);
        if (n && n.el.parentNode) world.replaceChild(el, n.el);
        n = nodes[it.key] = { el: el, sig: s };
      }
      it.el = n.el;
      if (world.children[idx] !== n.el) { if (!n.el.parentNode && it.e.k === 'n') added.push(it); world.insertBefore(n.el, world.children[idx] || null); }
      idx++;
    }
    for (var j = 0; j < added.length; j++) added[j].e._h = added[j].el.offsetHeight || added[j].e._h; // one measure after all inserts
  }
  var cullRaf = 0;
  function cullSoon() { if (cullRaf) return; if (!window.requestAnimationFrame) return cull(); cullRaf = requestAnimationFrame(function () { cullRaf = 0; cull(); }); }
  function kindText(it) {
    if (it.starter) return 'Starter sketch';
    if (it.e.t === '\u200b') return 'New text';
    return it.e.k === 'n' ? '“' + it.e.t.replace(/\s+/g, ' ').slice(0, 40) + (it.e.t.length > 40 ? '…' : '') + '”' : 'Drawing' + (it.e.s.length > 1 ? ' · ' + it.e.s.length + ' strokes' : '');
  }
  function thumb(it) {
    if (it.e.k === 'n') return '<span class="db-th n" style="color:' + inkVar(it.e.c) + '">Aa</span>';
    var b = bbox(it.e), pad = Math.max(b.w, b.h) * 0.08;
    return '<span class="db-th"><svg viewBox="' + (b.x - pad) + ' ' + (b.y - pad) + ' ' + (b.w + pad * 2) + ' ' + (b.h + pad * 2) + '" aria-hidden="true">' +
      it.e.s.map(function (s) { return '<path d="' + esc(s.d || smooth(simplify(s.p, Math.max(b.w, b.h) / 60))) + '" style="stroke:' + inkVar(s.c) + '"/>'; }).join('') + '</svg></span>';
  }
  function listItems() { return items.slice().reverse().filter(function (it) { return filter === 'all' || it.own; }); }
  // The list only builds the rows you can see (plus a few either side) and fills in more as you scroll.
  var ROW = 52, listArr = [], listMap = null, listPrev = null, spacer = document.createElement('li');
  spacer.className = 'db-spacer'; spacer.setAttribute('aria-hidden', 'true'); list.appendChild(spacer);
  function renderList(map, prev) {
    listArr = listItems(); listMap = map || null; listPrev = prev || null;
    drawRows();
    drawRowsTail();
  }
  function drawRows() {
    var arr = listArr, seen = {}, last = null, top = list.scrollTop, h = list.clientHeight || 640, map = listMap, prev = listPrev;
    var i0 = Math.max(0, Math.floor(top / ROW) - 6), i1 = Math.min(arr.length, Math.ceil((top + h) / ROW) + 6);
    spacer.style.height = arr.length * ROW + 'px';
    for (var i = i0; i < i1; i++) {
      var it = arr[i];
      seen[it.key] = 1;
      var r = rows[it.key], s = sig(it) + '|' + owner + '|' + (mod.keep.indexOf(it.key) > -1) + '|' + it.liked;
      if (!r || r.sig !== s) {
        var li = document.createElement('li');
        var flags = (it.pick ? '<span class="db-flag p">★ Jared’s Pick</span>' : '') + (it.hidden ? '<span class="db-flag h">Removed</span>' : '') + (owner && it.reps ? (mod.keep.indexOf(it.key) > -1 ? '<span class="db-flag h">Kept</span>' : '<span class="db-flag">Reported ×' + it.reps + '</span>') : '');
        li.innerHTML = '<button type="button" class="db-row">' + thumb(it) + '<span class="db-rt"><b><i class="db-dot" style="--c:' + esc(it.color) + '"></i><span></span>' + flags + '</b><small></small></span></button><span class="db-ra"></span>';
        li.querySelector('.db-rt b span').textContent = it.name + (it.own && !owner && it.name !== 'You' ? ' (You)' : '');
        li.querySelector('.db-row').setAttribute('aria-label', it.name + ', ' + (it.e.k === 'n' ? 'text' : 'drawing'));
        var ra = li.querySelector('.db-ra'), acts = [];
        if (it.own) acts.push(['del', 'Delete', 1]);
        else if (owner && !it.starter) { if (!it.hidden) acts.push([it.pick ? 'unpick' : 'pick', it.pick ? 'Unpick' : '★ Pick']); acts.push(it.hidden ? ['restore', 'Restore'] : ['remove', 'Remove', 1]); if (it.reps && !it.hidden && mod.keep.indexOf(it.key) < 0) acts.push(['keep', 'Keep']); }
        else if (shared && !it.starter) { acts.push(['like', it.liked ? '♥ Liked' : '♡ Like']); acts.push(['report', 'Report', 1]); }
        acts.forEach(function (a) { var b = document.createElement('button'); b.type = 'button'; b.dataset.act = a[0]; b.textContent = a[1]; if (a[2]) b.className = 'bad'; ra.appendChild(b); });
        li.dataset.k = it.key;
        if (r && r.el.parentNode) list.removeChild(r.el);
        if (r) li.style.animation = 'none';
        else if (map && prev && !prev[it.key] && firstData) li.style.animationDelay = '0s'; else li.style.animation = 'none';
        r = rows[it.key] = { el: li, sig: s };
      }
      r.el.querySelector('small').textContent = kindText(it) + (it.starter ? '' : ' · ' + ago(it.e.at)) + (it.likes ? ' · ♥ ' + it.likes : '');
      r.el.querySelector('small').title = it.starter ? '' : fullTime(it.e.at);
      r.el.classList.toggle('on', it.key === sel);
      r.el.style.top = i * ROW + 'px';
      var want = last ? last.nextSibling : spacer.nextSibling;
      if (r.el !== want) list.insertBefore(r.el, want); // keep page order = visual order (for Tab)
      last = r.el;
    }
    for (var k in rows) if (!seen[k]) { if (rows[k].el.parentNode) list.removeChild(rows[k].el); if (!byKey[k]) delete rows[k]; }
  }
  function drawRowsTail() {
    var arr = listArr;
    countEl.textContent = items.length + (items.length === 1 ? ' item' : ' items');
    var empty = list.querySelector('.db-empty');
    if (!arr.length && !empty) { empty = document.createElement('li'); empty.className = 'db-empty'; list.appendChild(empty); }
    if (empty) { if (arr.length) empty.remove(); else empty.textContent = fine ? 'Nothing of yours yet. Pick the pen (P) or text (T) and add something.' : 'Nothing of yours yet. Pick the pen or text tool and add something.'; }
    sideFoot.textContent = shared
      ? (owner ? 'You’re the owner: Remove hides an item for everyone. Items with ' + HIDE_AT + '+ reports hide until you Keep or Remove them.' : 'Everyone sees this board. Spot something that shouldn’t be here? Hover it and press Report.')
      : 'Your doodles stay in this browser for now.';
  }
  function renderPeople() {
    var seen = {}, ppl = [];
    for (var i = items.length - 1; i >= 0; i--) { var it = items[i]; if (!seen[it.uid] && !it.starter && !it.own) { seen[it.uid] = 1; ppl.push(it); } }
    var html = ppl.slice(0, 5).map(function (it) { return '<button type="button" class="db-av" data-u="' + esc(it.uid) + '" style="--c:' + esc(it.color) + '" title="' + esc(it.name) + ' · ' + esc(ago(it.e.at)) + '">' + esc(initial(it.name)) + '</button>'; }).join('');
    if (ppl.length > 5) html += '<span class="db-av more" title="' + (ppl.length - 5) + ' more">+' + (ppl.length - 5) + '</span>';
    if (avs._h !== html) { avs.innerHTML = html; avs._h = html; }
    var mn = owner ? 'Jared' : me.name, a = meBtn.querySelector('.db-av');
    a.style.setProperty('--c', colorFor(uid)); a.textContent = mn ? initial(mn) : '+';
    meBtn.lastChild.innerHTML = owner ? 'Jared <em>(Owner)</em>' : mn ? esc(mn) : '<em>Add Your Name</em>';
    meBtn.title = owner ? 'You own this board' : 'Your name on the board';
    curEl.textContent = owner ? 'Jared' : (me.name || 'You'); curEl.style.setProperty('--c', colorFor(uid));
  }

  // ---------- camera
  function apply() {
    world.style.transform = 'translate(' + cam.x + 'px,' + cam.y + 'px) scale(' + cam.z + ')';
    liveInk.style.transform = world.style.transform;
    var g = 22 * cam.z; while (g < 11) g *= 2; while (g > 44) g /= 2;
    view.style.backgroundSize = g + 'px ' + g + 'px';
    view.style.backgroundPosition = cam.x + 'px ' + cam.y + 'px';
    zv.textContent = Math.round(cam.z * 100) + '%';
    cullSoon();
    overlay();
  }
  var vw = function () { return view.clientWidth || 800; }, vh = function () { return view.clientHeight || 560; };
  function zoomAt(px, py, f) {
    var z = clamp(cam.z * f, MINZ, MAXZ); f = z / cam.z;
    cam.x = px - (px - cam.x) * f; cam.y = py - (py - cam.y) * f; cam.z = z; apply();
  }
  function stopFly() { if (flyRaf) cancelAnimationFrame(flyRaf); flyRaf = 0; }
  function zoomAround(px, py, z1, room) { // zoom to z1 with the point under the finger staying put (moved left only if `room` world px wouldn't fit to its right)
    stopFly();
    var z0 = cam.z, wx = (px - cam.x) / z0, wy = (py - cam.y) / z0, t0 = 0;
    var qx = room ? Math.max(12, Math.min(px, vw() - 12 - room * z1)) : px;
    var set = function (z) { var k = (z - z0) / ((z1 - z0) || 1); cam.z = z; cam.x = (px + (qx - px) * k) - wx * z; cam.y = py - wy * z; apply(); };
    if (reduce || !window.requestAnimationFrame) return set(z1);
    var stepZ = function (ts) { if (!t0) t0 = ts; var t = Math.min(1, (ts - t0) / 260); set(z0 + (z1 - z0) * ease(t)); if (t < 1) flyRaf = requestAnimationFrame(stepZ); else flyRaf = 0; };
    flyRaf = requestAnimationFrame(stepZ);
  }
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function camTo(cx, cy, z1, done, slow) {
    stopFly();
    var W = vw(), H = vh(), z0 = cam.z, c0x = (W / 2 - cam.x) / z0, c0y = (H / 2 - cam.y) / z0;
    var set = function (x, y, z) { cam.z = z; cam.x = W / 2 - x * z; cam.y = H / 2 - y * z; apply(); };
    if (reduce || !window.requestAnimationFrame) { set(cx, cy, z1); if (done) done(); return; }
    var dist = Math.hypot(cx - c0x, cy - c0y) * Math.min(z0, z1);
    var dip = dist > W * 0.7 ? Math.min(0.5, dist / (W * 5)) : 0;
    var dur = clamp(420 + dist * 0.35, 520, slow ? 1500 : 1150), t0 = 0, l0 = Math.log(z0), l1 = Math.log(z1);
    var step = function (ts) {
      if (!t0) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur), e = ease(t);
      set(c0x + (cx - c0x) * e, c0y + (cy - c0y) * e, Math.exp(l0 + (l1 - l0) * e) * (1 - dip * Math.sin(Math.PI * t)));
      if (t < 1) flyRaf = requestAnimationFrame(step); else { flyRaf = 0; if (done) done(); }
    };
    flyRaf = requestAnimationFrame(step);
  }
  function frame(b, opts) {
    opts = opts || {};
    var small = vw() < 520, short = vh() < 300;   // short: a phone held sideways, with the tools on one row at the bottom
    var pad = opts.pad != null ? opts.pad : short ? 16 : Math.min(110, vw() * 0.14), W = vw(), H = vh() - (opts.chrome === false ? 0 : short ? 96 : small ? 170 : 120);
    var z = clamp(Math.min((W - pad * 2) / b.w, (H - pad * 2) / b.h), MINZ, opts.maxZ || 1.4);
    var cy = b.y + b.h / 2 + (opts.chrome === false ? 0 : (short ? 4 : small ? 36 : 24) / z);
    if (opts.instant) { cam.z = z; cam.x = W / 2 - (b.x + b.w / 2) * z; cam.y = vh() / 2 - cy * z; apply(); if (opts.done) opts.done(); return; }
    camTo(b.x + b.w / 2, cy, z, opts.done, opts.slow);
  }
  function unionBox(arr) {
    if (!arr.length) return { x: -300, y: -100, w: 620, h: 200 };
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    arr.forEach(function (it) { var b = worldBox(it); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h); });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function fitAll(instant) { frame(unionBox(items), { instant: instant, maxZ: 1 }); }
  function startView() { // busy boards open on the newest doodle instead of everything at once
    if (items.length <= 150) return fitAll(true);
    var b = worldBox(items[items.length - 1]), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    frame({ x: cx - 450, y: cy - 280, w: 900, h: 560 }, { instant: true, maxZ: 1 });
  }
  var toWorld = function (sx, sy) { return { x: (sx - cam.x) / cam.z, y: (sy - cam.y) / cam.z }; };
  // which side handle of your selected text the pointer is on ('l', 'r' or null)
  function edgeAt(p) {
    var it = sel && byKey[sel];
    if (!it || !it.own || it.e.k !== 'n' || it.hidden || !it.el || !it.el.isConnected || (tool !== 'pick' && tool !== 'note') || space) return null;
    var b = worldBox(it), L = b.x * cam.z + cam.x, R = (b.x + b.w) * cam.z + cam.x, T = b.y * cam.z + cam.y, B = (b.y + b.h) * cam.z + cam.y, z = 8;
    if (p.y < T - 4 || p.y > B + 4) return null;
    if (Math.abs(p.x - (R + 4)) <= z) return 'r';
    if (Math.abs(p.x - (L - 4)) <= z) return 'l';
    return null;
  }
  function viewPt(e) { var r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  // ---------- selection overlay
  function place(el, it) {
    var b = worldBox(it), x = b.x * cam.z + cam.x, y = b.y * cam.z + cam.y;
    el.style.transform = 'translate(' + (x - 4) + 'px,' + (y - 4) + 'px)';
    el.style.width = (b.w * cam.z + 8) + 'px'; el.style.height = (b.h * cam.z + 8) + 'px';
    return y;
  }
  function overlay() {
    var it = sel && byKey[sel];
    selEl.hidden = !it;
    if (it) {
      var y = place(selEl, it), tag = selEl.querySelector('b');
      selEl.classList.toggle('flip', y < 44);
      selEl.classList.toggle('rs', it.own && it.e.k === 'n' && !it.hidden); // side handles: drag to change the text box's width
      var t = it.name + (it.own && !owner && it.name !== 'You' ? ' (You)' : ''), w = it.starter ? 'Starter' : ago(it.e.at);
      var canLike = shared && !it.starter && !it.hidden && (!it.own || it.likes), tt = t + w + it.pick + it.likes + it.liked + canLike + it.own;
      if (tag._t !== tt) {
        tag.innerHTML = esc(t) + ' <small>' + esc(w) + '</small>' + (it.pick ? '<span class="db-pk">★ Jared’s Pick</span>' : '') +
          (canLike ? '<button type="button" class="db-heart"' + (it.own ? ' disabled title="Hearts on your doodle"' : ' aria-pressed="' + it.liked + '" aria-label="' + (it.liked ? 'Unlike' : 'Like') + '"') + '>' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>' + (it.likes ? '<span>' + it.likes + '</span>' : '') + '</button>' : '');
        tag._t = tt; tag.style.setProperty('--c', it.color); selEl.style.setProperty('--c', it.color);
      }
      tag.title = it.starter ? '' : fullTime(it.e.at);
    }
    var h = hov && hov !== sel && byKey[hov];
    hovEl.hidden = !h;
    if (h) place(hovEl, h);
  }
  function hitTest(wx, wy) {
    var r = 7 / cam.z;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i], e = it.e;
      if (e.k === 'n') { var b = worldBox(it); if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h) return it; continue; }
      var bb = worldBox(it);
      if (wx < bb.x - r || wx > bb.x + bb.w + r || wy < bb.y - r || wy > bb.y + bb.h + r) continue;
      if (it.starter) return it; // starters use path data, so their box is the hit area
      var lx = wx - (e.tx || 0), ly = wy - (e.ty || 0);
      for (var j = 0; j < e.s.length; j++) if (strokeHit(e.s[j], lx, ly, r + 3 / cam.z)) return it;
    }
    return null;
  }
  function select(key, fly, slow) {
    sel = key && byKey[key] ? key : null;
    for (var k in rows) rows[k].el.classList.toggle('on', k === sel);
    overlay(); syncNav();
    var si = sel ? listArr.findIndex(function (x) { return x.key === sel; }) : -1;
    if (si > -1) { // scroll the list only, never the page
      var top = si * ROW, bot = top + ROW;
      if (top < list.scrollTop) list.scrollTop = top - 6; else if (bot > list.scrollTop + list.clientHeight) list.scrollTop = bot - list.clientHeight + 6;
    }
    if (sel && fly) {
      var it = byKey[sel];
      frame(worldBox(it), { maxZ: it.e.k === 'n' ? 1.25 : 1.6, slow: slow, done: function () { if (fly === 'replay' && it.e.k === 'd') animateIn(it, true); } });
    }
  }

  // ---------- prev / next
  function syncNav() {
    var arr = listItems(), i = sel ? arr.findIndex(function (it) { return it.key === sel; }) : -1;
    if (i < 0) pnavText.innerHTML = arr.length ? '<b>Browse ' + arr.length + (arr.length === 1 ? ' item' : ' items') + '</b> <small class="db-nf">· newest first</small>' : '<small>Nothing here yet</small>';
    else { var it = arr[i]; pnavText.innerHTML = '<b>' + esc(it.name) + '</b> <small><em class="db-nk">· ' + (it.e.k === 'n' ? 'Note' : 'Drawing') + ' </em>' + (it.starter ? '' : '· ' + esc(ago(it.e.at)) + ' ') + '· ' + (i + 1) + '/' + arr.length + '</small>'; }
  }
  function step(d) {
    var arr = listItems();
    if (!arr.length) return;
    var i = sel ? arr.findIndex(function (it) { return it.key === sel; }) : -1;
    i = i < 0 ? (d > 0 ? 0 : arr.length - 1) : (i + d + arr.length) % arr.length;
    select(arr[i].key, 'replay');
  }

  // ---------- tour
  function tour(on) {
    touring = on; root.classList.toggle('touring', on); exitBtn.hidden = !on;
    tourBtn.innerHTML = on ? 'Stop' : I.play + 'Tour';
    clearTimeout(tourT);
    if (!on) return;
    var arr = listItems().slice().reverse(), i = 0; // oldest to newest
    if (!arr.length) return tour(false);
    var go = function () {
      if (!touring) return;
      if (i >= arr.length) { tour(false); fitAll(); hint('That’s everything. Add yours!'); return; }
      var it = arr[i++];
      if (!byKey[it.key]) return go();
      select(it.key, 'replay', true);
      tourT = setTimeout(go, it.e.k === 'n' ? 2600 : 3400);
    };
    go();
  }

  // ---------- hints and toasts
  var TAP = fine ? 'Click' : 'Tap';   // phones and tablets get "Tap"
  var HINTS = { pick: 'Select · ' + TAP + ' anything to see who made it · Drag your own things to move them', hand: 'Hand · Drag to look around', pen: 'Pen · Draw anywhere · Strokes close together become one drawing', note: 'Text · ' + TAP + ' where it should go, then type · Drag its side handles to change the width', erase: 'Eraser · Drag over your own strokes to erase them' };
  function hint(msg, warn) { // a short-lived pill above the toolbar
    clearTimeout(hintT);
    hintEl.textContent = msg; hintEl.classList.toggle('warn', !!warn); hintEl.classList.add('on');
    hintT = setTimeout(function () { hintEl.classList.remove('on'); }, warn ? 4200 : msg.length > 60 ? 3800 : 2600);
  }
  function toast(it) {
    var old = root.querySelector('.db-toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'db-toast'; t.setAttribute('role', 'status'); t.style.setProperty('--c', it.color);
    var s = document.createElement('span'); s.textContent = it.name + ' added ' + (it.e.k === 'n' ? 'a message' : 'a drawing');
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'View';
    b.onclick = function () { t.remove(); select(it.key, 'replay'); };
    t.appendChild(document.createElement('i')); t.appendChild(s); t.appendChild(b);
    view.appendChild(t);
    clearTimeout(toastT); toastT = setTimeout(function () { t.remove(); }, 6000);
  }

  // ---------- tools
  function buildSub() {
    var h = '';
    if (tool === 'pen') {
      h = INKS.map(function (c, i) { return '<button type="button" class="sw" data-ink="' + i + '" style="--c:var(--i' + i + ')" aria-label="' + c[0] + '" aria-pressed="' + (i === ink) + '"></button>'; }).join('') + '<span class="db-sep"></span>' +
        SIZES.map(function (s) { return '<button type="button" class="sz" data-size="' + s[0] + '" style="--s:' + (s[0] + 3) + 'px" aria-label="' + s[1] + '" aria-pressed="' + (s[0] === size) + '"></button>'; }).join('');
    } else if (tool === 'note') {
      h = INKS.map(function (c, i) { return '<button type="button" class="sw" data-nc="' + i + '" style="--c:var(--i' + i + ')" aria-label="' + c[0] + '" aria-pressed="' + (i === noteC) + '"></button>'; }).join('');
    }
    sub.innerHTML = h; sub.classList.toggle('off', !h); root.classList.toggle('no-sub', !h);
  }
  var toolSet = false;
  function setTool(t, quiet) {
    if (touring) tour(false);
    tool = t;
    root.className = root.className.replace(/\bt-\w+/g, '').trim() + ' t-' + t;
    tools.querySelectorAll('[data-tool]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tool === t)); });
    buildSub();
    if (toolSet && !quiet) hint(HINTS[t]);
    toolSet = true;
    if (t !== 'pick') { hov = null; overlay(); }
  }
  function syncUndo() {
    tools.querySelector('[data-a="undo"]').disabled = !undoS.length;
    tools.querySelector('[data-a="redo"]').disabled = !redoS.length;
  }

  // ---------- my changes
  function rateOk() {
    var t = now(), a = [];
    try { a = JSON.parse(lsGet(LS_RATE) || '[]').filter(function (x) { return t - x < 3600000; }); } catch (e) {}
    if (a.length >= RATE) { hint('You’ve added a lot this hour. Take a breather and come back soon.', true); return false; }
    a.push(t); lsSet(LS_RATE, JSON.stringify(a)); return true;
  }
  function snapshot() { return JSON.stringify(serialize(me.e)); }
  function commit(before, opts) {
    var body = serialize(me.e);
    if (JSON.stringify(body).length > MAX_BYTES) { me.e = cleanDoc({ e: JSON.parse(before) }).e; hint('Your space on the board is full. Erase something to add more.', true); render(); return false; }
    if (!(opts && opts.noUndo)) { undoS.push(before); if (undoS.length > 60) undoS.shift(); redoS = []; }
    syncUndo(); persist(); render(); return true;
  }
  function persist() {
    lsSet(LS, JSON.stringify({ name: me.name, e: serialize(me.e), conf: Object.keys(conf) }));
    if (shared) queueSave();
  }
  function undo(redo) {
    var from = redo ? redoS : undoS, to = redo ? undoS : redoS;
    if (!from.length) return;
    to.push(snapshot());
    var prevIds = me.e.map(function (e) { return e.id; });
    me.e = cleanDoc({ e: JSON.parse(from.pop()) }).e;
    prevIds.forEach(function (id) { if (!me.e.some(function (e) { return e.id === id; })) delPending[id] = 1; });
    syncUndo(); persist(); render();
  }
  function findMine(id) { for (var i = 0; i < me.e.length; i++) if (me.e[i].id === id) return me.e[i]; return null; }
  function addStroke(pts) {
    var before = snapshot(), t = now(), sb = bbox({ k: 'd', s: [{ p: pts, w: size }] });
    var last = lastStroke.key && byKey[lastStroke.key], e = last && last.own && last.e.k === 'd' ? findMine(last.e.id) : null;
    if (e && t - lastStroke.t < 6000) {
      var b = worldBox(byKey[lastStroke.key]), m = 160;
      if (!(sb.x > b.x + b.w + m || sb.x + sb.w < b.x - m || sb.y > b.y + b.h + m || sb.y + sb.h < b.y - m)) {
        if (e.s.length >= 80) e = null;
        else {
          var dx = e.tx || 0, dy = e.ty || 0;
          e._bb = null;
          e.s.push({ p: pts.map(function (v, i) { return Math.round((v - (i % 2 ? dy : dx)) * 2) / 2; }), c: ink, w: size });
          e.u = t;
        }
      } else e = null;
    } else e = null;
    if (!e) {
      if (!roomForNew()) return;
      e = { id: rid(), k: 'd', at: t, u: t, tx: 0, ty: 0, s: [{ p: pts.map(function (v) { return Math.round(v * 2) / 2; }), c: ink, w: size }] };
      me.e.push(e);
    }
    if (commit(before)) { lastStroke = { key: uid + ':' + e.id, t: t }; nudgeName(); }
  }
  function roomForNew() {
    if (me.e.length >= MAX_ENTRIES) { hint('You’ve reached ' + MAX_ENTRIES + ' items. Delete one to add more.', true); return false; }
    return rateOk();
  }
  var nudged = false;
  function nudgeName() {
    if (nudged || owner || me.name || !shared) return;
    nudged = true;
    hint('Nice! Add your name (top right) so people know it’s yours.');
  }
  function deleteMine(id) {
    var before = snapshot(), n = me.e.length;
    me.e = me.e.filter(function (e) { return e.id !== id; });
    if (me.e.length === n) return;
    delPending[id] = 1;
    if (sel === uid + ':' + id) sel = null;
    commit(before);
  }

  // ---------- text editor
  var editing = null; // { id, el, ta, isNew }
  function editNote(it, isNew) {
    if (editing) finishEdit();
    var el = it.el, ta = document.createElement('textarea');
    ta.maxLength = MAX_NOTE; ta.value = it.e.t === '\u200b' ? '' : it.e.t; ta.placeholder = 'Type something…'; ta.setAttribute('aria-label', 'Text'); ta.rows = 1; ta.wrap = 'soft';
    var tx = el.querySelector('.db-tx'); tx.hidden = true;
    el.insertBefore(ta, tx); el.classList.add('editing');
    editing = { id: it.e.id, el: el, ta: ta, isNew: isNew, before: isNew ? null : snapshot() };
    var grow = function () { // as wide as its longest line, wrapping only past TEXT_W
      if (it.e.w) { ta.style.width = '100%'; ta.style.maxWidth = 'none'; } // a resized box keeps its width; the words wrap inside it
      else { ta.style.whiteSpace = 'pre'; ta.style.width = '0'; var w = ta.scrollWidth; ta.style.whiteSpace = ''; ta.style.width = Math.min(TEXT_W, Math.max(w, 40)) + 2 + 'px'; } ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; overlay(); };
    ta.addEventListener('input', grow);
    ta.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) { e.preventDefault(); finishEdit(); view.focus({ preventScroll: true }); }
    });
    ta.addEventListener('blur', function () { setTimeout(function () { if (editing && editing.ta === ta) finishEdit(); }, 0); });
    ta.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    grow();
    setTimeout(function () { ta.focus({ preventScroll: true }); }, 0);
  }
  function finishEdit() {
    var ed = editing; if (!ed) return;
    editing = null;
    var t = ed.ta.value.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, MAX_NOTE), e = findMine(ed.id);
    if (!e) return render();
    if (t.trim() && !clean(t)) { editing = ed; hint('That note didn’t pass the board’s word filter. Try different words.', true); ed.ta.focus(); return; }
    if (!t.trim()) {
      me.e = me.e.filter(function (x) { return x.id !== ed.id; });
      if (ed.isNew) { persistLocalOnly(); return render(); }
      delPending[ed.id] = 1; return commit(ed.before);
    }
    if (ed.isNew) {
      if (!rateOk()) { me.e = me.e.filter(function (x) { return x.id !== ed.id; }); return render(); }
      e.t = t; e.u = now(); var b = JSON.stringify(serialize(me.e.filter(function (x) { return x.id !== ed.id; })));
      if (commit(b)) { var it = byKey[uid + ':' + ed.id]; if (it) animateIn(it); sel = uid + ':' + ed.id; overlay(); nudgeName(); }
      return;
    }
    if (t === e.t) return render();
    e.t = t; e.u = now(); commit(ed.before);
  }
  function persistLocalOnly() { lsSet(LS, JSON.stringify({ name: me.name, e: serialize(me.e), conf: Object.keys(conf) })); }
  function newNote(wx, wy) {
    if (me.e.length >= MAX_ENTRIES) return hint('You’ve reached ' + MAX_ENTRIES + ' items. Delete one to add more.', true);
    var e = { id: rid(), k: 'n', at: now(), u: now(), x: Math.round(wx - 2), y: Math.round(wy - 17), t: '\u200b', c: noteC }; // the click marks where the text starts
    me.e.push(e);
    render();
    var it = byKey[uid + ':' + e.id];
    if (!it) return;
    sel = it.key; overlay();
    if (!reduce) { it.el.classList.add('fresh'); setTimeout(function () { it.el.classList.remove('fresh'); }, 600); }
    curEl.classList.remove('on'); // the cursor label would sit on the words being typed
    editNote(it, true);
    setTool('pick', true);
  }

  // ---------- pointer input
  var ptrs = {}, gesture = null, drag = null, space = false;
  function onDown(e) {
    if (e.target.closest('.db-tools,.db-sub,.db-zoom,.db-pnav,.db-toast,textarea')) return;
    if (root.classList.contains('list-open') && mm(SHEET)) { setList(false); return; }
    touched = true; engaged = true; stopFly();
    if (touring) tour(false);
    if (editing) finishEdit();
    root.classList.add('ptr-focus'); /* focus from the mouse or touch: no keyboard ring (it flashed black while Space-dragging) */
    view.focus({ preventScroll: true });
    try { view.setPointerCapture(e.pointerId); } catch (er) {}
    var p = viewPt(e);
    ptrs[e.pointerId] = p;
    var ids = Object.keys(ptrs);
    if (ids.length === 2) { // pinch / two-finger pan
      if (drag && drag.kind === 'pen') { liveInk.innerHTML = ''; }
      drag = null;
      var a = ptrs[ids[0]], b = ptrs[ids[1]];
      gesture = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (ids.length > 2) return;
    var w = toWorld(p.x, p.y), t = e.button === 1 || space ? 'hand' : tool;
    if (e.button === 2) return;
    if (t === 'pick' || t === 'note') {
      var side = edgeAt(p);
      if (side) { var rit = byKey[sel], ren = findMine(rit.e.id); drag = { kind: 'resize', side: side, it: rit, id: ren.id, sx: p.x, ow: rit.el.offsetWidth, ox: ren.x, before: snapshot(), moved: false }; root.classList.add('resizing'); return; }
    }
    if (t === 'pick') {
      var hit = hitTest(w.x, w.y);
      if (hit) {
        select(hit.key);
        if (hit.own) {
          var me0 = findMine(hit.e.id);
          drag = { kind: 'move', id: hit.e.id, sx: p.x, sy: p.y, ox: hit.e.k === 'n' ? me0.x : me0.tx, oy: hit.e.k === 'n' ? me0.y : me0.ty, before: snapshot(), moved: false, it: hit, t: now() };
        } else drag = { kind: 'none' };
        return;
      }
      select(null);
      t = 'hand';
    }
    if (t === 'hand') { drag = { kind: 'pan', sx: p.x, sy: p.y, cx: cam.x, cy: cam.y }; root.classList.add('panning'); return; }
    if (t === 'pen') {
      select(null);
      drag = { kind: 'pen', pts: [w.x, w.y], path: document.createElementNS('http://www.w3.org/2000/svg', 'path') };
      drag.path.setAttribute('stroke-width', size); drag.path.style.stroke = inkVar(ink);
      drag.path.setAttribute('d', smooth(drag.pts));
      liveInk.appendChild(drag.path);
      return;
    }
    if (t === 'note') { var h2 = hitTest(w.x, w.y); if (h2 && h2.own && h2.e.k === 'n') { select(h2.key); editNote(h2, false); setTool('pick', true); return; } if (cam.z < 0.9) zoomAround(p.x, p.y, Math.min(1, (vw() - 24) / TEXT_W), TEXT_W); newNote(w.x, w.y); return; }
    if (t === 'erase') { drag = { kind: 'erase', before: snapshot(), hit: false, warned: false }; eraseAt(w); }
  }
  function eraseAt(w) {
    var r = 8 / cam.z, changed = false;
    for (var i = me.e.length - 1; i >= 0; i--) {
      var e = me.e[i];
      if (e.k === 'n') { var tel = byKey[uid + ':' + e.id] && byKey[uid + ':' + e.id].el, b = { x: e.x, y: e.y, w: (tel && tel.offsetWidth) || TEXT_W, h: (tel && tel.offsetHeight) || 32 }; if (w.x >= b.x && w.x <= b.x + b.w && w.y >= b.y && w.y <= b.y + b.h) { me.e.splice(i, 1); delPending[e.id] = 1; changed = true; } continue; }
      var lx = w.x - e.tx, ly = w.y - e.ty, n = e.s.length;
      e.s = e.s.filter(function (s) { return !strokeHit(s, lx, ly, r); }); e._bb = null;
      if (e.s.length !== n) { changed = true; e.u = now(); if (!e.s.length) { me.e.splice(i, 1); delPending[e.id] = 1; } }
    }
    if (changed) { drag.hit = true; render(); }
    else if (!drag.warned) { var h = hitTest(w.x, w.y); if (h && !h.own) { drag.warned = true; hint('You can only erase your own things.', true); } }
  }
  function onMove(e) {
    var p = viewPt(e);
    if (ptrs[e.pointerId]) ptrs[e.pointerId] = p;
    if (fine && e.pointerType !== 'touch') {
      var showTag = (tool === 'pen' || tool === 'note') && !space;
      curEl.classList.toggle('on', showTag);
      if (showTag) curEl.style.transform = 'translate(' + (p.x + 14) + 'px,' + (p.y + 16) + 'px)';
    }
    if (gesture) {
      var ids = Object.keys(ptrs); if (ids.length < 2) return;
      var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      cam.x += mx - gesture.mx; cam.y += my - gesture.my;
      zoomAt(mx, my, d / gesture.d);
      gesture.d = d; gesture.mx = mx; gesture.my = my;
      return;
    }
    if (!drag) {
      view.classList.toggle('ew', !!edgeAt(p));
      if (tool === 'pick' && e.pointerType !== 'touch') {
        var w0 = toWorld(p.x, p.y), h = hitTest(w0.x, w0.y), k = h ? h.key : null;
        view.classList.toggle('over', !!h && !h.own); view.classList.toggle('over-own', !!h && h.own);
        if (k !== hov) { hov = k; overlay(); }
      }
      return;
    }
    if (drag.kind === 'pan') { cam.x = drag.cx + p.x - drag.sx; cam.y = drag.cy + p.y - drag.sy; apply(); return; }
    if (drag.kind === 'pen') {
      var w = toWorld(p.x, p.y), L = drag.pts.length;
      if (Math.hypot(w.x - drag.pts[L - 2], w.y - drag.pts[L - 1]) * cam.z < 1.5) return;
      if (L > 3000) return;
      drag.pts.push(w.x, w.y); drag.path.setAttribute('d', smooth(drag.pts)); return;
    }
    if (drag.kind === 'move') {
      var dx = (p.x - drag.sx) / cam.z, dy = (p.y - drag.sy) / cam.z, en = findMine(drag.id);
      if (!en) return;
      if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) < 3) return;
      drag.moved = true;
      if (en.k === 'n') { en.x = Math.round(drag.ox + dx); en.y = Math.round(drag.oy + dy); drag.it.el.style.left = en.x + 'px'; drag.it.el.style.top = en.y + 'px'; }
      else { en.tx = Math.round(drag.ox + dx); en.ty = Math.round(drag.oy + dy); drag.it.el.style.transform = 'translate(' + en.tx + 'px,' + en.ty + 'px)'; }
      overlay(); return;
    }
    if (drag.kind === 'resize') {
      var rd = (p.x - drag.sx) / cam.z, re = findMine(drag.id); if (!re) return;
      if (!drag.moved && Math.abs(p.x - drag.sx) < 2) return;
      drag.moved = true;
      var nw = clamp(Math.round(drag.ow + (drag.side === 'r' ? rd : -rd)), TEXT_MIN, TEXT_MAX);
      re.w = nw; if (drag.side === 'l') re.x = Math.round(drag.ox + drag.ow - nw); // the left handle keeps the right edge still
      var rel = drag.it.el; rel.style.width = nw + 'px'; rel.style.maxWidth = 'none'; rel.style.left = re.x + 'px';
      overlay(); return;
    }
    if (drag.kind === 'erase') eraseAt(toWorld(p.x, p.y));
  }
  function onUp(e) {
    delete ptrs[e.pointerId];
    if (gesture) { if (Object.keys(ptrs).length < 2) gesture = null; drag = null; return; }
    var d = drag; drag = null; root.classList.remove('panning');
    if (!d) return;
    if (d.kind === 'pen') {
      liveInk.innerHTML = '';
      if (e.type === 'pointercancel') return;
      var pts = simplify(d.pts, 0.6 / cam.z);
      if (pts.length === 2) pts = [pts[0], pts[1], pts[0] + 0.5, pts[1]];
      addStroke(pts);
    } else if (d.kind === 'move') {
      if (d.moved) { var en = findMine(d.id); if (en) en.u = now(); commit(d.before); select(d.it.key); }
      else if (d.it.e.k === 'n' && now() - (lastTap.t || 0) < 400 && lastTap.k === d.it.key) editNote(d.it, false);
      lastTap = { k: d.it.key, t: now() };
    } else if (d.kind === 'resize') {
      root.classList.remove('resizing');
      if (d.moved) { var rz = findMine(d.id); if (rz) rz.u = now(); commit(d.before); select(d.it.key); }
    } else if (d.kind === 'erase' && d.hit) commit(d.before);
  }
  var lastTap = {};
  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp);
  view.addEventListener('pointercancel', onUp);
  view.addEventListener('pointerleave', function () { curEl.classList.remove('on'); if (hov) { hov = null; overlay(); } });
  view.addEventListener('dblclick', function (e) {
    var p = viewPt(e), w = toWorld(p.x, p.y), h = hitTest(w.x, w.y);
    if (h && h.own && h.e.k === 'n' && !editing) editNote(h, false);
  });
  view.addEventListener('contextmenu', function (e) { if (tool !== 'pick') e.preventDefault(); });
  root.addEventListener('pointerleave', function () { engaged = false; });
  var wheelHintT = 0;
  view.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); stopFly(); var p = viewPt(e); zoomAt(p.x, p.y, Math.exp(-clamp(e.deltaY, -60, 60) * 0.012)); return; }
    if (!engaged) { wheelEl.classList.add('on'); clearTimeout(wheelHintT); wheelHintT = setTimeout(function () { wheelEl.classList.remove('on'); }, 1100); return; }
    e.preventDefault(); stopFly();
    var k = e.deltaMode === 1 ? 16 : 1;
    if (e.shiftKey && !e.deltaX) { cam.x -= e.deltaY * k; } else { cam.x -= e.deltaX * k; cam.y -= e.deltaY * k; }
    apply();
  }, { passive: false });

  // ---------- keyboard
  root.addEventListener('keydown', function (e) {
    if (e.target.closest('input,textarea') || e.altKey) return;
    var k = e.key, cmd = e.metaKey || e.ctrlKey, onView = e.target === view;
    if (cmd && onView && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(e.shiftKey); return; }
    if (cmd && onView && k === 'y') { e.preventDefault(); undo(true); return; }
    if (cmd) return;
    if (!onView && (k === ' ' || k === 'Enter' || k === 'Delete' || k === 'Backspace' || k === 'Escape')) return;
    if (k === ' ') { e.preventDefault(); if (!space) { space = true; root.classList.add('spacey'); } return; }
    var T = { v: 'pick', h: 'hand', p: 'pen', b: 'pen', t: 'note', s: 'note', n: 'note', e: 'erase' }[k.toLowerCase()];
    if (T) { setTool(T); return; }
    if (k === 'ArrowRight' || k === ']' || k === 'PageDown') { e.preventDefault(); step(1); return; }
    if (k === 'ArrowLeft' || k === '[' || k === 'PageUp') { e.preventDefault(); step(-1); return; }
    if (k === '!' || (k === '1' && e.shiftKey)) { fitAll(); return; }
    if (k === '+' || k === '=') { zoomAt(vw() / 2, vh() / 2, 1.25); return; }
    if (k === '-' || k === '_') { zoomAt(vw() / 2, vh() / 2, 0.8); return; }
    if (k === 'Escape') { if (touring) tour(false); select(null); return; }
    if ((k === 'Delete' || k === 'Backspace') && sel && byKey[sel] && byKey[sel].own) { e.preventDefault(); deleteMine(byKey[sel].e.id); return; }
    if (k === 'Enter' && sel && byKey[sel] && byKey[sel].own && byKey[sel].e.k === 'n') { e.preventDefault(); editNote(byKey[sel], false); }
  });
  root.addEventListener('keyup', function (e) { if (e.key === ' ') { space = false; root.classList.remove('spacey'); } });
  /* Hold Space to grab and move the board, like FigJam, wherever focus is on the page (a tool button, the page itself),
     except while typing in a note or the name field. Stopping the default also keeps Space from pressing a focused button. */
  function typing(t) { return t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]'); }
  document.addEventListener('keydown', function (e) {
    if (e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    e.preventDefault();
    if (!space) { space = true; root.classList.add('spacey'); }
  }, true);
  document.addEventListener('keyup', function (e) {
    if (e.key !== ' ' || typing(e.target)) return;
    e.preventDefault(); space = false; root.classList.remove('spacey');
  }, true);
  window.addEventListener('blur', function () { space = false; root.classList.remove('spacey'); });
  /* Tab brings the focus ring back for keyboard users. */
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') root.classList.remove('ptr-focus'); }, true);
  view.addEventListener('blur', function () { root.classList.remove('ptr-focus'); });

  // ---------- chrome events
  tools.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) setTool(b.dataset.tool);
    else if (b.dataset.a === 'undo') undo(false);
    else if (b.dataset.a === 'redo') undo(true);
  });
  sub.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ink) ink = +b.dataset.ink;
    if (b.dataset.size) size = +b.dataset.size;
    if (b.dataset.nc) noteC = +b.dataset.nc;
    buildSub();
  });
  $('.db-zoom').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    stopFly();
    if (b.dataset.z === 'fit') fitAll(); else zoomAt(vw() / 2, vh() / 2, b.dataset.z === '+' ? 1.25 : 0.8);
  });
  $('.db-pnav').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b === exitBtn) { tour(false); return; }
    if (touring) tour(false);
    step(+b.dataset.n);
  });
  tourBtn.addEventListener('click', function () { tour(!touring); });
  function setList(o) { root.classList.toggle('list-open', o); listBtn.setAttribute('aria-expanded', String(o)); }
  listBtn.addEventListener('click', function () { var o = !root.classList.contains('list-open'); if (o) openPop(false); setList(o); });
  $('.db-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filter = b.dataset.f;
    root.querySelectorAll('.db-seg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    renderList(); syncNav();
  });
  list.addEventListener('click', function (e) {
    var li = e.target.closest('li[data-k]'); if (!li) return;
    var key = li.dataset.k, it = byKey[key], act = e.target.closest('[data-act]');
    if (touring) tour(false);
    if (!act) { select(key, 'replay'); if (mm(SHEET)) { root.classList.remove('list-open'); listBtn.setAttribute('aria-expanded', 'false'); } return; }
    var a = act.dataset.act;
    if (a === 'del' && it && it.own) deleteMine(it.e.id);
    else if (a === 'report') report(key);
    else if (a === 'like') toggleLike(key);
    else if (a === 'remove' || a === 'restore' || a === 'keep' || a === 'pick' || a === 'unpick') moderate(a, key);
  });
  list.addEventListener('pointerover', function (e) {
    var li = e.target.closest('li[data-k]'), k = li ? li.dataset.k : null;
    if (k !== hov && k !== sel) { hov = k; overlay(); }
  });
  list.addEventListener('pointerleave', function () { hov = null; overlay(); });
  var rowRaf = 0;
  list.addEventListener('scroll', function () { if (rowRaf) return; rowRaf = requestAnimationFrame(function () { rowRaf = 0; drawRows(); }); }, { passive: true });
  avs.addEventListener('click', function (e) {
    var b = e.target.closest('[data-u]'); if (!b) return;
    var mine = items.filter(function (it) { return it.uid === b.dataset.u; });
    if (!mine.length) return;
    select(mine[mine.length - 1].key);
    frame(unionBox(mine), { maxZ: 1.6 });
  });

  // name popover
  function openPop(o) {
    if (owner) return;
    pop.hidden = !o; meBtn.setAttribute('aria-expanded', String(o));
    pop.querySelector('.db-err').hidden = true;
    if (o) { setList(false); nameIn.value = me.name; setTimeout(function () { nameIn.focus(); nameIn.select(); }, 0); }   // the list sheet sat over the popover on small phones
  }
  meBtn.addEventListener('click', function () { openPop(pop.hidden); });
  function saveName() {
    var n = cleanName(nameIn.value), err = pop.querySelector('.db-err');
    if (n && (!clean(n) || RESERVED.test(n))) { err.textContent = RESERVED.test(n) ? 'That name is reserved. Try another.' : 'That name didn’t pass the word filter.'; err.hidden = false; return; }
    me.name = n; lsSet(LS_NAME, n); openPop(false);
    for (var k in nodes) if (k.indexOf(uid + ':') === 0) nodes[k].sig = '';
    persist(); render();
    hint(n ? 'Thanks, ' + n + '! Your name now shows on your things.' : 'Name removed. Your things show as Anonymous.');
  }
  pop.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'ok') saveName(); else openPop(false); });
  nameIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveName(); } if (e.key === 'Escape') openPop(false); });
  document.addEventListener('pointerdown', function (e) { if (!pop.hidden && !pop.contains(e.target) && !meBtn.contains(e.target)) openPop(false); });

  // ---------- reports and moderation
  function report(key) {
    if (!shared || !db || !repReady || myReports.indexOf(key) > -1) return;
    myReports = myReports.concat(key).slice(-100);
    saveMarks().catch(function () { hint('Couldn’t send the report. Try again in a moment.', true); });
    render();
    hint('Reported. It’s hidden for you, and hides for everyone after ' + HIDE_AT + ' reports until Jared reviews it.');
  }
  // my reports and hearts share one small doc per visitor (reports/<me>: k = reported, l = liked)
  function saveMarks() { return db.doc('reports/' + uid).set({ k: myReports, l: myLikes, at: now() }); }
  function toggleLike(key) {
    var it = byKey[key];
    if (!shared || !db || !repReady || !it || it.own || it.starter) return;
    var on = myLikes.indexOf(key) < 0;
    myLikes = on ? myLikes.concat(key).slice(-500) : myLikes.filter(function (k) { return k !== key; });
    likesBy[uid] = myLikes;
    saveMarks().catch(function () { hint('Couldn’t save your heart. Try again in a moment.', true); });
    render();
    if (on) popHeart();
  }
  function popHeart() { var h = selEl.querySelector('.db-heart'); if (!h || reduce) return; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
  selEl.addEventListener('pointerdown', function (e) { if (e.target.closest('.db-heart')) e.stopPropagation(); });
  selEl.addEventListener('click', function (e) { if (e.target.closest('.db-heart:not([disabled])') && sel) toggleLike(sel); });
  function moderate(a, key) {
    if (!owner || !db || !modReady) return;
    var keep = mod.keep.slice(), hide = mod.hide.slice(), rm = function (arr) { return arr.filter(function (k) { return k !== key; }); };
    if (a === 'remove') { hide = rm(hide).concat(key); keep = rm(keep); }
    if (a === 'restore') { hide = rm(hide); keep = rm(keep).concat(key); }
    if (a === 'keep') keep = rm(keep).concat(key);
    var pick = mod.pick.filter(function (k) { return k !== key; });
    if (a === 'pick') pick.push(key);
    mod = { owner: uid, keep: keep.slice(-2000), hide: hide.slice(-2000), pick: pick.slice(-500) };
    if (a === 'pick') hint('Picked! It now shows a Jared’s Pick badge for everyone.');
    db.doc('boardmeta/mod').set({ owner: uid, keep: mod.keep, hide: mod.hide, pick: mod.pick, at: now() }).catch(function () { hint('Couldn’t save that. Try again.', true); });
    render();
  }

  // ---------- shared storage (the preview's database)
  var saveTimer = 0, saving = false, again = false;
  var dirty = false;
  function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = 0; save(); }, 600); }
  function save() {
    if (!db || !ready) { dirty = true; return; }
    dirty = false;
    if (saving) { again = true; return; }
    saving = true;
    var e = me.e.filter(function (x) { return x.t !== '\u200b' && mod.hide.indexOf(uid + ':' + x.id) < 0; });
    var body = { name: owner ? 'Jared' : me.name, at: now(), e: serialize(e) };
    db.doc('doodles/' + uid).set(body).then(function () {
      conf = {}; e.forEach(function (x) { conf[x.id] = 1; }); persistLocalOnly();
    }).catch(function (err) {
      hint(err && err.code === 'quota_exceeded' ? 'The board is full right now. Jared has been told.' : 'Couldn’t save just now. It’ll retry.', true);
      setTimeout(queueSave, 5000);
    }).then(function () { saving = false; if (again) { again = false; save(); } });
    if (owner && modReady && mod.owner !== uid) { mod.owner = uid; db.doc('boardmeta/mod').set({ owner: uid, keep: mod.keep, hide: mod.hide, pick: mod.pick, at: now() }).catch(function () {}); }
  }
  window.addEventListener('pagehide', function () { if (saveTimer) { clearTimeout(saveTimer); save(); } });
  function mergeMine(data) { // server copy of my doc vs. what this browser has
    var srv = data ? cleanDoc(data).e : [], local = {}, out = [], ids = {};
    me.e.forEach(function (e) { local[e.id] = e; });
    srv.forEach(function (s) {
      ids[s.id] = 1;
      if (delPending[s.id]) return;
      var l = local[s.id];
      out.push(l && (l.u || 0) >= (s.u || 0) ? l : s);
    });
    me.e.forEach(function (l) { if (!ids[l.id] && !conf[l.id]) out.push(l); }); // never saved yet: keep
    out.sort(function (a, b) { return a.at - b.at; });
    var changed = JSON.stringify(serialize(out)) !== JSON.stringify(serialize(me.e));
    me.e = out; conf = {}; Object.keys(ids).forEach(function (id) { conf[id] = 1; });
    for (var dp in delPending) if (!ids[dp]) delete delPending[dp]; // keep waiting until the delete has landed
    if (!owner && data && cleanName(data.name) && !me.name) { me.name = cleanName(data.name); lsSet(LS_NAME, me.name); }
    persistLocalOnly();
    return changed || me.e.some(function (e) { return !ids[e.id]; });
  }
  // the site's own board server (live site). It looks like the preview's database to the code above:
  // doc(path).set(), collection/doc onSnapshot(). Changes are picked up by polling a cheap revision number.
  function siteBoard(base) {
    var A = 'abcdefghijklmnopqrstuvwxyz0123456789';
    var rnd = function (n) { var a = new Uint8Array(n), o = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) o += A[a[i] % 36]; return o; };
    var id = lsGet(LS_UID) || '', tok = lsGet(LS_TOK) || '';
    if (!/^[a-z0-9]{12,32}$/.test(id)) { id = rnd(20); lsSet(LS_UID, id); }
    if (!/^[a-z0-9]{24,64}$/.test(tok)) { tok = rnd(40); lsSet(LS_TOK, tok); }
    var modKey = lsGet(LS_MOD) || '', rev = null, last = null, timer = 0, misses = 0, active = now();
    var subs = { doodles: [], reports: [], mod: [] };
    var meta = { fromCache: false };
    function deliver() {
      if (!last) return;
      var coll = function (o) { return { docs: Object.keys(o || {}).map(function (k) { var v = o[k]; return { id: k, exists: true, data: function () { return v; } }; }), metadata: meta }; };
      var d = coll(last.doodles), r = coll(last.reports), m = { exists: !!last.mod, data: function () { return last.mod || {}; }, metadata: meta };
      subs.doodles.forEach(function (f) { f[0](d); });
      subs.reports.forEach(function (f) { f[0]({ docs: r.docs.map(function (x) { var v = x.data(), o = Array.isArray(v) ? { k: v } : v || {}; return { id: x.id, exists: true, data: function () { return o; } }; }), metadata: meta }); });
      subs.mod.forEach(function (f) { f[0](m); });
    }
    function get() { return fetch(base + (rev === null ? '' : '?rev=' + rev), { cache: 'no-store' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); }); }
    function poll() {
      clearTimeout(timer); timer = 0;
      get().then(function (j) { misses = 0; if (!j.same) { last = j; rev = j.rev; deliver(); } })
        .catch(function () { if (++misses === 3) subs.doodles.forEach(function (f) { if (f[1]) f[1](); }); })
        .then(later);
    }
    function later() { // every 10s while someone's here, every 30s after 3 quiet minutes, paused in a hidden tab
      clearTimeout(timer); timer = 0;
      if (document.hidden) return;
      timer = setTimeout(poll, now() - active > 180000 ? 30000 : 10000);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { active = now(); poll(); } else { clearTimeout(timer); timer = 0; } });
    ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { window.addEventListener(ev, function () { active = now(); }, { passive: true }); });
    function post(op, data) {
      var h = { 'content-type': 'application/json' }; if (modKey) h['x-board-admin'] = modKey;
      return fetch(base, { method: 'POST', headers: h, body: JSON.stringify({ op: op, uid: id, tok: tok, data: data }), keepalive: JSON.stringify(data || {}).length < 60000 })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw { code: j.code || 'http_' + r.status }; setTimeout(poll, 300); return j; }); });
    }
    var opFor = function (path) { return path.indexOf('doodles/') === 0 ? 'doodles' : path.indexOf('reports/') === 0 ? 'reports' : path === 'boardmeta/mod' ? 'mod' : ''; };
    var db = {
      doc: function (path) { return {
        set: function (body) { var op = opFor(path); return op ? post(op, body) : Promise.reject({ code: 'bad_path' }); },
        onSnapshot: function (fn, err) { if (path === 'boardmeta/mod') { subs.mod.push([fn, err]); deliver(); } return function () {}; }
      }; },
      collection: function (name) { return {
        onSnapshot: function (fn, err) { if (subs[name]) { subs[name].push([fn, err]); deliver(); } return function () {}; }
      }; }
    };
    return {
      id: id, db: db,
      open: function () { return get().then(function (j) { if (typeof j.rev !== 'number') throw 0; last = j; rev = j.rev; }); },
      whoami: function () { return modKey ? post('whoami').then(function (j) { return !!j.owner; }, function () { return false; }) : Promise.resolve(false); },
      setKey: function (k) { modKey = k || ''; if (modKey) lsSet(LS_MOD, modKey); else try { localStorage.removeItem(LS_MOD); } catch (e) {} },
      go: later
    };
  }
  function start(d, id, isOwner) {
    db = d; uid = String(id).replace(/[^\w-]/g, '').slice(0, 80) || 'me'; owner = !!isOwner; shared = true;
    for (var k in nodes) { nodes[k].el.remove(); } nodes = {}; for (var r2 in rows) rows[r2].el.remove(); rows = {};
    liveBadge.textContent = 'Live'; liveBadge.classList.remove('local'); liveBadge.title = 'Everyone sees the same board';
    if (intro) intro.textContent = 'Draw something or write a message. Everyone who visits sees the same board, and each doodle is signed with its maker’s name. Click anything in the list to fly to it.';
    if (foot) foot.innerHTML = '<span>Live board: new doodles show up for everyone within a few seconds.</span><span>Keep it kind. Anything reported twice is hidden until Jared reviews it.</span>';
    render();
    loadT = setTimeout(function () { if (!firstData) hint('The shared board is slow to load. Showing what’s here so far.', true); }, 10000);
    db.collection('doodles').onSnapshot(function (snap) {
      var fromCache = snap.metadata && snap.metadata.fromCache, mineDoc = null, next = {};
      (snap.docs || []).forEach(function (s) {
        if (!s.exists) return;
        if (s.id === uid) mineDoc = s.data();
        else next[s.id] = cleanDoc(s.data());
      });
      others = next;
      var needSave = false;
      if (!fromCache) { needSave = mergeMine(mineDoc); if (!ready) { ready = true; clearTimeout(loadT); } }
      var wasFirst = !firstData;
      render({ announce: true });
      if (!fromCache && !firstData) { firstData = true; if (!touched) startView(); }
      if (needSave || (wasFirst && dirty)) queueSave();
    }, function () { hint('Lost the connection to the shared board. Your doodles are kept in this browser.', true); });
    db.doc('boardmeta/mod').onSnapshot(function (s) {
      var dd = s.exists ? s.data() : {};
      mod = { owner: typeof dd.owner === 'string' ? dd.owner.slice(0, 80) : '', keep: keyList(dd.keep, 2000), hide: keyList(dd.hide, 2000), pick: keyList(dd.pick, 500) };
      if (!(s.metadata && s.metadata.fromCache)) modReady = true;
      render();
    }, function () {});
    db.collection('reports').onSnapshot(function (snap) {
      var next = {}, hearts = {};
      (snap.docs || []).forEach(function (s) { if (!s.exists) return; var d = s.data() || {}; next[s.id] = keyList(d.k, 100); hearts[s.id] = keyList(d.l, 500); });
      reports = next; myReports = next[uid] || myReports; likesBy = hearts; myLikes = hearts[uid] || myLikes; likesBy[uid] = myLikes;
      if (!(snap.metadata && snap.metadata.fromCache)) repReady = true;
      render();
    }, function () {});
  }
  function connect() {
    var c = window.claude;
    if (c && typeof c.use === 'function') { // the Claude preview
      Promise.all([c.use('db'), c.use('user')]).then(function (r) {
        var d = r[0], u = r[1];
        if (!d || !u) return;
        return Promise.all([u.id(), u.isOwner()]).then(function (v) { if (v[0]) start(d, v[0], v[1]); });
      }).catch(function () {});
      return;
    }
    if (!/^https?:$/.test(location.protocol) || !window.fetch || !window.crypto || !crypto.getRandomValues) return;
    var site = siteBoard(new URL('api/board', location.origin + '/').href);
    site.open().then(function () {
      var asked = location.hash === '#mod';
      if (asked) { // Jared's moderator sign-in: doodle-board#mod, then type the key once
        history.replaceState(null, '', location.pathname + location.search);
        var k = window.prompt('Moderator key for the Doodle Board (leave empty to sign out):', '');
        if (k !== null) site.setKey(k.trim());
      }
      // doodles made back when the board said "Your doodles stay in this browser" are never uploaded:
      // the first time this browser joins the shared board they're set aside here, privately
      if (!lsGet(LS_JOINED)) {
        if (me.e.length) { lsSet(LS + '-private', lsGet(LS) || ''); me.e = []; undoS = []; redoS = []; syncUndo(); persistLocalOnly(); }
        lsSet(LS_JOINED, '1');
      }
      return site.whoami().then(function (isOwner) {
        if (asked && !isOwner && lsGet(LS_MOD)) { site.setKey(''); hint('That moderator key didn’t work.', true); }
        else if (asked && isOwner) hint('Signed in as the board’s owner. You can Remove or Keep anything.');
        start(site.db, site.id, isOwner);
        site.go();
      });
    }).catch(function () {}); // no server yet: stay in this-browser mode
  }

  // ---------- start
  setTool('pen');
  syncUndo();
  render();
  var sized = false, wasW = 0;
  function firstFit() { if (sized || !view.clientWidth) return; sized = true; wasW = view.clientWidth; startView(); }
  // the board got wider or narrower: what was in the middle stays in the middle
  function keepMiddle() { var w = view.clientWidth; if (w && wasW && w !== wasW) { cam.x += (w - wasW) / 2; apply(); } if (w) wasW = w; }
  if (window.ResizeObserver) new ResizeObserver(function () { if (!sized) firstFit(); else { keepMiddle(); overlay(); } }).observe(view);
  else { firstFit(); window.addEventListener('resize', overlay); }
  firstFit();
  if (!sized) apply();
  setInterval(function () { drawRows(); overlay(); syncNav(); }, 60000);
  connect();
})();
