/* Dot (preview only): the dot from the JM logo drops out, grows into a ball, and rolls along the bottom of the screen.
   It talks now and then, falls asleep when you go idle, can be picked up and thrown around like a bouncy ball (it bounces off the edges of the screen),
   rolls off with "Gotta Roll!" when you open a case study, and goes back into the logo on a double-click.
   Never on case study pages. Off for reduced motion. */
(function () {
  try { sessionStorage.setItem('jm-gate-seen', '1'); } catch (e) {}   /* the logo gate plays once per visit */
  /* Launch once per visit. */
  var EVERY_LOAD = false;
  var DELAY = 3 * 60 * 1000;

  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  /* arriving on a case study after the ball rolled off: tell the page transition which way it went */
  (function () { try { var d = sessionStorage.getItem('jd-exit'); if (d) { sessionStorage.removeItem('jd-exit'); document.documentElement.classList.add('jd-exit-' + d); } } catch (e) {} })();
  /* fetch a case study as soon as someone points at it, so it opens while the ball rolls off instead of after */
  (function () {
    var done = {};
    function pre(e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
      if (u.origin !== location.origin || !/\/work\//.test(u.pathname) || done[u.pathname]) return;
      done[u.pathname] = 1; var l = document.createElement('link'); l.rel = 'prefetch'; l.href = u.href; document.head.appendChild(l);
    }
    ['pointerover', 'focusin', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, pre, { passive: true, capture: true }); });
  })();
  if (/\/work\//.test(location.pathname)) return;
  var R = document.documentElement, logoDot = document.querySelector('.navbar .nav-logo svg circle');
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  if (!EVERY_LOAD && ss.get('jm-dot-seen')) return;

  var small = matchMedia('(max-width: 640px)').matches, S = small ? 36 : 44, RAD = S * 18 / 40, DEG = 180 / Math.PI;
  // The cheeks, bridge and three freckles stay in place as the eyes change.
  var features = '<path fill="#fa9c90" d="M7.6 20q.5 2.6 3.1 3.1-2.6.5-3.1 3.1-.5-2.6-3.1-3.1Q7.1 22.6 7.6 20ZM32.4 20q.5 2.6 3.1 3.1-2.6.5-3.1 3.1-.5-2.6-3.1-3.1Q31.9 22.6 32.4 20Z"/>' +
    '<path fill="none" stroke="#fa9c90" stroke-width="1.55" stroke-linecap="round" d="M16 18.6Q20 15 24 18.6"/>' +
    '<g fill="#381a13"><path d="M9.4 14.8l2.6.6-1.9 1.8ZM30.6 14.8l-2.6.6 1.9 1.8Z"/><circle cx="18" cy="20" r=".7"/><circle cx="20" cy="20" r=".7"/><circle cx="22" cy="20" r=".7"/></g>';
  function pair(eye) {
    return '<g fill="#381a13"><g transform="translate(13 18.8)">' + eye + '</g><g transform="translate(27 18.8)">' + eye + '</g></g>';
  }
  var FACES = {
    idle: pair('<rect x="-3.6" y="-1.9" width="7.2" height="3.8" rx="1.9"/>'),
    happy: pair('<path class="s" d="M-2.8.7Q0-3 2.8.7"/>'),
    blink: pair('<path class="s" d="M-2.9 0h5.8"/>'),
    wow: pair('<path d="M0-4Q.8-.8 3.8 0Q.8.8 0 4Q-.8.8-3.8 0Q-.8-.8 0-4Z"/>'),
    sleep: pair('<path class="s" d="M-2.8 0Q0 2.8 2.8 0"/>'),
    love: pair('<path d="M0 3C-7-1-2-5 0-2C2-5 7-1 0 3Z"/>'),
    dizzy: pair('<path class="s" d="M0 0c1.4.2 1.3-1.6 0-1.6C-3-1.6-2.6 2.4.1 2.4C3.8 2.4 4-3 0-3"/>')
  };
  var el = document.createElement('div');
  el.className = 'jd'; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--s', S + 'px');
  el.innerHTML = '<div class="jd-say"></div><div class="jd-flip">' +
    '<svg class="jd-chute" viewBox="0 0 60 44"><path class="jd-can" d="M4 22C4 8 16 2 30 2s26 6 26 20c-4-3-8-3-13 0-4-3-9-3-13 0-4-3-9-3-13 0-5-3-9-3-13 0z"/><path d="M5 22L24 41M18 22L26 41M42 22L34 41M55 22L36 41" class="jd-str"/></svg>' +
    '<svg class="jd-bod" viewBox="0 0 40 40"><defs><radialGradient id="jdFoil" cx=".53" cy=".58" r=".58" fx=".56" fy=".74"><stop stop-color="#ffbe48"/><stop offset=".28" stop-color="#ef8a1c"/><stop offset=".57" stop-color="#c25a0c"/><stop offset=".79" stop-color="#87360e"/><stop offset=".92" stop-color="#ab4c16"/><stop offset="1" stop-color="#ffb362"/></radialGradient></defs>' +
    '<g class="jd-squish"><g class="jd-roll"><circle cx="20" cy="20" r="18" fill="url(#jdFoil)"/>' +
    '<path fill="#fff5d8" opacity=".93" d="M7 14Q11 3 23 5Q26 6 21 7Q13 8 10 15Q7 17 7 14Z"/><ellipse cx="26.5" cy="7.7" rx="1.5" ry="1.1" fill="#fff8df"/><path d="M19 35 Q30 36 34 25 Q30 33 19 35" fill="#ffe49e"/><path d="M6 22 Q6 29 12 32" stroke="#ffc770" stroke-width="1.2" fill="none"/><g class="jd-face"></g></g></g></svg></div>';
  var flip, say, face, roll, mood = '';

  /* ---------- state ---------- */
  var x = 0, y = 0, vx = 0, vy = 0, dir = 1, tx = 0, ang = 0, scale = 1, st = 'off', until = 0, last = 0, lastAct = Date.now(), lastTalk = 0, raf = 0, born = 0, s0 = .1, grow0 = 0, rollT = 0, rock = null;
  // The painted circle is inset two units on each side of its 40-unit SVG.
  var EDGE = RAD - S / 2, MAXV = 3600, hits = 0, airT = 0, curve = null, lastSpark = 0;
  var SPARK = ['#b75a31','#edae4a','#6d4029','#fa9c90','#ffda8f'];
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function vw() { return R.clientWidth || window.innerWidth; }
  /* touch screens: the very bottom edge belongs to the phone's own swipe-up gestures (home bar, browser toolbar), so a ball resting there
     was hard to pick up. It rests a little higher, clear of that strip. */
  var coarse = matchMedia('(pointer: coarse)').matches, LIFT = 0;
  if (coarse) { var pr = document.createElement('div'); pr.style.cssText = 'position:fixed;left:0;bottom:0;width:0;height:0;padding-bottom:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none'; document.documentElement.appendChild(pr); LIFT = Math.max(26, pr.offsetHeight + 14); pr.remove(); }
  function floorY() { return (window.visualViewport ? visualViewport.height : innerHeight) - S - EDGE - LIFT; }
  function place() {
    el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    flip.style.setProperty('--k', scale.toFixed(3)); roll.style.transform = 'rotate(' + ang.toFixed(1) + 'deg)';
  }
  function setMood(m) { if (m === mood) return; mood = m; face.innerHTML = features + FACES[m]; }
  function cls(c, on) { el.classList.toggle(c, !!on); }
  function retrig(c) { cls(c, 0); void el.offsetWidth; cls(c, 1); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function upright() { return Math.round(ang / 360) * 360; }

  /* ---------- talking ---------- */
  var sayT = 0;
  function talk(text, ms) {
    clearTimeout(sayT); say.style.width = ''; say.textContent = text; say.classList.remove('on'); void say.offsetWidth; say.classList.add('on');
    var rg = document.createRange(); rg.selectNodeContents(say);
    var rs = Array.prototype.slice.call(rg.getClientRects()), lo = Math.min.apply(null, rs.map(function (q) { return q.left; })), hi = Math.max.apply(null, rs.map(function (q) { return q.right; }));
    if (rs.length > 1 && isFinite(hi - lo)) say.style.width = Math.ceil(hi - lo + 25) + 'px';
    var w = say.offsetWidth, cx = x + S / 2, left = Math.max(8, Math.min(vw() - 8 - w, cx - w / 2));
    say.style.left = (left - x) + 'px'; say.style.setProperty('--tail', (cx - left) + 'px');
    lastTalk = Date.now(); sayT = setTimeout(function () { say.classList.remove('on'); }, ms || 3200);
  }
  function chatter() {
    var lines = ['you can pick me up!', 'double-click and I\'ll hop back into the logo', 'just rolling through'];
    if (document.querySelector('.work-card:not(.case-hero)')) lines.push('psst… hover a project card ✨');
    if (document.querySelector('.cm-tiles')) lines.push('have you opened Off The Clock yet?');
    if (document.querySelector('#cm-dance:not([hidden])')) lines.push('♪ I can bounce to this');
    if (document.querySelector('#cm-pokemon:not([hidden])')) lines.push('careful with the cards!');
    return pick(lines);
  }

  /* ---------- moves ---------- */
  var arc = null;
  function hop(to, ms, then) { arc = { x0: x, y0: y, x1: to.x, y1: to.y, k0: scale, k1: to.k, t0: performance.now(), ms: ms, h: Math.max(60, Math.abs(to.y - y) * 0.35), then: then }; st = 'arc'; }
  function settle() { cls('is-settle', 1); ang = upright(); setTimeout(function () { cls('is-settle', 0); }, 450); }
  function land(line) { unspin(); st = 'pause'; until = Date.now() + rnd(900, 1800); cls('is-chute', 0); retrig('is-squash'); settle(); setMood('happy'); if (line) talk(line, 2200); }
  function nextMove() {
    if (Math.random() < 0.16) { st = 'dance'; until = Date.now() + 2200; cls('is-dance', 1); setMood('happy'); return; }
    /* roll a whole number of turns, so the face ends upright */
    var C = 2 * Math.PI * RAD, lo = 12, hi = vw() - S - 12, want = rnd(lo, hi);
    dir = want > x ? 1 : -1;
    var n = Math.max(1, Math.round(Math.abs(want - x) / C));
    while (n > 0 && (x + dir * n * C < lo || x + dir * n * C > hi)) n--;
    if (!n) { dir = -dir; n = 1; }
    tx = x + dir * n * C; st = 'roll'; rollT = performance.now(); setMood('idle');
  }
  function leave() {
    st = 'leave'; vx = 900; scale = 1; y = floorY(); cls('is-dizzy', 0); dir = x + S / 2 < vw() / 2 ? -1 : 1;
    cls('is-dance', 0); cls('is-sleep', 0); cls('is-chute', 0); setMood('happy'); talk('Gotta Roll!', 1600);
    /* the case study opens straight away; the page transition carries the ball and bubble off the same way */
    ss.set('jd-exit', dir < 0 ? 'l' : 'r'); flip.style.viewTransitionName = 'jd-ball'; say.style.viewTransitionName = 'jd-say';
  }

  function tick(now) {
    if ((st === 'sleep' || st === 'pause' || st === 'gone') && now - last < 90) { raf = requestAnimationFrame(tick); return; }
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var fy = floorY();
    if (st === 'roll') {
      var dist = Math.abs(tx - x), ramp = Math.min(1, (now - rollT) / 400);
      var sp = (small ? 36 : 48) * (0.3 + 0.7 * ramp) * Math.min(1, 0.28 + dist / 45), step = Math.min(dist, sp * dt);
      x += dir * step; ang += dir * step / RAD * DEG; y = fy;
      if (Math.abs(tx - x) < 0.01) { x = tx; ang = upright(); st = 'rock'; rock = { t0: now, x: x, a: ang, d: dir }; }
    } else if (st === 'rock') {
      /* momentum carries it a little past, then it rocks side to side and settles */
      var t = (now - rock.t0) / 1000, off = rock.d * 11 * Math.exp(-t / 0.28) * Math.sin(2 * Math.PI * t / 0.46);
      ang = rock.a + off; x = rock.x + off / DEG * RAD; y = fy;
      if (t > 1.15) { ang = rock.a; x = rock.x; st = 'pause'; until = Date.now() + rnd(1500, 4000); if (Math.random() < 0.35) { setMood('blink'); setTimeout(function () { if (st === 'pause') setMood('idle'); }, 180); } }
    } else if (st === 'pause' || st === 'dance') {
      y = fy;
      if (Date.now() > until) { cls('is-dance', 0); if (Date.now() - lastTalk > 26000 && Math.random() < 0.45) talk(chatter()); nextMove(); }
      else if (Date.now() - lastAct > 25000 && st !== 'dance') { st = 'sleep'; cls('is-sleep', 1); setMood('sleep'); say.classList.remove('on'); }
    } else if (st === 'sleep') {
      y = fy;
    } else if (st === 'drop') {
      /* out of the logo: a little pop, then it falls, grows and bounces */
      if (grow0) { var k = Math.min(1, (now - grow0) / 1100); scale = s0 + (1 - s0) * (1 - Math.pow(1 - k, 3)); }
      var fl = fy + RAD * (1 - scale);           /* the floor, for a ball this size */
      vy += 1500 * dt; x += vx * dt; y += vy * dt; ang += vx * dt / (RAD * scale) * DEG;
      if (y >= fl) {
        y = fl;
        if (!grow0) grow0 = now;
        if (vy > 200) { ripple('b', vy * scale); vy = -vy * 0.55; vx *= 0.7; retrig('is-squash'); }
        else { vy = 0; vx *= 0.9; if (scale >= 0.999) { vx = 0; scale = 1; y = fy; dizzy(); } }
      }
      x = clamp(x, EDGE, vw() - S - EDGE);
    } else if (st === 'drag') {
      /* twirled while held: it spins up and throws off sparks */
      if (drag && drag.charged && now - drag.turnTime > 125) {
        // Coast forward to the next upright angle without storing a throw.
        var sign = drag.charged, distance = (360 - (ang * sign % 360) + 360) % 360;
        if (distance < 75) distance += 360;
        drag.coast = {start:now, from:ang, delta:sign * distance, ms:distance * 2.8};
        drag.charged = 0; drag.tw = []; drag.h = null;
        unspin(); setMood('idle'); flip.style.setProperty('--sway','0deg');
      }
      if (drag && drag.charged) { ang += drag.charged * 1100 * dt; sparkle(now, false); }
      else if (drag && drag.coast) {
        var coast = drag.coast, progress = Math.min(1, (now - coast.start) / coast.ms);
        ang = coast.from + coast.delta * (1 - Math.pow(1 - progress, 3));
        if (progress === 1) drag.coast = null;
      }
    } else if (st === 'throw') {
      /* bouncy ball: gravity, walls, ceiling and floor all bounce it back */
      vy += 2000 * dt;
      if (curve) {
        /* a twirled throw curves: the path keeps bending the way it was spun, fading out over about a second */
        var age = (now - curve.t0) / 1000, f = 2.2 * Math.exp(-age / 0.9) * curve.dir, ovx = vx;
        vx += -vy * f * dt; vy += ovx * f * dt;
        ang += curve.dir * 900 * Math.exp(-age / 1.2) * dt;
        if (age < 0.9) sparkle(now, true);
        if (age > 1.5) unspin();
      }
      x += vx * dt; y += vy * dt; ang += vx * dt / RAD * DEG;
      var R0 = EDGE, R1 = vw() - S - EDGE, imp = 0, side = '';
      if (x < R0) { x = R0; imp = Math.abs(vx); side = 'l'; vx = Math.abs(vx) * 0.78; }
      else if (x > R1) { x = R1; imp = Math.abs(vx); side = 'r'; vx = -Math.abs(vx) * 0.78; }
      if (y < EDGE) { y = EDGE; if (Math.abs(vy) > imp) { imp = Math.abs(vy); side = 't'; } vy = Math.abs(vy) * 0.7; }
      if (y >= fy) {
        y = fy; if (Math.abs(vy) > imp) { imp = Math.abs(vy); side = 'b'; }
        if (vy > 160) { vy = -vy * 0.68; vx *= 0.9; }
        else { vy = 0; vx *= Math.exp(-2.4 * dt); /* rolling to a stop */ }
      }
      if (imp > 260) { hits++; retrig('is-squash'); ripple(side, imp); if (hits === 3 && Math.random() < 0.5) talk(pick(['boing!', 'again!', 'hehe']), 1100); }
      if (y >= fy && vy === 0 && Math.abs(vx) < 14) {
        vx = 0; ang = upright();
        if (hits >= 7 || performance.now() - airT > 6000) dizzy();
        else land(hits > 1 ? pick(['that was fun', 'again! again!', 'boing']) : null);
      }
    } else if (st === 'fall') {
      vy = Math.min(vy + 120 * dt, 70); y += vy * dt; x += Math.sin(now / 420) * 18 * dt;
      flip.style.setProperty('--sway', (Math.sin(now / 420) * 9).toFixed(1) + 'deg');
      x = clamp(x, EDGE, vw() - S - EDGE);
      if (y >= fy) { y = fy; flip.style.setProperty('--sway', '0deg'); land(pick(['phew', 'nailed it', 'safe and sound'])); }
    } else if (st === 'drop2') {
      vy += 1600 * dt; y += vy * dt; if (y >= fy) { y = fy; land(); }
    } else if (st === 'leave') {
      y = fy;
      vx = Math.min(vx + 6000 * dt, 2600); x += dir * vx * dt; ang += dir * vx * dt / RAD * DEG;
      if (x < -S - 40 || x > vw() + 40) st = 'gone';
    } else if (st === 'arc') {
      var q = Math.min(1, (now - arc.t0) / arc.ms), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
      x = arc.x0 + (arc.x1 - arc.x0) * e; y = arc.y0 + (arc.y1 - arc.y0) * e - arc.h * Math.sin(Math.PI * q);
      if (arc.k1 != null) scale = arc.k0 + (arc.k1 - arc.k0) * e;
      if (q >= 1) { var f = arc.then; arc = null; f(); if (st === 'off') return; }
    }
    if (st === 'off') return;
    place(); raf = requestAnimationFrame(tick);
  }
  /* sparks off the rim while it spins (and a short trail behind a curveball) */
  function sparkle(now, trail) {
    if (now - lastSpark < (trail ? 50 : 38)) return; lastSpark = now;
    var cx = x + S / 2, cy = y + S / 2;
    for (var n = trail ? 1 : 2; n > 0; n--) {
      var a = Math.random() * Math.PI * 2, r0 = S * 0.42, d = trail ? rnd(10, 24) : rnd(28, 62), z = rnd(7, 14);
      var sp = document.createElement('i'); sp.className = 'jd-spark' + (Math.random() < 0.3 ? ' is-dot' : '');
      sp.style.cssText = 'left:' + (cx + Math.cos(a) * r0).toFixed(1) + 'px;top:' + (cy + Math.sin(a) * r0).toFixed(1) + 'px;--dx:' + (Math.cos(a) * d).toFixed(1) + 'px;--dy:' + (Math.sin(a) * d).toFixed(1) + 'px;--z:' + z.toFixed(1) + 'px;--c:' + pick(SPARK) + ';--r:' + Math.round(rnd(90, 260)) + 'deg';
      document.body.appendChild(sp); setTimeout(function (q) { return function () { q.remove(); }; }(sp), 720);
    }
  }
  function unspin() { curve = null; cls('is-spin', 0); }
  /* a ripple where the ball hits a surface: rings spread out along the wall, floor or ceiling it touched */
  function ripple(side, imp) {
    if (!side) return;
    var k = Math.max(0.45, Math.min(1.6, imp / 1400)), d = Math.round(S * (1.8 + 2 * k)), f = Math.round(d * 0.34);
    var cx = side === 'l' ? 0 : side === 'r' ? vw() : x + S / 2, cy = side === 't' ? 0 : side === 'b' ? floorY() + S + EDGE : y + S / 2;
    var v = side === 'l' || side === 'r', w = v ? f : d, h = v ? d : f;

    if(imp>540 && Element.prototype.animate){
      const start={l:0,r:Math.PI,t:Math.PI/2,b:-Math.PI/2}[side]
      for(let j=-2;j<=2;j++){
        const star=document.createElement('span'),a=start+j*.48,len=rnd(32,59)*k
        star.textContent='✦'
        star.setAttribute('aria-hidden','true')
        star.style.cssText='pointer-events:none;position:fixed;z-index:101;left:'+cx+'px;top:'+cy+'px;color:'+pick(SPARK)+';font-size:'+rnd(12,20)+'px'
        document.body.append(star)
        star.animate([{transform:'translate(-50%,-50%) scale(.5)'},{opacity:1,offset:.32},{transform:'translate('+Math.cos(a)*len+'px,'+Math.sin(a)*len+'px) rotate(140deg) scale(.2)',opacity:0}],{duration:420+j*25,easing:'ease-out'}).onfinish=()=>star.remove()
      }
    }
    var r = document.createElement('div'); r.className = 'jd-rip';
    r.style.cssText = 'left:' + (cx - w / 2).toFixed(1) + 'px;top:' + (cy - h / 2).toFixed(1) + 'px;width:' + w + 'px;height:' + h + 'px;--o:' + Math.min(1, 0.5 + k * 0.4).toFixed(2);
    var blob = function () { var q = function () { return 42 + Math.round(Math.random() * 16); }; return q() + '% ' + q() + '% ' + q() + '% ' + q() + '% / ' + q() + '% ' + q() + '% ' + q() + '% ' + q() + '%'; };
    var html = '<b></b>';
    for (var n = 0; n < 3; n++) html += '<i style="border-radius:' + blob() + ';border-width:' + [0, 0, 0, 0].map(function () { return (1.5 + Math.random() * 3.5).toFixed(1) + 'px'; }).join(' ') + ';--rt:' + Math.round(Math.random() * 8 - 4) + 'deg;--sc:' + (0.84 + Math.random() * 0.26).toFixed(2) + '"></i>';
    r.innerHTML = html;
    document.body.appendChild(r); setTimeout(function () { r.remove(); }, 1100);
  }
  function dizzy() {
    unspin(); st = 'dizzy'; settle(); retrig('is-squash');
    setTimeout(function () {
      if (st !== 'dizzy') return; setMood('dizzy'); cls('is-dizzy', 1); talk('Oh, I\'m Dizzy!', 2400);
      setTimeout(function () { if (st !== 'dizzy') return; cls('is-dizzy', 0); setMood('happy'); retrig('is-hop'); st = 'pause'; until = Date.now() + 1200; }, 2600);
    }, 250);
  }

  /* ---------- waking, petting, picking up ---------- */
  function poke() {
    lastAct = Date.now();
    if (st === 'sleep') { cls('is-sleep', 0); setMood('wow'); st = 'pause'; until = Date.now() + 1400; setTimeout(function () { setMood('happy'); talk(pick(['oh! you\'re back 👋', 'huh? I wasn\'t sleeping', 'welcome back!']), 2600); }, 450); }
  }
  ['pointermove', 'scroll', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) { window.addEventListener(ev, poke, { passive: true }); });

  /* while the ball is held, a finger moving anywhere is the ball's, not a page scroll. Listened to only while it's held: a
     page-wide touchmove that can cancel scrolling makes the phone wait on the page before every scroll, which made it choppy */
  function holdTouch(e) { if (drag) e.preventDefault(); }
  var drag = null, clickT = 0, BUSY = { off: 1, arc: 1, drop: 1, dizzy: 1, leave: 1, gone: 1 };
  function down(e) {
    if (BUSY[st]) return;
    e.preventDefault(); poke(); el.setPointerCapture(e.pointerId);
    unspin();
    document.addEventListener('touchmove', holdTouch, { passive: false });
    drag = { dx: e.clientX - x, dy: e.clientY - y, sx: e.clientX, sy: e.clientY, moved: false, hist: [[e.timeStamp || performance.now(), e.clientX, e.clientY]], px: e.clientX, py: e.clientY, h: null, tw: [], charged: 0 };
  }
  function move(e) {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) {
      drag.moved = true; st = 'drag'; cls('is-dance', 0); cls('is-sleep', 0); cls('is-drag', 1); setMood('wow'); talk(pick(['whoa!', 'up we go!', 'hey!']), 1400);
    }
    if (!drag.moved) return;
    /* keep the last ~150ms of hand positions, stamped with when the pointer really moved (not when this busy page got round to it) */
    var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!evs.length) evs = [e];
    evs.forEach(function (q) {
      var tq = q.timeStamp || performance.now();
      drag.hist.push([tq, q.clientX, q.clientY]);
      /* how far the hand has turned lately: circling it around adds up, straight lines don't */
      var mx = q.clientX - drag.px, my = q.clientY - drag.py;
      if (mx * mx + my * my > 16) {
        var hd = Math.atan2(my, mx);
        if (drag.h !== null) { var dh = hd - drag.h; dh -= Math.round(dh / (2 * Math.PI)) * 2 * Math.PI; drag.tw.push([tq, dh]); if (Math.abs(dh) > .025) drag.turnTime = performance.now(); }
        drag.h = hd; drag.px = q.clientX; drag.py = q.clientY;
      }
    });
    while (drag.tw.length && drag.tw[drag.tw.length - 1][0] - drag.tw[0][0] > 900) drag.tw.shift();
    if (!drag.charged) {
      var turned = drag.tw.reduce(function (a, q) { return a + q[1]; }, 0);
      if (Math.abs(turned) > 4.7) {   /* about three quarters of a circle */
        drag.coast = null; drag.turnTime = performance.now(); drag.charged = turned > 0 ? 1 : -1; cls('is-spin', 1); setMood('happy');
        talk(pick(['charging up! ✨', 'ooh, sparkly!', 'I\'m spinning!']), 1400);
      }
    }
    var tN = drag.hist[drag.hist.length - 1][0]; while (drag.hist.length > 2 && tN - drag.hist[0][0] > 150) drag.hist.shift();
    var h0 = drag.hist[Math.max(0, drag.hist.length - 3)], h1 = drag.hist[drag.hist.length - 1], v = (h1[1] - h0[1]) / Math.max(8, h1[0] - h0[0]) * 1000;
    x = clamp(e.clientX - drag.dx, EDGE, vw() - S - EDGE); y = Math.max(EDGE, Math.min(floorY(), e.clientY - drag.dy));
    flip.style.setProperty('--sway', Math.max(-28, Math.min(28, -v / 40)).toFixed(1) + 'deg');
  }
  function releaseSpeed(d, tUp) {
    /* hand speed over the last 100ms before letting go; held still for a moment first means just drop it */
    var h = d.hist, last = h[h.length - 1];
    if (tUp - last[0] > 120) return null;
    var k = h.length - 1; while (k > 0 && tUp - h[k - 1][0] <= 100) k--;
    if (k === h.length - 1 && k > 0) k--;
    var first = h[k], dt = Math.max(16, last[0] - first[0]);
    return { vx: (last[1] - first[1]) / dt * 1000, vy: (last[2] - first[2]) / dt * 1000 };
  }
  function up(e) {
    if (!drag) return; var d = drag; drag = null; cls('is-drag', 0); document.removeEventListener('touchmove', holdTouch, { passive: false });
    if (d.moved) {
      flip.style.setProperty('--sway', '0deg');
      /* let go: it flies off with your hand's speed and bounces around the screen */
      var sp = releaseSpeed(d, (e && e.timeStamp) || performance.now());
      vx = sp ? clamp(sp.vx, -MAXV, MAXV) : 0; vy = sp ? clamp(sp.vy, -MAXV, MAXV) : 0;
      st = 'throw'; hits = 0; airT = performance.now(); setMood('wow');
      if (d.charged && sp && performance.now() - d.turnTime <= 125) { curve = { dir: d.charged, t0: performance.now() }; if (Math.hypot(vx, vy) > 500) talk(pick(['curveball!', 'nice throw!', 'great throw!']), 1300); }
      else { unspin(); if (Math.hypot(vx, vy) > 1400) talk(pick(['wheee!', 'yeet!', 'woooah']), 1300); }
      return;
    }
    if (clickT) { clearTimeout(clickT); clickT = 0; goHome(); return; }
    clickT = setTimeout(function () {
      clickT = 0; if (BUSY[st]) return;
      setMood('love'); retrig('is-hop'); talk(pick(['hehe', 'hi there!', '♥']), 1600);
      st = 'pause'; until = Date.now() + 1800;
    }, 260);
  }

  /* ---------- in and out of the logo ---------- */
  function logoPoint() { var r = logoDot.getBoundingClientRect(); if(!r.width)r=document.querySelector('.portrait').getBoundingClientRect(); return { x: r.left + r.width / 2 - S / 2, y: r.top + r.height / 2 - S / 2, d: r.width }; }
  function goHome() {
    if (!logoDot) return; if (!EVERY_LOAD) ss.set('jm-dot-home', '1');
    cls('is-dance', 0); cls('is-sleep', 0); setMood('happy'); talk('okay, back to the logo 👋', 1500);
    setTimeout(function () {
      say.classList.remove('on'); settle(); cls('is-top', 1); var p = logoPoint();
      hop({ x: p.x, y: p.y, k: Math.max(0.05, p.d / S) }, 900, function () { st = 'off'; R.classList.remove('jd-out'); el.remove(); cancelAnimationFrame(raf); });
    }, 900);
  }
  /* opening a case study while it's out: it rolls off first */
  document.addEventListener('click', function (e) {
    if (!el.isConnected || { off: 1, arc: 1, leave: 1, gone: 1 }[st] || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
    var u = new URL(a.href, location.href); if (u.origin !== location.origin || !/\/work\//.test(u.pathname)) return;
    leave();
  }, true);

  function start() {
    if (!logoDot) return;
    if (!EVERY_LOAD) { if (ss.get('jm-dot-home')) return; ss.set('jm-dot-seen', '1'); }
    lastAct = Date.now(); document.body.appendChild(el);
    /* phones: the Ask Jared button fills the middle of the bottom edge, so the ball rolls along just above it instead of over its label */
    var aj = small && document.querySelector('#mini-guide .mg-open');
    if (aj) LIFT = Math.max(LIFT, (parseFloat(getComputedStyle(aj).bottom) || 18) + aj.offsetHeight + 8);
    flip = el.querySelector('.jd-flip'); say = el.querySelector('.jd-say'); face = el.querySelector('.jd-face'); roll = el.querySelector('.jd-roll');
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); });
    /* phones: a touch on the ball is the ball's, never a page scroll, pull-to-refresh or toolbar swipe */
    el.addEventListener('touchstart', function (e) { if (!BUSY[st]) e.preventDefault(); }, { passive: false });
    var p = logoPoint(); x = p.x; y = p.y; s0 = Math.max(0.05, p.d / S); scale = s0; vx = small ? 70 : 110; vy = -240;
    R.classList.add('jd-out'); cls('is-top', 1); st = 'drop'; born = performance.now(); setMood('idle');
    place(); last = performance.now(); raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', function () { if (document.hidden) cancelAnimationFrame(raf); else if (el.isConnected && st !== 'off') { last = performance.now(); raf = requestAnimationFrame(tick); } });
    addEventListener('resize', function () { x = clamp(x, EDGE, vw() - S - EDGE); if (st === 'pause' || st === 'sleep' || st === 'dance') y = floorY(); if (st === 'roll') tx = Math.max(12, Math.min(vw() - S - 12, tx)); });
    addEventListener('pageshow', function (e) { if (e.persisted && (st === 'gone' || st === 'leave')) { st = 'off'; cancelAnimationFrame(raf); el.remove(); R.classList.remove('jd-out'); } });
  }
  // Count only uninterrupted idle time in a visible tab after the intro.
  var idleTimer, events = ['pointermove','pointerdown','pointerup','scroll','keydown','touchstart','touchmove','wheel','click','focus','pageshow'];
  function arm() {
    clearTimeout(idleTimer);
    if (!document.hidden) idleTimer = setTimeout(launch, DELAY);
  }
  function launch() {
    if (document.hidden) return;
    events.forEach(function (type) { window.removeEventListener(type, arm, true); });
    document.removeEventListener('visibilitychange', arm);
    start();
  }
  (function wait() {
    if (document.querySelector('#arrival:not([hidden])') || R.classList.contains('gate-on')) return setTimeout(wait, 300);
    events.forEach(function (type) { window.addEventListener(type, arm, {capture:true, passive:true}); });
    document.addEventListener('visibilitychange', arm);
    arm();
  })();
})();
