/* =========================================================
   Page Contact — formulaire + requête JSON en direct
   Fonctionne sans serveur : à l'envoi, la messagerie du visiteur
   s'ouvre avec le message pré-rempli (lien mailto).
   ========================================================= */
(function () {
  "use strict";

  // Adresse email publique (utilisée partout sur cette page)
  const CONTACT_EMAIL = "ethancorcher@gmail.com";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const t = (key, fallback) => {
    const dict = window.I18N && window.I18N[window.currentLang || "fr"];
    return (dict && dict[key]) || fallback;
  };

  // Adresse email partout où [data-email] est présent
  $$("[data-email]").forEach((a) => { a.textContent = CONTACT_EMAIL; a.href = "mailto:" + CONTACT_EMAIL; });

  const form = $("#contactForm");
  if (!form) return;
  const card = $(".reqcard");
  const statusEl = $("#reqStatus");
  const note = $("#formNote");
  const outs = {};
  $$("[data-out]").forEach((el) => { outs[el.dataset.out] = el; });

  /* -------------------------------------------------------
     1. Requête JSON mise à jour en direct
     ------------------------------------------------------- */
  function jsonString(v, max) {
    let s = String(v).replace(/\s+/g, " ").trim();
    if (max && s.length > max) s = s.slice(0, max) + "…";
    return JSON.stringify(s);
  }
  function setOut(key, value, max) {
    const el = outs[key];
    if (!el) return;
    const empty = value == null || String(value).trim() === "";
    el.textContent = empty ? "null" : jsonString(value, max);
    el.classList.toggle("is-null", empty);
  }
  function render() {
    const data = new FormData(form);
    setOut("name", data.get("name"), 40);
    setOut("email", data.get("email"), 40);
    setOut("subject", data.get("subject"));
    setOut("message", data.get("message"), 90);
    const filled = ["name", "email", "message"].filter((k) => String(data.get(k) || "").trim()).length;
    card.classList.toggle("is-typing", filled > 0 && !form.checkValidity());
    card.classList.toggle("is-ready", form.checkValidity());
    statusEl.textContent = form.checkValidity()
      ? t("ct.r.ready", "Requête prête à être envoyée")
      : filled > 0 ? t("ct.r.typing", "Saisie en cours…") : t("ct.r.idle", "En attente de saisie…");
  }
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  document.addEventListener("langchange", render);

  // Le champ actif s'éclaire dans le JSON
  $$("[data-key]", form).forEach((input) => {
    const line = $('[data-line="' + input.dataset.key + '"]');
    if (!line) return;
    input.addEventListener("focus", () => line.classList.add("is-active"));
    input.addEventListener("blur", () => line.classList.remove("is-active"));
  });
  render();

  /* -------------------------------------------------------
     2. Envoi : validation puis ouverture de la messagerie
     ------------------------------------------------------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let firstInvalid = null;
    $$("[required]", form).forEach((el) => {
      const ok = el.checkValidity();
      el.setAttribute("aria-invalid", String(!ok));
      if (!ok && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      note.textContent = t("ct.f.err", "Merci de remplir votre nom, un email valide et votre message.");
      note.className = "cform__note is-error";
      firstInvalid.focus();
      return;
    }

    const data = new FormData(form);
    const subjectLabel = $('input[name="subject"]:checked + span', form).textContent.trim();
    const subject = "[Portfolio] " + subjectLabel + " — " + data.get("name");
    const body = data.get("message") + "\n\n— " + data.get("name") + " (" + data.get("email") + ")";
    setOut("time", new Date().toISOString().slice(0, 19));
    statusEl.textContent = t("ct.r.sent", "Ouverture de votre messagerie…");
    note.textContent = t("ct.f.ok", "Votre messagerie s'ouvre : il ne reste qu'à cliquer sur Envoyer.");
    note.className = "cform__note is-ok";
    window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  });
  $$("[required]", form).forEach((el) => el.addEventListener("input", () => el.removeAttribute("aria-invalid")));

  /* -------------------------------------------------------
     3. Copier l'email
     ------------------------------------------------------- */
  const copyBtn = $("#copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
        copyBtn.textContent = t("ct.ch.copied", "Copié ✓");
      } catch (err) {
        copyBtn.textContent = CONTACT_EMAIL;
      }
      setTimeout(() => { copyBtn.textContent = t("ct.ch.copy", "Copier"); }, 2000);
    });
  }
})();
