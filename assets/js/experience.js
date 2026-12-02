/* =========================================================
   Page Parcours — animations spécifiques
   (main.js gère déjà : Lenis, nav, intro du titre, reveals, langue)
   ========================================================= */
(function () {
  "use strict";
  // main.js retire la classe .js si GSAP est absent ou si le mouvement est réduit
  if (!window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js")) return;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  /* -------------------------------------------------------
     1. Gantt : les barres se tracent, puis le repère « Aujourd'hui »
     ------------------------------------------------------- */
  const gantt = $("#gantt");
  // Sur mobile, le Gantt défile horizontalement : on l'ouvre sur la période récente
  const ganttScroll = $(".gantt-scroll");
  if (ganttScroll && ganttScroll.scrollWidth > ganttScroll.clientWidth) {
    ganttScroll.scrollLeft = ganttScroll.scrollWidth;
  }
  if (gantt) {
    gsap.timeline({ scrollTrigger: { trigger: gantt, start: "top 85%", end: "bottom 90%", scrub: 0.8 } })
      .to($$(".gbar", gantt), { scaleX: 1, stagger: 0.12, duration: 0.6, ease: "power2.out" })
      .to($$(".glabel", gantt), { opacity: 1, stagger: 0.1, duration: 0.3 }, "-=0.5")
      .to(".gantt__today", { scaleY: 1, duration: 0.4, ease: "power2.out" }, "-=0.3")
      .to(".gantt__today span", { opacity: 1, duration: 0.2 }, "-=0.1");
  }

  /* -------------------------------------------------------
     2. Matrice : les points s'allument ligne par ligne
     ------------------------------------------------------- */
  $$(".matrix tbody tr").forEach((tr) => {
    const dots = $$("td i", tr);
    if (!dots.length) return;
    gsap.to(dots, {
      scale: 1, duration: 0.7, stagger: 0.08, ease: "back.out(2.2)",
      scrollTrigger: { trigger: tr, start: "top 85%", once: true },
    });
  });
})();
