/* =========================================================
   Page Projets — animations spécifiques
   (main.js gère déjà : Lenis, nav, intro du titre, reveals, images data-clip, langue)
   ========================================================= */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const nav = $("#nav");

  // Clic sur une ligne du catalogue : défilement doux vers le projet
  $$("a.rtable__row").forEach((row) => {
    row.addEventListener("click", (e) => {
      const target = $(row.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      const offset = -(nav ? nav.offsetHeight : 48);
      if (window.lenis) window.lenis.scrollTo(target, { offset, duration: 1.6 });
      else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: "smooth" });
      history.replaceState(null, "", row.getAttribute("href"));
    });
  });

  // main.js retire la classe .js si GSAP est absent ou si le mouvement est réduit
  if (!window.gsap || !window.ScrollTrigger || !document.documentElement.classList.contains("js")) return;

  /* -------------------------------------------------------
     1. Catalogue : la requête s'écrit puis les lignes tombent
     ------------------------------------------------------- */
  gsap.set(".catalog .code__line .t", { clipPath: "inset(0% 100% 0% 0%)" });
  gsap.set(".rtable__row", { opacity: 0, y: 10 });
  gsap.set(".catalog .qcard__status", { opacity: 0 });

  gsap.timeline({ delay: 0.9 })
    .to(".catalog .code__line .t", { clipPath: "inset(0% 0% 0% 0%)", duration: 0.45, stagger: 0.25, ease: "power1.inOut" })
    .to(".catalog .qcard__run", { scale: 0.88, yoyo: true, repeat: 1, duration: 0.12 })
    .to(".rtable__row", { opacity: 1, y: 0, duration: 0.6, stagger: 0.09, ease: "expo.out" })
    .to(".catalog .qcard__status", { opacity: 1, duration: 0.4 }, "-=0.3");

  /* -------------------------------------------------------
     2. Schémas : les briques apparaissent, les liens se tracent, les messages circulent
     ------------------------------------------------------- */
  $$(".viz").forEach((fig) => {
    const nodes = $$(".node", fig);
    const edges = $$(".edge", fig);
    gsap.set(nodes, { y: 12, transformOrigin: "50% 50%" });
    gsap.timeline({ scrollTrigger: { trigger: fig, start: "top 70%", once: true } })
      .to(nodes, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "expo.out" })
      .to(edges, { strokeDashoffset: 0, duration: 0.9, stagger: 0.06, ease: "power2.inOut" }, 0.35)
      .to($(".flows", fig), { opacity: 1, duration: 0.6 }, ">-0.2");
  });
})();
