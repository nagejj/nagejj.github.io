/*
 * Scroll-driven cinematic portfolio.
 *
 * All timing is in film seconds, read from frames taken every 0.5s of film_master.mp4.
 * If the film changes, re-read the frames and update the tables below.
 * A segment with from === to is a HOLD: the film pauses while a section is read.
 */
document.documentElement.classList.add("js");

(() => {
  "use strict";

  const CFG = window.CONFIG || {};
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (e0, e1, v) => {
    const t = clamp((v - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobileViewport = () => window.matchMedia("(max-width: 760px)").matches;

  /* ---------------- timing tables (film seconds) ----------------
     finishes turning 3.0 | close-up 8.0 | seated 11.5 | desk stops 14.0
     starts walking 17.0 | stops walking 18.5 | hands come down 22.0 | end 22.7 (no wave in this film) */
  const FILM_END = 22.7;

  const SEGMENTS = [                                  // h = scroll length in viewport heights
    { t: [0, 3.5], h: 1.0 },                          // turns to camera
    { t: [3.5, 3.5], h: 0.9, id: "intro" },
    { t: [3.5, 8.0], h: 1.1 },                        // steps forward, close-up
    { t: [8.0, 8.0], h: 0.9, id: "about" },
    { t: [8.0, 14.75], h: 1.5 },                      // pulls back, sits, desk arrives
    { t: [14.75, 14.75], h: 1.3, id: "work" },
    { t: [14.75, 18.5], h: 1.3 },                     // stands, walks
    { t: [18.5, 18.5], h: 0.9, id: "skills" },
    { t: [18.5, 21.9], h: 1.0 },                      // raises hands, pulls down
    { t: [21.9, 21.9], h: 0.9, id: "resume" },
    { t: [21.9, FILM_END], h: 0.7 },
    { t: [FILM_END, FILM_END], h: 1.1, id: "contact" }
  ];

  // Section visibility: [fadeIn start, fadeIn end, fadeOut start, fadeOut end]
  const WINDOWS = {
    intro: [-2, -1, 4.4, 5.4],
    about: [7.6, 8.0, 8.6, 9.4],
    work: [13.6, 14.2, 15.0, 15.6],
    skills: [16.5, 17.0, 19.0, 19.6],
    resume: [20.7, 21.1, 22.05, 22.3],
    contact: [22.15, 22.55, 999, 1000]
  };

  // Desktop: sideways shift of the film (vw), keeping him clear of the text.
  const FILM_SHIFT = [
    { t: 0, x: 22 }, { t: 8.0, x: 22 }, { t: 11.5, x: 0 }, { t: 14.0, x: -21 },
    { t: 15.0, x: -21 }, { t: 16.0, x: -22 }, { t: 18.5, x: -22 }, { t: 19.2, x: -12 },
    { t: FILM_END, x: -10 }
  ];

  // Mobile: where he is inside the film (fraction of width), so he stays centred.
  const SUBJECT_X = [
    { t: 0, x: 0.5 }, { t: 2.5, x: 0.49 }, { t: 3.5, x: 0.46 }, { t: 5.0, x: 0.49 }, { t: 7.5, x: 0.51 }, { t: 8.0, x: 0.5 }, { t: 8.5, x: 0.46 },
    { t: 9.0, x: 0.49 }, { t: 11.0, x: 0.49 }, { t: 11.75, x: 0.39 }, { t: 13.0, x: 0.40 },
    { t: 15.0, x: 0.42 }, { t: 15.25, x: 0.73 }, { t: 16.5, x: 0.71 }, { t: 17.0, x: 0.65 },
    { t: 17.5, x: 0.56 }, { t: 18.0, x: 0.45 }, { t: 18.5, x: 0.40 }, { t: 18.75, x: 0.40 },
    { t: 19.0, x: 0.5 }
  ];

  // Mobile: shrink the film during the close-up so the panel stays below his face.
  const MOBILE_SCALE = [
    { t: 0, x: 1 }, { t: 7.5, x: 1 }, { t: 7.8, x: 0.74 }, { t: 8.7, x: 0.74 }, { t: 9.6, x: 1 }
  ];

  // Where he is in the final frame (fractions of the film), for the contact frame.
  const FRAME_BOX = { left: 0.37, right: 0.63, top: 0.05, bottom: 0.98 };
  const FRAME_BOX_MOBILE = { left: 0.39, right: 0.61, top: 0.08, bottom: 0.5 }; // upper body only

  function keyAt(table, t, lerpFn) {
    if (t <= table[0].t) return table[0].x;
    for (let i = 1; i < table.length; i++) {
      if (t <= table[i].t) {
        const a = table[i - 1], b = table[i];
        return lerpFn(a.x, b.x, smooth(a.t, b.t, t));
      }
    }
    return table[table.length - 1].x;
  }

  const CHIP_START = 16.8, CHIP_STEP = 0.08; // chips appear one by one while he walks
  const RESUME_DROP = [21.0, 21.9];          // synced to the pull-down
  const FRAME_DRAW = [22.15, 22.65];         // film ends here (no wave)

  /* ---------------- content from config.js ---------------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), CFG);
  const list = (items, fn) => (items || []).map(fn).join("");
  document.title = `${CFG.name} — ${CFG.role}`;
  $$("[data-config]").forEach((el) => { el.textContent = get(el.dataset.config) || ""; });

  $("#about-copy").innerHTML = list(CFG.about.paragraphs, (p) => `<p class="body">${p}</p>`);
  $("#stats").innerHTML = list(CFG.about.stats, (s) => `<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`);
  $("#project-stack").innerHTML = list(CFG.work.projects, (p, i) => `
    <article class="project-card" data-card>
      <p class="card-top"><span class="card-no">0${i + 1}</span><span>${p.client}</span></p>
      <h3>${p.title}</h3>
      <p class="card-copy">${p.copy}</p>
      <ul class="tags">${list(p.tech, (t) => `<li>${t}</li>`)}</ul>
    </article>`);
  $("#skill-groups").innerHTML = list(CFG.skills.groups, (g) => `
    <div class="skill-group">
      <p class="skill-label">${g.label}</p>
      <ul class="chips">${list(g.items, (x) => `<li>${x}</li>`)}</ul>
    </div>`);
  $("#experience").innerHTML = list(CFG.resume.experience, (e) => `<p><strong>${e.title}</strong><br>${e.text}</p>`);
  $("#resume-btn").href = CFG.resume.file;
  const emailEl = $("#email");
  emailEl.textContent = CFG.contact.email;
  emailEl.href = `mailto:${CFG.contact.email}`;
  emailEl.hidden = !CFG.contact.email;
  $("#socials").innerHTML = list((CFG.contact.links || []).filter((l) => l.url), (l) =>
    `<a class="btn" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label} ↗</a>`);

  /* ---------------- elements ---------------- */
  const video = $("#film");
  const wrap = $("#film-wrap");
  const stage = $("#stage");
  const progressBar = $("#progress-bar");
  const hint = $("#scroll-hint");
  const topbar = $("#topbar");
  const frameEl = $("#frame");
  const frameRect = $("#contact-frame");
  const spacer = $("#spacer");
  const screens = {};
  $$(".screen").forEach((s) => (screens[s.dataset.section] = s));
  const cards = $$("[data-card]");
  const chips = $$(".chips li");
  const resumeCard = $("#resume-card");
  const navLinks = $$("[data-nav]").map((link) => ({ link, id: link.dataset.nav }));

  /* ---------------- scroll geometry ---------------- */
  let segLayout = [];   // {top(px), px, seg}
  let docMax = 1;
  let targetTime = 0;
  let displayTime = 0;
  let activeHoldId = "intro";
  let holdProgress = 0; // 0..1 through the work hold (drives the flying cards)
  let scrollNorm = 0;

  function measure() {
    const vh = window.innerHeight;
    let acc = 0;
    segLayout = SEGMENTS.map((seg) => {
      const px = seg.h * vh;
      const item = { top: acc, px, seg };
      acc += px;
      return item;
    });
    spacer.style.height = `${acc}px`;
    docMax = Math.max(1, acc - vh);
  }

  function segTimeAt(y) {
    for (let i = 0; i < segLayout.length; i++) {
      const { top, px, seg } = segLayout[i];
      const last = i === segLayout.length - 1;
      if (y < top + px || last) {
        const p = clamp((y - top) / px, 0, 1);
        return {
          time: lerp(seg.t[0], seg.t[1], p),
          holdId: seg.id || null,
          holdP: seg.id ? p : 0,
          index: i
        };
      }
    }
    return { time: FILM_END, holdId: "contact", holdP: 1, index: segLayout.length - 1 };
  }

  function readScroll() {
    const y = window.scrollY;
    const r = segTimeAt(y);
    targetTime = clamp(r.time, 0, FILM_END);
    activeHoldId = r.holdId || activeHoldId;
    if (r.holdId === "work") holdProgress = r.holdP;
    else if (r.index < segLayout.findIndex((s) => s.seg.id === "work")) holdProgress = 0;
    else if (r.index > segLayout.findIndex((s) => s.seg.id === "work")) holdProgress = 1;
    scrollNorm = clamp(y / docMax, 0, 1);
  }

  function holdScrollTarget(id) {
    if (id === "home") id = "intro";
    const item = segLayout.find((s) => s.seg.id === id);
    return item ? item.top + item.px * 0.5 : 0;
  }

  /* ---------------- film-time driven visuals ---------------- */
  function windowOpacity(t, w) {
    return smooth(w[0], w[1], t) * (1 - smooth(w[2], w[3], t));
  }

  function shiftAt(t) {
    return keyAt(FILM_SHIFT, t, lerp);
  }

  function applyVisuals() {
    const t = displayTime;
    let visibleId = "intro";

    Object.entries(WINDOWS).forEach(([id, w]) => {
      const op = windowOpacity(t, w);
      const el = screens[id];
      if (!el) return;
      el.style.opacity = op.toFixed(3);
      el.style.visibility = op > 0.01 ? "visible" : "hidden";
      el.classList.toggle("is-active", op > 0.05);
      el.toggleAttribute("inert", op <= 0.01);
      el.setAttribute("aria-hidden", op <= 0.01 ? "true" : "false");
      if (op > 0.05) visibleId = id;
    });

    // Project cards fly in one by one from the laptop side during the Work hold.
    cards.forEach((card, i) => {
      const reveal = smooth(i * 0.12, i * 0.12 + 0.22, holdProgress);
      card.style.opacity = reveal.toFixed(3);
      card.style.transform = reducedMotion
        ? "none"
        : `translate3d(${((1 - reveal) * -22).toFixed(1)}vw, ${((1 - reveal) * 3).toFixed(1)}vh, 0) rotateY(${((1 - reveal) * 38).toFixed(1)}deg) scale(${(0.55 + reveal * 0.45).toFixed(3)})`;
    });

    // Skill chips appear one by one (scale + blur) while he walks past.
    chips.forEach((chip, i) => {
      const reveal = smooth(CHIP_START + i * CHIP_STEP, CHIP_START + i * CHIP_STEP + 0.35, t);
      chip.style.opacity = reveal.toFixed(3);
      chip.style.filter = reducedMotion ? "none" : `blur(${((1 - reveal) * 6).toFixed(1)}px)`;
      chip.style.transform = reducedMotion ? "none" : `scale(${(0.8 + reveal * 0.2).toFixed(3)})`;
    });

    // Résumé paper card drops from the top, synced to the pull-down.
    if (resumeCard) {
      const drop = smooth(RESUME_DROP[0], RESUME_DROP[1], t);
      resumeCard.style.opacity = drop.toFixed(3);
      resumeCard.style.transform = reducedMotion
        ? "none"
        : `translateY(${((1 - drop) * -105).toFixed(1)}%) rotate(${((1 - drop) * -2.5).toFixed(2)}deg)`;
    }

    // Mobile: film fills the height and he stays centred. Desktop: keyframed shift.
    if (!isMobileViewport()) {
      wrap.style.transform = `translate(calc(-50% + ${shiftAt(t).toFixed(2)}vw), -50%)`;
    } else {
      const k = keyAt(MOBILE_SCALE, t, lerp);
      const dx = (0.5 - keyAt(SUBJECT_X, t, lerp)) * wrap.offsetWidth * k;
      const dy = -(1 - k) * wrap.offsetHeight / 2; // keep the top edge in place
      wrap.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px)) scale(${k.toFixed(3)})`;
    }

    // SVG frame drawn around him, placed from the film's on-screen box.
    const draw = smooth(FRAME_DRAW[0], FRAME_DRAW[1], t);
    frameEl.style.opacity = draw > 0.004 ? "1" : "0";
    frameRect.style.strokeDashoffset = String(1 - draw);
    if (draw > 0.004) {
      const r = wrap.getBoundingClientRect();
      const mobile = isMobileViewport();
      const box = mobile ? FRAME_BOX_MOBILE : FRAME_BOX;
      frameEl.style.left = `${r.left + r.width * box.left}px`;
      frameEl.style.width = `${r.width * (box.right - box.left)}px`;
      frameEl.style.top = `${r.top + r.height * box.top}px`;
      frameEl.style.height = `${r.height * (box.bottom - box.top)}px`;
    }

    if (hint) {
      const op = 1 - smooth(0.01, 0.08, scrollNorm * 10);
      hint.style.opacity = clamp(op, 0, 1).toFixed(3);
      hint.style.visibility = op > 0.01 ? "visible" : "hidden";
    }

    progressBar.style.transform = `scaleX(${scrollNorm.toFixed(4)})`;
    topbar.classList.toggle("is-scrolled", window.scrollY > 40);
    navLinks.forEach(({ link, id }) => {
      const on = id === visibleId || (id === "home" && visibleId === "intro");
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  /* ---------------- playhead loop: lerp smoothing + seek guard ---------------- */
  let seeking = false;
  let filmReady = false;

  function tick() {
    displayTime += (targetTime - displayTime) * 0.16; // lerp ~0.16 per frame
    if (Math.abs(targetTime - displayTime) < 0.001) displayTime = targetTime;

    if (video && filmReady && !reducedMotion && video.duration) {
      const dur = video.duration;
      const target = clamp(displayTime, 0, Math.max(0, dur - 0.05));
      // Only seek when the gap is over 0.02s and the video is not already seeking.
      if (!seeking && Math.abs(video.currentTime - target) > 0.02) {
        try { video.currentTime = target; } catch (_) { /* decoder busy — next frame */ }
      }
    }
    applyVisuals();
    requestAnimationFrame(tick);
  }

  if (video) {
    video.addEventListener("seeking", () => (seeking = true));
    video.addEventListener("seeked", () => (seeking = false));
  }

  /* ---------------- scroll / resize ---------------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      readScroll();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    measure();
    readScroll();
  });

  /* ---------------- nav: smooth-scroll to each hold ---------------- */
  $$("[data-nav]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const id = link.dataset.nav;
      if (!menu.hidden) setMenu(false);
      window.scrollTo({
        top: holdScrollTarget(id === "home" ? "intro" : id),
        behavior: reducedMotion ? "auto" : "smooth"
      });
      history.replaceState(null, "", `#${id}`);
    });
  });

  /* ---------------- mobile menu ---------------- */
  const menuToggle = $("#menu-toggle");
  const menu = $("#menu");
  const menuLabel = menuToggle.querySelector(".menu-label");
  function setMenu(open, restoreFocus = false) {
    menu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuLabel.textContent = open ? CFG.menu.close : CFG.menu.open;
    document.body.classList.toggle("menu-open", open);
    if (open) menu.querySelector("a")?.focus();
    else if (restoreFocus) menuToggle.focus();
  }
  menuToggle.addEventListener("click", () => setMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (menu.hidden) return;
    if (e.key === "Escape") { setMenu(false, true); return; }
    if (e.key !== "Tab") return;
    const f = [menuToggle, ...menu.querySelectorAll("a")];
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
  window.addEventListener("resize", () => { if (!isMobileViewport() && !menu.hidden) setMenu(false); });

  /* ---------------- loader: download whole film, play from blob URL ---------------- */
  const loader = $("#loader");
  const loaderBar = $("#loader-bar");
  const loaderPct = $("#loader-pct");
  let loaderDone = false;

  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    loader.classList.add("is-done");
    window.setTimeout(() => {
      document.body.classList.remove("is-loading");
      measure();
      readScroll();
      displayTime = targetTime;
    }, 60);
    window.setTimeout(() => loader.remove(), 850);
  }

  function setProgress(pct) {
    const p = Math.round(clamp(pct, 0, 100));
    loaderBar.style.width = `${p}%`;
    loaderPct.textContent = String(p);
  }

  // Start on loadeddata (not canplaythrough), with a 15s fallback.
  const fallbackTimer = window.setTimeout(finishLoader, 15000);

  function markReady() {
    if (filmReady) return;
    filmReady = true;
    stage.classList.add("is-ready");
    window.clearTimeout(fallbackTimer);
    setProgress(100);
    finishLoader();
  }

  async function loadFilm() {
    const url = isMobileViewport() ? CFG.filmMobile : CFG.filmDesktop;
    if (reducedMotion || !url) {
      document.body.classList.add("no-film");
      filmReady = true;
      window.clearTimeout(fallbackTimer);
      finishLoader();
      return;
    }
    try {
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const total = Number(res.headers.get("content-length") || 0);
      const reader = res.body.getReader();
      const chunks = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        loaded += value.byteLength;
        if (total > 0) setProgress((loaded / total) * 100);
      }
      const blob = new Blob(chunks, { type: "video/mp4" });
      video.src = URL.createObjectURL(blob);
      video.load();
    } catch (_) {
      // Fallback: plain src (streaming) when the blob download fails.
      video.src = url;
      video.load();
    }
  }

  if (video) {
    video.addEventListener("loadeddata", markReady, { once: true });
    video.addEventListener("error", () => {
      document.body.classList.add("no-film");
      window.clearTimeout(fallbackTimer);
      finishLoader();
    }, { once: true });
    loadFilm();
    // iOS: on the first touch, play() then pause() so seeking works.
    window.addEventListener("touchstart", function prime() {
      if (!video.src) return; // film still downloading: prime on a later touch
      window.removeEventListener("touchstart", prime);
      video.play().then(() => video.pause()).catch(() => {});
    }, { passive: true });
  } else {
    finishLoader();
  }

  /* ---------------- boot ---------------- */
  measure();
  readScroll();
  displayTime = targetTime;
  requestAnimationFrame(tick);
  window.addEventListener("load", () => { measure(); readScroll(); });
})();
