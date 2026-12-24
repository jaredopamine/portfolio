(() => {
  const projects = ["Triceratops", "Threadit", "HackDavis","Jared"];
  const grid = document.querySelector(".work-grid.pcs");
  const root = grid || document.querySelector("#collection") ? "" : "../";
  const key = (i) => "jm-edition-" + projects[i];
  const image = (i, figure = false) =>
    '<img class="' +
    (figure ? "jm-figure" : "jm-package") +
    '" src="' +
    root +
    "assets/img/" +
    (figure ? ["Triceratops.webp", "Threadit.webp?v=7", "hack-signature.webp","jared-hands.webp"][i] : "keepsakes-new.webp") +
    '" alt="' +
    (figure ? projects[i] + " collectible figure" : "Blind box") +
    '" loading="lazy" decoding="async">';
  const read = (i) => {
    try {
      return localStorage.getItem(key(i));
    } catch {
      return null;
    }
  };
  const date = (s) =>
    new Date(Number(s)).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const names = ["The Pathfinder", "The Tailor", "The Night Shift","The Designer"];
  const notes = [
    "The map shows what to look for and leaves out who hid it. When the club told us hunters had followed volunteers, we removed the volunteer descriptions.",
    "The red thread connects a saved look to clothes you own. Four of five testers missed Style Match, so we moved that connection into the main navigation.",
  ];
  notes[3]="The laptop and headphones are two clues about me. I design interfaces and dance off the clock.";
  const summary = [
    "Find a tiny dinosaur on a big campus.",
    "Turn a saved look into an outfit.",
    "The Night Shift is a tribute to the HackDavis mascots. The 2027 case study is still under wraps.",
  ];
  summary[3]="Flip my portrait on About and open the box behind it.";
  const links = ["triceratops", "threadit", "hackdavis"];
  function reveal(i) {
    return (
      '<div class="jm-reveal">' +
      image(i, true) +
      '<div class="carton">' +
      image(i) +
      image(i) +
      "</div></div>"
    );
  }
  function insert(i) {
    return (
      '<div class="jm-insert"><h2>' +
      names[i] +
      "</h2><p>" +
      notes[i] +
      '</p><div class="stamp" aria-live="polite"></div></div>'
    );
  }
  function replay(el) {
    el.classList.remove("jm-saved", "jm-unseal");
    void el.offsetWidth;
    el.classList.add("jm-unseal");
  }
  if (grid) {
    if (location.hash === "#collection") {
      location.replace("shelf.html");
      return;
    }
    grid.querySelectorAll(".pc").forEach((card) => {
      const brand = card.querySelector(".pc-brand");
      const link = card.querySelector(".pc-link");
      const has = (c) => card.classList.contains(c);
      const name = has("pc-tri") ? "Triceratops" : has("pc-th") ? "Threadit" : has("pc-lc") ? "Linguistics Club" : "HackDavis";
      if (link)
        link.setAttribute(
          "aria-label",
          "Read the " + name + " case study",
        );
      if (has("pc-th"))
        brand.insertAdjacentHTML(
          "afterend",
          '<div class="jm-prize">✦ Won Best Overall · Design Interactive</div>',
        );
    });
    return;
  }
  const shelf = document.querySelector("#collection");
  if (shelf) {
    const modal = document.createElement("dialog");
    modal.className = "jm-dialog";
    modal.setAttribute("aria-label", "Collector card");
    document.body.append(modal);
    modal.onclick = (e) => {
      if (e.target === modal || e.target.closest(".jm-close")) modal.close();
    };
    function inspect(i) {
      const unlocked = i !== 2 && read(i);
      modal.innerHTML =
        '<div class="edition-end jm-saved"><button class="jm-close" aria-label="Close collector card">×</button>' +
        (unlocked
          ? reveal(i) + insert(i)
          : image(i) +
            '<div class="jm-insert"><h2>' +
            projects[i] +
            "</h2><p>" +
            summary[i] +
            '</p><div class="stamp">' +
            (i === 2
              ? "Case study coming soon"
              : i===3 ? "Look behind the photo" : "Open the box at the end of the case study") +
            "</div></div>") +
        "</div>";
      const panel = modal.firstChild,
        info = panel.querySelector(".jm-insert");
      if (unlocked) {
        info.querySelector(".stamp").textContent =
          "Collected · " + date(unlocked);
        info.insertAdjacentHTML(
          "beforeend",
          '<button class="again">Unbox Again</button>',
        );
        info.querySelector("button").onclick = () => replay(panel);
      }
      if (i < 2)
        info.insertAdjacentHTML(
          "beforeend",
          '<a class="jm-cta" href="work/' + links[i] + '.html">Read Case Study <span aria-hidden="true">→</span></a>',
        );
      if(i===3)info.insertAdjacentHTML('beforeend','<a class="jm-cta" href="about.html">Visit About <span aria-hidden="true">→</span></a>')
      modal.showModal();
    }
    function update() {
      shelf.querySelector(".jm-shelf").innerHTML = projects
        .map((p, i) => {
          const s = i !== 2 && read(i);
          return (
            '<button type="button" class="' +
            (s ? "collected" : "missing") +
            '"><div>' +
            image(i, true) +
            "</div><small>0" +
            (i + 1) +
            "　/　" +
            p +
            "</small><strong>" +
            (s ? names[i] : "Uncollected") +
            "</strong><span" + (s || i === 2 ? ">" : ' class="jm-how">') +
            (s ? date(s) : i === 2 ? "In progress" : "How to Collect") +
            "</span></button>"
          );
        })
        .join("");
      shelf
        .querySelectorAll(".jm-shelf button")
        .forEach((b, i) => (b.onclick = () => inspect(i)));
    }
    update();
    window.addEventListener("pageshow", update);
    return;
  }
  const target = document.querySelector(".tcs-more");
  const path = location.pathname;
  if (!target || !/triceratops|threadit/.test(path)) return;
  const i = path.includes("threadit") ? 1 : 0;
  const end = document.createElement("section");
  end.className = "edition-end jm-sealed";
  end.dataset.project = links[i];
  end.innerHTML =
    reveal(i) +
    '<div class="jm-insert prompt"><h2>' +
    (i ? "Why a red thread?" : "Why a folded map?") +
    '</h2><button class="open-jm" type="button">Open blind box</button></div>';
  target.before(end);
  const spot = end.querySelector(".jm-reveal");

  spot.setAttribute("aria-hidden", "true");
  const openButton = end.querySelector(".open-jm");
  function open(saved) {
    const time = saved || String(Date.now());
    let stamp = "Collected · " + date(time);
    try {
      if (!saved) localStorage.setItem(key(i), time);
    } catch {
      stamp = "Preview only · Storage unavailable";
    }
    end.querySelector(".prompt").remove();
    end.insertAdjacentHTML("beforeend", insert(i));
    const info = end.querySelector(".jm-insert");
    info.querySelector(".stamp").textContent = stamp;
    info.insertAdjacentHTML(
      "beforeend",
      '<button class="again" type="button">Replay</button><a href="../shelf.html">View Collection ↗</a>',
    );
    info.querySelector(".again").onclick = () => replay(end);
    end.classList.remove("jm-sealed");
    end.classList.add(saved ? "jm-saved" : "jm-unseal");
    if (!saved) {
      const heading = info.querySelector("h2");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  openButton.onclick = () => open(read(i));
  const saved = read(i);
  if (saved) open(saved);
})();
