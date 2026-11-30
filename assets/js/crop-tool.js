/* =========================================================
   Mode recadrage — outil perso (n'apparaît jamais aux visiteurs)
   Activer : ajouter ?recadrage à l'adresse, ex. index.html?recadrage
   - Glisser sur une image  : déplacer le cadrage (object-position)
   - Molette sur une image  : zoomer / dézoomer (scale)
   - Double-clic            : réinitialiser l'image
   Le panneau affiche le style à copier dans le HTML (attribut style de la balise <img>).
   ========================================================= */
(function () {
  "use strict";
  if (!new URLSearchParams(location.search).has("recadrage")) return;

  const css = document.createElement("style");
  css.textContent = `
    html.cropping main img { outline: 2px dashed rgba(0,113,227,.7); outline-offset: -2px; cursor: grab; }
    html.cropping main img.crop-active { outline: 3px solid #0071e3; cursor: grabbing; }
    .crop-panel { position: fixed; z-index: 9999; right: 16px; bottom: 16px; width: min(380px, calc(100vw - 32px));
      background: #1d1d1f; color: #f5f5f7; border-radius: 20px; padding: 16px 18px;
      font: 13px/1.45 -apple-system, BlinkMacSystemFont, Inter, sans-serif; box-shadow: 0 0 0 1px #2f2f31; }
    .crop-panel b { font-size: 14px; }
    .crop-panel p { margin: 6px 0; color: #a1a1a6; }
    .crop-panel code { display: block; margin: 10px 0; padding: 10px 12px; background: #2c2c2e; border-radius: 10px;
      font: 12px/1.5 ui-monospace, Menlo, Consolas, monospace; color: #fc6a5d; white-space: pre-wrap; word-break: break-all; }
    .crop-panel button { font: inherit; border: 0; border-radius: 999px; padding: 7px 14px; cursor: pointer; background: #0071e3; color: #fff; }
    .crop-panel button + button { background: #3a3a3c; margin-left: 6px; }
  `;
  document.head.appendChild(css);
  document.documentElement.classList.add("cropping");

  const panel = document.createElement("div");
  panel.className = "crop-panel";
  panel.innerHTML = `
    <b>Mode recadrage</b>
    <p>Glisser = cadrage · Molette = zoom · Double-clic = réinitialiser</p>
    <code id="cropOut">Clique sur une image pour commencer.</code>
    <button type="button" id="cropCopy">Copier</button><button type="button" id="cropExit">Quitter</button>`;
  document.body.appendChild(panel);
  const out = panel.querySelector("#cropOut");

  const state = new WeakMap(); // img -> { x, y, z }
  let active = null, drag = null;

  function readState(img) {
    if (state.has(img)) return state.get(img);
    const cs = getComputedStyle(img);
    const pos = cs.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) : 50));
    const z = parseFloat(img.style.scale) || 1;
    const s = { x: pos[0] ?? 50, y: pos[1] ?? 50, z };
    state.set(img, s);
    return s;
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const round = (v) => Math.round(v * 10) / 10;

  function apply(img) {
    const s = readState(img);
    img.style.objectPosition = round(s.x) + "% " + round(s.y) + "%";
    img.style.transformOrigin = round(s.x) + "% " + round(s.y) + "%";
    img.style.scale = s.z === 1 ? "" : String(round(s.z * 100) / 100);
    show(img);
  }
  function styleString(img) {
    const s = readState(img);
    let st = "object-position: " + round(s.x) + "% " + round(s.y) + "%";
    if (s.z !== 1) st += "; scale: " + round(s.z * 100) / 100 + "; transform-origin: " + round(s.x) + "% " + round(s.y) + "%";
    return st;
  }
  function show(img) {
    const file = (img.getAttribute("src") || "").split("/").pop().split("?")[0];
    out.textContent = file + "\nstyle=\"" + styleString(img) + "\"";
  }
  function pick(e) {
    // L'image peut être sous un calque (texte, voile) : on cherche la première <img> sous le pointeur
    return document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.tagName === "IMG" && el.closest("main")) || null;
  }
  function select(img) {
    if (active) active.classList.remove("crop-active");
    active = img;
    img.classList.add("crop-active");
    show(img);
  }

  document.addEventListener("pointerdown", (e) => {
    if (panel.contains(e.target)) return;
    const img = pick(e);
    if (!img) return;
    e.preventDefault();
    select(img);
    const s = readState(img);
    drag = { img, x0: e.clientX, y0: e.clientY, sx: s.x, sy: s.y };
  }, true);

  document.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const s = readState(drag.img);
    const r = drag.img.getBoundingClientRect();
    // Glisser vers la droite montre la partie gauche de la photo
    s.x = clamp(drag.sx - ((e.clientX - drag.x0) / r.width) * 100 * 1.6, 0, 100);
    s.y = clamp(drag.sy - ((e.clientY - drag.y0) / r.height) * 100 * 1.6, 0, 100);
    apply(drag.img);
  });
  document.addEventListener("pointerup", () => { drag = null; });

  document.addEventListener("wheel", (e) => {
    const img = pick(e);
    if (!img) return;
    e.preventDefault();
    e.stopPropagation();
    select(img);
    const s = readState(img);
    s.z = clamp(s.z - e.deltaY * 0.0015, 1, 3);
    apply(img);
  }, { passive: false, capture: true });

  document.addEventListener("dblclick", (e) => {
    const img = pick(e);
    if (!img) return;
    state.delete(img);
    img.style.objectPosition = img.style.scale = img.style.transformOrigin = "";
    select(img);
  }, true);

  // Pas de navigation pendant le recadrage
  document.addEventListener("click", (e) => { if (pick(e)) e.preventDefault(); }, true);
  document.addEventListener("dragstart", (e) => { if (e.target.tagName === "IMG") e.preventDefault(); }, true);

  panel.querySelector("#cropCopy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(out.textContent); panel.querySelector("#cropCopy").textContent = "Copié ✓"; }
    catch (err) { panel.querySelector("#cropCopy").textContent = "Sélectionne le texte"; }
    setTimeout(() => { panel.querySelector("#cropCopy").textContent = "Copier"; }, 1500);
  });
  panel.querySelector("#cropExit").addEventListener("click", () => {
    const u = new URL(location.href); u.searchParams.delete("recadrage"); location.href = u.toString();
  });
})();
