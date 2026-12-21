/* ============================================================================
   HERO.JS — the landing hero's fan of videos
   ----------------------------------------------------------------------------
   All the clips play, muted. At rest no card stands out: every HOLD ms the videos move
   one place along the hand. Hovering (or tabbing to) a card holds the fan and raises
   that card, with the "Watch edit" bubble (app.js, data-cursor); a click opens the
   video with sound.
   ============================================================================ */
(function () {
  "use strict";

  /* How long the videos stay in place between two moves, in milliseconds. */
  const HOLD = 3500;

  /* file: id in videos.js · name/fact: the caption when the card is raised.
     The still is photos/hero/<file>.webp (9:16). */
  const HERO_PROJECTS = [
    { file: "ed_34", name: "VRSS Fightgear", fact: "4K → 140K Instagram followers" },
    { file: "ed_30", name: "Humain Rapide", fact: "Art direction from scratch" },
    { file: "ed_33", name: "Bionic Rocket Woman", fact: "Graphic direction from scratch" },
    { file: "adr_2", name: "Adrien Ninet", fact: "Brand & motion design" },
  ];

  const SPRING = { type: "spring", stiffness: 130, damping: 20 };
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
  const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* A 9:16 button: still underneath, muted loop on top. */
  function makeCard(ctx, p, cls) {
    const card = ctx.el("button", cls);
    card.type = "button";
    card.dataset.cursor = "Watch edit";
    card.setAttribute("aria-label", `Watch the ${p.name} edit with sound`);

    const img = new Image(640, 1138);
    img.className = "hero-poster";
    img.alt = "";
    img.draggable = false;
    img.onerror = () => img.replaceWith(ctx.poster(p.video, "hero-poster"));
    img.src = `photos/hero/${p.file}.webp`;

    const clip = ctx.el("video", "hero-clip");
    clip.muted = clip.loop = clip.playsInline = true;
    clip.setAttribute("muted", "");
    clip.setAttribute("playsinline", "");
    clip.preload = "none";
    clip.tabIndex = -1;
    clip.setAttribute("aria-hidden", "true");
    clip.addEventListener("playing", () => clip.classList.add("is-playing"));
    clip.addEventListener("error", () => clip.classList.remove("is-playing"));
    clip.dataset.src = ctx.clipSrc(p.video);

    card.append(img, clip);
    card.addEventListener("click", () => ctx.openModal(p.video, "v", card));
    return card;
  }

  /* Plays every clip that is on screen, unless the visitor paused them, asked for less
     motion, or has the lightbox open. onChange hears whether things may move. */
  function makePlayback(ctx, stage, onChange) {
    const clips = Array.from(stage.querySelectorAll("video"));
    const visible = new Set();
    let paused = false;
    let lightbox = false;

    const toggle = ctx.el("button", "hero-toggle");
    toggle.type = "button";

    const sync = () => {
      const live = !paused && !lightbox && !reduced.matches && !document.hidden;
      clips.forEach((clip) => {
        if (live && visible.has(clip)) {
          if (!clip.getAttribute("src")) clip.src = clip.dataset.src;
          const p = clip.play();
          if (p) p.catch(() => {});
        } else {
          clip.pause();
        }
      });
      toggle.hidden = reduced.matches;
      toggle.innerHTML = paused ? PLAY_SVG : PAUSE_SVG;
      toggle.setAttribute("aria-label", paused ? "Play the videos" : "Pause the videos");
      onChange(live && visible.size > 0);
    };

    toggle.addEventListener("click", () => { paused = !paused; sync(); });
    document.addEventListener("player:toggle", (e) => { lightbox = e.detail; sync(); });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => (en.isIntersecting ? visible.add(en.target) : visible.delete(en.target)));
        sync();
      });
      clips.forEach((clip) => io.observe(clip));
    } else {
      clips.forEach((clip) => visible.add(clip));
    }
    sync();
    return toggle;
  }

  window.renderHero = function (ctx) {
    const root = document.getElementById("hero-media");
    const items = HERO_PROJECTS.map((p) => ({ ...p, video: ctx.byFile[p.file] })).filter((p) => p.video);
    if (!root || !items.length) return;

    const stage = ctx.el("div", "fan");
    stage.setAttribute("role", "group");
    stage.setAttribute("aria-label", "Selected projects");
    const cards = items.map((p) => stage.appendChild(makeCard(ctx, p, "fan__card")));
    const count = cards.length;
    const middle = (count - 1) / 2;
    let turn = 0;     // how many places the videos have moved along
    let raised = -1;  // the card under the pointer or the keyboard, -1 at rest
    let timer = 0;
    let swap = 0;
    let live = false;

    const foot = ctx.el("div", "fan__foot");
    const caption = ctx.el("p", "hero-caption");
    const name = caption.appendChild(ctx.el("strong"));
    const fact = caption.appendChild(ctx.el("span"));

    const placeOf = (i) => (i + turn) % count;

    /* wrapping: the card that leaves the right end to come back at the left one. */
    function pose({ first = false, wrapping = -1 } = {}) {
      const motion = window.Motion;
      const still = first || reduced.matches || !motion;
      clearTimeout(swap);
      cards.forEach((card, i) => {
        const at = placeOf(i);
        const off = at - middle;
        const up = i === raised;
        const aside = raised < 0 ? 0 : Math.sign(at - placeOf(raised)) * 8;
        const to = {
          x: `${off * 44 + aside}%`,
          y: `${Math.abs(off) * 2}%`,
          scale: up ? 1 : 0.9,
          rotate: off * (up ? 3 : 6),
        };
        const depth = up ? count + 1 : at + 1;
        if (i === wrapping && !still) {
          // It slides clear of the hand first, then passes behind it.
          swap = setTimeout(() => { card.style.zIndex = 0; }, 340);
          motion.animate(card, { ...to, x: [null, `${middle * 44 + 50}%`, to.x] },
            { duration: 0.95, ease: "easeInOut", x: { duration: 0.95, times: [0, 0.36, 1], ease: ["easeOut", "easeInOut"] } });
          return;
        }
        card.style.zIndex = depth;
        // Motion sets the first pose too: it then moves from values it knows, instead of
        // guessing them back from the CSS matrix (which sent a card spinning).
        if (motion) motion.animate(card, to, still ? { duration: 0 } : SPRING);
        else card.style.transform = `translateX(${to.x}) translateY(${to.y}) scale(${to.scale}) rotate(${to.rotate}deg)`;
      });
      name.textContent = raised < 0 ? "" : items[raised].name;
      fact.textContent = raised < 0 ? "Selected projects" : items[raised].fact;
    }

    const schedule = () => {
      clearTimeout(timer);
      if (live && raised < 0) timer = setTimeout(advance, HOLD);
    };
    function advance() {
      const wrapping = cards.findIndex((_, i) => placeOf(i) === count - 1);
      turn = (turn + 1) % count;
      pose({ wrapping });
      schedule();
    }
    function raise(i) {
      if (i === raised) return;
      raised = i;
      pose();
      schedule();
    }

    cards.forEach((card, i) => {
      if (ctx.supportsHover) card.addEventListener("pointerenter", () => raise(i));
      card.addEventListener("focus", () => { if (card.matches(":focus-visible")) raise(i); });
      card.addEventListener("blur", () => raise(-1));
    });
    if (ctx.supportsHover) stage.addEventListener("pointerleave", () => raise(-1));

    root.append(stage, foot);
    pose({ first: true });
    foot.append(caption, makePlayback(ctx, stage, (on) => { live = on; schedule(); }));
  };
})();
