(() => {
  const grid = document.querySelector(".work-grid.pcs");
  if (!grid) return;
  grid.dataset.cfx = "lift";
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  for (const card of grid.querySelectorAll(".pc")) {
    card.insertAdjacentHTML(
      "afterbegin",
      '<div class="cfx" aria-hidden="true"><div class="cfx-spot"></div><div class="cfx-grid"><i></i></div></div>',
    );
    const fx = card.querySelector(".cfx");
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
  }
})();
