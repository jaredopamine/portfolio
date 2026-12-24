/* Doodle Board's shared storage on Cloudflare Pages, served at /api/board.
   Setup (once, in the Cloudflare dashboard): bind a D1 database to this Pages project as DB.
   Optional secret BOARD_ADMIN_KEY: Jared's moderator key (opened with doodle-board#mod).
   Until DB is bound, GET answers 503 and the board keeps working in this-browser-only mode.

   GET  /api/board[?rev=N]  -> { rev, doodles: {uid: doc}, reports: {uid: {k: reported, l: liked}}, mod } or { rev, same: true }
   POST /api/board          <- { op: 'doodles' | 'reports' | 'mod' | 'whoami', uid, tok, data }
   Every visitor gets a random id and a private token kept in their browser; only that token can
   change that visitor's doodles. Writes are rate-limited per network, sizes are capped, and notes
   and names go through the same word filter the page uses. */

const MAX_DOC = 200000, MAX_ENTRIES = 200, MAX_NOTE = 140, MAX_STROKES = 80;
const MAX_PEOPLE = 400, MAX_TOTAL = 3000000;
const WRITES_PER_10MIN = 60, NEW_PEOPLE_PER_DAY = 6;
const KEY_RE = /^[\w-]{1,80}:[a-z0-9]{3,16}$/;
const UID_RE = /^[a-z0-9]{12,32}$/, TOK_RE = /^[a-z0-9]{24,64}$/;
const RESERVED = /jared|owner|admin|moderator|claude/i;
const SIZES = [2, 4, 9];

// Same word lists as js/passby.js (ROT13 so they don't sit in plain text).
const rot = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
const BAD_ANY = 'shpx fuvg phag avtt ovgpu juber ergneq snttbg cbea chffl jnax qvyqb uvgyre xvyylbhefrys pbpxfhpx zbgures'.split(' ').map(rot);
const BAD_WORD = 'snt sntf fcvp puvax xvxr qvpx pbpx phz encr encrq encvfg fyhg gvgf ahqr ahqrf xlf xzf frk frkl nff nffubyr cravf anmv'.split(' ').map(rot);
function squash(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't');
}
function clean(s) {
  const t = squash(s), flat = t.replace(/[^a-z]/g, '');
  if (BAD_ANY.some(w => flat.includes(w))) return false;
  return !t.split(/[^a-z]+/).some(w => BAD_WORD.includes(w));
}

