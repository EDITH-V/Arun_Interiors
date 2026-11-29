/* ==========================================================================
   ARUNS INTERIOR DESIGN — Motion & interaction
   GSAP 3.13 (ScrollTrigger, SplitText) + Lenis.
   Principles (Apple HIG / Designing Fluid Interfaces):
   - everything animates from its live (presentation) value, so any motion can
     be interrupted and reversed mid-flight (menu, sheet, cursor);
   - entrances are critically damped (expo-out, no overshoot);
   - things leave along the path they came in on (sheet ⇄ right, menu ⇄ pill);
   - reduced motion swaps travel for simple fades and a vertical layout.
   ========================================================================== */
(() => {
  "use strict";

  const html = document.documentElement;
  const VERTICAL = html.classList.contains("is-vertical");
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE_POINTER = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---- Motion tokens (mirror tokens.css) ---- */
  const M = {
    out: "expo.out",
    inOut: "expo.inOut",
    in: "expo.in",
    fast: 0.24,
    base: 0.6,
    slow: 1.1,
  };

  if (!window.gsap) { html.classList.remove("is-loading"); return; }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  gsap.config({ force3D: true, nullTargetWarn: false });

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* ---------------------------------------------------------------------- */
  /* Smooth scroll                                                           */
  /* ---------------------------------------------------------------------- */
  let lenis = null;
  if (!REDUCE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    window.lenis = lenis; // handy for debugging / external anchors
  }
  const lockScroll = (on) => {
    if (lenis) on ? lenis.stop() : lenis.start();
    html.style.overflow = on ? "hidden" : "";
  };

  /* ---------------------------------------------------------------------- */
  /* Brand characters → masked spans                                         */
  /* ---------------------------------------------------------------------- */
  $$("[data-chars]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    for (const c of text) {
      const mask = document.createElement("span");
      mask.className = "ch-mask";
      const ch = document.createElement("span");
      ch.className = "ch";
      ch.textContent = c;
      mask.appendChild(ch);
      el.appendChild(mask);
    }
  });

  /* ---------------------------------------------------------------------- */
  /* Loader: logo assembles in the centre, progress line runs, logo splits   */
  /* to the corners.                                                          */
  /* ---------------------------------------------------------------------- */
  function runLoader() {
    const loader = $(".loader");
    const bar = $(".loader__bar");
    const pct = $(".loader__pct");
    const top = $(".brand--top");
    const bot = $(".brand--bottom");
    const chars = $$(".brand .ch");

    if (REDUCE) {
      gsap.set(chars, { xPercent: 0 });
      gsap.set(".brand", { opacity: 1 });
      return gsap.to(loader, { autoAlpha: 0, duration: 0.4, delay: 0.2 }).then();
    }

    gsap.set(chars, { xPercent: 120 });
    gsap.set(".brand", { opacity: 1 });

    // Place both halves of the logo at the centre (relative to their corner home)
    // Lockup: "ARUNS interior" on one line, flipped "DESIGN" hanging below
    const s = VERTICAL ? 1 : 0.72;
    const rt = top.getBoundingClientRect();
    const rb = bot.getBoundingClientRect();
    const gap = rt.height * 0.18 * s;
    const W = rt.width * s + gap + rb.width * s;
    const left0 = innerWidth / 2 - W / 2;
    const topY = innerHeight / 2 - (rt.height * s) / 2 - rb.height * s * 0.22;
    const centre = (r, l, t) => ({ x: l + (r.width * s) / 2 - (r.left + r.width / 2), y: t + (r.height * s) / 2 - (r.top + r.height / 2), scale: s });
    gsap.set(top, centre(rt, left0, topY));
    gsap.set(bot, centre(rb, left0 + rt.width * s + gap, topY - rt.height * s * 0.08));

    const logoIn = gsap.to(chars, { xPercent: 0, duration: 0.75, stagger: 0.055, ease: "power3.out", delay: 0.25 });

    // Real progress (above-the-fold images) blended with a steady fake tick
    const imgs = $$("img").filter((i) => i.loading !== "lazy");
    let loaded = 0;
    const done = () => { loaded++; };
    imgs.forEach((img) => (img.complete ? done() : (img.addEventListener("load", done, { once: true }), img.addEventListener("error", done, { once: true }))));
    const started = performance.now();

    return new Promise((resolve) => {
      let p = 0;
      const tick = () => {
        const real = imgs.length ? (loaded / imgs.length) * 100 : 100;
        const cap = performance.now() - started > 7000 ? 100 : real; // never hang on a slow image
        // ~2.6s minimum count, so the logo has time to settle (never faster than real loading)
        p = Math.min(cap, ((performance.now() - started) / 2600) * 100);
        bar.style.setProperty("--p", p + "%");
        pct.textContent = Math.round(p) + "%";
        if (p >= 100 && !logoIn.isActive()) finish();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);

      const finish = () => {
        const tl = gsap.timeline({ onComplete: resolve });
        tl.to([bar, pct], { autoAlpha: 0, duration: 0.35, ease: "none" }, 0.1)
          .to([top, bot], { x: 0, y: 0, scale: 1, duration: 1.35, ease: M.inOut }, 0.45)
          .to(loader, { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" }, 0.85)
          .add(() => html.classList.remove("is-loading"), 1.0);
      };
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Hero entrance                                                            */
  /* ---------------------------------------------------------------------- */
  const heroSplit = new SplitText("[data-hero-title]", { type: "lines", mask: "lines", linesClass: "line" });
  if (!REDUCE) {
    gsap.set(heroSplit.lines, { yPercent: 110 });
    gsap.set("[data-hero-fade]", { autoAlpha: 0, y: 18 });
    gsap.set("[data-hero-img]", { clipPath: "inset(0% 0% 0% 100%)" });
    gsap.set("[data-hero-img] img", { scale: 1.45 });
    gsap.set(".hero-media .media:not([data-hero-img])", { autoAlpha: 0 });
  }
  function heroIn() {
    html.classList.remove("is-loading");
    if (REDUCE) return;
    const tl = gsap.timeline();
    tl.to(heroSplit.lines, { yPercent: 0, duration: M.slow + 0.2, stagger: 0.09, ease: M.out }, 0)
      .to("[data-hero-img]", { clipPath: "inset(0% 0% 0% 0%)", duration: 1.5, ease: M.inOut }, 0)
      .to("[data-hero-img] img", { scale: 1.12, duration: 1.9, ease: M.out }, 0.1)
      .to("[data-hero-fade]", { autoAlpha: 1, y: 0, duration: 1, stagger: 0.12, ease: M.out }, 0.45)
      .to(".hero-media .media:not([data-hero-img])", { autoAlpha: 1, duration: 0.8, ease: "none" }, 0.9);
  }

  /* ---------------------------------------------------------------------- */
  /* Scroll scenes                                                            */
  /* ---------------------------------------------------------------------- */
  let hTween = null;
  let hST = null;
  const vw = (n) => (innerWidth * n) / 100;
  const vh = (n) => (innerHeight * n) / 100;

  // Trigger config that works inside the horizontal track or in vertical mode
  const inView = (trigger, extra = {}) =>
    hTween && trigger.closest(".h-track")
      ? { trigger, containerAnimation: hTween, start: "left 82%", ...extra.h }
      : { trigger, start: "top 85%", ...extra.v };

  function buildScenes() {
    const track = $(".h-track");

    /* ---- 1. Horizontal journey (desktop) ---- */
    if (!VERTICAL) {
      const dist = () => track.scrollWidth - innerWidth;
      hTween = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: ".h-wrap",
          start: "top top",
          end: () => "+=" + dist(),
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });
      hST = hTween.scrollTrigger;

      // Layered parallax: each floating image drifts at its own speed
      $$("[data-px]").forEach((el) => {
        const px = parseFloat(el.dataset.px);
        gsap.fromTo(el, { x: () => vw(px) }, {
          x: () => -vw(px), ease: "none",
          scrollTrigger: { trigger: el.closest(".panel"), containerAnimation: hTween, start: "left right", end: "right left", scrub: true, invalidateOnRefresh: true },
        });
      });

      // Inner image drift (photos breathe as they cross the screen)
      $$(".h-track .media:not([data-hero-img]) img, .card__media img").forEach((img) => {
        gsap.fromTo(img, { xPercent: -6 }, {
          xPercent: 6, ease: "none",
          scrollTrigger: { trigger: img.closest(".media, .card"), containerAnimation: hTween, start: "left right", end: "right left", scrub: true },
        });
      });
      gsap.to("[data-hero-img] img", { xPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero-media", containerAnimation: hTween, start: "left 84%", end: "right left", scrub: true } });

      // Rotated "Principles" band scrolls vertically while the page moves sideways
      const band = $(".band__track");
      gsap.set(band, { xPercent: -50, rotation: 180 });
      gsap.fromTo(band, { y: () => -(band.offsetHeight - innerHeight) * 0.2 }, {
        y: () => -(band.offsetHeight - innerHeight) * 0.8, ease: "none",
        scrollTrigger: { trigger: ".band", containerAnimation: hTween, start: "left right", end: "right left", scrub: true, invalidateOnRefresh: true },
      });

      // Giant pillar words slide at different speeds
      $$("[data-row-speed]").forEach((row) => {
        const sp = parseFloat(row.dataset.rowSpeed);
        gsap.fromTo(row, { x: () => vw(sp) }, {
          x: () => -vw(sp), ease: "none",
          scrollTrigger: { trigger: ".pillars", containerAnimation: hTween, start: "left right", end: "right left", scrub: true, invalidateOnRefresh: true },
        });
      });

      // Menu pill appears once you leave the hero (the hero has its own nav)
      const pill = $(".menu-pill");
      gsap.set(pill, { autoAlpha: 0 });
      let pillShown = false;
      ScrollTrigger.create({
        start: 0, end: "max",
        onUpdate: (self) => {
          const show = self.scroll() > vw(20) || menuOpen;
          if (show === pillShown) return;
          pillShown = show;
          gsap.to(pill, { autoAlpha: show ? 1 : 0, duration: 0.4, overwrite: true });
        },
      });
    } else if (!REDUCE) {
      /* ---- Vertical mode: gentle vertical parallax ---- */
      $$("[data-px]").forEach((el) => {
        const px = parseFloat(el.dataset.px);
        gsap.fromTo(el, { y: () => vh(px) }, { y: () => -vh(px), ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
      });
      $$(".media img, .card__media img").forEach((img) => {
        gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      });
      const band = $(".band__track");
      gsap.set(band, { yPercent: -50, rotation: 0 });
      gsap.fromTo(band, { x: 0 }, { x: () => -(band.scrollWidth - innerWidth) * 0.5, ease: "none", scrollTrigger: { trigger: ".band", start: "top bottom", end: "bottom top", scrub: true } });
    }

    if (REDUCE) return;

    /* ---- 2. Masked line reveals for headlines ---- */
    $$("[data-split]").forEach((el) => {
      const split = new SplitText(el, { type: "lines", mask: "lines" });
      gsap.from(split.lines, {
        yPercent: 110, duration: M.slow, stagger: 0.08, ease: M.out,
        scrollTrigger: inView(el, { h: { start: "left 78%" } }),
      });
    });

    /* ---- 3. Soft fades for paragraphs ---- */
    $$("[data-fade]").forEach((el) => {
      gsap.from(el, { autoAlpha: 0, y: 24, duration: 1, ease: M.out, scrollTrigger: inView(el) });
    });

    /* ---- 4. Word-by-word reveal on the dark panel ---- */
    $$("[data-reveal-words]").forEach((el) => {
      const split = new SplitText(el, { type: "words", wordsClass: "w" });
      gsap.to(split.words, {
        opacity: 1, ease: "none", stagger: 0.05,
        scrollTrigger: hTween
          ? { trigger: el, containerAnimation: hTween, start: "left 88%", end: "right 70%", scrub: true }
          : { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true },
      });
    });

    /* ---- 5. Image grows to fill the screen ---- */
    const growTL = gsap.timeline({ scrollTrigger: { trigger: ".grow", start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true } });
    growTL
      .to(".grow__media", { width: () => innerWidth, height: () => innerHeight, ease: "power1.inOut" }, 0)
      .to(".grow__media img", { scale: 1, ease: "power1.inOut" }, 0)
      .to(".grow__caption--l", { x: () => -vw(18), autoAlpha: 0, ease: "power1.in" }, 0)
      .to(".grow__caption--r", { x: () => vw(18), autoAlpha: 0, ease: "power1.in" }, 0);

    /* ---- 6. Contact: giant letters settle onto one baseline ---- */
    const giant = new SplitText("[data-giant] .g", { type: "chars", charsClass: "ch" });
    giant.chars.forEach((c, i) => {
      const off = ((i * 37) % 9) - 4; // deterministic scatter, -4..4
      gsap.fromTo(c, { yPercent: off * 18 }, {
        yPercent: 0, ease: "none",
        scrollTrigger: { trigger: "[data-giant]", start: "top bottom", end: "top 25%", scrub: true },
      });
    });
    $$("[data-py]").forEach((el) => {
      const py = parseFloat(el.dataset.py);
      gsap.fromTo(el, { y: () => vh(-py) }, { y: () => vh(py), ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: true } });
    });
    if (!VERTICAL) $$(".contact .media img").forEach((img) => {
      gsap.fromTo(img, { scale: 1.25 }, { scale: 1.02, ease: "none", scrollTrigger: { trigger: img.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });

    /* ---- 7. Footer: stretched serif letters rise from the floor ---- */
    gsap.fromTo("[data-stretch] span", { scaleY: 0.12 }, {
      scaleY: (i) => [1.5, 1.15, 1.35, 1.05, 1.45][i] || 1.2,
      ease: "none", stagger: 0.06,
      scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: true },
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Navigation: anchors work inside the horizontal track too               */
  /* ---------------------------------------------------------------------- */
  function scrollToTarget(target) {
    let y;
    if (target.id === "top") y = 0;
    else if (hST && target.closest(".h-track")) {
      const panel = target.closest(".panel") || target;
      y = hST.start + Math.min(panel.offsetLeft, hST.end - hST.start);
    } else {
      y = target.getBoundingClientRect().top + scrollY;
    }
    if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else window.scrollTo({ top: y, behavior: REDUCE ? "auto" : "smooth" });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    const target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    if (menuOpen) closeMenu(() => scrollToTarget(target));
    else scrollToTarget(target);
  });

  /* ---------------------------------------------------------------------- */
  /* Cursor — follows the pointer with a critically damped lag               */
  /* ---------------------------------------------------------------------- */
  const cursor = $(".cursor");
  const cursorLabel = $(".cursor__label");
  if (FINE_POINTER && !REDUCE) {
    const qx = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
    const qy = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
    gsap.set(cursor, { x: innerWidth / 2, y: innerHeight / 2 });
    let px = -1, py = -1;
    // Content moves under a still pointer while scrolling, so resolve the
    // hovered target from the pointer position rather than from hover events.
    const sync = () => {
      if (px < 0) return;
      const el = document.elementFromPoint(px, py);
      const t = el && el.closest("[data-cursor]");
      if (t) { if (cursorLabel.textContent !== t.dataset.cursor) cursorLabel.textContent = t.dataset.cursor; cursor.classList.add("is-active"); }
      else cursor.classList.remove("is-active");
    };
    addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; qx(px); qy(py); sync(); }, { passive: true });
    addEventListener("scroll", () => requestAnimationFrame(sync), { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-active"));
  } else {
    cursor.remove();
  }

  /* ---- Pillar hover image (lives on <body> so position:fixed is true) ---- */
  const hoverFig = $(".pillars__hover");
  if (hoverFig && FINE_POINTER && !VERTICAL) {
    document.body.appendChild(hoverFig);
    const img = $("img", hoverFig);
    const hx = gsap.quickTo(hoverFig, "x", { duration: 0.6, ease: "power3" });
    const hy = gsap.quickTo(hoverFig, "y", { duration: 0.6, ease: "power3" });
    $$(".pillar").forEach((row) => {
      row.addEventListener("pointerenter", (e) => {
        img.src = row.dataset.hoverImg;
        gsap.set(hoverFig, { x: e.clientX, y: e.clientY });
        hoverFig.classList.add("is-on");
      });
      row.addEventListener("pointermove", (e) => { hx(e.clientX); hy(e.clientY); });
      row.addEventListener("pointerleave", () => hoverFig.classList.remove("is-on"));
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Menu — a circle that grows out of the pill and shrinks back into it     */
  /* ---------------------------------------------------------------------- */
  const menu = $("#menu");
  const pill = $(".menu-pill");
  const pillLabel = $(".menu-pill__label");
  let menuOpen = false;
  const pillOrigin = () => {
    const r = pill.getBoundingClientRect();
    return `${r.left + r.width / 2}px ${r.top + r.height / 2}px`;
  };
  const menuRadius = () => Math.hypot(innerWidth, innerHeight) * 1.05;

  function openMenu() {
    menuOpen = true;
    menu.hidden = false;
    pill.setAttribute("aria-expanded", "true");
    pillLabel.textContent = pillLabel.dataset.close;
    gsap.set(pill, { autoAlpha: 1 });
    lockScroll(true);
    const o = pillOrigin();
    gsap.fromTo(menu, { clipPath: `circle(0px at ${o})` }, { clipPath: `circle(${menuRadius()}px at ${o})`, duration: REDUCE ? 0.01 : 0.9, ease: M.inOut, overwrite: true, immediateRender: false });
    const items = $$(".menu__list li, .menu__preview, .menu__foot", menu);
    gsap.fromTo(items, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05, ease: M.out, delay: REDUCE ? 0 : 0.3, overwrite: true });
    setTimeout(() => $(".menu__list a", menu)?.focus({ preventScroll: true }), 350);
  }
  function closeMenu(after) {
    menuOpen = false;
    pill.setAttribute("aria-expanded", "false");
    pillLabel.textContent = pillLabel.dataset.open;
    const o = pillOrigin();
    // starts from the live clip-path, so a quick re-tap reverses mid-flight
    gsap.to(menu, {
      clipPath: `circle(0px at ${o})`, duration: REDUCE ? 0.01 : 0.75, ease: M.inOut, overwrite: true,
      onComplete: () => { menu.hidden = true; },
    });
    lockScroll(false);
    if (hST && scrollY < vw(20)) gsap.to(pill, { autoAlpha: 0, duration: 0.4, delay: 0.4 });
    if (typeof after === "function") setTimeout(after, REDUCE ? 0 : 350);
    pill.focus({ preventScroll: true });
  }
  pill.addEventListener("click", () => (menuOpen ? closeMenu() : openMenu()));

  // Menu preview swaps image as you move down the list
  const menuImg = $("[data-menu-img]");
  const menuTitle = $(".menu__preview-title");
  $$(".menu__list a").forEach((a) => {
    const swap = () => {
      const src = `https://images.unsplash.com/photo-${a.dataset.img}?auto=format&fit=crop&w=1000&q=80`;
      if (menuImg.src === src) return;
      menuTitle.textContent = a.dataset.title;
      gsap.fromTo(menuImg, { scale: 1.12, autoAlpha: 0.4 }, { scale: 1, autoAlpha: 1, duration: 0.8, ease: M.out, overwrite: true });
      menuImg.src = src;
    };
    a.addEventListener("pointerenter", swap);
    a.addEventListener("focus", swap);
  });

  /* ---------------------------------------------------------------------- */
  /* Enquiry sheet                                                            */
  /* ---------------------------------------------------------------------- */
  const sheet = $("#enquiry");
  const panel = $(".sheet__panel", sheet);
  const scrim = $(".sheet__scrim", sheet);
  const form = $(".form", sheet);
  const doneView = $(".form__done", sheet);
  let sheetOpen = false;
  let lastFocus = null;

  function openSheet(service) {
    lastFocus = document.activeElement;
    sheetOpen = true;
    sheet.hidden = false;
    if (menuOpen) closeMenu();
    lockScroll(true);
    if (service !== undefined) $("#f-service").value = service;
    form.hidden = false;
    doneView.hidden = true;
    gsap.to(scrim, { opacity: 1, duration: 0.5, ease: "none", overwrite: true });
    gsap.to(panel, { x: "0%", duration: REDUCE ? 0.01 : 0.75, ease: M.out, overwrite: true });
    setTimeout(() => $("#f-name").focus({ preventScroll: true }), 200);
  }
  function closeSheet() {
    sheetOpen = false;
    gsap.to(scrim, { opacity: 0, duration: 0.4, ease: "none", overwrite: true });
    gsap.to(panel, { x: "105%", duration: REDUCE ? 0.01 : 0.55, ease: "power3.in", overwrite: true, onComplete: () => { if (!sheetOpen) sheet.hidden = true; } });
    lockScroll(false);
    lastFocus?.focus?.({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-enquire]");
    if (trigger) { e.preventDefault(); e.stopPropagation(); openSheet(trigger.dataset.enquire); return; }
    const card = e.target.closest(".card[data-service]");
    if (card) openSheet(card.dataset.service);
    if (e.target.closest("[data-close-sheet]")) closeSheet();
  });

  // Keep focus inside the sheet; Esc closes whichever layer is on top
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (sheetOpen) closeSheet(); else if (menuOpen) closeMenu(); }
    if (e.key === "Tab" && sheetOpen) {
      const f = $$("button, input, select, textarea, a[href]", panel).filter((n) => !n.closest("[hidden]"));
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Inline validation (on blur, not only on submit)
  const rules = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please tell us your name."),
    phone: (v) => (/^[+0-9 ()-]{8,}$/.test(v.trim()) ? "" : "Enter a phone number we can call."),
  };
  const validate = (input) => {
    const rule = rules[input.name];
    if (!rule) return true;
    const msg = rule(input.value);
    const field = input.closest(".field");
    field.classList.toggle("is-invalid", !!msg);
    $(".field__msg", field).textContent = msg;
    input.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  };
  $$("input[name=name], input[name=phone]", form).forEach((i) => {
    i.addEventListener("blur", () => i.value && validate(i));
    i.addEventListener("input", () => i.closest(".field").classList.contains("is-invalid") && validate(i));
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const inputs = $$("input[name=name], input[name=phone]", form);
    const ok = inputs.map(validate).every(Boolean);
    if (!ok) { inputs.find((i) => i.getAttribute("aria-invalid") === "true")?.focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    const subject = `Consultation request — ${d.service || "Interior design"} (${d.city})`;
    const body = `Name: ${d.name}\nPhone: ${d.phone}\nCity: ${d.city}\nService: ${d.service || "Not sure yet"}\n\n${d.message || ""}`;
    window.location.href = `mailto:arunsinteriordesigns@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    form.hidden = true;
    doneView.hidden = false;
    gsap.from(doneView, { autoAlpha: 0, y: 16, duration: 0.6, ease: M.out });
  });

  /* ---------------------------------------------------------------------- */
  /* Boot                                                                     */
  /* ---------------------------------------------------------------------- */
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  fontsReady.then(() => {
    // re-split after fonts so line breaks match the real typeface
    heroSplit.revert();
    heroSplit.split({ type: "lines", mask: "lines", linesClass: "line" });
    if (!REDUCE) gsap.set(heroSplit.lines, { yPercent: 110 });
    buildScenes();
    runLoader().then(() => {
      heroIn();
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    });
  });

  // Switching between horizontal and vertical layouts needs a fresh layout
  const mq = matchMedia("(max-width: 900px)");
  mq.addEventListener?.("change", () => location.reload());
})();
