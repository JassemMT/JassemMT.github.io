/* ============================================================================
   APP.JS — Shortscut-Fidelity Render Engine, Sliders & Text Choreography
   Reads window.PORTFOLIO_DATA (videos.js) & window.REVIEWS_DATA (reviews.js).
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

  const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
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
     TEXT ANIMATIONS (Shortscut Split-Word Masked Reveal + Split-Char Hover Roll)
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
      }, { threshold: 0.05, rootMargin: "0px 0px -30px 0px" });
      scrollSplits.forEach(h => so.observe(h));
    } else {
      scrollSplits.forEach(h => h.classList.add("is-revealed"));
    }
  }

  /* ==========================================================================
     MODAL / LIGHTBOX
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

  function openModal(v, forcedVariant) {
    if (!v || !modal || !modalStage) return;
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
  }

  function closeModal() {
    if (!modal || !modal.classList.contains("is-open")) return;
    modalStage.innerHTML = "";
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lenis) lenis.start();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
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
     BORDERLESS VIDEO CARD (.vcard)
     styleMode: "overlay" (Archive slider) | "bare" (VRSS / Humain / Fiona / SCM)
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
      avid.addEventListener("playing", () => avid.classList.add("is-playing"));
      avid.addEventListener("error", () => avid.remove());
      media.appendChild(avid);
      attachLazyVideo(avid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.2 : 0);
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
    const cleanTitle = (v.title || "").replace(/^(VRSS|Alex|SCM|Fiona)\s*-\s*/i, "").replace(/^Short video\s*-\s*/i, "");
    meta.appendChild(el("h3", "vcard__title", cleanTitle));
    if (v.client) meta.appendChild(el("span", "vcard__client", v.client));

    if (styleMode === "overlay") {
      media.appendChild(meta);
      card.appendChild(media);
    } else {
      card.appendChild(media);
      card.appendChild(meta);
    }

    const open = () => openModal(v, variant);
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
     CLEAN HORIZONTAL CASE SLIDER (Used for VRSS: 3 visible borderless reels + slider!)
     ========================================================================== */
  function buildCaseSlider(container, ids) {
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
    prev.setAttribute("aria-label", "Previous VRSS reel");
    const next = el("button", "sq-arrow", NEXT_SVG);
    next.type = "button";
    next.setAttribute("aria-label", "Next VRSS reel");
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
      const delta = card ? (card.getBoundingClientRect().width + 14) * 2 : 420;
      track.scrollBy({ left: dir * delta, behavior: "smooth" });
    };

    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    requestAnimationFrame(update);
  }

  /* ==========================================================================
     INTERACTIVE ROTATING FAN CAROUSEL (Alex)
     - Rotates smoothly with arrow buttons (side + bottom bar), drag/slide
       (mouse & touch swipe), trackpad horizontal wheel, and keyboard arrows!
     - Invisible wrap-around so cards never fly backwards across the arc.
     ========================================================================== */
  function buildWheelStage(container, ids) {
    if (!container) return;
    const items = ids.map(id => byFile[id]).filter(Boolean);
    if (!items.length) return;

    const wrap = el("div", "wheel-wrap");
    const stage = el("div", "wheel-stage");
    stage.setAttribute("tabindex", "0");
    stage.setAttribute("aria-label", "Alex vertical reels fan carousel — drag or use arrows to rotate");
    const track = el("div", "wheel-track");
    const total = items.length;
    let centerIdx = 0;
    let dragSlots = 0;
    let wasDragging = false;

    const cardEls = items.map((v, idx) => {
      const card = el("div", "wheel-card");
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Play ${v.title}`);
      card.dataset.cursor = "Watch reel";

      card.appendChild(makePosterImg(v, ""));

      if (READY && (v.autoplay || BLACK_INTRO_IDS.has(v.file))) {
        const avid = el("video");
        avid.poster = posterPath(v);
        attachLazyVideo(avid, bunnyMp4(v, "480p") || mediaSrc(v), BLACK_INTRO_IDS.has(v.file) ? 2.2 : 0);
        card.appendChild(avid);
      } else if (supportsHover && READY) {
        let hv = null;
        card.addEventListener("mouseenter", () => {
          if (stage.classList.contains("is-dragging")) return;
          if (!hv) {
            hv = el("video");
            hv.muted = true;
            hv.loop = true;
            hv.playsInline = true;
            hv.setAttribute("muted", "");
            hv.setAttribute("playsinline", "");
            hv.src = bunnyMp4(v, "480p") || mediaSrc(v);
            card.appendChild(hv);
          }
          const p = hv.play();
          if (p) p.catch(() => {});
        });
        card.addEventListener("mouseleave", () => {
          if (hv) hv.pause();
        });
      }

      card.appendChild(el("span", "wheel-card__play", PLAY_SVG));

      const open = () => {
        if (wasDragging) return;
        openModal(v, "v");
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });

      track.appendChild(card);
      return { el: card, idx, v, prevDiff: null };
    });

    stage.appendChild(track);

    // Side arrow buttons directly on the fan stage
    const sidePrev = el("button", "wheel-side-btn wheel-side-btn--prev", PREV_SVG);
    sidePrev.type = "button";
    sidePrev.setAttribute("aria-label", "Rotate previous reel");
    const sideNext = el("button", "wheel-side-btn wheel-side-btn--next", NEXT_SVG);
    sideNext.type = "button";
    sideNext.setAttribute("aria-label", "Rotate next reel");
    stage.appendChild(sidePrev);
    stage.appendChild(sideNext);

    // Clean bottom control bar: arrows + active reel title + 01 / 12 counter + progress
    const bar = el("div", "wheel-bar");
    const btns = el("div", "case-slider__btns");
    const barPrev = el("button", "sq-arrow", PREV_SVG);
    barPrev.type = "button";
    barPrev.setAttribute("aria-label", "Previous Alex reel");
    const barNext = el("button", "sq-arrow", NEXT_SVG);
    barNext.type = "button";
    barNext.setAttribute("aria-label", "Next Alex reel");
    btns.appendChild(barPrev);
    btns.appendChild(barNext);

    const prog = el("div", "case-slider__progress");
    const fill = el("div", "case-slider__fill");
    prog.appendChild(fill);

    const meta = el("div", "wheel-bar__meta");
    const titleEl = el("span", "wheel-bar__title");
    const countEl = el("span", "wheel-bar__count");
    meta.appendChild(titleEl);
    meta.appendChild(countEl);

    bar.appendChild(btns);
    bar.appendChild(prog);
    bar.appendChild(meta);

    const normalizeDiff = (raw) => {
      let d = raw % total;
      if (d > total / 2) d -= total;
      if (d < -total / 2) d += total;
      return d;
    };

    const layoutWheel = () => {
      const virtualCenter = centerIdx + dragSlots;
      cardEls.forEach((item) => {
        const diff = normalizeDiff(item.idx - virtualCenter);
        const abs = Math.abs(diff);

        // Suppress transition only when a far offscreen card wraps across the back
        const jumped = item.prevDiff !== null && Math.abs(diff - item.prevDiff) > total * 0.45;
        if (jumped) {
          item.el.classList.add("no-anim");
        }

        item.el.style.setProperty("--slot", diff.toFixed(3));
        item.el.style.setProperty("--abs", abs.toFixed(3));
        item.el.style.setProperty("--zabs", Math.round(abs));
        item.el.dataset.far = abs > 3.4 ? "true" : "false";
        item.prevDiff = diff;

        if (jumped) {
          void item.el.offsetWidth;
          item.el.classList.remove("no-anim");
        }
      });

      const activeIdx = ((Math.round(virtualCenter) % total) + total) % total;
      const activeVideo = items[activeIdx];
      const cleanName = (activeVideo.title || "").replace(/^Alex\s*-\s*/i, "");
      titleEl.textContent = cleanName;
      countEl.textContent = `${String(activeIdx + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

      const pct = Math.max(12, 100 / total);
      const progRatio = total > 1 ? activeIdx / (total - 1) : 0;
      fill.style.width = `${pct}%`;
      fill.style.transform = `translateX(${((100 - pct) * progRatio / pct) * 100}%)`;
    };

    const stepBy = (dir) => {
      centerIdx = (centerIdx + dir + total) % total;
      dragSlots = 0;
      layoutWheel();
    };

    [sidePrev, barPrev].forEach(b => b.addEventListener("click", (e) => { e.stopPropagation(); stepBy(-1); }));
    [sideNext, barNext].forEach(b => b.addEventListener("click", (e) => { e.stopPropagation(); stepBy(1); }));

    // Keyboard navigation when focused
    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); stepBy(-1); }
      if (e.key === "ArrowRight") { e.preventDefault(); stepBy(1); }
    });

    // Live drag / touch swipe rotation
    let pointerDown = false;
    let startX = 0;
    let startY = 0;
    let lockedHorizontal = false;

    stage.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointerDown = true;
      lockedHorizontal = false;
      wasDragging = false;
      startX = e.clientX;
      startY = e.clientY;
    });

    window.addEventListener("pointermove", (e) => {
      if (!pointerDown) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!lockedHorizontal) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
          lockedHorizontal = true;
          wasDragging = true;
          stage.classList.add("is-dragging");
        } else if (Math.abs(dy) > 12) {
          pointerDown = false;
          return;
        }
      }
      if (lockedHorizontal) {
        const stepPx = Math.max(110, stage.clientWidth * 0.21);
        dragSlots = -dx / stepPx;
        layoutWheel();
      }
    });

    const endSwipe = () => {
      if (!pointerDown) return;
      pointerDown = false;
      if (lockedHorizontal) {
        stage.classList.remove("is-dragging");
        const snapDelta = Math.abs(dragSlots) >= 0.22
          ? (dragSlots > 0 ? Math.ceil(dragSlots - 0.15) : Math.floor(dragSlots + 0.15))
          : 0;
        centerIdx = ((centerIdx + snapDelta) % total + total) % total;
        dragSlots = 0;
        layoutWheel();
        setTimeout(() => { wasDragging = false; }, 60);
      }
    };

    window.addEventListener("pointerup", endSwipe);
    window.addEventListener("pointercancel", endSwipe);

    // Trackpad horizontal two-finger wheel support
    let wheelLock = false;
    stage.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 18) {
        e.preventDefault();
        if (wheelLock) return;
        wheelLock = true;
        stepBy(e.deltaX > 0 ? 1 : -1);
        setTimeout(() => { wheelLock = false; }, 260);
      }
    }, { passive: false });

    layoutWheel();
    wrap.appendChild(stage);
    wrap.appendChild(bar);
    container.appendChild(wrap);
  }

  /* ==========================================================================
     1. HERO INLINE SHOWREEL (Loops ONLY first 3 seconds: 0s -> 3.0s!) + BANNER
     ========================================================================== */
  function renderHeroAndBanner() {
    const showreel = byFile["showreel_v1"] || VIDEOS.find(v => /showreel/i.test(v.title || "")) || byFile["ed_34"];

    const heroMediaBtn = document.getElementById("hero-inline-media");
    if (heroMediaBtn && showreel) {
      const img = makePosterImg(showreel, "");
      heroMediaBtn.insertBefore(img, heroMediaBtn.firstChild);
      if (READY) {
        const vid = el("video");
        vid.poster = posterPath(showreel);
        // Loop ONLY the first 3 seconds of the showreel!
        attachLazyVideo(vid, bunnyMp4(showreel, "480p") || mediaSrc(showreel), 0, 3.0);
        heroMediaBtn.insertBefore(vid, heroMediaBtn.querySelector(".hero__inline-play"));
      }
      heroMediaBtn.addEventListener("click", () => openModal(showreel, "h"));
    }

    // Dedicated Showreel Halftone Banner video + play button
    const bannerVid = document.getElementById("banner-bg-video");
    if (bannerVid && showreel && READY) {
      bannerVid.poster = posterPath(showreel);
      attachLazyVideo(bannerVid, bunnyMp4(showreel, "480p") || mediaSrc(showreel), 4.0);
    }
    const bannerBtn = document.getElementById("banner-play-reel");
    if (bannerBtn && showreel) {
      bannerBtn.addEventListener("click", () => openModal(showreel, "h"));
    }
  }

  /* ==========================================================================
     2. FEATURED PROJECTS STAGES (06) + STICKY SCROLL-SPY
     ========================================================================== */
  function renderFeaturedProjects() {
    // 01: VRSS Horizontal 3-Up Borderless Slider (NO fan!)
    const vrssStage = document.getElementById("stage-vrss");
    const vrssPool = [
      ...(CASES.vrss || []),
      "edu_2", "ent_14", "ent_19", "ent_24", "ed_27"
    ].filter((id, i, arr) => arr.indexOf(id) === i && byFile[id]);
    if (vrssStage) buildCaseSlider(vrssStage, vrssPool);

    // 02: Tadwin 16:9 Cinema Frame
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

    // 03: Humain Rapide Borderless 3-Up Vertical Strip
    const humainStage = document.getElementById("stage-humain");
    if (humainStage) {
      (CASES.humain || ["ed_30", "ed_32", "ed_31"]).forEach((id) => {
        const v = byFile[id];
        if (v) humainStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 04: Fiona Borderless 2-Up Vertical Showcase (Sports & Calisthenics)
    const fionaStage = document.getElementById("stage-fiona");
    if (fionaStage) {
      (CASES.fiona || ["ed_33", "ed_35"]).forEach((id) => {
        const v = byFile[id];
        if (v) fionaStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 05: SCM Borderless Asymmetric 16:9 + Dual 9:16 Split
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

    // 06: Alex Circular Wheel Rotating Arc
    const alexStage = document.getElementById("stage-alex");
    if (alexStage) buildWheelStage(alexStage, CASES.alex || []);

    // Sticky Scroll-Spy + Continuous Scroll-Scrubbed Focus & Parallax (Desktop)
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
        const vh = window.innerHeight;
        const focusY = vh * 0.48;
        const isDesktop = window.innerWidth > 960;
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

          if (isDesktop) {
            // Smooth continuous focal curve (1 at focal sweet-spot, smoothly easing to 0 away)
            const norm = Math.max(0, Math.min(1, 1 - dist / (vh * 0.62)));
            const eased = norm * norm * (3 - 2 * norm); // smoothstep
            const py = Math.max(-18, Math.min(22, (signed / vh) * 32));
            card.style.setProperty("--focus", eased.toFixed(3));
            card.style.setProperty("--py", `${py.toFixed(1)}px`);
          } else {
            card.style.setProperty("--focus", "1");
            card.style.setProperty("--py", "0px");
          }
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
     3. SERVICES (VERTICAL 3-CARD FAN FOR SHORT-FORM) + NLE TIMELINE
     ========================================================================== */
  function renderServicesAndNLE() {
    const ruler = document.getElementById("nle-ruler");
    if (ruler) {
      for (let i = 1; i <= 10; i++) {
        const sec = el("div", "nle-ruler__sec");
        sec.appendChild(el("div", "nle-ruler__subticks", "<span></span><span></span><span></span><span></span>"));
        sec.appendChild(el("span", "nle-ruler__label", `${i}S`));
        ruler.appendChild(sec);
      }
    }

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

    const row1 = document.getElementById("nle-row-1");
    const row2 = document.getElementById("nle-row-2");
    if (row1 && row2) {
      const track1Clips = [
        { id: "showreel_v1", name: "Jassem_Showreel_2026_Master.mp4", w: 320, dur: "00:48" },
        { id: "ed_34", name: "VRSS_Southpaw_Problem_v3.mp4", w: 280, dur: "00:54" },
        { id: "cor_4", name: "Tadwin_SaaS_Explainer_16x9.mp4", w: 360, dur: "01:02" },
        { id: "ed_30", name: "HumainRapide_Biais_Cognitif.mp4", w: 290, dur: "00:46" },
        { id: "edu_3", name: "VRSS_Product_Ad_Final.mp4", w: 300, dur: "00:35" }
      ];
      const track2Clips = [
        { id: "edu_1", name: "VRSS_Highlights_Comp_9x16.mp4", w: 340, dur: "00:42" },
        { id: "ent_9", name: "Alex_Penny_Loafer_Kinetic.mp4", w: 270, dur: "00:38" },
        { id: "edu_4", name: "Minimalist_Video_Essay_16x9.mp4", w: 350, dur: "02:15" },
        { id: "ed_33", name: "Fiona_Calisthenics_AD.mp4", w: 285, dur: "00:51" },
        { id: "edu_6", name: "ORA_Outlet_Interview_Cut.mp4", w: 310, dur: "00:44" }
      ];

      const makeClip = (cfg) => {
        const v = byFile[cfg.id];
        if (!v) return null;
        const horiz = isHorizontal(v);
        const clip = el("button", "nle-clip");
        clip.type = "button";
        clip.style.setProperty("--clip-w", `${cfg.w}px`);
        clip.dataset.cursor = "Play clip";

        clip.appendChild(el("div", "nle-clip__name", cfg.name));
        const mediaRow = el("div", "nle-clip__media-row");
        const thumb = el("div", `nle-clip__thumb ${horiz ? "" : "nle-clip__thumb--v"}`);
        thumb.appendChild(makePosterImg(v, ""));
        if (READY && BLACK_INTRO_IDS.has(v.file)) {
          const tv = el("video");
          tv.poster = posterPath(v);
          attachLazyVideo(tv, bunnyMp4(v, "480p") || mediaSrc(v), 3.0);
          thumb.appendChild(tv);
        }
        mediaRow.appendChild(thumb);

        const meta = el("div", "nle-clip__meta");
        meta.appendChild(el("span", "nle-clip__cat", CAT_LABEL[v.cat] || v.cat));
        meta.appendChild(el("span", "nle-clip__dur", `${horiz ? "16:9" : "9:16"} · ${cfg.dur}`));
        mediaRow.appendChild(meta);

        clip.appendChild(mediaRow);
        clip.addEventListener("click", () => openModal(v, horiz ? "h" : "v"));
        return clip;
      };

      track1Clips.forEach(c => { const n = makeClip(c); if (n) row1.appendChild(n); });
      track2Clips.forEach(c => { const n = makeClip(c); if (n) row2.appendChild(n); });

      const stage = document.getElementById("nle-stage");
      const playhead = document.getElementById("nle-playhead");
      const tracks = document.getElementById("nle-tracks");

      if (stage && playhead && supportsHover) {
        stage.addEventListener("mousemove", (e) => {
          const rect = stage.getBoundingClientRect();
          const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
          playhead.style.left = `${x}px`;
        });
      }

      wireDragScroll(tracks);
    }
  }

  /* ==========================================================================
     4. WORK BY CATEGORY — UNIFORM-HEIGHT HORIZONTAL CAROUSEL / SLIDER
     Every 9:16 and 16:9 card shares the EXACT same row height -> NEVER wraps to 3 rows!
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

    const applyFilter = (cat) => {
      let visibleCount = 0;
      cards.forEach((card) => {
        const show = cat === "all" || card.dataset.cat === cat;
        if (show) visibleCount++;
        card.classList.toggle("is-hidden", !show);
      });
      if (showingEl) showingEl.textContent = `${visibleCount} edits`;
      slider.scrollTo({ left: 0, behavior: "smooth" });
      requestAnimationFrame(updateProgress);
    };

    const filterBtns = document.querySelectorAll("#filters .filter");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => {
          b.classList.remove("is-active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
        applyFilter(btn.dataset.cat);
      });
    });

    if (prevBtn) prevBtn.addEventListener("click", () => slider.scrollBy({ left: -540, behavior: "smooth" }));
    if (nextBtn) nextBtn.addEventListener("click", () => slider.scrollBy({ left: 540, behavior: "smooth" }));
    slider.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    applyFilter("all");
  }

  /* ==========================================================================
     5. TESTIMONIALS CAROUSEL (2 FULL UNCLIPPED CARDS + AUTOPLAYING 9:16 REELS!)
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

    [...baseTestimonials, ...extra].forEach((item) => {
      const card = el("figure", "t-card");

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
          vid.muted = true;
          vid.loop = true;
          vid.playsInline = true;
          vid.autoplay = true;
          vid.preload = "auto";
          vid.setAttribute("muted", "");
          vid.setAttribute("playsinline", "");
          vid.setAttribute("webkit-playsinline", "");
          vid.src = bunnyMp4(reelVideo, "480p") || mediaSrc(reelVideo);
          const startPlay = () => { const p = vid.play(); if (p) p.catch(() => {}); };
          vid.addEventListener("canplay", startPlay, { once: true });
          startPlay();
          reelBtn.appendChild(vid);
        }
        reelBtn.appendChild(el("span", "t-card__reel-play", PLAY_SVG));
        reelBtn.addEventListener("click", () => openModal(reelVideo, "v"));
        bottom.appendChild(reelBtn);
      }

      card.appendChild(bottom);
      track.appendChild(card);
    });

    const prevBtn = document.getElementById("t-prev");
    const nextBtn = document.getElementById("t-next");
    const bar = document.getElementById("t-bar");

    const updateProgress = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      if (prevBtn) prevBtn.disabled = track.scrollLeft <= 4;
      if (nextBtn) nextBtn.disabled = max <= 4 || track.scrollLeft >= max - 4;
      if (bar) {
        if (max <= 4) {
          bar.style.width = "100%";
          bar.style.transform = "translateX(0)";
        } else {
          const ratio = Math.max(0.22, track.clientWidth / track.scrollWidth);
          const pct = ratio * 100;
          const prog = track.scrollLeft / max;
          bar.style.width = `${pct}%`;
          bar.style.transform = `translateX(${((100 - pct) * prog / pct) * 100}%)`;
        }
      }
    };

    if (prevBtn) prevBtn.addEventListener("click", () => track.scrollBy({ left: -518, behavior: "smooth" }));
    if (nextBtn) nextBtn.addEventListener("click", () => track.scrollBy({ left: 518, behavior: "smooth" }));
    track.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    requestAnimationFrame(updateProgress);
  }

  /* ==========================================================================
     6. LIVE ANALOG CLOCK (France / CET · 24–48h) + COPY EMAIL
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
     7. NAVBAR SCROLL STATE, ACTIVE LINK SPY, MOBILE DRAWER & CURSOR BUBBLE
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
        if (sec.offsetTop <= y) current = a;
      });
      links.forEach(a => a.classList.toggle("is-active", a === current));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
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

    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      const ro = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-in");
            ro.unobserve(en.target);
          }
        });
      }, { threshold: 0.01, rootMargin: "120px 0px 140px 0px" });
      reveals.forEach(el => ro.observe(el));
    } else {
      reveals.forEach(el => el.classList.add("is-in"));
    }
  }

  /* ==========================================================================
     8. LENIS INERTIAL SMOOTH SCROLL + GUIDED DAMPENING ON FEATURED PROJECTS
     Exact Shortscut-style smooth weighted inertia + soft slowdown / magnetic
     settle on project cards (respects reduced motion & native touch).
     ========================================================================== */
  function initSmoothScroll() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof window.Lenis !== "function") return;

    const projectCards = Array.from(document.querySelectorAll(".project-card[data-project]"));
    const bannerVid = document.getElementById("banner-bg-video");
    let settleTimer = null;
    let isSettling = false;

    // Gentle magnetic slowdown zone: slightly dampens wheel speed right over the center
    // of each Featured Project card so the scroll feels guided & unhurried without ever trapping.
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
      // Smooth bell curve: ~0.68x speed right at the center of a project card, 1.0x outside
      const proximity = Math.max(0, 1 - minDist / (vh * 0.24));
      return 1 - proximity * proximity * 0.32;
    };

    lenis = new window.Lenis({
      lerp: 0.082,
      wheelMultiplier: 0.92,
      smoothWheel: true,
      syncTouch: false,
      virtualScroll: (e) => {
        // Cancel any soft settle the instant the user scrolls again
        if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
        isSettling = false;
        if (Math.abs(e.deltaY) > 0 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.deltaY *= getDampeningFactor();
        }
        return true;
      }
    });

    // Soft guided magnetic settle: after user finishes a slow scroll near a Featured Project,
    // gently glide that card into its clean centered frame (only when close & low velocity).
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
        // Only softly guide when user paused close to a card (between 14px and 125px off-center)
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
      // Subtle depth parallax on Showreel banner video
      if (bannerVid) {
        const br = bannerVid.parentElement.getBoundingClientRect();
        if (br.bottom > 0 && br.top < window.innerHeight) {
          const prog = (br.top / window.innerHeight) - 0.5;
          bannerVid.style.transform = `translate3d(0, ${(prog * 44).toFixed(1)}px, 0) scale(1.12)`;
        }
      }
      scheduleMagneticSettle();
    });

    // Route internal #anchor links smoothly through Lenis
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
  initTextAnimations();
  renderHeroAndBanner();
  renderFeaturedProjects();
  renderServicesAndNLE();
  renderArchive();
  renderTestimonials();
  wireClockAndFooter();
  wireChrome();
  initSmoothScroll();
})();
