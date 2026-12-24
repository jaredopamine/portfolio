(() => {
  const grid = document.querySelector(".work-grid.pcs");
  if (!grid) return;
  grid.dataset.cfx = "lift";
  const motion = matchMedia("(prefers-reduced-motion:no-preference)");
  for (const card of grid.querySelectorAll(".pc")) {
    card.insertAdjacentHTML(
      "afterbegin",
      '<div class="cfx" aria-hidden="true"><div class="cfx-spot"></div><div class="cfx-grid"></div></div>',
    );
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
      const set = (k, v) => card.style.setProperty(k, v);
      set("--mx", x + "px");
      set("--my", y + "px");
      if (glimpse) {
        const rect = glimpse.getBoundingClientRect();
        set("--hx", (event.clientX - rect.left) + "px");
        set("--hy", (event.clientY - rect.top) + "px");
      }
      if (motion.matches) {
        set("--rx", ((0.5 - y / r.height) * 4).toFixed(2) + "deg");
        set("--ry", ((x / r.width - 0.5) * 5).toFixed(2) + "deg");
      }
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
      for (const k of ["--rx", "--ry"]) card.style.removeProperty(k);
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
