/* =========================================================
   Page À propos — animations spécifiques
   (main.js gère déjà : Lenis, nav, intro du titre, reveals, langue)
   ========================================================= */
(function () {
  "use strict";
  // main.js retire la classe .js si GSAP est absent ou si le mouvement est réduit
  if (!window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js")) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* -------------------------------------------------------
     1. Le profil en une requête : SQL qui s'écrit, puis le résultat
     ------------------------------------------------------- */
  gsap.set(".code--q .code__line .t", { clipPath: "inset(0% 100% 0% 0%)" });
  gsap.set(".qcard__status", { opacity: 0 });
  gsap.set(".qcard--result", { opacity: 0.3 });
  gsap.set(".json__line", { opacity: 0, x: -14 });

  function buildQuery(pin) {
    const tl = gsap.timeline({
      scrollTrigger: pin
        ? { trigger: ".query__pin", start: "center center", end: "+=130%", pin: true, scrub: 1, anticipatePin: 1 }
        : { trigger: ".query__grid", start: "top 75%", end: "bottom 60%", scrub: 1 },
    });
    tl.to(".code--q .code__line .t", { clipPath: "inset(0% 0% 0% 0%)", stagger: 0.28, duration: 0.5, ease: "none" })
      .to(".qcard__run", { scale: 0.88, yoyo: true, repeat: 1, duration: 0.1 })
      .to(".qcard__status", { opacity: 1, duration: 0.2 })
      .to(".qcard--result", { opacity: 1, duration: 0.25 }, "<")
      .to(".json__line", { opacity: 1, x: 0, stagger: 0.12, duration: 0.3, ease: "power2.out" }, ">")
      .to({}, { duration: 0.35 });
    return tl;
  }
  const mm = gsap.matchMedia();
  mm.add("(min-width: 768px)", () => { buildQuery(true); });
  mm.add("(max-width: 767px)", () => { buildQuery(false); });

  /* -------------------------------------------------------
     2. Timeline : la ligne se trace, les étapes s'allument
     ------------------------------------------------------- */
  const timeline = $(".timeline");
  if (timeline) {
    gsap.fromTo(timeline, { "--p": 0 }, {
      "--p": 1, ease: "none",
      scrollTrigger: { trigger: timeline, start: "top 62%", end: "bottom 62%", scrub: 0.4 },
    });
    $$(".tl", timeline).forEach((li) => {
      ScrollTrigger.create({
        trigger: li, start: "top 62%",
        onEnter: () => li.classList.add("is-on"),
        onLeaveBack: () => li.classList.remove("is-on"),
      });
    });
  }

  /* -------------------------------------------------------
     3. Valeurs : chaque mot s'allume en passant au centre
     ------------------------------------------------------- */
  $$(".value").forEach((li) => {
    gsap.fromTo(li.querySelector(".value__name"), { color: "#d6d6d6" }, {
      color: "#1d1d1f", ease: "none",
      scrollTrigger: { trigger: li, start: "top 78%", end: "top 48%", scrub: true },
    });
  });

  /* -------------------------------------------------------
     4. Jauges de langues
     ------------------------------------------------------- */
  gsap.to(".meter i", {
    scaleX: 1, duration: 1.8, ease: "expo.out", stagger: 0.15,
    scrollTrigger: { trigger: ".langs", start: "top 85%", once: true },
  });

  /* -------------------------------------------------------
     5. Portrait : légère parallaxe
     ------------------------------------------------------- */
  gsap.to(".portrait__placeholder, .portrait:not(.portrait--headshot) img", {
    yPercent: 6, ease: "none",
    scrollTrigger: { trigger: ".page-hero", start: "top top", end: "bottom top", scrub: true },
  });
})();
