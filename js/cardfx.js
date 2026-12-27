(() => {
  const grid = document.querySelector(".work-grid.pcs");
  const hero = document.querySelector(".case-hero");   // a case study's banner gets the same dot field (and nothing else)
  if (!grid && !hero) return;
  /* each card's dot field, on one canvas: pixels on an even grid (8.5px, 26px apart), some bright, some faint and many missing,
     in loose clusters and in the card's own colours. The pointer carries a soft spotlight: dots ease up as it nears them
     and ease back down once it moves on, brighter the closer it is. Dots already showing brighten a lot; missing ones
     only come up faintly. */
  const CELL = 26, DOT = 8.5, R = 160;   // earlier tries: 3px / 12px, 4px / 15px, 4.5px / 16px, 5px / 17px, 5px / 18px, 5.5px / 18px and 7px / 22px
  const MAX = 0.6;                      // no dot goes past the 60% the old even grid used, so dark colours never read as black
  const EASE_IN = 180, EASE_OUT = 260;  // ms; each dot moves about 90% of the way in 2.3x this
  // the Studio band: dim behind the heading and button, easing back to full strength 70px past them
  const dimNear = (text, host) => (x, y) => {
    const h = text.getBoundingClientRect(), o = host.getBoundingClientRect();
    const dx = Math.max(h.left - o.left - x, x - (h.right - o.left), 0), dy = Math.max(h.top - o.top - y, y - (h.bottom - o.top), 0);
    const t = Math.min(1, Math.hypot(dx, dy) / 70);
    return 0.22 + 0.78 * t * t * (3 - 2 * t);
  };
  // the case study cards: the same fade the old CSS mask gave (dots at 13% over the text, full strength past it: from the
  // left on the wide cards, from the top on the side-by-side ones and on narrow screens), plus a scatter of full-strength
  // dots for up to 120px back over the edge, thinning out as they go, so it doesn't read as a straight line.
  // None of the scattered dots land on the text itself.
  const narrow = matchMedia("(max-width: 900px)");
  const hash = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
  const cardFade = (card, text, host) => {
    // the boxes of the actual lines of text (and icons, chips and buttons), not whole blocks, so scattered dots can sit
    // in the gaps between and beside lines but never on the words
    let boxes = null, boxW = -1;
    const lineBoxes = () => {
      const o = host.getBoundingClientRect(), out = [];
      if (text) for (const el of text.querySelectorAll("*")) {
        const r = document.createRange();
        r.selectNodeContents(el);
        for (const q of r.getClientRects()) if (q.width && q.height) out.push([q.left - o.left - 6, q.top - o.top - 6, q.right - o.left + 6, q.bottom - o.top + 6]);
        if (el.matches("img, svg, .stat-row > *, .jm-status, .jm-prize")) { const q = el.getBoundingClientRect(); out.push([q.left - o.left - 6, q.top - o.top - 6, q.right - o.left + 6, q.bottom - o.top + 6]); }
      }
      return out;
    };
    return (x, y) => {
      const W = host.clientWidth, top = card.classList.contains("pc-half") || narrow.matches;
      let m, d;   // m: the old mask's strength here; d: how far back over the edge this dot is
      if (top) {
        const e = text ? text.offsetHeight : H2(host);
        m = y <= e ? 0.13 : y >= e + 48 ? 1 : 0.13 + 0.87 * (y - e) / 48;
        d = e - y;
      } else {
        const a = 0.36 * W, b = 0.47 * W;
        m = x <= a ? 0.13 : x >= b ? 1 : 0.13 + 0.87 * (x - a) / (b - a);
        d = a - x;
      }
      if (d > 0 && d < 120 && hash(x, y) < 0.6 * Math.pow(1 - d / 120, 1.4)) {
        if (!boxes || boxW !== host.clientWidth) { boxes = lineBoxes(); boxW = host.clientWidth; }
        const onText = boxes.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3]);
        if (!onText) m = Math.max(m, 0.55 + 0.45 * hash(y, x));
      }
      return m;
    };
  };
  const H2 = (el) => el.clientHeight / 2;
  // card: where the colours come from; host: the element the canvas fills; dim(x, y): optional 0–1 strength per spot (to keep text readable);
  // cut: how much of the field shows at rest (higher means fewer dots)
  /* A page kept in the browser's Back cache keeps its canvases' memory, and Safari can't free it the way it frees pictures:
     open a case study and close it a few times on an iPhone and those kept pages add up until Safari runs out of memory
     and reloads or gives up on the page. So a page that is left empties its dot fields, and draws them again if it comes back. */
  const fields = [];
  addEventListener("pagehide", (e) => { if (e.persisted) for (const f of fields) f.free(); });
  addEventListener("pageshow", (e) => { if (e.persisted) for (const f of fields) f.build(); });
  function dots(card, host, dim, cut = 0.4) {
    const cs = getComputedStyle(card);
    const cols = ["--pc-dot", "--pc-glow", "--aur2"].map((v) => cs.getPropertyValue(v).trim()).filter(Boolean);
    if (!cols.length) return null;
    let seed = [...(card.className + cols.join())].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const lat = Array.from({ length: 64 * 64 }, rnd), lat2 = Array.from({ length: 64 * 64 }, rnd);
    const noise = (L, x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), tx = x - x0, ty = y - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const at = (i, j) => L[(j & 63) * 64 + (i & 63)];
      const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
    const cv = document.createElement("canvas");
    cv.className = "cfx-dots";
    host.append(cv);
    const g = cv.getContext("2d");
    let W = 0, H = 0, nx = 0, ny = 0, base, peak, col, heat, tgt, stamp, act, fade, dpr = 1;
    function build() {
      // at most 2 canvas pixels per CSS pixel: a 3x phone screen would need 2.25x the memory for squares that look the same
      // (the canvas is scaled up without smoothing, css/studio.css), and phones are short of memory (js/cardfx.js, pagehide)
      dpr = Math.min(devicePixelRatio || 1, 2);
      // one canvas pixel per screen pixel: the card can be a fraction of a pixel taller or wider than offsetWidth/Height
      // says, and a stretched canvas blurs one side of every square, so size it up to whole pixels and let the card clip it
      const cs = getComputedStyle(host);
      W = Math.ceil(parseFloat(cs.width)); H = Math.ceil(parseFloat(cs.height));
      if (!W || !H) return;
      cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
      cv.style.width = cv.width / dpr + "px"; cv.style.height = cv.height / dpr + "px";
      nx = Math.ceil(W / CELL); ny = Math.ceil(H / CELL);
      const n = nx * ny;
      base = new Float32Array(n); peak = new Float32Array(n); col = new Array(n); heat = new Float32Array(n);
      tgt = new Float32Array(n); stamp = new Uint32Array(n); act = new Uint8Array(n); fade = new Float32Array(n).fill(1);
      seed = [...(card.className + cols.join())].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const k = y * nx + x;
        const v = 0.65 * noise(lat, (x * CELL) / 90, (y * CELL) / 90) + 0.35 * noise(lat2, (x * CELL) / 36, (y * CELL) / 36);   // clusters keep the same size whatever the grid
        let a = Math.max(0, (v - cut) / (1 - cut));
        a = Math.pow(a, 1.4) * (0.45 + 0.55 * rnd());
        base[k] = a < 0.05 ? 0 : Math.min(0.4, a * 0.45);
        // how much this dot brightens under the spotlight: a lot if it already shows, faintly if it is missing
        peak[k] = base[k] ? 0.22 + 0.06 * rnd() : 0.1 + 0.1 * rnd();
        const p = rnd();
        col[k] = p < 0.72 || cols.length < 2 ? cols[0] : p < 0.93 || cols.length < 3 ? cols[1] : cols[2];
        if (dim) fade[k] = dim(x * CELL + DOT / 2, y * CELL + DOT / 2);
      }
      lit = [];
      g.setTransform(1, 0, 0, 1, 0, 0);       // drawn in screen pixels, see cell()
      g.clearRect(0, 0, cv.width, cv.height);
      draw(0, 0, nx - 1, ny - 1);
    }
    // fill styles are made once per colour and brightness step, not on every frame
    const STEPS = 40, styles = new Map();
    const style = (c, a) => {
      const q = Math.round(a * STEPS), key = c + q;
      let v = styles.get(key);
      if (!v) styles.set(key, (v = "rgba(" + c + "," + (q / STEPS).toFixed(3) + ")"));
      return v;
    };
    function cell(k) {                          // repaint one dot: a flat square in its own colour, just more opaque near the pointer
      // every square starts and ends on a whole screen pixel, at any zoom or screen scale, so its edges are never blended
      const x = k % nx, y = (k / nx) | 0, a = Math.min(MAX, base[k] + heat[k] * peak[k]) * fade[k];
      const X = Math.round(x * CELL * dpr), Y = Math.round(y * CELL * dpr), S = Math.max(1, Math.round(DOT * dpr));
      g.clearRect(X, Y, S, S);
      if (a < 0.012) return;
      g.fillStyle = style(col[k], a);
      g.fillRect(X, Y, S, S);
    }
    function draw(x0, y0, x1, y1) {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) cell(y * nx + x);
    }
    let raf = 0, last = 0, px = -1e4, py = -1e4, on = false, moved = false, lit = [], frameNo = 0, litAt = -1;
    function tick(t) {
      raf = 0;
      const dt = last ? Math.min(64, t - last) : 16; last = t;
      frameNo++;
      // where the spotlight wants each dot near the pointer: full in the middle, easing to nothing at the edge
      if (on && moved) {
        moved = false; litAt = frameNo;   // the dots lit by this pointer position stay lit until it moves or leaves
        const r = Math.ceil(R / CELL), cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
        for (let y = Math.max(0, cy - r); y <= Math.min(ny - 1, cy + r); y++)
          for (let x = Math.max(0, cx - r); x <= Math.min(nx - 1, cx + r); x++) {
            const f = 1 - Math.hypot(x * CELL + DOT / 2 - px, y * CELL + DOT / 2 - py) / R;
            if (f <= 0) continue;
            const k = y * nx + x;
            tgt[k] = f * f * (3 - 2 * f); stamp[k] = frameNo;
            if (!act[k]) { act[k] = 1; lit.push(k); }
          }
      }
      // every dot in play eases toward that, or back to rest once the pointer has gone
      const kIn = 1 - Math.exp(-dt / EASE_IN), kOut = 1 - Math.exp(-dt / EASE_OUT), next = [];
      let busy = false;
      for (const k of lit) {
        const goal = on && stamp[k] === litAt ? tgt[k] : 0;
        let h = heat[k];
        h += (goal - h) * (goal > h ? kIn : kOut);
        if (!goal && h < 0.01) h = 0;
        if (Math.abs(goal - h) < 0.004) h = goal; else busy = true;
        if (h !== heat[k]) { heat[k] = h; cell(k); }
        if (h || goal) next.push(k); else act[k] = 0;
      }
      lit = next;
      // keep going only while something is still easing: a pointer resting on a card (or a case study's big banner)
      // no longer redraws every frame; moving it starts the loop again
      if (busy) raf = requestAnimationFrame(tick); else last = 0;
    }
    build();
    fields.push({ free() { cv.width = cv.height = 0; W = H = 0; }, build });
    if (window.ResizeObserver) new ResizeObserver(() => { const c = getComputedStyle(host); if (Math.ceil(parseFloat(c.width)) !== W || Math.ceil(parseFloat(c.height)) !== H) build(); }).observe(host);
    return {
      at(x, y) { px = x; py = y; on = true; moved = true; if (!raf) raf = requestAnimationFrame(tick); },
      out() { on = false; moved = false; if (!raf) raf = requestAnimationFrame(tick); },
    };
  }

  if (grid) grid.dataset.cfx = "lift";
  /* Work's cards and Studio band are set up once the page has shown. On a normal load that's before the first paint (js/vt.js
     resolves jmRevealed then), so nothing changes; coming back from a case study it waits for the card to land, since building
     the dot fields measures the whole page, and doing that mid-morph cost it frames. Their dots then fade in (css/studio.css). */
  const setupGrid = () => {
  if (window.jmVTIn) document.documentElement.classList.add("cfx-late");
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  const setupCard = (card) => {
    card.insertAdjacentHTML(
      "afterbegin",
      '<div class="cfx" aria-hidden="true"><div class="cfx-spot"></div><div class="cfx-grid"><i></i></div></div>',
    );
    const fx = card.querySelector(".cfx");
    const host = fx.querySelector(".cfx-grid"), text = card.querySelector(".pc-text");
    const field = dots(card, host, cardFade(card, text, host));
    // the lift shadow lives on its own layer just behind the card (the card clips anything inside it to its rounded corners),
    // so fading it in and out doesn't redraw the whole card on every frame
    const shadow = document.createElement("span");
    shadow.className = "pc-sh";
    shadow.setAttribute("aria-hidden", "true");
    card.before(shadow);
    const fit = () => {
      const s = shadow.style;
      // 12px inside the card's edges, so the layer's own edge stays hidden behind the card at any tilt (the CSS widens the shadow by the same 12px)
      s.left = card.offsetLeft + 12 + "px"; s.top = card.offsetTop + 12 + "px";
      s.width = card.offsetWidth - 24 + "px"; s.height = card.offsetHeight - 24 + "px";
      s.borderRadius = getComputedStyle(card).borderRadius;
    };
    const base = card.querySelector(".night-shift");
    const glimpse = base?.cloneNode(false);
    if (glimpse) {
      glimpse.classList.add("hd-glimpse");
      glimpse.alt = "";
      base.after(glimpse);
      // a cut-out of the figure in the card's own colour, behind it, so the hover pixels don't show through the see-through silhouette
      const knock = document.createElement("span");
      knock.className = "hd-knock";
      knock.setAttribute("aria-hidden", "true");
      const url = 'url("' + base.getAttribute("src") + '")';
      knock.style.webkitMaskImage = knock.style.maskImage = url;
      base.before(knock);
    }
    let frame = 0,
      event;
    const paint = () => {
      frame = 0;
      const r = card.getBoundingClientRect(),
        x = event.clientX - r.left,
        y = event.clientY - r.top;
      // the glow and the dots slide on their own layers; the tilt angles don't pass down to the card's contents (see @property in theme-toggle.css)
      fx.style.setProperty("--mx", x.toFixed(1) + "px");
      fx.style.setProperty("--my", y.toFixed(1) + "px");
      if (field) field.at(x, y);
      if (glimpse) {
        const rect = glimpse.getBoundingClientRect();
        glimpse.style.setProperty("--hx", (event.clientX - rect.left) + "px");
        glimpse.style.setProperty("--hy", (event.clientY - rect.top) + "px");
      }
      if (motion.matches) {
        card.style.setProperty("--crx", ((0.5 - y / r.height) * 4).toFixed(2) + "deg");
        card.style.setProperty("--cry", ((x / r.width - 0.5) * 5).toFixed(2) + "deg");
      }
      if (!card.classList.contains("cfx-hover")) { fit(); shadow.classList.add("on"); }
      card.classList.add("cfx-hover");
    };
    const move = (e) => {
      if (e.pointerType !== "mouse") return;
      event = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      card.classList.remove("cfx-hover");
      if (field) field.out();
      shadow.classList.remove("on");
      for (const k of ["--crx", "--cry"]) card.style.removeProperty(k);
    }
    const copy = card.querySelector(".pc-text");
    if (copy && window.ResizeObserver)
      new ResizeObserver(() =>
        card.style.setProperty("--copy-end", copy.offsetHeight + "px"),
      ).observe(copy);
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerenter", move);
    card.addEventListener("pointerleave", clear);
    card.addEventListener("pointercancel", clear);
  };
  const cards = grid ? [...grid.querySelectorAll(".pc")] : [];
  // a normal load sets every card up at once, before the first paint, as before. Back from a case study they're set up one
  // per idle moment: all at once was a ~30ms stall right as the card landed, just when someone starts to scroll
  if (!window.jmVTIn) cards.forEach(setupCard);
  else {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 16));
    const next = () => { const c = cards.shift(); if (c) setupCard(c); if (cards.length) idle(next, { timeout: 300 }); };
    idle(next, { timeout: 300 });
  }
  /* the plum Studio band below the case studies gets the same dot field, across its whole width */
  const band = document.querySelector(".mw[href]");
  if (band) {
    const host = document.createElement("span");
    host.className = "mw-dots";
    host.setAttribute("aria-hidden", "true");
    band.prepend(host);
    const head = band.querySelector(".mw-head");
    // the band runs edge to edge, past its own box, so the field spans the window
    const place = () => {
      host.style.left = -band.getBoundingClientRect().left + "px";
      host.style.width = document.documentElement.clientWidth + "px";
    };
    place();
    addEventListener("resize", place);
    const field = dots(band, host, head && dimNear(head, host), 0.47);   // a little sparser than the cards
    if (field) {
      const move = (e) => {
        if (e.pointerType !== "mouse") return;
        const r = host.getBoundingClientRect();
        field.at(e.clientX - r.left, e.clientY - r.top);
      };
      band.addEventListener("pointermove", move);
      band.addEventListener("pointerenter", move);
      band.addEventListener("pointerleave", () => field.out());
      band.addEventListener("pointercancel", () => field.out());
    }
  }
  };
  let gridDone = false;
  const startGrid = () => { if (!gridDone) { gridDone = true; setupGrid(); } };
  if (grid || document.querySelector(".mw[href]")) {
    if (window.jmRevealed && "onpagereveal" in window) { window.jmRevealed.then(startGrid); setTimeout(startGrid, 1500); }   // (in case the reveal was missed)
    else startGrid();
  }
  /* a case study's banner: the card's dot field, lit by the pointer, without the card's lift, shadow or glow
     (the banner isn't a link, so it shouldn't move like one) */
  // built only once the page's opening morph has finished: building the field while the banner is easing in
  // made the animation stutter. The dots then fade in (css/studio.css).
  const heroDots = () => {
    hero.insertAdjacentHTML("afterbegin", '<div class="cfx" aria-hidden="true"><div class="cfx-grid"></div></div>');
    const host = hero.querySelector(".cfx-grid");
    const field = dots(hero, host, cardFade(hero, hero.querySelector(".pc-text"), host));
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add("cfx-on")));
    if (field) {
      const move = (e) => {
        if (e.pointerType !== "mouse") return;
        const r = host.getBoundingClientRect();
        field.at(e.clientX - r.left, e.clientY - r.top);
      };
      hero.addEventListener("pointermove", move);
      hero.addEventListener("pointerenter", move);
      hero.addEventListener("pointerleave", () => field.out());
      hero.addEventListener("pointercancel", () => field.out());
    }
  };
  // only with a mouse: the banner's dots are lit by the pointer, phones had none before, and on iPhones the extra canvas,
  // built as the case study opens, came with Safari running out of memory on that page
  if (hero && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let started = false;
    const go = () => { if (!started) { started = true; heroDots(); } };
    const later = () => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 400 }) : setTimeout(go, 60));
    if (window.jmRevealed) window.jmRevealed.then(later);   // set by js/vt.js, which runs first, in the page's head
    else later();
    setTimeout(go, 1500);   // in case the reveal was missed (older browsers have no pagereveal)
  }
})();
