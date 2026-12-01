/* =========================================================
   Ethan Corcher — Portfolio · Animations (GSAP + ScrollTrigger + Lenis)
   ========================================================= */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);

  // Lien de réservation (Cal.com, Calendly…) : une fois créé, coller l'URL ici.
  // Tous les boutons « Réserver un appel » pointeront alors vers l'agenda.
  const BOOKING_URL = "";
  if (BOOKING_URL) {
    $$('a[href^="contact.html?offre=appel"]').forEach((a) => {
      a.href = BOOKING_URL;
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* -------------------------------------------------------
     1. DASHBOARD — génération des graphiques (SVG)
     ------------------------------------------------------- */
  const stage = $(".hero__stage");
  const device = $("#device");
  const zoomTile = $("#zoomTarget");

  const SERIES = [0.62, 0.71, 0.68, 0.79, 0.83, 0.8, 0.92, 0.97, 1.04, 1.02, 1.16, 1.25];
  const SERIES_PREV = [0.55, 0.58, 0.6, 0.63, 0.62, 0.66, 0.7, 0.72, 0.74, 0.73, 0.78, 0.8];
  const Y_MAX = 1.4;

  // Courbe lissée (bezier) dans un repère 0–100
  function smoothPath(values, max, pad) {
    const n = values.length;
    const pts = values.map((v, i) => [(i / (n - 1)) * 100, pad + (1 - v / max) * (100 - pad * 2)]);
    let d = "M" + pts[0][0] + "," + pts[0][1];
    for (let i = 1; i < n; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const dx = (x1 - x0) / 2;
      d += "C" + (x0 + dx) + "," + y0 + " " + (x1 - dx) + "," + y1 + " " + x1 + "," + y1;
    }
    return { d, pts };
  }

  function buildCharts() {
    const main = smoothPath(SERIES, Y_MAX, 0);
    const prev = smoothPath(SERIES_PREV, Y_MAX, 0);
    $(".series__line").setAttribute("d", main.d);
    $(".series__prev").setAttribute("d", prev.d);
    $(".series__area").setAttribute("d", main.d + "L100,100L0,100Z");
    const last = main.pts[main.pts.length - 1];
    const dot = $(".chart__dot");
    const tip = $(".chart__tip");
    dot.style.left = last[0] + "%"; dot.style.top = last[1] + "%";
    tip.style.left = last[0] + "%"; tip.style.top = last[1] + "%";

    $$("[data-spark]").forEach((p) => {
      const vals = p.dataset.spark.split(",").map(Number);
      const max = Math.max.apply(null, vals) * 1.1;
      p.setAttribute("d", smoothPath(vals, max, 6).d);
    });
  }
  if ($(".series__line")) buildCharts();

  const kpis = $$(".kpi__value[data-to]").map((el) => ({
    el,
    to: parseFloat(el.dataset.to),
    dec: parseInt(el.dataset.dec || "0", 10),
    suffix: el.dataset.suffix || "",
  }));
  function setKpis(p) {
    kpis.forEach((k) => {
      const v = k.to * p;
      el_text(k.el, v.toLocaleString("en-US", { minimumFractionDigits: k.dec, maximumFractionDigits: k.dec }) + k.suffix);
    });
  }
  function el_text(el, t) { if (el.textContent !== t) el.textContent = t; }

  /* -------------------------------------------------------
     11. Marquee des compétences — boucle auto + glisser
     Indépendant de GSAP : fonctionne aussi en mouvement réduit
     (pas de défilement auto, mais glisser / trackpad restent actifs).
     ------------------------------------------------------- */
  function initMarquees() {
    const SPEED = 45;      // px/s en défilement automatique
    const FRICTION = 4;    // amortissement de l'élan après un lancer (par seconde)

    $$("[data-marquee]").forEach((row) => {
      const dir = parseFloat(row.dataset.marquee) < 0 ? -1 : 1;
      const items = Array.from(row.children);
      if (!items.length) return;

      // Un "groupe" = un motif répétable. Nombre d'éléments pair pour garder l'alternance des couleurs.
      const group = document.createElement("div");
      group.className = "marquee__group";
      items.forEach((el) => group.appendChild(el));
      if (items.length % 2) items.forEach((el) => group.appendChild(el.cloneNode(true)));

      const trackEl = document.createElement("div");
      trackEl.className = "marquee__track";
      trackEl.appendChild(group);
      row.appendChild(trackEl);
      row.classList.add("is-live");

      let unit = 0;
      const fill = () => {
        while (trackEl.children.length > 1) trackEl.lastChild.remove();
        unit = group.offsetWidth;
        if (!unit) return;
        const copies = Math.ceil((row.offsetWidth * 2) / unit) + 1;
        for (let i = 0; i < copies; i++) {
          const c = group.cloneNode(true);
          c.setAttribute("aria-hidden", "true");
          trackEl.appendChild(c);
        }
      };
      fill();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fill);
      window.addEventListener("resize", fill);

      let x = -unit / 2, push = 0, dragging = false, hover = false, visible = true;
      let speedNow = reduceMotion ? 0 : SPEED;
      let lastX = 0, lastT = 0, prev = performance.now();

      // Glisser (souris / doigt / stylet)
      row.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dragging = true; push = 0;
        lastX = e.clientX; lastT = performance.now();
        row.setPointerCapture(e.pointerId);
        row.classList.add("is-dragging");
      });
      row.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const now = performance.now();
        const dx = e.clientX - lastX;
        x += dx;
        push = dx / Math.max(1, now - lastT) * 1000;   // vitesse de lancer (px/s)
        lastX = e.clientX; lastT = now;
      });
      const release = () => {
        if (!dragging) return;
        dragging = false;
        if (performance.now() - lastT > 80) push = 0;  // lâché sans geste : pas d'élan
        row.classList.remove("is-dragging");
      };
      row.addEventListener("pointerup", release);
      row.addEventListener("pointercancel", release);

      // Trackpad / molette horizontale (Maj + molette)
      row.addEventListener("wheel", (e) => {
        let dx = e.deltaX, dy = e.deltaY;
        if (e.shiftKey && !dx) { dx = dy; dy = 0; }
        if (Math.abs(dx) <= Math.abs(dy)) return;      // geste vertical : la page défile normalement
        e.preventDefault();
        x -= dx;
        push = 0;
      }, { passive: false });

      // Ralentit au survol pour laisser lire
      row.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = true; });
      row.addEventListener("pointerleave", () => { hover = false; });

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(row);
      }

      const tick = (now) => {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        if (visible && unit) {
          if (!dragging) {
            const target = reduceMotion ? 0 : (hover ? SPEED * 0.25 : SPEED);
            speedNow += (target - speedNow) * Math.min(1, dt * 3);
            x += (speedNow * dir + push) * dt;
            push *= Math.exp(-FRICTION * dt);
          }
          x = ((x % unit) + unit) % unit - unit;          // boucle sans fin dans [-unit, 0)
          trackEl.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  initMarquees();

  /* -------------------------------------------------------
     Carrousel de projets (accueil) : flèches + clavier,
     le défilement lui-même reste natif (doigt, trackpad).
     ------------------------------------------------------- */
  function initProjectCarousel() {
    const track = $("#pcar");
    if (!track) return;
    const btns = $$("[data-pcar]");
    const step = () => {
      const card = track.querySelector(".project");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return card ? card.getBoundingClientRect().width + gap : track.clientWidth;
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      btns.forEach((b) => {
        b.disabled = b.dataset.pcar === "-1" ? track.scrollLeft <= 2 : track.scrollLeft >= max;
      });
    };
    // Index visé : plusieurs clics rapides s'additionnent au lieu de repartir de la position en cours
    let target = null, settle = 0;
    const go = (dir) => {
      const s = step();
      const last = Math.round((track.scrollWidth - track.clientWidth) / s);
      const from = target === null ? Math.round(track.scrollLeft / s) : target;
      target = Math.max(0, Math.min(last, from + dir));
      track.scrollTo({ left: target * s, behavior: reduceMotion ? "auto" : "smooth" });
      clearTimeout(settle);
      settle = setTimeout(() => { target = null; }, 700);
    };
    btns.forEach((b) => b.addEventListener("click", () => go(+b.dataset.pcar)));
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(e.key === "ArrowRight" ? 1 : -1);
      }
    });
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }
  initProjectCarousel();

  /* -------------------------------------------------------
     Fallback sans GSAP / mouvement réduit : dashboard final
     ------------------------------------------------------- */
  if (!hasGSAP || reduceMotion) {
    document.documentElement.classList.remove("js", "ec-boot");
    initMobileMenu(null);
    return;
  }

  gsap.registerPlugin(ScrollTrigger);


  /* -------------------------------------------------------
     2. Smooth scroll (Lenis)
     ------------------------------------------------------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.095, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.lenis = lenis;
  }

  /* -------------------------------------------------------
     3. Navigation
     ------------------------------------------------------- */
  const nav = $("#nav");
  ScrollTrigger.create({
    start: 8, end: "max",
    onUpdate: (self) => nav.classList.toggle("is-scrolled", self.scroll() > 8),
  });
  initMobileMenu(lenis);

  /* -------------------------------------------------------
     3b. Loader du logo — le E puis le C se tracent, le point tombe.
     Seulement à la 1re page vue de la session (classe "ec-boot" posée dans le <head>).
     Les intros des pages attendent loaderDone pour démarrer.
     ------------------------------------------------------- */
  const loaderDone = (function runLoader() {
    const root = document.documentElement;
    if (!root.classList.contains("ec-boot")) return Promise.resolve();
    try { sessionStorage.setItem("ec-intro", "1"); } catch (e) { /* navigation privée */ }
    // Le monogramme vient du pied de page (le menu n'affiche que le wordmark)
    const brandSvg = $(".footer__mono");
    if (!brandSvg) { root.classList.remove("ec-boot"); return Promise.resolve(); }

    const loader = document.createElement("div");
    loader.className = "loader";
    loader.setAttribute("aria-hidden", "true");
    const mono = brandSvg.cloneNode(true);
    mono.classList.remove("footer__mono");
    loader.appendChild(mono);
    document.body.prepend(loader);
    if (lenis) lenis.stop();

    const e = $(".ec-e", loader), c = $(".ec-c", loader), dot = $(".ec-dot", loader);
    [e, c].forEach((p) => {
      const len = p.getTotalLength();
      // bouts plats pendant le tracé, sinon les bouts carrés restent visibles à 0
      gsap.set(p, { strokeDasharray: len, strokeDashoffset: len, strokeLinecap: "butt" });
    });

    return new Promise((resolve) => {
      gsap.timeline({ delay: 0.15, onComplete: () => loader.remove() })
        .to(e, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" })
        .to(c, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut" }, "-=0.3")
        .from(dot, { y: -40, opacity: 0, duration: 0.6, ease: "bounce.out" })
        .add(() => {
          root.classList.remove("ec-boot");
          if (lenis && !$(".hero__stage")) lenis.start();   // l'accueil gère lui-même le scroll pendant son intro
          resolve();
        }, "+=0.2")
        .to(loader, { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "<");
    });
  })();

  /* -------------------------------------------------------
     4. Intro — le pipeline s'écrit et se lance
     ------------------------------------------------------- */
  // Découpe les titres en mots / lettres
  function splitEl(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w) => '<span class="word">' + w.split("").map((c) => '<span class="char">' + c + "</span>").join("") + "</span>")
      .join(" ");
    // Wordmark : le point final garde sa couleur signal
    if (el.classList.contains("wordmark")) {
      const chars = el.querySelectorAll(".char");
      const last = chars[chars.length - 1];
      if (last && last.textContent === ".") last.classList.add("wordmark__dot");
    }
  }
  $$("[data-split]").forEach(splitEl);

  if (stage && device) {
  // États initiaux du dashboard (construit ensuite au scroll)
  gsap.set(".bi .tile", { opacity: 0, y: 24 });
  gsap.set(".series, .spark", { clipPath: "inset(0% 100% 0% 0%)" });
  gsap.set(".bar i", { scaleX: 0 });
  gsap.set(".donut__val", { strokeDasharray: "0 1" });
  gsap.set(".chart__dot i", { scale: 0 });
  gsap.set(".chart__tip", { opacity: 0 });
  setKpis(0);

  // États initiaux du notebook
  gsap.set(".code__line .t", { clipPath: "inset(0% 100% 0% 0%)" });
  gsap.set(".cell__out, .cell--sql", { opacity: 0 });
  gsap.set(".cell--sql", { y: 12 });
  gsap.set(".device__inner", { y: 120 });
  gsap.set(".hero__intro > :not(.hero__name)", { y: 16 });
  gsap.set(".callout", { y: 24 });
  gsap.set(".hero__caption > *", { y: 40 });

  if (lenis) lenis.stop();
  document.documentElement.style.overflow = "hidden";

  const nbLines = $$(".cell:not(.cell--sql) .code__line .t");
  const sqlLines = $$(".cell--sql .code__line .t");

  const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
  intro
    .from(nav, { yPercent: -100, duration: 1.2 }, 0.1)
    .to(".hero__intro > :not(.hero__name)", { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.15)
    .fromTo(".hero__name .char",
      { yPercent: 115, opacity: 0, filter: "blur(14px)" },
      { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.4, stagger: 0.035 }, 0.2)
    .to(".device__inner", { opacity: 1, y: 0, duration: 1.8 }, 0.45)
    // le code « s'écrit »
    .to(nbLines, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.32, stagger: 0.075, ease: "power1.inOut" }, 1.0)
    // Run
    .to(".nb__run", { scale: 0.92, duration: 0.12, yoyo: true, repeat: 1, ease: "power2.inOut" }, ">-0.05")
    .fromTo(".cell__progress", { width: "0%" }, { width: "100%", duration: 0.7, ease: "power2.inOut" }, ">")
    .to(".cell__out", { opacity: 1, duration: 0.5 }, ">")
    .set(".cell__progress", { opacity: 0 })
    .to(".cell--sql", { opacity: 1, y: 0, duration: 0.8 }, ">-0.2")
    .to(sqlLines, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, stagger: 0.1, ease: "power1.inOut" }, "<0.1")
    .to(".callout", { opacity: 1, y: 0, duration: 1.1 }, 1.6)
    .add(() => {
      document.documentElement.style.overflow = "";
      if (lenis) lenis.start();
    }, 1.6);
  intro.pause();
  loaderDone.then(() => intro.play());

  // Passage de relais : le grand wordmark du hero s'efface au scroll, celui du menu apparaît
  const navWord = $(".nav__brand .wordmark");
  if (navWord) {
    gsap.fromTo(navWord, { opacity: 0, y: -8 }, {
      opacity: 1, y: 0, ease: "none",
      scrollTrigger: { start: 20, end: 220, scrub: true },
    });
  }

  /* -------------------------------------------------------
     5. Plongée dans la donnée — scroll épinglé
     ------------------------------------------------------- */
  // Géométrie calculée sur la mise en page (indépendante des transforms)
  function geometry() {
    const vw = stage.clientWidth;
    const vh = stage.clientHeight;
    const navH = nav.offsetHeight;
    const dl = device.offsetLeft, dt = device.offsetTop;
    const dw = device.offsetWidth, dh = device.offsetHeight;

    // Desktop : la page data remonte et occupe tout l'écran sous la nav
    const fit = { s: 1, x: 0, y: navH - dt };

    let tx = 0, ty = 0, el = zoomTile;
    while (el && el !== device) { tx += el.offsetLeft; ty += el.offsetTop; el = el.offsetParent; }
    const tw = zoomTile.offsetWidth, th = zoomTile.offsetHeight;
    const zs = Math.max(vw / tw, vh / th) * 1.12;

    // Sur téléphone, l'écran paysage est petit : on cadre directement le graphique principal
    if (vw < 768) {
      const ms = (vw - 24) / tw;
      fit.s = ms;
      fit.x = vw / 2 - dl - (tx + tw / 2) * ms;
      fit.y = navH + (vh - navH) / 2 - dt - (ty + th / 2) * ms;
    }
    const zoom = {
      s: zs,
      x: vw / 2 - dl - (tx + tw / 2) * zs,
      y: vh / 2 - dt - (ty + th / 2) * zs,
    };
    return { fit, zoom };
  }
  let geo = geometry();
  ScrollTrigger.addEventListener("refreshInit", () => { geo = geometry(); });
  gsap.set(device, { transformOrigin: "0 0" });

  // Les callbacks peuvent être ignorés lors d'un saut de scroll : on synchronise les KPI à chaque frame
  const kpiProxy = { p: 0 };
  let kpiShown = -1;
  gsap.ticker.add(() => {
    if (kpiProxy.p !== kpiShown) { kpiShown = kpiProxy.p; setKpis(kpiShown); }
  });

  const heroTl = gsap.timeline({
    scrollTrigger: {
      trigger: "#hero",
      start: "top top",
      end: () => "+=" + window.innerHeight * 3.4,
      pin: true,
      scrub: 1,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });
  heroTl
    // 1) le titre s'efface, l'écran se recentre
    .to(".hero__intro", { opacity: 0, y: -70, filter: "blur(10px)", duration: 0.1, ease: "power1.in" }, 0)
    .to(".hero__fade", { opacity: 0, duration: 0.06 }, 0)
    .to(device, { x: () => geo.fit.x, y: () => geo.fit.y, scale: () => geo.fit.s, duration: 0.14, ease: "power2.inOut" }, 0)
    .to(".screen", { borderRadius: 0, duration: 0.12, ease: "power2.inOut" }, 0.02)
    // 2) du code au dashboard
    .to(".nb", { autoAlpha: 0, scale: 0.97, duration: 0.06 }, 0.12)
    .to(".bi", { autoAlpha: 1, duration: 0.05 }, 0.13)
    .to(".bi .tile", { opacity: 1, y: 0, stagger: 0.012, duration: 0.07, ease: "power2.out" }, 0.14)
    .to(kpiProxy, { p: 1, duration: 0.16, ease: "power2.out" }, 0.16)
    .to(".spark", { clipPath: "inset(0% 0% 0% 0%)", duration: 0.12, ease: "none" }, 0.17)
    .to(".series", { clipPath: "inset(0% 0% 0% 0%)", duration: 0.18, ease: "none" }, 0.17)
    .to(".bar i", { scaleX: 1, stagger: 0.01, duration: 0.12, ease: "power2.out" }, 0.2)
    .to(".donut__val", { strokeDasharray: "0.987 1", duration: 0.14, ease: "power2.out" }, 0.2)
    .to(".chart__dot i", { scale: 1, duration: 0.04, ease: "back.out(2)" }, 0.35)
    .to(".chart__tip", { opacity: 1, duration: 0.04 }, 0.36)
    // 3) plongée dans le graphique
    .to(device, { x: () => geo.zoom.x, y: () => geo.zoom.y, scale: () => geo.zoom.s, duration: 0.36, ease: "power3.in" }, 0.46)
    .to(".tile--chart > *", { opacity: 0, duration: 0.06 }, 0.76)
    .to(".hero__caption > *", { opacity: 1, y: 0, stagger: 0.02, duration: 0.08, ease: "power2.out" }, 0.83)
    .to({}, { duration: 0.08 });
  } else {
    /* Intro des pages intérieures */
    gsap.set("[data-intro]", { y: 24 });
    const pageIntro = gsap.timeline({ defaults: { ease: "expo.out" }, paused: true })
      .from(nav, { yPercent: -100, duration: 1.2 }, 0.1)
      .fromTo("[data-split] .char",
        { yPercent: 115, opacity: 0, filter: "blur(14px)" },
        { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.3, stagger: 0.022 }, 0.2)
      .to("[data-intro]", { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 0.4);
    loaderDone.then(() => pageIntro.play());
  }

  /* -------------------------------------------------------
     6. Reveals génériques
     ------------------------------------------------------- */
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 88%",
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.08, overwrite: true }),
  });

  /* -------------------------------------------------------
     7. Manifeste — les mots s'allument au scroll
     ------------------------------------------------------- */
  let manifestoST = null;
  function buildManifesto() {
    const el = $("#manifestoText");
    if (!el) return;
    if (manifestoST) { manifestoST.scrollTrigger && manifestoST.scrollTrigger.kill(); manifestoST.kill(); }
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => '<span class="w">' + w + "</span>").join(" ");
    manifestoST = gsap.to(el.querySelectorAll(".w"), {
      color: "#1d1d1f",
      stagger: 0.1,
      ease: "none",
      scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: 0.6 },
    });
  }
  buildManifesto();

  /* -------------------------------------------------------
     8. Points forts — défilement horizontal épinglé
     ------------------------------------------------------- */
  const mm = gsap.matchMedia();
  const track = $("#hlTrack");
  const dots = $$("#hlDots .playback__dot");

  if (track) mm.add("(min-width: 768px)", () => {
    const distance = () => track.scrollWidth - window.innerWidth;
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: ".highlights__pin",
        start: "center center",
        end: () => "+=" + distance(),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const i = Math.round(self.progress * (dots.length - 1));
          dots.forEach((d, j) => d.classList.toggle("is-active", j === i));
        },
      },
    });
  });

  /* -------------------------------------------------------
     9. Compteurs
     ------------------------------------------------------- */
  $$("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count);
    const obj = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 88%", once: true,
      onEnter: () => gsap.to(obj, {
        v: target, duration: target > 50 ? 2 : 1.2, ease: "power2.out",
        onUpdate: () => { el.textContent = Math.round(obj.v); },
      }),
    });
  });

  /* -------------------------------------------------------
     10. Images éditoriales — reveal + parallaxe
     ------------------------------------------------------- */
  $$("[data-clip]").forEach((fig) => {
    const fromRight = fig.dataset.clip === "right";
    // Pas de parallaxe (zoom) sur les vraies captures d'écran : elles restent entières
    const img = fig.querySelector("img:not(.browser__view--shot img)");
    gsap.fromTo(fig,
      { clipPath: fromRight ? "inset(0% 0% 0% 40% round 28px)" : "inset(0% 40% 0% 0% round 28px)", x: fromRight ? 80 : -80 },
      { clipPath: "inset(0% 0% 0% 0% round 28px)", x: 0, ease: "power2.out",
        scrollTrigger: { trigger: fig, start: "top 90%", end: "top 30%", scrub: 1 } });
    if (img) {
      gsap.fromTo(img, { yPercent: -7, scale: 1.12 }, {
        yPercent: 7, scale: 1, ease: "none",
        scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
      });
    }
  });

  /* -------------------------------------------------------
     13. Boutons magnétiques
     ------------------------------------------------------- */
  if (canHover) {
    $$(".magnetic").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* -------------------------------------------------------
     14. Changement de langue
     ------------------------------------------------------- */
  document.addEventListener("langchange", () => {
    buildManifesto();
    $$("[data-split][data-i18n]").forEach((el) => { splitEl(el); gsap.set(el.querySelectorAll(".char"), { opacity: 1 }); });
    gsap.fromTo(["main", ".footer"], { opacity: 0.25 }, { opacity: 1, duration: 0.6, ease: "power2.out" });
    ScrollTrigger.refresh();
  });

  /* -------------------------------------------------------
     15. Resize
     ------------------------------------------------------- */
  let lastW = window.innerWidth;
  window.addEventListener("resize", () => {
    // Sur mobile, la barre d'adresse change la hauteur : on ne rafraîchit que si la largeur change
    if (window.innerWidth !== lastW) { lastW = window.innerWidth; ScrollTrigger.refresh(); }
  });

  window.addEventListener("load", () => ScrollTrigger.refresh());

  /* -------------------------------------------------------
     Menu mobile
     ------------------------------------------------------- */
  function initMobileMenu(lenisRef) {
    const burger = $(".nav__burger");
    const menu = $("#mobile-menu");
    if (!burger || !menu) return;
    let open = false;
    const links = $$("ul a", menu);

    function toggle(force) {
      open = typeof force === "boolean" ? force : !open;
      document.documentElement.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-hidden", String(!open));
      if (window.gsap) {
        gsap.to(menu, { autoAlpha: open ? 1 : 0, duration: 0.45, ease: "power2.out" });
        if (open) gsap.fromTo(links, { yPercent: 100 }, { yPercent: 0, duration: 0.8, ease: "expo.out", stagger: 0.05, delay: 0.05 });
      } else {
        menu.style.visibility = open ? "visible" : "hidden";
        menu.style.opacity = open ? "1" : "0";
      }
      if (lenisRef) open ? lenisRef.stop() : lenisRef.start();
    }
    burger.addEventListener("click", () => toggle());
    links.forEach((a) => a.addEventListener("click", () => toggle(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) toggle(false); });
  }
})();
