(() => {
  const projects = ["Triceratops", "Threadit", "HackDavis","Jared","Linguistics Club","Studio"];
  const grid = document.querySelector(".work-grid.pcs");
  const studio = document.querySelector("main#studio");
  const root = studio || grid || document.querySelector("#collection") ? "" : "../";
  const key = (i) => "jm-edition-" + projects[i];
  const image = (i, figure = false) =>
    '<img class="' +
    (figure ? "jm-figure" : "jm-package") +
    '" src="' +
    root +
    "assets/img/" +
    (figure ? ["Triceratops.webp", "Threadit.webp?v=7", "hack-signature.webp","jared-hands.webp","wug-scholar.webp","vector-artist.webp"][i] : "keepsakes-new.webp?v=6") +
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
  const names = ["The Pathfinder", "The Tailor", "The Night Shift","The Designer","The Wug Scholar","The Vector Artist"];
  const notes = [
    "The map shows what to look for and leaves out who hid it. Somewhere on campus, a tiny crochet dino is waiting, and this is the field guide that gets newcomers into the hunt.",
    "The red thread connects a saved look to clothes you own. The look you saved was never out of reach, because part of it is already hanging in your closet.",
  ];
  notes[3]="The laptop and headphones are two clues about me. I design interfaces and dance off the clock.";
  const summary = [
    "Find a tiny dinosaur on a big campus.",
    "Turn a saved look into an outfit.",
    "The Night Shift is a tribute to the HackDavis mascots. The 2027 case study is still under wraps.",
  ];
  summary[3]="Flip my portrait on About and open the box behind it.";
  notes[4] = "See the little point on the hat? I kept the Wug’s silhouette when I drew the club’s graphics. This little reader wears it while perched on a speech bubble.";
  notes[5] = "The blue loop is a Bézier curve. I use its handles to shape letters and illustrations. Here, it doubles as a tightrope.";
  summary[4] = "Look for the Wug after the reflection in the Linguistics Club case study.";
  summary[5] = "Follow the curve to the bottom of my Studio gallery.";
  const links = ["triceratops", "threadit", "hackdavis", "about", "linguistics", "studio"];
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
    // replays only the box and figure; the card's text stays where it is
    el.classList.add("jm-replay");
    // on a short phone the button sits below the figure: bring the figure back into view to watch it unbox
    if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    el.classList.remove("jm-saved", "jm-unseal");
    void el.offsetWidth;
    el.classList.add("jm-unseal");
  }
  if (grid) {
    if (location.hash === "#collection") {
      location.replace("collection.html");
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
      // Work has it in its HTML now, so it exists before a page change captures the card (js/vt.js); this only fills in a copy without it
      if (has("pc-th") && !card.querySelector(".jm-prize"))
        brand.insertAdjacentHTML(
          "afterend",
          '<div class="jm-prize" style="view-transition-name:vt-threadit-w9"><span class="jm-prize-star" aria-hidden="true">✦</span> Won Best Overall</div>',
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
    // the page behind stays still while the card is open (and Ask Jared steps aside), as in the other popups
    modal.addEventListener("close", () => document.documentElement.classList.remove("cmo-lock"));
    function inspect(i) {
      const unlocked = i !== 2 && read(i);
      modal.innerHTML =
        '<div class="edition-end jm-saved"><button class="jm-close" aria-label="Close collector card"><svg class="x-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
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
              : i===3 ? "Look behind the photo" : i===5 ? "Open the box in Studio" : "Open the box at the end of the case study") +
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
      if (i < 2 || i === 4)
        info.insertAdjacentHTML(
          "beforeend",
          '<a class="jm-cta" href="work/' + links[i] + '.html">Read Case Study <span class="jm-arrow jm-right" aria-hidden="true"></span></a>',
        );
      if(i===3)info.insertAdjacentHTML('beforeend','<a class="jm-cta" href="about.html">Visit About <span class="jm-arrow jm-right" aria-hidden="true"></span></a>')
      if(i===5)info.insertAdjacentHTML('beforeend','<a class="jm-cta" href="studio.html#studio-box">Visit Studio <span class="jm-arrow jm-right" aria-hidden="true"></span></a>')
      // the close button sits on the popup itself, so it stays in reach when a tall card scrolls on a short phone
      modal.prepend(panel.querySelector(".jm-close"));
      document.documentElement.classList.add("cmo-lock");
      modal.showModal();
      // opening hands focus to the card itself, not the X: phones draw a focus ring on the X otherwise
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    const order = [0, 1, 4, 5, 3, 2]; // shelf order: Triceratops, Threadit, Wug / Studio, Jared, HackDavis
    const firstRow = shelf.querySelector(".jm-shelf");
    // the default shelf ships in the HTML (so the footer doesn't jump); reuse its second row
    const secondRow = shelf.querySelectorAll(".jm-shelf")[1] || firstRow.cloneNode(false);
    if (!secondRow.isConnected) firstRow.after(secondRow);
    function update() {
      const slots = order
        .map((i, n) => {
          const p = projects[i];
          const s = i !== 2 && read(i);
          return (
            '<button type="button" class="' +
            (s ? "collected" : "missing") +
            '"><div>' +
            image(i, true) +
            "</div><small>0" +
            (n + 1) +
            " / " +
            p +
            "</small><strong>" +
            (s ? names[i] : "Uncollected") +
            "</strong><span" + (s || i === 2 ? ">" : ' class="jm-how">') +
            (s ? date(s) : i === 2 ? "In progress" : "How to Collect") +
            "</span></button>"
          );
        });
      firstRow.innerHTML = slots.slice(0,3).join("");
      secondRow.innerHTML = slots.slice(3).join("");
      shelf
        .querySelectorAll(".jm-shelf button")
        .forEach((b, n) => (b.onclick = () => inspect(order[n])));
    }
    update();
    window.addEventListener("pageshow", update);
    return;
  }
  const target = studio || document.querySelector(".tcs-more");
  const path = location.pathname;
  const i = studio ? 5 : links.findIndex((slug, n) => [0,1,4].includes(n) && path.includes(slug));
  if (!target || i < 0) return;
  const question = {
    0: "Why a folded map?", 1: "Why a red thread?",
    4: "Why a Wug hat?", 5: "Who’s balancing on a Bézier curve?"
  };
  const end = document.createElement("section");
  end.className = "edition-end jm-sealed";
  end.dataset.project = links[i];
  end.innerHTML =
    reveal(i) +
    '<div class="jm-insert prompt"><h2>' +
    question[i] +
    '</h2><button class="open-jm" type="button">Open blind box</button></div>';
  if (studio) {
    end.id = "studio-box";
    studio.append(end);
  } else target.before(end);
  const spot = end.querySelector(".jm-reveal");

  spot.setAttribute("aria-hidden", "true");
  const openButton = end.querySelector(".open-jm");
  function open(saved) {
    const time = saved || String(Date.now());
    try {
      if (!saved) localStorage.setItem(key(i), time);
    } catch {}
    end.querySelector(".prompt").remove();
    end.insertAdjacentHTML("beforeend", insert(i));
    const info = end.querySelector(".jm-insert");
    info.querySelector(".stamp").remove();
    info.insertAdjacentHTML(
      "beforeend",
      '<a class="jm-cta" href="' + root + 'collection.html">View Collection <span class="jm-arrow jm-right" aria-hidden="true"></span></a>',
    );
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
