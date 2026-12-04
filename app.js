/* ============================================================================
   APP.JS — Shortscut-Fidelity Render Engine, Text Choreography & Interactions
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

  function el(tag, cls, html) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (html != null) node.innerHTML = html;
    return node;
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

  function attachLazyVideo(vid, src, startAtSec = 0) {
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
    // 1. Split-character staggered hover roll ([data-char-roll])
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

    // 2. Masked split-word reveal ([data-split-reveal])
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
    const closeBtn = modal.querySelector(".modal__close");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal || !modal.classList.contains("is-open")) return;
    modalStage.innerHTML = "";
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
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
     styleMode: "overlay" (Archive) | "bare" (Humain Rapide / SCM)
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
    const cleanTitle = (v.title || "").replace(/^(VRSS|Alex|SCM)\s*-\s*/i, "");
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
     SHORTSCUT CIRCULAR-WHEEL 9:16 REEL ARC (Matches Buldak Reference!)
     - Borderless 16:9 canvas with semicircular plinth
     - 5–7 visible cards fanning cleanly along a wide circular wheel (zero overlap)
     - Outer cards bleed off left/right/bottom edges; zero captions, zero footer bar
     - Floating corner prev/next buttons spin through all project reels smoothly
     ========================================================================== */
  function buildWheelStage(container, ids) {
    if (!container) return;
    const items = ids.map(id => byFile[id]).filter(Boolean);
    if (!items.length) return;

    const stage = el("div", "wheel-stage");
    const track = el("div", "wheel-track");
    const total = items.length;
    let centerIdx = Math.min(2, Math.floor(total / 2));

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

      const open = () => openModal(v, "v");
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });

      track.appendChild(card);
      return { el: card, idx };
    });

    const layoutWheel = () => {
      cardEls.forEach(({ el: c, idx }) => {
        // Wrap circularly around centerIdx so the arc stays balanced on both sides
        let diff = idx - centerIdx;
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;
        const abs = Math.abs(diff);
        c.style.setProperty("--slot", diff);
        c.style.setProperty("--abs", abs);
        c.dataset.far = abs > 3 ? "true" : "false";
      });
    };

    layoutWheel();
    stage.appendChild(track);

    if (total > 5) {
      const controls = el("div", "wheel-controls");
      const prev = el("button", "wheel-btn", PREV_SVG);
      prev.type = "button";
      prev.setAttribute("aria-label", "Rotate previous reel");
      const next = el("button", "wheel-btn", NEXT_SVG);
      next.type = "button";
      next.setAttribute("aria-label", "Rotate next reel");

      prev.addEventListener("click", (e) => {
        e.stopPropagation();
        centerIdx = (centerIdx - 1 + total) % total;
        layoutWheel();
      });
      next.addEventListener("click", (e) => {
        e.stopPropagation();
        centerIdx = (centerIdx + 1) % total;
        layoutWheel();
      });

      controls.appendChild(prev);
      controls.appendChild(next);
      stage.appendChild(controls);
    }

    container.appendChild(stage);
  }

  /* ==========================================================================
     1. HERO INLINE SHOWREEL WINDOW + BANNER LOOP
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
        attachLazyVideo(vid, bunnyMp4(showreel, "480p") || mediaSrc(showreel), 2.5);
        heroMediaBtn.insertBefore(vid, heroMediaBtn.querySelector(".hero__inline-play"));
      }
      heroMediaBtn.addEventListener("click", () => openModal(showreel, "h"));
    }

    // Variant B Hero Circular Wheel Showcase
    const variantBFan = document.getElementById("variant-b-hero-fan");
    if (variantBFan) {
      buildWheelStage(variantBFan, ["ent_11", "ed_34", "edu_1", "ed_30", "ed_33", "ent_9", "edu_3"]);
    }

    // Mid-page Halftone Banner video + play button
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
     2. FEATURED PROJECTS STAGES + STICKY SCROLL-SPY
     ========================================================================== */
  function renderFeaturedProjects() {
    // 01: VRSS Circular Wheel Arc (7 real VRSS reels for full Buldak-like edge-to-edge fan!)
    const vrssStage = document.getElementById("stage-vrss");
    const vrssPool = [
      ...(CASES.vrss || []),
      "edu_2", "ent_14", "ent_19", "ent_24", "ed_27"
    ].filter((id, i, arr) => arr.indexOf(id) === i && byFile[id]).slice(0, 7);
    if (vrssStage) buildWheelStage(vrssStage, vrssPool);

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

    // 03: Humain Rapide Borderless 3-Up Vertical Strip (bare editorial captions)
    const humainStage = document.getElementById("stage-humain");
    if (humainStage) {
      (CASES.humain || ["ed_30", "ed_32", "ed_31"]).forEach((id) => {
        const v = byFile[id];
        if (v) humainStage.appendChild(makeVideoCard(v, "v", "bare"));
      });
    }

    // 04: SCM Borderless Asymmetric 16:9 + Dual 9:16 Split (bare editorial captions)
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

    // 05: Alex Circular Wheel Arc (all 12 Alex fashion shorts rotating smoothly!)
    const alexStage = document.getElementById("stage-alex");
    if (alexStage) buildWheelStage(alexStage, CASES.alex || []);

    // Sticky Scroll-Spy Wiring (Desktop)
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
            const top = target.getBoundingClientRect().top + window.scrollY - 96;
            window.scrollTo({ top, behavior: "smooth" });
          }
        });
      });

      let raf = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const focusY = window.innerHeight * 0.44;
          let best = projectCards[0];
          let bestDist = Infinity;
          projectCards.forEach((card) => {
            const r = card.getBoundingClientRect();
            const center = r.top + r.height * 0.5;
            const dist = Math.abs(center - focusY);
            if (dist < bestDist) {
              bestDist = dist;
              best = card;
            }
          });
          if (best) setActive(best.dataset.project);
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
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
      // A. Vertical 3-video fan for Short-form content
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

      // B. Single horizontal 16:9 preview for Motion & Long-form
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

    // 2-Row Staggered NLE Timeline Clips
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
        { id: "ed_33", name: "Fiona_Educational_Authority.mp4", w: 285, dur: "00:51" },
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

      if (tracks) {
        let down = false, startX = 0, startScroll = 0, dragged = false;
        tracks.addEventListener("pointerdown", (e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          down = true;
          dragged = false;
          startX = e.clientX;
          startScroll = tracks.scrollLeft;
        });
        window.addEventListener("pointermove", (e) => {
          if (!down) return;
          const dx = e.clientX - startX;
          if (Math.abs(dx) > 6) dragged = true;
          if (dragged) tracks.scrollLeft = startScroll - dx;
        });
        const stopDrag = () => {
          if (!down) return;
          down = false;
          if (dragged) {
            const block = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
            tracks.addEventListener("click", block, { capture: true, once: true });
            setTimeout(() => tracks.removeEventListener("click", block, { capture: true }), 0);
          }
        };
        window.addEventListener("pointerup", stopDrag);
        window.addEventListener("pointercancel", stopDrag);
      }
    }
  }

  /* ==========================================================================
     4. COMPACT CURATED ARCHIVE (6 cards default, borderless overlay style)
     ========================================================================== */
  function renderArchive() {
    const grid = document.getElementById("archive-grid");
    if (!grid) return;

    // Order curated top picks first so the default 6-card row looks stellar!
    const curatedFirst = ["ed_34", "edu_3", "ed_30", "ent_9", "ed_33", "edu_6"];
    const rest = VIDEOS.filter(v => v.cat !== "showreel" && !curatedFirst.includes(v.file));
    const list = [...curatedFirst.map(id => byFile[id]).filter(Boolean), ...rest];

    const countEl = document.getElementById("archive-count");
    if (countEl) countEl.textContent = `(${String(list.length).padStart(2, "0")})`;

    const INITIAL_LIMIT = 6;
    let expanded = false;
    let activeCat = "all";

    const cards = list.map((v) => {
      const card = makeVideoCard(v, v.horizontal ? "h" : "v", "overlay");
      if (card) grid.appendChild(card);
      return card;
    }).filter(Boolean);

    const moreWrap = document.getElementById("archive-more-wrap");
    const moreBtn = document.getElementById("archive-more-btn");

    const applyFilter = () => {
      let shown = 0;
      let matchingTotal = 0;
      const limit = activeCat === "all" ? INITIAL_LIMIT : 6;

      cards.forEach((card) => {
        const matches = activeCat === "all" || card.dataset.cat === activeCat;
        if (matches) matchingTotal++;
        const allow = matches && (expanded || shown < limit);
        if (allow) shown++;
        card.classList.toggle("is-hidden", !allow);
      });

      if (moreWrap && moreBtn) {
        const hasHidden = !expanded && matchingTotal > limit;
        moreWrap.style.display = hasHidden ? "" : "none";
        const label = moreBtn.querySelector(".btn-dot__label");
        if (label) label.textContent = `Show all ${matchingTotal} edits`;
      }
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
        activeCat = btn.dataset.cat;
        expanded = false;
        applyFilter();
      });
    });

    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        expanded = true;
        applyFilter();
      });
    }

    applyFilter();
  }

  /* ==========================================================================
     5. TESTIMONIALS CAROUSEL (AUTOPLAYING 9:16 VERTICAL VIDEOS!)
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
     6. LIVE ANALOG CLOCK (France / CET) + COPY EMAIL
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
})();
