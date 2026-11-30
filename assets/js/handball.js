/* =========================================================
   Page Handball — animations spécifiques
   (main.js gère déjà : Lenis, nav, intro du titre, reveals, images data-clip, langue)
   ========================================================= */
(function () {
  "use strict";
  // main.js retire la classe .js si GSAP est absent ou si le mouvement est réduit
  if (!window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js")) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const mm = gsap.matchMedia();

  /* -------------------------------------------------------
     1. Hero : la photo plein écran se rétracte en carte arrondie
     ------------------------------------------------------- */
  gsap.set(".hb-hero__img", { scale: 1.14 });
  gsap.from(".hb-hero__frame", { opacity: 0, duration: 1.4, ease: "power2.out" });

  gsap.timeline({
    scrollTrigger: { trigger: "#hbHero", start: "top top", end: "+=100%", pin: true, scrub: 1, anticipatePin: 1 },
  })
    .to(".hb-hero__frame", { clipPath: "inset(10vh 5vw 6vh 5vw round 28px)", ease: "power2.inOut", duration: 1 }, 0)
    .to(".hb-hero__img", { scale: 1, ease: "none", duration: 1 }, 0)
    .to(".hb-hero__content", { y: -60, opacity: 0, ease: "power1.in", duration: 0.6 }, 0.1)
    .to(".hb-hero__shade", { opacity: 0.15, duration: 1 }, 0);

  /* -------------------------------------------------------
     2. Fiche joueur : 3 étapes épinglées (desktop)
     ------------------------------------------------------- */
  const imgs = $$(".pcard__img");
  const steps = $$(".pstep");
  function setStep(i) {
    imgs.forEach((im, j) => im.classList.toggle("is-active", j === i));
    steps.forEach((s, j) => s.classList.toggle("is-active", j === i));
  }
  mm.add("(min-width: 768px)", () => {
    setStep(0);
    const st = ScrollTrigger.create({
      trigger: ".pcard__pin", start: "top top", end: "+=" + window.innerHeight * 1.8,
      pin: true, anticipatePin: 1,
      onUpdate: (self) => setStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
    });
    return () => st.kill();
  });

  /* -------------------------------------------------------
     3. Graphique en marches : la ligne monte, les points s'allument
     ------------------------------------------------------- */
  const chart = $(".stepchart");
  if (chart) {
    gsap.timeline({ scrollTrigger: { trigger: chart, start: "top 80%", end: "bottom 92%", scrub: 0.8 } })
      .to(".stepchart__line", { strokeDashoffset: 0, ease: "none", duration: 1 })
      .to($$(".sc-point", chart)[0], { opacity: 1, duration: 0.12 }, 0.2)
      .to($$(".sc-point", chart)[1], { opacity: 1, duration: 0.12 }, 0.55)
      .to($$(".sc-point", chart)[2], { opacity: 1, duration: 0.12 }, 0.9);
  }

  /* -------------------------------------------------------
     4. Collage du titre : chaque photo à sa vitesse
     ------------------------------------------------------- */
  $$(".collage [data-speed]").forEach((fig) => {
    const speed = parseFloat(fig.dataset.speed);
    gsap.fromTo(fig, { yPercent: speed }, {
      yPercent: -speed, ease: "none",
      scrollTrigger: { trigger: ".collage", start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  /* -------------------------------------------------------
     5. Galerie : les colonnes défilent en sens opposés
     ------------------------------------------------------- */
  $$(".gallery__col").forEach((col) => {
    const dir = parseFloat(col.dataset.col);
    gsap.fromTo(col, { yPercent: dir * -6 }, {
      yPercent: dir * 6, ease: "none",
      scrollTrigger: { trigger: ".gallery", start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  /* -------------------------------------------------------
     6. Beach : la photo s'ouvre en grand puis glisse en parallaxe
     ------------------------------------------------------- */
  const beach = $("[data-beach]");
  if (beach) {
    gsap.fromTo(beach, { clipPath: "inset(12% 8% 12% 8% round 28px)" }, {
      clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "power2.out",
      scrollTrigger: { trigger: beach, start: "top 90%", end: "top 15%", scrub: 1 },
    });
    gsap.fromTo($("img", beach), { yPercent: -6 }, {
      yPercent: 6, ease: "none",
      scrollTrigger: { trigger: beach, start: "top bottom", end: "bottom top", scrub: true },
    });
    gsap.from($$(".beach__caption > *", beach), {
      y: 50, opacity: 0, stagger: 0.12, duration: 1.2, ease: "expo.out",
      scrollTrigger: { trigger: beach, start: "top 45%", once: true },
    });
  }
})();
