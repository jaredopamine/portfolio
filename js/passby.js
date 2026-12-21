(() => {
  const $ = (id) => document.getElementById(id),
    paper = $("paper"),
    world = $("world"),
    map = $("mini"),
    key = "jm-sketch-v1";
  let items = [
    {
      d: "M-290 40l-4 -88 64 -21 53 21 -3 86 -62 25z M-294 -48l54 22 63 -22 M-240 -26l-2 89 M-265 -59l54 22 -1 27 13 -4 1 -27 -53 -22 M-271 3q0 -15 12 -9t-3 19v5 M-262 28l0 1",
      c: "#953d22",
      w: 4,
    },
    {
      d: "M-50 14 Q-66 -38 -33 -23 L-37 -55 Q-13 -49 -4 -32 L22 -34 42 -57 41 -20 Q76 37 1 42 Q-42 46 -50 14 M-23 0v5 M21 -2v5 M-5 11q4 9 10 0 M-38 7l-32 -5 M-37 16l-30 8 M39 7l32 -8 M40 16l31 5",
      w: 4,
      c: "#34312c",
    },
    {
      d: "M211 -33 C180 -83 241 -98 239 -41 C267 -87 306 -45 255 -21 C318 -33 303 24 250 4 C285 45 225 63 228 14 C207 64 161 35 202 0 C144 9 156 -50 211 -33 M234 -15a10 10 0 1 1 -1 -1 M227 35q-3 35 19 60 M234 72q12 -34 46 -26q-11 25 -46 26",
      w: 4,
      c: "#42665a",
    },
  ];
  try {
    items = JSON.parse(localStorage.getItem(key)) || items;
  } catch {}
  let x = 0,
    y = 0,
    z = 1,
    W,
    H,
    tool = "pen",
    ink,
    drag,
    space = false,
    history = [],
    future = [],
    mx,
    my,
    k;
  const node = (parent, tag, attrs) => {
    let n = document.createElementNS(paper.namespaceURI, tag);
    for (let a in attrs) n.setAttribute(a, attrs[a]);
    parent.append(n);
    return n;
  };

  const nameField = $("author"),
    author = () => nameField.value.trim() || "Guest";
  try {
    nameField.value = localStorage.getItem("jm-author") || "";
  } catch {}
  nameField.oninput = () => {
    $("avatar").textContent = author()[0].toUpperCase();
    $("pointer").querySelector("span").textContent = author();
    try {
      localStorage.setItem("jm-author", nameField.value);
    } catch {}
  };
  nameField.oninput();
  function signature(it) {
    return it.at
      ? it.by +
          " · " +
          new Date(it.at).toLocaleString([], {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })
      : it.d?.startsWith("M-290 ") ||
          it.d?.startsWith("M-50 ") ||
          it.d?.startsWith("M211 ")
        ? "Starter sketch"
        : "Earlier sketch";
  }
  function sticky(it) {
    let g = node(world, "g", {
      transform: "translate(" + it.left + " " + it.top + ")",
    });
    node(g, "path", { d: "M0 0H194V153L171 176H0Z", fill: "#ffea88" });
    node(g, "path", { d: "M171 176V153H194Z", fill: "#e9bd4a" });
    let lines = [],
      row = "";
    for (let ch of it.msg) {
      if (ch === "\n" || Array.from(row).length === 18) {
        lines.push(row);
        row = "";
      }
      if (ch !== "\n") row += ch;
    }
    lines.push(row);
    lines
      .slice(0, 8)
      .forEach(
        (line, i) =>
          (node(g, "text", {
            x: 13,
            y: 24 + i * 18,
            fill: "#453210",
            "font-family": "monospace",
            "font-size": 14,
          }).textContent = line),
      );
    node(g, "text", {
      x: 12,
      y: 164,
      "font-size": 10,
      fill: "#5b451e",
    }).textContent =
      it.by.slice(0, 12) +
      " · " +
      new Date(it.at).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
    return g;
  }
  function build() {
    world.replaceChildren();
    items.forEach((it) => {
      let n = it.msg
        ? sticky(it)
        : node(world, "path", {
            d: it.d,
            fill: "none",
            stroke: it.c,
            "stroke-width": it.w,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          });
      let b = n.getBBox();
      it.x = (it.left || 0) + b.x + b.width / 2;
      it.y = (it.top || 0) + b.y + b.height / 2;
      it.r = Math.max(b.width, b.height) / 2 + it.w;
    });
    $("undo").disabled = !history.length;
    $("redo").disabled = !future.length;
  }
  function bounds() {
    let a = Infinity,
      b = Infinity,
      c = -Infinity,
      d = -Infinity;
    for (let i of items) {
      a = Math.min(a, i.x - i.r);
      b = Math.min(b, i.y - i.r);
      c = Math.max(c, i.x + i.r);
      d = Math.max(d, i.y + i.r);
    }
    return [a, b, c, d];
  }
  function view() {
    let u = W / 2 - x * z,
      v = H / 2 - y * z;
    world.setAttribute(
      "transform",
      "translate(" + u + " " + v + ") scale(" + z + ")",
    );
    let g = 24 * z;
    while (g < 14) g *= 2;
    while (g > 32) g /= 2;
    paper.style.backgroundSize = g + "px " + g + "px";
    paper.style.backgroundPosition = u - g / 2 + "px " + (v - g / 2) + "px";
    $("level").textContent = +(100 * z).toPrecision(3) + "%";
    let [a, b, c, d] = bounds(),
      w = W / z,
      h = H / z;
    a = Math.min(a, x - w / 2);
    b = Math.min(b, y - h / 2);
    c = Math.max(c, x + w / 2);
    d = Math.max(d, y + h / 2);
    k = Math.min(132 / (c - a), 76 / (d - b));
    mx = 74 - ((a + c) * k) / 2;
    my = 46 - ((b + d) * k) / 2;
    map.replaceChildren();
    node(map, "rect", {
      x: mx + (x - w / 2) * k,
      y: my + (y - h / 2) * k,
      width: w * k,
      height: h * k,
      fill: "#f5ebdc",
      stroke: "#987457",
    });
    for (let i of items)
      node(map, "circle", {
        cx: mx + i.x * k,
        cy: my + i.y * k,
        r: 2.7,
        fill: i.c,
      });
  }
  function fit() {
    let [a, b, c, d] = bounds();
    x = items.length ? (a + c) / 2 : 0;
    y = items.length ? (b + d) / 2 : 0;
    z = Math.min(1.45, (W - 55) / (c - a + 1), (H - 240) / (d - b + 1));
    if (!items.length) z = 1;
    view();
  }
  function resize() {
    W = paper.clientWidth;
    H = paper.clientHeight;
    fit();
  }
  function save() {
    build();
    view();
    try {
      localStorage.setItem(key, JSON.stringify(items));
      $("status").textContent = "Saved in this browser.";
    } catch {
      $("status").textContent =
        "Storage unavailable. Save your view before leaving.";
    }
  }
  function remember() {
    history.push(items.slice());
    if (history.length > 60) history.shift();
    future = [];
  }
  function step(from, to) {
    if (from.length && !drag) {
      to.push(items);
      items = from.pop();
      save();
    }
  }
  $("undo").onclick = () => step(history, future);
  $("redo").onclick = () => step(future, history);
  $("fit").onclick = fit;
  function jump(next) {
    if (!items.length) return fit();
    let groups = [];
    for (let i of items) {
      let a = groups.find(
        (t) => Math.hypot(t.x - i.x, t.y - i.y) < Math.max(90, t.r + i.r + 24),
      );
      if (a) a.r = Math.max(a.r, Math.hypot(a.x - i.x, a.y - i.y) + i.r);
      else groups.push({ ...i });
    }
    let dist = (t) => Math.hypot(t.x - x, t.y - y),
      a = groups.reduce((a, b) => (dist(a) < dist(b) ? a : b));
    if (next) a = groups[(groups.indexOf(a) + 1) % groups.length];
    x = a.x;
    y = a.y;
    z = Math.min(2, Math.min(W - 64, H - 230) / (2 * a.r));
    view();
  }
  $("near").onclick = () => jump(false);
  $("next").onclick = () => jump(true);
  map.onclick = (e) => {
    let r = map.getBoundingClientRect();
    x = (((e.clientX - r.left) * 148) / r.width - mx) / k;
    y = (((e.clientY - r.top) * 92) / r.height - my) / k;
    view();
  };
  function zoom(n, a = 0, b = 0) {
    let t = Math.max(0.000001, Math.min(6, n));
    x += a * (1 / z - 1 / t);
    y += b * (1 / z - 1 / t);
    z = t;
    view();
  }
  $("plus").onclick = () => zoom(z * 1.3);
  $("minus").onclick = () => zoom(z / 1.3);
  $("level").onclick = () => zoom(1);
  paper.onwheel = (e) => {
    e.preventDefault();
    let r = paper.getBoundingClientRect();
    zoom(
      z * Math.exp(-e.deltaY * 0.002),
      e.clientX - r.left - W / 2,
      e.clientY - r.top - H / 2,
    );
  };
  const modes = ["pick", "pen", "pan", "erase", "note"];
  const names = {
    pick: "Select · Tap a drawing for its author and time",
    pen: "Pen · Draw anywhere",
    pan: "Hand · Drag to pan",
    erase: "Eraser · Tap a stroke or note",
    note: "Sticky · Tap to place a note",
  };
  const icons = {
    pick: "M4 3l16 11-8 1-5 6Z",
    pen: "M4 20l1-5L17 3l4 4L9 19Z M14 6l4 4 M5 15l4 4",
    pan: "M5 12V6a1.5 1.5 0 013 0v5-8a1.5 1.5 0 013 0v8-8a1.5 1.5 0 013 0v8-6a1.5 1.5 0 013 0v8l2-3q3-2 2 2l-4 8q-6 5-11-1l-4-6q-1-4 3-1Z",
    erase: "M9 20l-6-6L14 3l7 7-10 10H9zm-2-10 7 7m-5 3h12",
    note: "M3 3h18v12l-6 6H3Z M15 21v-6h6",
  };
  for (let m of modes) {
    let b = $(m);
    b.title = names[m].split(" ·")[0];
    b.setAttribute("aria-label", b.title);
    b.innerHTML =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="' +
      (m === "note" ? "#ffe477" : "none") +
      '" stroke="' +
      (m === "note" ? "#896222" : "currentColor") +
      '" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7"><path d="' +
      icons[m] +
      '"/></svg>';
  }
  let pos;
  $("compose").onclose = () => {
    let msg = $("message").value.trim().replace(/\s+/g, " ");
    if ($("compose").returnValue !== "ok" || !msg) return;
    remember();
    items.push({
      msg,
      by: author(),
      at: Date.now(),
      left: pos[0] - 97,
      top: pos[1] - 88,
      w: 1,
      c: "#b28b29",
    });
    save();
    select("pick");
  };
  function hit(e) {
    return Array.from(world.children).indexOf(e.target.closest("#world > *"));
  }
  paper.onpointerleave = () => {
    $("pointer").hidden = true;
  };

  function select(m) {
    tool = m;
    $("hint").textContent = names[m];
    modes.forEach((t) => $(t).setAttribute("aria-pressed", t === tool));
    paper.style.setProperty(
      "cursor",
      m === "pan" ? "grab" : m === "erase" ? "cell" : "crosshair",
      "important",
    );
  }
  modes.forEach((t) => ($(t).onclick = () => select(t)));
  for (let [name, c] of Object.entries({
    Graphite: "#34312c",
    Clay: "#953d22",
    Pine: "#42665a",
    Denim: "#405990",
  })) {
    let b = document.createElement("button");
    $("colors").append(b);
    b.style.setProperty("--inkcolor", c);
    b.setAttribute("aria-label", name);
    b.onclick = () => {
      ink = c;
      for (let a of $("colors").children)
        a.setAttribute("aria-pressed", a === b);
      select("pen");
    };
  }
  $("colors").firstChild.click();
  function point(e) {
    let r = paper.getBoundingClientRect();
    return [
      (e.clientX - r.left - W / 2) / z + x,
      (e.clientY - r.top - H / 2) / z + y,
    ]
      .map((v) => +v.toFixed(3))
      .join(" ");
  }
  paper.onpointerdown = (e) => {
    if (drag || e.button > 1) return;
    paper.focus({ preventScroll: true });
    if (space || tool === "pan" || e.button === 1)
      drag = { x: e.clientX, y: e.clientY };
    else if (tool === "pick") {
      let it = items[hit(e)];
      $("hint").textContent = it ? signature(it) : names.pick;
      return;
    } else if (tool === "note") {
      pos = point(e).split(" ").map(Number);
      $("message").value = "";
      $("compose").returnValue = "";
      $("compose").showModal();
      $("message").focus();
      return;
    } else if (tool === "erase") {
      let j = hit(e);
      if (j >= 0) {
        remember();
        items.splice(j, 1);
        save();
      }
      return;
    } else {
      let p = point(e);
      remember();
      items.push({
        by: author(),
        at: Date.now(),
        d: "M" + p + "L" + p,
        c: ink,
        w: +$("widths").value,
      });
      build();
      drag = { line: items.at(-1) };
    }
    drag.id = e.pointerId;
    paper.setPointerCapture(e.pointerId);
  };
  paper.onpointermove = (e) => {
    let ptr = $("pointer"),
      box = paper.getBoundingClientRect();
    ptr.hidden = e.pointerType !== "mouse" || tool === "pan";
    ptr.style.left = e.clientX - box.left + "px";
    ptr.style.top = e.clientY - box.top + "px";
    if (drag?.id !== e.pointerId) {
      let it = items[hit(e)];
      $("hint").textContent = it ? signature(it) : names[tool];
      return;
    }
    if (drag.line) {
      drag.line.d += " " + point(e);
      world.lastChild.setAttribute("d", drag.line.d);
    } else {
      x += (drag.x - e.clientX) / z;
      y += (drag.y - e.clientY) / z;
      drag.x = e.clientX;
      drag.y = e.clientY;
      view();
    }
  };
  paper.onlostpointercapture = () => {
    if (drag?.line) save();
    drag = null;
  };
  paper.onkeydown = (e) => {
    if (e.key === " ") {
      space = true;
      e.preventDefault();
    }
    if (e.key === "1") fit();
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      x += (((e.key === "ArrowRight") - (e.key === "ArrowLeft")) * 70) / z;
      y += (((e.key === "ArrowDown") - (e.key === "ArrowUp")) * 70) / z;
      view();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "z") {
      e.preventDefault();
      $(e.shiftKey ? "redo" : "undo").click();
    }
  };
  window.addEventListener("keyup", () => (space = false));
  paper.onblur = () => (space = false);
  $("download").onclick = () => {
    let svg = paper.cloneNode(true);
    svg.removeAttribute("style");
    svg.setAttribute("width", W);
    svg.setAttribute("height", H);
    let a = document.createElement("a");
    a.href =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(svg));
    a.download = "my-shelf.svg";
    a.click();
  };
  build();
  resize();
  new ResizeObserver(resize).observe(paper);
})();
