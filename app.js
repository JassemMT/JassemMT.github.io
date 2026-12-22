/* ============================================================================
   APP.JS — Portfolio v3 Render Engine, Text Animations & Guided Glide
   Base: main (Hero, Bento, Mobile Case Studies, Theme Toggle)
   + v2 (Text Animations, Desktop Featured Projects + Lenis Guided Glide,
         Desktop-Only What I Do, Showreel Banner, Testimonials, Work by
         Category Slider, Editorial Footer & Clock)
   ============================================================================ */
(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA || { VIDEOS: [], FEATURED_LAYOUT: {}, CASE_STUDIES: {}, MEDIA_READY: true };
  const VIDEOS = DATA.VIDEOS || [];
  const CASES = DATA.CASE_STUDIES || {};
  const READY = !!DATA.MEDIA_READY;
  const byFile = Object.fromEntries(VIDEOS.map(v => [v.file, v]));
  const CAT_LABEL = {
    entertainment: "Lifestyle",
    educational: "Educational",
    corporate: "Corporate & SaaS",
    showreel: "Showreel"
  };
  const supportsHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const BUNNY_CDN = "vz-0cb7ad4b-add.b-cdn.net";
  const getBunnyId = (url) => {
    if (!url) return null;
    const match = url.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    if (match) return match[0];
    const parts = url.split("?")[0].split("/");
    return parts[parts.length - 1];
  };
  const bunnyThumb = (v) => v && v.bunny ? `https://${BUNNY_CDN}/${getBunnyId(v.bunny)}/thumbnail.jpg` : null;
  const bunnyMp4 = (v, res = "720p") => v && v.bunny ? `https://${BUNNY_CDN}/${getBunnyId(v.bunny)}/play_${res}.mp4` : null;
  const posterPath = (v) => v.customThumb || bunnyThumb(v) || `videos/${v.cat}/${v.file}.jpg`;
  const mediaSrc = (v) => v.src ? `videos/${v.cat}/${v.src}` : `videos/${v.cat}/${v.file}.mp4`;
  const isImagePath = (p) => /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(p || "");
  const isImageItem = (v) => !!(v && v.src) && isImagePath(v.src);
  const isAutoplayItem = (v) => !!(v && v.autoplay) && !isImageItem(v);

  const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const EXPAND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PREV_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 6l-6 6 6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const NEXT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const BLACK_INTRO_IDS = new Set(["cor_4", "showreel_v1", "edu_27"]);
  let lenis = null;

  function scrollToY(y, duration = 1.1) {
    if (lenis) {
      lenis.scrollTo(y, {
        duration,
        easing: (t) => 1 - Math.pow(1 - t, 4)
      });
    } else {
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
  }

  const motionReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const getMotion = () => (motionReduced.matches ? null : window.Motion);

  /* ---- Liquid Glass controls (assets/ui/glass.js) ----
     The slot gets a plain HTML control at once; its glass version takes over when the
     bundle arrives, after the page has loaded. Without it, the plain control stays. */
  window.__glassSlots = window.__glassSlots || [];

  function plainControl(type, p) {
    if (type === "button") {
      const node = el(p.href ? "a" : "button", `glass-plain glass-plain--${p.size || "lg"}`, p.icon === "play" ? PLAY_SVG : "");
      if (p.href) node.href = p.href; else node.type = "button";
      if (p.ariaLabel) node.setAttribute("aria-label", p.ariaLabel);
      node.appendChild(el("span", null, "")).textContent = p.label;
      if (p.onClick) node.addEventListener("click", p.onClick);
      return node;
    }
    const group = el("div", "glass-plain-tabs");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", p.label);
    p.options.forEach((o) => {
      const b = el("button", o.value === p.value ? "is-active" : "");
      b.type = "button";
      b.textContent = o.label;
      b.setAttribute("aria-pressed", String(o.value === p.value));
      b.addEventListener("click", () => p.onChange(o.value));
      group.appendChild(b);
    });
    return group;
  }

  function glassSlot(slot, type, props) {
    if (!slot) return;
    const queue = window.__glassSlots;
    if (Array.isArray(queue)) {
      slot.replaceChildren(plainControl(type, props));
      const waiting = queue.findIndex((s) => s.el === slot);
      if (waiting >= 0) queue.splice(waiting, 1);
    }
    queue.push({ el: slot, type, props });
  }

  function loadGlass() {
    const css = el("link");
    css.rel = "stylesheet";
    css.href = "assets/ui/glass.css";
    css.onload = () => {
      const script = el("script");
      script.src = "assets/ui/glass.js";
      document.body.appendChild(script);
    };
    document.head.appendChild(css);
  }

  /* ---- Drag-to-scroll helper for horizontal sliders ---- */
  function wireDragScroll(track) {
    if (!track) return;
    let down = false, startX = 0, startScroll = 0, dragged = false;
    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      down = true;
      dragged = false;
      startX = e.clientX;
      startScroll = track.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      if (dragged) track.scrollLeft = startScroll - dx;
    });
    const stopDrag = () => {
      if (!down) return;
      down = false;
      if (dragged) {
        const block = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        track.addEventListener("click", block, { capture: true, once: true });
        setTimeout(() => track.removeEventListener("click", block, { capture: true }), 0);
      }
    };
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
  }

  /* ---- Lazy Autoplay Observer for muted background/card loops ---- */
  const autoplayObserver = ("IntersectionObserver" in window)
    ? new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const vid = en.target;
        if (en.isIntersecting) {
          if (!vid.getAttribute("src") && vid.dataset.src) vid.src = vid.dataset.src;
          const p = vid.play();
          if (p) p.catch(() => {});
        } else {
          vid.pause();
        }
      });
    }, { threshold: 0.05, rootMargin: "220px 0px" })
    : null;

  function attachLazyVideo(vid, src, startAtSec = 0, loopEndSec = 0) {
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.preload = "none";
    vid.setAttribute("muted", "");
    vid.setAttribute("playsinline", "");
    vid.setAttribute("webkit-playsinline", "");

    if (startAtSec > 0) {
      vid.addEventListener("loadedmetadata", () => {
        try {
          if (vid.duration && vid.duration > startAtSec + 1) vid.currentTime = startAtSec;
        } catch (e) {}
      }, { once: true });
    }

    if (loopEndSec > 0) {
      vid.addEventListener("timeupdate", () => {
        if (vid.currentTime >= loopEndSec) {
          vid.currentTime = startAtSec || 0;
        }
      });
    }

    if (autoplayObserver) {
      vid.dataset.src = src;
      autoplayObserver.observe(vid);
    } else {
      vid.src = src;
      const p = vid.play();
      if (p) p.catch(() => {});
    }
  }

  function makePosterImg(v, cls = "poster") {
    const img = new Image();
    img.className = cls;
    img.loading = "lazy";
    img.alt = v.title || "";
    img.onerror = () => {
      const fallback = bunnyThumb(v);
      if (fallback && img.src !== fallback) {
        img.src = fallback;
      } else {
        img.style.opacity = "0";
      }
    };
    img.src = posterPath(v);
    return img;
  }

  /* ==========================================================================
     THEME TOGGLE (Light default, optional Dark toggle)
     ========================================================================== */
  function wireThemeToggle() {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("theme-v3", next);
    });
  }

  /* ==========================================================================
     TEXT ANIMATIONS (from v2: Split-Word Masked Reveal + Split-Char Hover Roll)
     ========================================================================== */
  function initTextAnimations() {
    document.querySelectorAll("[data-char-roll]").forEach((host) => {
      const text = host.dataset.charRoll || host.textContent || "";
      const isWhite = host.dataset.charRollWhite === "true";
      const wrap = el("span", `char-roll ${isWhite ? "char-roll--white" : ""}`);
      wrap.setAttribute("aria-label", text);
      Array.from(text).forEach((ch, idx) => {
        const span = el("span", "char-roll__c");
        span.setAttribute("aria-hidden", "true");
        span.style.setProperty("--c", idx);
        span.textContent = ch === " " ? "\u00A0" : ch;
        wrap.appendChild(span);
      });
      host.textContent = "";
      host.appendChild(wrap);
    });

    const revealHosts = Array.from(document.querySelectorAll("[data-split-reveal]"));
    revealHosts.forEach((host) => {
      const textNodes = host.querySelectorAll("[data-split-text]");
      let wordIndex = 0;
      textNodes.forEach((node) => {
        const raw = (node.textContent || "").trim();
        if (!raw) return;
        const words = raw.split(/\s+/);
        node.textContent = "";
        words.forEach((word, i) => {
          const mask = el("span", "split-word-mask");
          const inner = el("span", "split-word");
          inner.style.setProperty("--w", wordIndex++);
          inner.textContent = word;
          mask.appendChild(inner);
          node.appendChild(mask);
          if (i < words.length - 1) node.appendChild(document.createTextNode(" "));
        });
      });

      if (host.dataset.splitReveal === "immediate") {
        requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add("is-revealed")));
      }
    });

    const scrollSplits = revealHosts.filter(h => h.dataset.splitReveal !== "immediate");
    if ("IntersectionObserver" in window && scrollSplits.length) {
      const so = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-revealed");
            so.unobserve(en.target);
          }
        });
      }, { threshold: 0.05, rootMargin: "0px 0px -24px 0px" });
      scrollSplits.forEach(h => so.observe(h));
    } else {
      scrollSplits.forEach(h => h.classList.add("is-revealed"));
    }
  }

  /* ==========================================================================
     MODAL / LIGHTBOX (from v2)
     ========================================================================== */
  const modal = document.getElementById("modal");
  const modalDialog = document.getElementById("modal-dialog");
  const modalStage = document.getElementById("modal-stage");
  let lastFocus = null;

  function isHorizontal(v, forcedVariant) {
    if (forcedVariant === "h") return true;
    if (forcedVariant === "v") return false;
    if (v && v.horizontal != null) return !!v.horizontal;
    if (v && (v.file === "showreel_v1" || v.cat === "showreel" || /showreel/i.test(v.title || ""))) return true;
    return false;
  }

  /* ---- Shared-element flight: the clicked thumbnail becomes the player, and goes back ---- */
  let flight = null;

  /* Where the clip itself sits in the stage (it is letterboxed when the stage is not its shape). */
  function clipRect(horizontal) {
    const r = modalStage.getBoundingClientRect();
    const ratio = horizontal ? 16 / 9 : 9 / 16;
    const w = Math.min(r.width, r.height * ratio);
    const h = w / ratio;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }

  /* The thumbnail's box, if any of it is on screen. */
  function originRect(node) {
    if (!node || !node.isConnected) return null;
    const r = node.getBoundingClientRect();
    const onScreen = r.width > 8 && r.height > 8 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0;
    return onScreen ? r : null;
  }

  /* The picture that flies: the frame on screen if the thumbnail was playing, else its poster. */
  function flyerPicture(v, origin) {
    const clips = origin ? Array.from(origin.querySelectorAll("video")) : [];
    const clip = clips.find((c) => c.readyState >= 2 && c.videoWidth && c.classList.contains("is-playing") && c.offsetParent);
    if (clip) {
      const canvas = el("canvas");
      canvas.width = clip.videoWidth;
      canvas.height = clip.videoHeight;
      canvas.getContext("2d").drawImage(clip, 0, 0);
      return canvas;
    }
    const img = makePosterImg(v, "");
    img.loading = "eager";
    return img;
  }

  function flyer(v, box, origin) {
    const node = el("div", "modal-flyer");
    node.appendChild(flyerPicture(v, origin));
    Object.assign(node.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    return node;
  }

  const toOrigin = (from, box) => {
    // Cover the origin, then cut the overflow, so the picture is never stretched.
    const scale = Math.max(from.width / box.width, from.height / box.height);
    const cutX = Math.max(0, (box.width - from.width / scale) / 2);
    const cutY = Math.max(0, (box.height - from.height / scale) / 2);
    return {
      x: from.left + from.width / 2 - (box.left + box.width / 2),
      y: from.top + from.height / 2 - (box.top + box.height / 2),
      scale,
      clipPath: `inset(${cutY}px ${cutX}px ${cutY}px ${cutX}px round ${12 / scale}px)`
    };
  };
  const AT_REST = { x: 0, y: 0, scale: 1, clipPath: "inset(0px 0px 0px 0px round 0px)" };

  function endFlight() {
    if (!flight) return;
    if (flight.anim) flight.anim.stop();
    flight.node.remove();
    flight = null;
    modal.classList.remove("is-flying");
  }

  function flyIn(v, origin, horizontal) {
    const motion = getMotion();
    const from = originRect(origin);
    if (!motion || !from) return;
    modal.classList.add("is-flying");
    const box = clipRect(horizontal);
    const node = flyer(v, box, origin);
    document.body.appendChild(node);
    const start = toOrigin(from, box);
    const anim = motion.animate(node, {
      x: [start.x, 0], y: [start.y, 0], scale: [start.scale, 1], clipPath: [start.clipPath, AT_REST.clipPath]
    }, { type: "spring", stiffness: 210, damping: 28 });
    const mine = (flight = { node, anim });
    // It stays as the poster until the player underneath has something to show.
    const frame = modalStage.querySelector("iframe, video, img");
    const ready = new Promise((done) => {
      if (!frame) return done();
      frame.addEventListener(frame.tagName === "VIDEO" ? "playing" : "load", () => setTimeout(done, frame.tagName === "IFRAME" ? 350 : 0), { once: true });
      setTimeout(done, 2600);
    });
    Promise.all([anim, ready]).then(() => {
      if (flight !== mine) return;
      mine.anim = motion.animate(node, { opacity: 0 }, { duration: 0.25 });
      mine.anim.then(() => { if (flight === mine) endFlight(); });
    });
  }

  function flyOut(v, origin, box) {
    const motion = getMotion();
    const to = originRect(origin);
    if (!motion || !to || !v) return;
    const node = flyer(v, box, origin);
    document.body.appendChild(node);
    const end = toOrigin(to, box);
    const anim = motion.animate(node, {
      x: [0, end.x], y: [0, end.y], scale: [1, end.scale], clipPath: [AT_REST.clipPath, end.clipPath]
    }, { type: "spring", stiffness: 300, damping: 34 });
    const mine = (flight = { node, anim });
    anim.then(() => {
      if (flight !== mine) return;
      mine.anim = motion.animate(node, { opacity: 0 }, { duration: 0.15 });
      mine.anim.then(() => { if (flight === mine) endFlight(); });
    });
  }

  let opened = null;

  function openModal(v, forcedVariant, origin) {
    if (!v || !modal || !modalStage) return;
    endFlight();
    lastFocus = document.activeElement;
    const vertical = !isHorizontal(v, forcedVariant);
    modalDialog.classList.toggle("modal__dialog--vertical", vertical);
    modalStage.innerHTML = "";

    if (v.bunny) {
      const bId = getBunnyId(v.bunny);
      const embedSrc = v.bunny.includes("player.mediadelivery.net")
        ? v.bunny
        : `https://player.mediadelivery.net/play/680325/${bId}`;
      const sep = embedSrc.includes("?") ? "&" : "?";
      const iframe = document.createElement("iframe");
      iframe.src = `${embedSrc}${sep}autoplay=true`;
      iframe.allow = "accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;";
      iframe.allowFullscreen = true;
      iframe.setAttribute("frameborder", "0");
      modalStage.appendChild(iframe);
    } else if (isImageItem(v)) {
      const img = el("img");
      img.src = mediaSrc(v);
      img.alt = v.title || "";
      modalStage.appendChild(img);
    } else {
      const vid = el("video");
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      vid.poster = posterPath(v);
      vid.src = mediaSrc(v);
      modalStage.appendChild(vid);
    }

    const titleEl = document.getElementById("modal-title");
    const clientEl = document.getElementById("modal-client");
    const igEl = document.getElementById("modal-ig");
    if (titleEl) titleEl.textContent = v.title || "";
    if (clientEl) clientEl.textContent = v.client || CAT_LABEL[v.cat] || "";
    if (igEl) {
      if (v.instagram) {
        igEl.href = v.instagram;
        igEl.hidden = false;
      } else {
        igEl.hidden = true;
      }
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (lenis) lenis.stop();
    const closeBtn = modal.querySelector(".modal__close");
    if (closeBtn) closeBtn.focus();
    opened = { v, origin, horizontal: !vertical };
    flyIn(v, origin, !vertical);
    document.dispatchEvent(new CustomEvent("player:toggle", { detail: true }));
  }

  function closeModal() {
    if (!modal || !modal.classList.contains("is-open")) return;
    const box = opened && clipRect(opened.horizontal);
    endFlight();
    modalStage.innerHTML = "";
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lenis) lenis.start();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
    if (opened) flyOut(opened.v, opened.origin, box);
    opened = null;
    document.dispatchEvent(new CustomEvent("player:toggle", { detail: false }));
  }

  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  }

  /* ==========================================================================
     CLASSIC CARD (.mcard — main Bento & Mobile Case Studies)
     ========================================================================== */
  function makeClassicCard(v, variant = "v") {
    if (!v) return null;
    const isImg = isImageItem(v);
    const card = el("article", `mcard mcard--${variant}`);
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `${isImg ? "Enlarge" : "Play"}: ${v.title}`);
    card.dataset.cat = v.cat;
    card.dataset.file = v.file;
    card.dataset.cursor = "Watch edit";

    const badgeLabel = v.file === "showreel_v1" ? "Showreel" : (CAT_LABEL[v.cat] || v.cat);
    const media = el("div", "mcard__media");
    const phClass = variant === "h" ? "ph ph--16x9" : "ph ph--9x16";
    const ph = el("div", phClass, '<div class="ph__grain"></div>' +
      `<span class="ph__tag">${variant === "h" ? "16:9" : "9:16"} · ${badgeLabel}</span>`);
    media.appendChild(ph);
    media.appendChild(el("span", "mcard__badge", badgeLabel));
    media.appendChild(el("button", "mcard__corner", isImg ? EXPAND_SVG : PLAY_SVG));

    if (READY) {
      const img = makePosterImg(v, "poster");
      media.insertBefore(img, ph.nextSibling);
    }

    if (READY && (isAutoplayItem(v) || BLACK_INTRO_IDS.has(v.file)) && !isImg) {
      if (isAutoplayItem(v)) media.appendChild(el("span", "mcard__live", "● LIVE"));
      const avid = el("video", "vid");
      avid.poster = posterPath(v);
      const revealVid = () => avid.classList.add("is-playing");
      avid.addEventListener("loadeddata", revealVid);
      avid.addEventListener("playing", revealVid);
      avid.addEventListener("error", () => avid.remove());
      media.appendChild(avid);
      attachLazyVideo(avid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.6 : 0);
    } else if (supportsHover && READY && !isImg) {
      let prevVid = null;
      card.addEventListener("mouseenter", () => {
        if (!prevVid) {
          prevVid = el("video", "vid");
          prevVid.muted = true;
          prevVid.loop = true;
          prevVid.playsInline = true;
          prevVid.preload = "auto";
          prevVid.setAttribute("muted", "");
          prevVid.setAttribute("playsinline", "");
          prevVid.addEventListener("playing", () => prevVid.classList.add("is-playing"));
          prevVid.addEventListener("error", () => { prevVid && prevVid.remove(); prevVid = null; });
          prevVid.src = bunnyMp4(v, "480p") || mediaSrc(v);
          media.appendChild(prevVid);
        } else {
          prevVid.classList.add("is-playing");
        }
        const p = prevVid && prevVid.play();
        if (p) p.catch(() => {});
      });
      card.addEventListener("mouseleave", () => {
        if (prevVid) {
          prevVid.pause();
          prevVid.classList.remove("is-playing");
        }
      });
    }

    card.appendChild(media);

    const meta = el("div", "mcard__meta");
    meta.appendChild(el("h3", "mcard__title", v.title));
    const fallbackSub = v.file === "showreel_v1" ? "2026 Cut" : (CAT_LABEL[v.cat] || "");
    meta.appendChild(el("p", "mcard__client", v.client || fallbackSub));
    card.appendChild(meta);

    const open = () => openModal(v, variant, media);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
    return card;
  }

  /* ==========================================================================
     EDITORIAL BORDERLESS CARD (.vcard — v2 Desktop Featured Projects & Archive)
     ========================================================================== */
  function makeVideoCard(v, variant = "v", styleMode = "overlay") {
    if (!v) return null;
    const card = el("article", `vcard vcard--${variant} vcard--${styleMode}`);
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Play ${v.title}`);
    card.dataset.cat = v.cat;
    card.dataset.file = v.file;
    card.dataset.cursor = "Watch edit";

    const media = el("div", "vcard__media");
    media.appendChild(makePosterImg(v));
    media.appendChild(el("span", "vcard__play", PLAY_SVG));

    if (READY && (v.autoplay || BLACK_INTRO_IDS.has(v.file)) && !isImageItem(v)) {
      const avid = el("video", "vid");
      avid.poster = posterPath(v);
      const revealVid = () => avid.classList.add("is-playing");
      avid.addEventListener("loadeddata", revealVid);
      avid.addEventListener("playing", revealVid);
      avid.addEventListener("error", () => avid.remove());
      media.appendChild(avid);
      attachLazyVideo(avid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.6 : 0);
    } else if (supportsHover && READY && !isImageItem(v)) {
      let prevVid = null;
      card.addEventListener("mouseenter", () => {
        if (!prevVid) {
          prevVid = el("video", "vid");
          prevVid.muted = true;
          prevVid.loop = true;
          prevVid.playsInline = true;
          prevVid.preload = "auto";
          prevVid.setAttribute("muted", "");
          prevVid.setAttribute("playsinline", "");
          prevVid.addEventListener("playing", () => prevVid.classList.add("is-playing"));
          prevVid.addEventListener("error", () => { prevVid && prevVid.remove(); prevVid = null; });
          prevVid.src = bunnyMp4(v, "480p") || mediaSrc(v);
          media.appendChild(prevVid);
        } else {
          prevVid.classList.add("is-playing");
        }
        const p = prevVid && prevVid.play();
        if (p) p.catch(() => {});
      });
      card.addEventListener("mouseleave", () => {
        if (prevVid) {
          prevVid.pause();
          prevVid.classList.remove("is-playing");
        }
      });
    }

    const meta = el("div", "vcard__meta");
    const cleanTitle = (v.title || "").replace(/^(VRSS|Alex|SCM|Fiona|Bionic Rocket Woman|Adrien Ninet)\s*-\s*/i, "").replace(/^Short video\s*-\s*/i, "");
    meta.appendChild(el("h3", "vcard__title", cleanTitle));
    if (v.client) meta.appendChild(el("span", "vcard__client", v.client));

    if (styleMode === "overlay") {
      media.appendChild(meta);
      card.appendChild(media);
    } else {
      card.appendChild(media);
      card.appendChild(meta);
    }

    const open = () => openModal(v, variant, media);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
    return card;
  }

  /* ==========================================================================
     1. HERO MEDIA (see hero.js)
     ========================================================================== */
  function renderHeroMedia() {
    if (typeof window.renderHero !== "function") return;
    window.renderHero({
      el, byFile, openModal, supportsHover,
      poster: makePosterImg,
      clipSrc: (v) => bunnyMp4(v, "480p") || mediaSrc(v)
    });
  }

  /* The current showreel, shown by the hero and by the showreel band. */
  const REEL = byFile["showreel_v5"];

  /* Unmutes the showreel loop in place. A sibling of the frame, so a click on it
     never opens the player. Any pause (scrolled away, player open) mutes again. */
  function addReelSoundToggle(frame, vid) {
    const off = '<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6"/>';
    const on = '<path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>';
    const btn = el("button", "reel-hero__sound");
    btn.type = "button";
    const paint = () => {
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${vid.muted ? off : on}</svg>${vid.muted ? "Unmute" : "Mute"}`;
    };
    btn.addEventListener("click", () => {
      vid.muted = !vid.muted;
      if (!vid.muted && vid.paused) vid.play().catch(() => { vid.muted = true; });
    });
    vid.addEventListener("volumechange", paint);
    vid.addEventListener("pause", () => { vid.muted = true; });
    vid.addEventListener("error", () => btn.remove());
    paint();
    frame.after(btn);
  }

  /* Showreel hero above Highlighted work: a silent loop until unmuted. */
  function renderReelHero() {
    const frame = document.getElementById("reel-hero");
    if (!frame) return;
    const reel = REEL;

    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const vid = el("video", "reel-hero__media reel-hero__clip");
      vid.setAttribute("aria-hidden", "true");
      vid.addEventListener("playing", () => vid.classList.add("is-playing"));
      vid.addEventListener("error", () => vid.remove());
      frame.querySelector("img").after(vid);
      attachLazyVideo(vid, bunnyMp4(reel, window.innerWidth > 960 ? "1080p" : "720p"));
      addReelSoundToggle(frame, vid);
      document.addEventListener("player:toggle", (e) => {
        if (e.detail) vid.pause();
        else if (vid.src) vid.play().catch(() => {});
      });
    }

    const open = () => openModal(reel, "h", frame);
    frame.addEventListener("click", open);
    frame.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });
  }

  /* ==========================================================================
     2. HIGHLIGHTED WORK — ONE-LINE LOOPING CAROUSEL
        Order: 16:9, first 3 verticals, last 3 verticals, second 16:9.
     ========================================================================== */
  function renderBento() {
    const root = document.getElementById("bento");
    if (!root) return;
    const L = DATA.FEATURED_LAYOUT || {};
    const big = byFile[L.bigCard];
    const bottomBig = byFile[L.bottomBigCard || L.bigCard2] || byFile["cor_4"];
    const verticals = (L.verticalCards || []).map(f => byFile[f]).filter(Boolean).slice(0, 6);
    const bentoAutoplay = new Set(L.autoplayCards || []);
    const items = [[big, "h"], ...verticals.map(v => [v, "v"]), [bottomBig, "h"]].filter(([v]) => v);
    if (!items.length) return;

    const track = el("div", "bento__track");
    root.appendChild(track);

    // One full set of cards; the extra sets only fill the loop and stay out of the tab order.
    const addSet = (clone) => items.forEach(([v, variant]) => {
      const card = makeClassicCard(
        bentoAutoplay.has(v.file) && !v.autoplay ? Object.assign({}, v, { autoplay: true }) : v,
        variant
      );
      if (clone) {
        card.setAttribute("aria-hidden", "true");
        card.tabIndex = -1;
        card.querySelectorAll("button").forEach(b => { b.tabIndex = -1; });
      }
      track.appendChild(card);
    });
    addSet(false);
    wireLoopCarousel(root, track, items.length, () => addSet(true));
  }

  /* Drifts on its own, stops under the mouse, a focused card or the open player,
     and can be thrown either way by drag, swipe or horizontal wheel. */
  function wireLoopCarousel(root, track, count, addCopy) {
    const SPEED = 40; // px per second
    let offset = 0, velocity = SPEED, setWidth = 0;
    let hovered = false, playerOpen = false, visible = true;
    let press = null, dragged = false, frame = 0, last = 0;

    const render = () => {
      if (setWidth) offset = ((offset % setWidth) + setWidth) % setWidth;
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
    };

    const measure = () => {
      const cards = track.children;
      if (cards.length === count) addCopy();
      const width = cards[count].offsetLeft - cards[0].offsetLeft;
      if (!width) return;
      // Enough copies to cover the screen at any point of the loop.
      while (cards.length / count < Math.ceil(root.clientWidth / width) + 1) addCopy();
      if (setWidth) offset *= width / setWidth;
      setWidth = width;
      render();
    };

    const tick = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!press && !playerOpen) {
        const held = hovered || motionReduced.matches || !!root.querySelector(":focus-visible");
        const target = held ? 0 : SPEED;
        // A throw eases back to the resting speed.
        velocity += (target - velocity) * (1 - Math.exp(-dt * 4));
        offset += velocity * dt;
        render();
      }
      frame = visible ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    root.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hovered = true; });
    root.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hovered = false; });
    document.addEventListener("player:toggle", (e) => { playerOpen = !!e.detail; });

    root.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || press) return;
      press = { id: e.pointerId, startX: e.clientX, x: e.clientX, time: e.timeStamp };
      dragged = false;
      velocity = 0;
    });
    root.addEventListener("pointermove", (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!dragged) {
        if (Math.abs(e.clientX - press.startX) <= 6) return;
        dragged = true;
        root.setPointerCapture(e.pointerId);
        root.classList.add("is-dragging");
      }
      const dx = e.clientX - press.x;
      const dt = Math.max(e.timeStamp - press.time, 8) / 1000;
      velocity = Math.max(-2500, Math.min(2500, -dx / dt));
      press.x = e.clientX;
      press.time = e.timeStamp;
      offset -= dx;
      render();
    });
    const release = (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (e.timeStamp - press.time > 100) velocity = 0; // held still before letting go
      press = null;
      root.classList.remove("is-dragging");
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);

    // A drag must not open the video it ends on.
    root.addEventListener("click", (e) => {
      if (!dragged || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
      dragged = false;
    }, true);
    root.addEventListener("dragstart", (e) => e.preventDefault());

    root.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; // vertical wheel scrolls the page
      e.preventDefault();
      velocity = 0;
      offset += e.deltaX;
      render();
    }, { passive: false });

    // Keyboard: bring the focused card into view.
    root.addEventListener("focusin", (e) => {
      const card = e.target.closest(".mcard");
      if (!card || !card.matches(":focus-visible")) return;
      velocity = 0;
      offset = card.offsetLeft - Math.max(16, (root.clientWidth - card.offsetWidth) / 2);
      render();
    });

    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(root);
    else window.addEventListener("resize", measure);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; run(); }).observe(root);
    }
    measure();
    run();
  }

  /* ==========================================================================
     3A. DESKTOP FEATURED PROJECTS (from v2) + STICKY SCROLL-SPY
     ========================================================================== */
  function buildCaseSlider(container, ids, label = "project") {
    if (!container) return;
    const items = ids.map(id => byFile[id]).filter(Boolean);
    if (!items.length) return;

    const wrap = el("div", "case-slider-stage");
    const track = el("div", "case-slider__track");
    items.forEach((v) => {
      const card = makeVideoCard(v, "v", "bare");
      if (card) track.appendChild(card);
    });
    wrap.appendChild(track);

    const bar = el("div", "case-slider__bar");
    const btns = el("div", "case-slider__btns");
    const prev = el("button", "sq-arrow", PREV_SVG);
    prev.type = "button";
    prev.setAttribute("aria-label", `Previous ${label} reel`);
    const next = el("button", "sq-arrow", NEXT_SVG);
    next.type = "button";
    next.setAttribute("aria-label", `Next ${label} reel`);
    btns.appendChild(prev);
    btns.appendChild(next);

    const prog = el("div", "case-slider__progress");
    const fill = el("div", "case-slider__fill");
    prog.appendChild(fill);

    bar.appendChild(btns);
    bar.appendChild(prog);
    wrap.appendChild(bar);
    container.appendChild(wrap);

    wireDragScroll(track);

    const update = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = max <= 4 || track.scrollLeft >= max - 4;
      if (max <= 4) {
        fill.style.width = "100%";
        fill.style.transform = "translateX(0)";
      } else {
        const ratio = Math.max(0.2, track.clientWidth / track.scrollWidth);
        const pct = ratio * 100;
        const p = track.scrollLeft / max;
        fill.style.width = `${pct}%`;
        fill.style.transform = `translateX(${((100 - pct) * p / pct) * 100}%)`;
      }
    };

    const step = (dir) => {
      const card = track.querySelector(".vcard");
      const delta = card ? (card.getBoundingClientRect().width + 14) : 260;
      track.scrollBy({ left: dir * delta, behavior: "smooth" });
    };

    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    requestAnimationFrame(update);
  }

  function renderFeaturedProjects() {
    // 01: VRSS Horizontal 3-Up Borderless Slider
    const vrssStage = document.getElementById("stage-vrss");
    const vrssPool = [
      ...(CASES.vrss || []),
      "edu_2", "ent_14", "ent_19", "ent_24", "ed_27"
    ].filter((id, i, arr) => arr.indexOf(id) === i && byFile[id]);
    if (vrssStage) buildCaseSlider(vrssStage, vrssPool, "VRSS");

    // 02: Adrien Ninet 2-Up Vertical Showcase
    const adrienStage = document.getElementById("stage-adrien");
    if (adrienStage) {
      (CASES.adrien || ["adr_1", "adr_2"]).forEach((id) => {
        const v = byFile[id];
        if (v) adrienStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 03: Humain Rapide 3-Up Vertical Strip
    const humainStage = document.getElementById("stage-humain");
    if (humainStage) {
      (CASES.humain || ["ed_30", "ed_32", "ed_31"]).forEach((id) => {
        const v = byFile[id];
        if (v) humainStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 04: Bionic Rocket Woman 2-Up Vertical Showcase
    const fionaStage = document.getElementById("stage-fiona");
    if (fionaStage) {
      (CASES.fiona || ["ed_33", "ed_35"]).forEach((id) => {
        const v = byFile[id];
        if (v) fionaStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 05: SCM Asymmetric 16:9 + Dual 9:16 Split
    const scmStage = document.getElementById("stage-scm");
    if (scmStage) {
      const tokens = CASES.scm || ["cor_1:h", "cor_2", "cor_3"];
      const mainTok = tokens[0] ? tokens[0].split(":")[0] : "cor_1";
      const sideToks = tokens.slice(1, 3).map(t => t.split(":")[0]);
      if (byFile[mainTok]) scmStage.appendChild(makeVideoCard(byFile[mainTok], "h", "bare"));
      const side = el("div", "mixed-stage__side");
      sideToks.forEach((id) => {
        if (byFile[id]) side.appendChild(makeVideoCard(byFile[id], "v", "bare"));
      });
      scmStage.appendChild(side);
    }

    // 06: Alex Horizontal 3-Up Borderless Slider
    const alexStage = document.getElementById("stage-alex");
    if (alexStage) buildCaseSlider(alexStage, CASES.alex || [], "Alex");

    // 07: Tadwin 16:9 Cinema Frame
    const tadwinStage = document.getElementById("stage-tadwin");
    const tadwinVid = byFile["cor_4"];
    if (tadwinStage && tadwinVid) {
      const frame = el("div", "cinema-stage");
      frame.setAttribute("tabindex", "0");
      frame.setAttribute("role", "button");
      frame.setAttribute("aria-label", `Play ${tadwinVid.title}`);
      frame.dataset.cursor = "Play explainer";
      frame.appendChild(makePosterImg(tadwinVid, ""));
      if (READY) {
        const liveVid = el("video");
        liveVid.poster = posterPath(tadwinVid);
        attachLazyVideo(liveVid, bunnyMp4(tadwinVid, "720p") || mediaSrc(tadwinVid), 2.8);
        frame.appendChild(liveVid);
      }
      frame.appendChild(el("span", "cinema-stage__play", PLAY_SVG));

      const open = () => openModal(tadwinVid, "h");
      frame.addEventListener("click", open);
      frame.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
      tadwinStage.appendChild(frame);
    }

    // Sticky Scroll-Spy + Continuous Scroll-Scrubbed Focus & Parallax (Desktop > 960px)
    const projectCards = Array.from(document.querySelectorAll(".project-card[data-project]"));
    const metaPanels = Array.from(document.querySelectorAll(".project-meta[data-project-meta]"));
    const navBtns = Array.from(document.querySelectorAll(".projects__nav-btn[data-jump]"));

    if (projectCards.length && metaPanels.length) {
      const setActive = (key) => {
        projectCards.forEach(c => c.classList.toggle("is-active", c.dataset.project === key));
        metaPanels.forEach(m => m.classList.toggle("is-active", m.dataset.projectMeta === key));
        navBtns.forEach(b => b.classList.toggle("is-active", b.dataset.jump === key));
      };

      navBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = document.getElementById(`proj-${btn.dataset.jump}`);
          if (target) {
            setActive(btn.dataset.jump);
            const top = target.getBoundingClientRect().top + window.scrollY - Math.max(96, (window.innerHeight - target.offsetHeight) * 0.45);
            scrollToY(top, 1.05);
          }
        });
      });

      const updateProjectScrollEffects = () => {
        if (window.innerWidth <= 960) return;
        const vh = window.innerHeight;
        const focusY = vh * 0.48;
        let best = projectCards[0];
        let bestDist = Infinity;

        projectCards.forEach((card) => {
          const r = card.getBoundingClientRect();
          const center = r.top + r.height * 0.5;
          const signed = center - focusY;
          const dist = Math.abs(signed);

          if (dist < bestDist) {
            bestDist = dist;
            best = card;
          }

          const norm = Math.max(0, Math.min(1, 1 - dist / (vh * 0.62)));
          const eased = norm * norm * (3 - 2 * norm);
          const py = Math.max(-18, Math.min(22, (signed / vh) * 32));
          card.style.setProperty("--focus", eased.toFixed(3));
          card.style.setProperty("--py", `${py.toFixed(1)}px`);
        });

        if (best) setActive(best.dataset.project);
      };

      let raf = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          updateProjectScrollEffects();
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      window.__updateProjectScrollEffects = updateProjectScrollEffects;
      updateProjectScrollEffects();
    }
  }

  /* ==========================================================================
     3B. MOBILE FEATURED PROJECTS — FILTER PILLS + SMOOTH DIRECTIONAL SLIDE
     ========================================================================== */
  function renderMobileCaseStudies() {
    const mobileRoot = document.querySelector(".projects-mobile");
    if (!mobileRoot) return;

    const sliderUpdaters = [];

    const buildMobileReelSlider = (container, ids, label) => {
      if (!container) return;
      const items = ids.map(id => byFile[id]).filter(Boolean);
      if (!items.length) return;

      const strip = el("div", "mproj__reels");
      items.forEach((v) => {
        const card = makeVideoCard(v, "v", "bare");
        if (card) strip.appendChild(card);
      });
      container.appendChild(strip);

      const bar = el("div", "mproj__slider-bar");
      const btns = el("div", "case-slider__btns");
      const prev = el("button", "sq-arrow", PREV_SVG);
      prev.type = "button";
      prev.setAttribute("aria-label", `Previous ${label} reel`);
      const next = el("button", "sq-arrow", NEXT_SVG);
      next.type = "button";
      next.setAttribute("aria-label", `Next ${label} reel`);
      btns.appendChild(prev);
      btns.appendChild(next);

      const prog = el("div", "case-slider__progress");
      const fill = el("div", "case-slider__fill");
      prog.appendChild(fill);

      bar.appendChild(btns);
      bar.appendChild(prog);
      container.appendChild(bar);

      wireDragScroll(strip);

      const update = () => {
        const max = Math.max(0, strip.scrollWidth - strip.clientWidth);
        bar.classList.toggle("is-static", max <= 4);
        prev.disabled = strip.scrollLeft <= 4;
        next.disabled = max <= 4 || strip.scrollLeft >= max - 4;
        if (max <= 4) {
          fill.style.width = "100%";
          fill.style.transform = "translateX(0)";
        } else {
          const ratio = Math.max(0.18, strip.clientWidth / strip.scrollWidth);
          const pct = ratio * 100;
          const p = strip.scrollLeft / max;
          fill.style.width = `${pct}%`;
          fill.style.transform = `translateX(${((100 - pct) * p / pct) * 100}%)`;
        }
      };

      const step = (dir) => {
        const card = strip.querySelector(".vcard");
        const delta = card ? (card.getBoundingClientRect().width + 10) : 170;
        strip.scrollBy({ left: dir * delta, behavior: "smooth" });
      };

      prev.addEventListener("click", () => step(-1));
      next.addEventListener("click", () => step(1));
      strip.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      sliderUpdaters.push(update);
      requestAnimationFrame(update);
    };

    // 01: VRSS swipeable reels + subtle slider bar
    const vrssPool = [
      ...(CASES.vrss || []),
      "edu_2", "ent_14", "ent_19", "ent_24", "ed_27"
    ].filter((id, i, arr) => arr.indexOf(id) === i && byFile[id]);
    buildMobileReelSlider(document.getElementById("mstage-vrss"), vrssPool, "VRSS");

    // 02: Adrien Ninet 2-up vertical showcase
    const mAdrien = document.getElementById("mstage-adrien");
    if (mAdrien) {
      const grid = el("div", "mproj__dual");
      (CASES.adrien || ["adr_1", "adr_2"]).forEach((id) => {
        const card = makeVideoCard(byFile[id], "v", "bare");
        if (card) grid.appendChild(card);
      });
      mAdrien.appendChild(grid);
    }

    // 03: Humain Rapide swipeable reels + subtle slider bar
    buildMobileReelSlider(
      document.getElementById("mstage-humain"),
      CASES.humain || ["ed_30", "ed_32", "ed_31"],
      "Humain Rapide"
    );

    // 04: Bionic Rocket Woman 2-up vertical showcase
    const mFiona = document.getElementById("mstage-fiona");
    if (mFiona) {
      const grid = el("div", "mproj__dual");
      (CASES.fiona || ["ed_33", "ed_35"]).forEach((id) => {
        const card = makeVideoCard(byFile[id], "v", "bare");
        if (card) grid.appendChild(card);
      });
      mFiona.appendChild(grid);
    }

    // 05: SCM 16:9 + 2 verticals
    const mScm = document.getElementById("mstage-scm");
    if (mScm) {
      const wrap = el("div", "mproj__mixed");
      const tokens = CASES.scm || ["cor_1:h", "cor_2", "cor_3"];
      const mainTok = tokens[0] ? tokens[0].split(":")[0] : "cor_1";
      const sideToks = tokens.slice(1, 3).map(t => t.split(":")[0]);
      if (byFile[mainTok]) wrap.appendChild(makeVideoCard(byFile[mainTok], "h", "bare"));
      const sub = el("div", "mproj__mixed-sub");
      sideToks.forEach((id) => {
        if (byFile[id]) sub.appendChild(makeVideoCard(byFile[id], "v", "bare"));
      });
      wrap.appendChild(sub);
      mScm.appendChild(wrap);
    }

    // 06: Alex swipeable reels + subtle slider bar
    buildMobileReelSlider(document.getElementById("mstage-alex"), CASES.alex || [], "Alex");

    // 07: Tadwin 16:9 Cinema Frame
    const mTadwin = document.getElementById("mstage-tadwin");
    const tadwinVid = byFile["cor_4"];
    if (mTadwin && tadwinVid) {
      const frame = el("div", "cinema-stage");
      frame.setAttribute("tabindex", "0");
      frame.setAttribute("role", "button");
      frame.setAttribute("aria-label", `Play ${tadwinVid.title}`);
      frame.appendChild(makePosterImg(tadwinVid, ""));
      if (READY) {
        const liveVid = el("video");
        liveVid.poster = posterPath(tadwinVid);
        attachLazyVideo(liveVid, bunnyMp4(tadwinVid, "480p") || mediaSrc(tadwinVid), 2.6);
        frame.appendChild(liveVid);
      }
      frame.appendChild(el("span", "cinema-stage__play", PLAY_SVG));
      const open = () => openModal(tadwinVid, "h");
      frame.addEventListener("click", open);
      frame.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
      mTadwin.appendChild(frame);
    }

    // Wire Category-Style Tabs + Smooth Directional Slide Choreography
    const tabs = Array.from(mobileRoot.querySelectorAll("[data-mproj-tab]"));
    const panels = Array.from(mobileRoot.querySelectorAll("[data-mproj-panel]"));
    const stage = document.getElementById("mproj-stage");
    if (!tabs.length || !panels.length || !stage) return;

    let currentIdx = 0;
    let cleanupTimer = null;

    const syncTabs = (idx) => {
      tabs.forEach((t, i) => {
        const active = i === idx;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
    };

    const goTo = (nextIdx) => {
      const targetIdx = Math.max(0, Math.min(panels.length - 1, nextIdx));
      if (targetIdx === currentIdx) return;

      const prevIdx = currentIdx;
      const dir = targetIdx > prevIdx ? 1 : -1;
      const oldPanel = panels[prevIdx];
      const newPanel = panels[targetIdx];
      currentIdx = targetIdx;

      if (cleanupTimer) {
        clearTimeout(cleanupTimer);
        cleanupTimer = null;
      }

      panels.forEach((p, i) => {
        if (i !== prevIdx && i !== targetIdx) {
          p.classList.remove("is-active", "is-leaving");
          p.style.transition = "";
          p.style.transform = "";
          p.style.opacity = "";
          p.setAttribute("aria-hidden", "true");
        }
      });

      const startH = oldPanel.offsetHeight;
      stage.style.height = `${startH}px`;

      newPanel.style.transition = "none";
      newPanel.style.transform = `translate3d(${dir * 48}px, 0, 0)`;
      newPanel.style.opacity = "0";
      newPanel.classList.remove("is-leaving");
      newPanel.classList.add("is-active");
      newPanel.setAttribute("aria-hidden", "false");

      oldPanel.classList.remove("is-active");
      oldPanel.classList.add("is-leaving");
      oldPanel.style.transition = "none";
      oldPanel.style.transform = "translate3d(0, 0, 0)";
      oldPanel.style.opacity = "1";
      oldPanel.setAttribute("aria-hidden", "true");

      oldPanel.querySelectorAll("video").forEach(v => v.pause());

      // Refresh slider bars now that newPanel has layout width
      sliderUpdaters.forEach(fn => fn());

      void newPanel.offsetWidth;
      const endH = newPanel.offsetHeight;

      requestAnimationFrame(() => {
        stage.style.height = `${endH}px`;

        oldPanel.style.transition = "";
        oldPanel.style.transform = `translate3d(${-dir * 48}px, 0, 0)`;
        oldPanel.style.opacity = "0";

        newPanel.style.transition = "";
        newPanel.style.transform = "translate3d(0, 0, 0)";
        newPanel.style.opacity = "1";

        newPanel.querySelectorAll("video").forEach((v) => {
          if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src;
          const p = v.play();
          if (p) p.catch(() => {});
        });
      });

      syncTabs(targetIdx);

      cleanupTimer = setTimeout(() => {
        oldPanel.classList.remove("is-leaving");
        oldPanel.style.transform = "";
        oldPanel.style.opacity = "";
        newPanel.style.transform = "";
        newPanel.style.opacity = "";
        stage.style.height = "";
        cleanupTimer = null;
      }, 480);
    };

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => goTo(parseInt(tab.dataset.mprojTab, 10)));
    });

    syncTabs(0);
  }

  /* ==========================================================================
     4. WHAT I DO (from v2, WITHOUT NLE timeline, DESKTOP ONLY)
     ========================================================================== */
  function renderServices() {
    const rows = Array.from(document.querySelectorAll(".service-row"));
    rows.forEach((row) => {
      const fanEl = row.querySelector("[data-service-fan]");
      if (fanEl) {
        const ids = (fanEl.dataset.serviceFan || "").split(",").map(s => s.trim()).filter(Boolean);
        ids.map(id => byFile[id]).filter(Boolean).forEach((v) => {
          const fc = el("span", "service-fan-card");
          fc.dataset.cursor = "Watch reel";
          fc.appendChild(makePosterImg(v, ""));
          if (READY) {
            const vid = el("video");
            vid.poster = posterPath(v);
            attachLazyVideo(vid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.0 : 0);
            fc.appendChild(vid);
          }
          fc.addEventListener("click", (e) => {
            e.stopPropagation();
            openModal(v, "v");
          });
          fanEl.appendChild(fc);
        });
      }

      const thumbEl = row.querySelector("[data-service-thumb]");
      const vidId = thumbEl && thumbEl.dataset.serviceThumb;
      const v = byFile[vidId];
      if (thumbEl && v) {
        thumbEl.appendChild(makePosterImg(v, ""));
        if (READY) {
          const vid = el("video");
          vid.poster = posterPath(v);
          attachLazyVideo(vid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.8 : 0);
          thumbEl.appendChild(vid);
        }
        thumbEl.addEventListener("click", (e) => {
          e.stopPropagation();
          openModal(v, v.horizontal ? "h" : "v");
        });
      }

      const activate = () => {
        rows.forEach((r) => {
          const active = r === row;
          r.classList.toggle("is-active", active);
          r.setAttribute("aria-expanded", String(active));
        });
      };

      row.addEventListener("click", activate);
      if (supportsHover) row.addEventListener("mouseenter", activate);
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  /* ==========================================================================
     5. SHOWREEL BANNER (from v2)
     ========================================================================== */
  function renderShowreelBanner() {
    const showreel = REEL;
    const bannerVid = document.getElementById("banner-bg-video");
    if (bannerVid && READY) {
      bannerVid.crossOrigin = "anonymous"; // lets the glass buttons above it read its pixels
      bannerVid.poster = posterPath(showreel);
      attachLazyVideo(bannerVid, bunnyMp4(showreel, "480p"));
    }
    const banner = document.querySelector(".halftone-banner");
    const live = !motionReduced.matches;
    glassSlot(document.getElementById("banner-play-reel"), "button", {
      label: "Watch full showreel", icon: "play", live, onClick: () => openModal(showreel, "h", banner)
    });
    glassSlot(document.getElementById("banner-archive"), "button", {
      label: "Explore archive", live, onClick: () => {
        const target = document.getElementById("archive");
        if (target) scrollToY(target.getBoundingClientRect().top + window.scrollY - 68);
      }
    });
  }

  /* ==========================================================================
     6. HEAR WHAT CLIENTS SAY — TESTIMONIALS (from v2)
     ========================================================================== */
  function renderTestimonials() {
    const track = document.getElementById("testimonials-track");
    if (!track) return;

    const baseTestimonials = [
      {
        quote: "Jassem has been a major factor in our social media growth! With his very rational and simultaneously creative approach he helped us find our brand language with edits — he truly thinks along instead of just trying to get the job done.",
        name: "Florent Beqiri",
        role: "Founder, VRSS Fightgear",
        initials: "FB",
        logo: "logos/vrss.png",
        brandText: "VRSS",
        reelId: "edu_1"
      },
      {
        quote: "The quality is amazing and I'm really happy with it (...) 10/10 service. He built an entire vertical editing identity from scratch that matches my channel perfectly.",
        name: "Alex",
        role: "Fashion Content Creator · Australia",
        initials: "AL",
        logo: "",
        brandText: "ALEX",
        reelId: "ent_9"
      }
    ];

    const extra = (window.REVIEWS_DATA && Array.isArray(window.REVIEWS_DATA.REVIEWS))
      ? window.REVIEWS_DATA.REVIEWS.filter(r => r && r.quote).map(r => ({
        quote: r.quote,
        name: r.name || "Client",
        role: r.role || "",
        initials: (r.name || "CL").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase(),
        logo: "",
        brandText: r.role || "",
        reelId: "ed_30"
      }))
      : [];

    const cardNodes = [];

    [...baseTestimonials, ...extra].forEach((item, idx) => {
      const card = el("figure", `t-card${idx === 0 ? " is-active" : ""}`);

      const top = el("div", "t-card__top");
      const q = el("blockquote", "t-card__quote");
      q.textContent = item.quote;
      top.appendChild(q);
      top.appendChild(el("span", "t-card__mark", "”"));

      const author = el("div", "t-card__author");
      author.appendChild(el("span", "t-card__avatar", item.initials));
      const aInfo = el("div");
      aInfo.appendChild(el("div", "t-card__name", item.name));
      if (item.role) aInfo.appendChild(el("div", "t-card__role", item.role));
      author.appendChild(aInfo);

      const headerWrap = el("div");
      headerWrap.appendChild(top);
      headerWrap.appendChild(author);
      card.appendChild(headerWrap);

      const bottom = el("div", "t-card__bottom");
      const brand = el("div", "t-card__brand");
      if (item.logo) {
        const img = el("img");
        img.src = item.logo;
        img.alt = item.brandText;
        img.loading = "lazy";
        brand.appendChild(img);
      } else {
        brand.textContent = item.brandText;
      }
      bottom.appendChild(brand);

      const reelVideo = byFile[item.reelId];
      if (reelVideo) {
        const reelBtn = el("button", "t-card__reel");
        reelBtn.type = "button";
        reelBtn.setAttribute("aria-label", `Play ${reelVideo.title}`);
        reelBtn.dataset.cursor = "Watch with sound";
        reelBtn.appendChild(makePosterImg(reelVideo, ""));
        if (READY) {
          const vid = el("video");
          vid.poster = posterPath(reelVideo);
          attachLazyVideo(vid, bunnyMp4(reelVideo, "480p") || mediaSrc(reelVideo), 0);
          reelBtn.appendChild(vid);
        }
        reelBtn.appendChild(el("span", "t-card__reel-play", PLAY_SVG));
        reelBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          openModal(reelVideo, "v");
        });
        bottom.appendChild(reelBtn);
      }

      card.appendChild(bottom);
      track.appendChild(card);
      cardNodes.push(card);
    });

    const prevBtn = document.getElementById("t-prev");
    const nextBtn = document.getElementById("t-next");
    const bar = document.getElementById("t-bar");
    let activeIdx = 0;
    let programmaticUntil = 0;

    const setActiveCard = (nextIdx, scrollIntoView = false) => {
      if (!cardNodes.length) return;
      activeIdx = Math.max(0, Math.min(cardNodes.length - 1, nextIdx));
      cardNodes.forEach((c, i) => c.classList.toggle("is-active", i === activeIdx));

      if (prevBtn) prevBtn.disabled = activeIdx <= 0;
      if (nextBtn) nextBtn.disabled = activeIdx >= cardNodes.length - 1;

      if (bar) {
        const segPct = 100 / cardNodes.length;
        bar.style.width = `${segPct}%`;
        bar.style.transform = `translateX(${activeIdx * 100}%)`;
      }

      if (scrollIntoView && track.scrollWidth > track.clientWidth + 4) {
        const target = cardNodes[activeIdx];
        if (target) {
          programmaticUntil = performance.now() + 500;
          track.scrollTo({ left: target.offsetLeft, behavior: "smooth" });
        }
      }
    };

    cardNodes.forEach((c, i) => {
      c.addEventListener("click", () => setActiveCard(i, true));
      if (supportsHover) c.addEventListener("mouseenter", () => setActiveCard(i, false));
    });

    if (prevBtn) prevBtn.addEventListener("click", () => setActiveCard(activeIdx - 1, true));
    if (nextBtn) nextBtn.addEventListener("click", () => setActiveCard(activeIdx + 1, true));

    let scrollRaf = 0;
    const syncFromScroll = () => {
      if (performance.now() < programmaticUntil) return;
      if (track.scrollWidth <= track.clientWidth + 4) return;
      const center = track.scrollLeft + track.clientWidth * 0.45;
      let closest = activeIdx;
      let bestDist = Infinity;
      cardNodes.forEach((c, i) => {
        const cMid = c.offsetLeft + c.offsetWidth * 0.5;
        const dist = Math.abs(cMid - center);
        if (dist < bestDist) {
          bestDist = dist;
          closest = i;
        }
      });
      if (closest !== activeIdx) setActiveCard(closest, false);
    };
    track.addEventListener("scroll", () => {
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        syncFromScroll();
      });
    }, { passive: true });
    window.addEventListener("resize", () => setActiveCard(activeIdx, false));
    requestAnimationFrame(() => setActiveCard(0, false));
  }

  /* ==========================================================================
     7. WORK BY CATEGORY — UNIFORM-HEIGHT HORIZONTAL SLIDER (from v2)
     ========================================================================== */
  function renderArchive() {
    const slider = document.getElementById("archive-grid");
    if (!slider) return;

    const curatedFirst = ["ed_34", "edu_3", "ed_30", "ed_33", "ent_9", "cor_4", "ed_35", "edu_6"];
    const rest = VIDEOS.filter(v => v.cat !== "showreel" && !curatedFirst.includes(v.file));
    const list = [...curatedFirst.map(id => byFile[id]).filter(Boolean), ...rest];

    const countEl = document.getElementById("archive-count");
    if (countEl) countEl.textContent = `(${String(list.length).padStart(2, "0")})`;

    const cards = list.map((v) => {
      const card = makeVideoCard(v, v.horizontal ? "h" : "v", "overlay");
      if (card) slider.appendChild(card);
      return card;
    }).filter(Boolean);

    const prevBtn = document.getElementById("archive-prev");
    const nextBtn = document.getElementById("archive-next");
    const bar = document.getElementById("archive-bar");
    const showingEl = document.getElementById("archive-showing");

    wireDragScroll(slider);

    const updateProgress = () => {
      const max = Math.max(0, slider.scrollWidth - slider.clientWidth);
      if (prevBtn) prevBtn.disabled = slider.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = max <= 4 || slider.scrollLeft >= max - 4;
      if (bar) {
        if (max <= 4) {
          bar.style.width = "100%";
          bar.style.transform = "translateX(0)";
        } else {
          const ratio = Math.max(0.14, slider.clientWidth / slider.scrollWidth);
          const pct = ratio * 100;
          const p = slider.scrollLeft / max;
          bar.style.width = `${pct}%`;
          bar.style.transform = `translateX(${((100 - pct) * p / pct) * 100}%)`;
        }
      }
    };

    let shuffles = [];
    const inView = (r) => r.width > 0 && r.right > 0 && r.left < window.innerWidth;

    const applyFilter = (cat, animated) => {
      const motion = animated ? getMotion() : null;
      shuffles.forEach((s) => s.stop());
      shuffles = [];
      const before = motion ? cards.map((c) => c.getBoundingClientRect()) : [];
      let visibleCount = 0;
      cards.forEach((card) => {
        const show = cat === "all" || card.dataset.cat === cat;
        if (show) visibleCount++;
        card.classList.toggle("is-hidden", !show);
      });
      if (showingEl) showingEl.textContent = `${visibleCount} edits`;
      slider.scrollTo({ left: 0, behavior: "instant" });
      requestAnimationFrame(updateProgress);
      if (!motion) return;
      // Cards that stay slide from where they were; the ones that join open up in their place.
      let joined = 0;
      cards.forEach((card, i) => {
        card.style.transform = card.style.clipPath = card.style.opacity = "";
        const now = card.getBoundingClientRect();
        if (!inView(now)) return;
        const dx = before[i].left - now.left;
        if (inView(before[i])) {
          if (Math.abs(dx) > 1) shuffles.push(motion.animate(card, { x: [dx, 0] }, { type: "spring", stiffness: 220, damping: 30 }));
        } else {
          shuffles.push(motion.animate(card, {
            opacity: [0, 1], clipPath: ["inset(0% 50% 0% 50% round 12px)", "inset(0% 0% 0% 0% round 12px)"]
          }, { duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: Math.min(joined++, 6) * 0.04 }));
        }
      });
    };

    const filters = document.getElementById("filters");
    const setFilter = (cat, animated) => {
      glassSlot(filters, "tabs", {
        label: "Filter work by category",
        size: window.innerWidth <= 720 ? "sm" : "lg",
        value: cat,
        options: ["all", "educational", "corporate", "entertainment"].map((c) => ({ value: c, label: c === "all" ? "All" : CAT_LABEL[c] })),
        onChange: (next) => setFilter(next, true)
      });
      applyFilter(cat, animated);
    };

    if (prevBtn) prevBtn.addEventListener("click", () => slider.scrollBy({ left: -540, behavior: "smooth" }));
    if (nextBtn) nextBtn.addEventListener("click", () => slider.scrollBy({ left: 540, behavior: "smooth" }));
    slider.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    setFilter("all");
  }

  /* ==========================================================================
     8. LIVE ANALOG CLOCK & COPY EMAIL (from v2)
     ========================================================================== */
  function wireClockAndFooter() {
    const hEl = document.getElementById("clock-h");
    const mEl = document.getElementById("clock-m");
    const sEl = document.getElementById("clock-s");
    const textEl = document.getElementById("clock-text");

    if (hEl && mEl && sEl && textEl) {
      const tick = () => {
        const now = new Date();
        try {
          const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: "Europe/Paris",
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
            hour12: false
          }).formatToParts(now);
          const get = (type) => parseInt(parts.find(p => p.type === type)?.value || "0", 10);
          const h = get("hour") % 12;
          const m = get("minute");
          const s = get("second");

          hEl.setAttribute("transform", `rotate(${(h + m / 60) * 30} 30 30)`);
          mEl.setAttribute("transform", `rotate(${(m + s / 60) * 6} 30 30)`);
          sEl.setAttribute("transform", `rotate(${s * 6} 30 30)`);

          textEl.textContent = new Intl.DateTimeFormat("en-US", {
            timeZone: "Europe/Paris",
            hour: "2-digit",
            minute: "2-digit",
            weekday: "long",
            month: "short",
            day: "numeric",
            timeZoneName: "short"
          }).format(now);
        } catch (err) {
          textEl.textContent = "Paris, France (CET)";
        }
      };
      tick();
      setInterval(tick, 1000);
    }

    const copyBtn = document.getElementById("copy-email");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText("jassem@jassem-editing.com");
          copyBtn.textContent = "Copied!";
          copyBtn.classList.add("is-copied");
          setTimeout(() => {
            copyBtn.textContent = "Copy";
            copyBtn.classList.remove("is-copied");
          }, 1800);
        } catch (e) {
          window.location.href = "mailto:jassem@jassem-editing.com";
        }
      });
    }
  }

  /* ==========================================================================
     9. NAVBAR SPY, MOBILE DRAWER, CURSOR BUBBLE, HALFTONE VEILS & REVEALS
     ========================================================================== */
  function wireChrome() {
    const nav = document.querySelector(".nav");
    const links = Array.from(document.querySelectorAll(".nav__link"));
    const sections = links
      .map(a => ({ a, sec: document.querySelector(a.getAttribute("href")) }))
      .filter(x => x.sec);

    const onScroll = () => {
      if (nav) nav.classList.toggle("is-stuck", window.scrollY > 18);
      const y = window.scrollY + 180;
      let current = null;
      sections.forEach(({ a, sec }) => {
        if (sec.offsetParent === null) return; // skip display:none sections
        const top = sec.getBoundingClientRect().top + window.scrollY;
        if (top <= y) current = a;
      });
      links.forEach(a => a.classList.toggle("is-active", a === current));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      const toggle = (force) => {
        const open = force != null ? force : !drawer.classList.contains("is-open");
        drawer.classList.toggle("is-open", open);
        drawer.setAttribute("aria-hidden", String(!open));
        menuBtn.setAttribute("aria-expanded", String(open));
        menuBtn.textContent = open ? "Close" : "Menu";
        document.body.style.overflow = open ? "hidden" : "";
        if (lenis) open ? lenis.stop() : lenis.start();
      };
      menuBtn.addEventListener("click", () => toggle());
      drawer.querySelectorAll("a").forEach(a => a.addEventListener("click", () => toggle(false)));
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && drawer.classList.contains("is-open")) {
          toggle(false);
          menuBtn.focus();
        }
      });
    }

    const bubble = document.getElementById("cursor-bubble");
    const bubbleText = document.getElementById("cursor-bubble-text");
    if (bubble && bubbleText && supportsHover) {
      document.addEventListener("mousemove", (e) => {
        const bx = e.clientX + 16;
        const by = e.clientY + 16;
        const target = e.target.closest("[data-cursor]");
        if (target) {
          bubbleText.textContent = target.dataset.cursor || "Watch reel";
          bubble.classList.add("is-visible");
          bubble.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(1)`;
        } else {
          bubble.classList.remove("is-visible");
          bubble.style.transform = `translate3d(${bx}px, ${by}px, 0) scale(0.86)`;
        }
      }, { passive: true });
      document.addEventListener("mouseleave", () => bubble.classList.remove("is-visible"));
      window.addEventListener("scroll", () => bubble.classList.remove("is-visible"), { passive: true });
    }

    // Halftone veil + Footer curtain parallax on desktop
    const veiledSections = Array.from(document.querySelectorAll(".halftone-veil"));
    const updateScrollChoreography = () => {
      const vh = window.innerHeight || 900;
      const isCompact = window.innerWidth <= 720;

      veiledSections.forEach((sec) => {
        if (isCompact) {
          sec.style.setProperty("--veil", "0");
          return;
        }
        const rect = sec.getBoundingClientRect();
        const isFooter = sec.tagName === "FOOTER";
        const startOffset = isFooter ? vh * 0.14 : vh * 0.26;
        const range = isFooter ? vh * 0.62 : vh * 0.42;
        const raw = (rect.top - startOffset) / range;
        const veil = Math.max(0, Math.min(1, raw));
        sec.style.setProperty("--veil", veil.toFixed(3));
      });
    };

    window.addEventListener("scroll", updateScrollChoreography, { passive: true });
    window.addEventListener("resize", updateScrollChoreography);
    window.__updateHalftoneVeils = updateScrollChoreography;
    updateScrollChoreography();

    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      const ro = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            ro.unobserve(en.target);
          }
        });
      }, { threshold: 0.01, rootMargin: "220px 0px 220px 0px" });
      reveals.forEach(node => ro.observe(node));
    } else {
      reveals.forEach(node => node.classList.add("is-in"));
    }
  }

  /* ==========================================================================
     10. LENIS INERTIAL SMOOTH SCROLL + GUIDED GLIDE ON FEATURED PROJECTS (Desktop)
     ========================================================================== */
  function initSmoothScroll() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof window.Lenis !== "function") return;

    const projectCards = Array.from(document.querySelectorAll(".project-card[data-project]"));
    const bannerVid = document.getElementById("banner-bg-video");
    let settleTimer = null;
    let isSettling = false;

    const getDampeningFactor = () => {
      if (window.innerWidth <= 960 || !projectCards.length) return 1;
      const vh = window.innerHeight;
      const focusY = vh * 0.48;
      let minDist = Infinity;
      for (let i = 0; i < projectCards.length; i++) {
        const r = projectCards[i].getBoundingClientRect();
        const d = Math.abs((r.top + r.height * 0.5) - focusY);
        if (d < minDist) minDist = d;
      }
      const proximity = Math.max(0, 1 - minDist / (vh * 0.24));
      return 1 - proximity * proximity * 0.32;
    };

    lenis = new window.Lenis({
      lerp: 0.082,
      wheelMultiplier: 0.92,
      smoothWheel: true,
      syncTouch: false,
      virtualScroll: (e) => {
        if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
        isSettling = false;
        if (Math.abs(e.deltaY) > 0 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.deltaY *= getDampeningFactor();
        }
        return true;
      }
    });

    const scheduleMagneticSettle = () => {
      if (window.innerWidth <= 960 || isSettling) return;
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (!lenis || Math.abs(lenis.velocity) > 0.35) return;
        const vh = window.innerHeight;
        const focusY = vh * 0.48;
        let closest = null;
        let closestSigned = Infinity;
        projectCards.forEach((card) => {
          const r = card.getBoundingClientRect();
          const signed = (r.top + r.height * 0.5) - focusY;
          if (Math.abs(signed) < Math.abs(closestSigned)) {
            closestSigned = signed;
            closest = card;
          }
        });
        if (closest && Math.abs(closestSigned) > 14 && Math.abs(closestSigned) < 125) {
          isSettling = true;
          lenis.scrollTo(window.scrollY + closestSigned, {
            duration: 0.72,
            easing: (t) => 1 - Math.pow(1 - t, 3),
            onComplete: () => { isSettling = false; }
          });
        }
      }, 160);
    };

    lenis.on("scroll", () => {
      if (typeof window.__updateProjectScrollEffects === "function") {
        window.__updateProjectScrollEffects();
      }
      if (typeof window.__updateHalftoneVeils === "function") {
        window.__updateHalftoneVeils();
      }
      if (bannerVid) {
        if (window.innerWidth <= 720) {
          bannerVid.style.transform = "";
        } else {
          const br = bannerVid.parentElement.getBoundingClientRect();
          if (br.bottom > 0 && br.top < window.innerHeight) {
            const prog = (br.top / window.innerHeight) - 0.5;
            bannerVid.style.transform = `translate3d(0, ${(prog * 44).toFixed(1)}px, 0) scale(1.12)`;
          }
        }
      }
      scheduleMagneticSettle();
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href");
        if (!id || id === "#") return;
        const target = id === "#top" ? document.body : document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
        lenis.scrollTo(id === "#top" ? 0 : target, {
          offset: id === "#top" ? 0 : -68,
          duration: 1.18,
          easing: (t) => 1 - Math.pow(1 - t, 4)
        });
      });
    });

    const rafLoop = (time) => {
      lenis.raf(time);
      requestAnimationFrame(rafLoop);
    };
    requestAnimationFrame(rafLoop);
  }

  /* ==========================================================================
     BOOT
     ========================================================================== */
  wireThemeToggle();
  initTextAnimations();
  renderHeroMedia();
  renderReelHero();
  renderBento();
  renderFeaturedProjects();
  renderMobileCaseStudies();
  renderServices();
  renderShowreelBanner();
  renderTestimonials();
  renderArchive();
  wireClockAndFooter();
  wireChrome();
  initSmoothScroll();
  if (document.readyState === "complete") loadGlass();
  else window.addEventListener("load", loadGlass, { once: true });
})();