const num = (v, lo, hi) => { v = +v; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0; };
const cleanName = n => typeof n === 'string' ? n.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '';
function cleanEntry(o) {
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(o.id)) return null;
  const at = num(o.at, 0, 9e15), u = num(o.u, 0, 9e15) || at;
  if (o.k === 'n') {
    const t = typeof o.t === 'string' ? o.t.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, MAX_NOTE) : '';
    if (!t.trim() || !clean(t)) return null;
    const e = { id: o.id, k: 'n', at, u, x: Math.round(num(o.x, -1e5, 1e5)), y: Math.round(num(o.y, -1e5, 1e5)), t, c: num(o.c, 0, 4) | 0 };
    if (+o.w) e.w = Math.round(num(o.w, 48, 640)); // text box width, set by resizing on the board
    return e;
  }
  if (o.k === 'd' && Array.isArray(o.s)) {
    const s = [];
    for (const st of o.s.slice(0, MAX_STROKES)) {
      if (!st || typeof st.p !== 'string' || st.p.length > 16000 || !/^[-\d. ]+$/.test(st.p)) continue;
      s.push({ p: st.p.trim(), c: num(st.c, 0, 4) | 0, w: SIZES.includes(+st.w) ? +st.w : 4 });
    }
    if (!s.length) return null;
    return { id: o.id, k: 'd', at, u, tx: Math.round(num(o.tx, -1e5, 1e5)), ty: Math.round(num(o.ty, -1e5, 1e5)), s };
  }
  return null;
}
const keyList = (a, max) => Array.isArray(a) ? a.filter(k => typeof k === 'string' && KEY_RE.test(k)).slice(-max) : [];

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
const fail = (code, status) => json({ code }, status);
async function sha(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
function same(a, b) { // constant-time compare for the moderator key
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

let tablesReady = false;
async function setup(db) {
  if (tablesReady) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS people (uid TEXT PRIMARY KEY, tok TEXT NOT NULL, net TEXT, at INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS doodles (uid TEXT PRIMARY KEY, body TEXT NOT NULL, size INTEGER NOT NULL, at INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS reports (uid TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS hits (net TEXT, at INTEGER)'),
    db.prepare('CREATE INDEX IF NOT EXISTS hits_net ON hits (net, at)'),
    db.prepare('CREATE INDEX IF NOT EXISTS people_net ON people (net, at)')
  ]);
  tablesReady = true;
}
async function getRev(db) {
  const r = await db.prepare("SELECT v FROM meta WHERE k = 'rev'").first();
  return r ? +r.v || 0 : 0;
}
const bump = db => db.prepare("INSERT INTO meta (k, v) VALUES ('rev', '1') ON CONFLICT(k) DO UPDATE SET v = CAST(v AS INTEGER) + 1");

export async function onRequestGet({ request, env }) {
  const db = env.DB;
  if (!db) return fail('not_set_up', 503);
  await setup(db);
  const rev = await getRev(db), asked = new URL(request.url).searchParams.get('rev');
  if (asked !== null && +asked === rev) return json({ rev, same: true });
  const [d, r, m] = await Promise.all([
    db.prepare('SELECT uid, body FROM doodles').all(),
    db.prepare('SELECT uid, body FROM reports').all(),
    db.prepare("SELECT v FROM meta WHERE k = 'mod'").first()
  ]);
  const doodles = {}, reports = {};
  for (const row of d.results || []) { try { doodles[row.uid] = JSON.parse(row.body); } catch (e) {} }
  for (const row of r.results || []) { try { reports[row.uid] = JSON.parse(row.body); } catch (e) {} }
  let mod = null; try { mod = m ? JSON.parse(m.v) : null; } catch (e) {}
  return json({ rev, doodles, reports, mod });
}

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return fail('not_set_up', 503);
  if (+(request.headers.get('content-length') || 0) > MAX_DOC + 4000) return fail('too_big', 413);
  let msg; try { msg = JSON.parse(await request.text()); } catch (e) { return fail('bad_request', 400); }
  if (!msg || typeof msg !== 'object') return fail('bad_request', 400);
  const { op, uid, tok, data } = msg;
  const admin = !!env.BOARD_ADMIN_KEY && same(request.headers.get('x-board-admin') || '', env.BOARD_ADMIN_KEY);
  if (op === 'whoami') return json({ owner: admin });
  if (!UID_RE.test(uid || '') || !TOK_RE.test(tok || '')) return fail('bad_request', 400);
  await setup(db);

  // rate limit per network (the address is hashed, never stored as is)
  const t = Date.now();
  const net = await sha((request.headers.get('cf-connecting-ip') || 'unknown') + '|' + (env.BOARD_SALT || 'doodle-board'));
  if (!admin) {
    const h = await db.prepare('SELECT COUNT(*) AS n FROM hits WHERE net = ? AND at > ?').bind(net, t - 600000).first();
    if (h && h.n >= WRITES_PER_10MIN) return fail('rate_limited', 429);
  }
  const chores = [db.prepare('INSERT INTO hits (net, at) VALUES (?, ?)').bind(net, t)];
  if (Math.random() < 0.05) chores.push(db.prepare('DELETE FROM hits WHERE at < ?').bind(t - 86400000));

  // who is this: first write claims the id with its token; later writes must bring the same token
  const tokHash = await sha(tok), person = await db.prepare('SELECT tok FROM people WHERE uid = ?').bind(uid).first();
  if (person && person.tok !== tokHash) return fail('not_yours', 403);
  if (!person) {
    if (!admin) {
      const p = await db.prepare('SELECT COUNT(*) AS n FROM people WHERE net = ? AND at > ?').bind(net, t - 86400000).first();
      if (p && p.n >= NEW_PEOPLE_PER_DAY) return fail('rate_limited', 429);
      const all = await db.prepare('SELECT COUNT(*) AS n FROM people').first();
      if (all && all.n >= MAX_PEOPLE) return fail('quota_exceeded', 507);
    }
    chores.push(db.prepare('INSERT INTO people (uid, tok, net, at) VALUES (?, ?, ?, ?)').bind(uid, tokHash, net, t));
  }

  if (op === 'doodles') {
    let name = cleanName(data && data.name);
    if (admin) name = 'Jared'; else if (RESERVED.test(name) || !clean(name)) name = '';
    const e = [];
    for (const x of (data && Array.isArray(data.e) ? data.e : []).slice(0, MAX_ENTRIES)) { const c = cleanEntry(x); if (c) e.push(c); }
    if (!e.length) {
      await db.batch(chores.concat(db.prepare('DELETE FROM doodles WHERE uid = ?').bind(uid), bump(db)));
      return json({ ok: true });
    }
    const body = JSON.stringify({ name, at: t, e });
    if (body.length > MAX_DOC) return fail('too_big', 413);
    const tot = await db.prepare('SELECT COALESCE(SUM(size), 0) AS n FROM doodles WHERE uid != ?').bind(uid).first();
    if (!admin && tot && tot.n + body.length > MAX_TOTAL) return fail('quota_exceeded', 507);
    await db.batch(chores.concat(
      db.prepare('INSERT INTO doodles (uid, body, size, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET body = excluded.body, size = excluded.size, at = excluded.at').bind(uid, body, body.length, t),
      bump(db)));
    return json({ ok: true });
  }
  if (op === 'reports') {
    const body = JSON.stringify({ k: keyList(data && data.k, 100), l: keyList(data && data.l, 500) }); // reported, liked
    await db.batch(chores.concat(
      db.prepare('INSERT INTO reports (uid, body, at) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET body = excluded.body, at = excluded.at').bind(uid, body, t),
      bump(db)));
    return json({ ok: true });
  }
  if (op === 'mod') {
    if (!admin) return fail('not_owner', 403);
    const v = JSON.stringify({ owner: uid, keep: keyList(data && data.keep, 2000), hide: keyList(data && data.hide, 2000), pick: keyList(data && data.pick, 500) });
    await db.batch(chores.concat(
      db.prepare("INSERT INTO meta (k, v) VALUES ('mod', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(v),
      bump(db)));
    return json({ ok: true });
  }
  return fail('bad_request', 400);
}
