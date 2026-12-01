/* =========================================================
   Page Contact — formulaire + requête JSON en direct
   Fonctionne sans serveur : à l'envoi, la messagerie du visiteur
   s'ouvre avec le message pré-rempli (lien mailto).
   ========================================================= */
(function () {
  "use strict";

  // Adresse email publique (utilisée partout sur cette page)
  const CONTACT_EMAIL = "ethancorcher@gmail.com";

  // Envoi direct (Formspree ou Web3Forms) : coller ici l'URL du formulaire,
  // ex. "https://formspree.io/f/xxxxxxx". Vide = ouverture de la messagerie.
  const FORM_ENDPOINT = "";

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
  /* -------------------------------------------------------
     0. Arrivée depuis la page Services (contact.html?offre=…) :
        sujet présélectionné et message pré-rempli
     ------------------------------------------------------- */
  const OFFERS = {
    "appel":               { s: "other",      fr: "un appel découverte de 30 min",         en: "a 30-min discovery call" },
    "diagnostic":          { s: "other",      fr: "le diagnostic data (190 €)",            en: "the data diagnostic (€190)" },
    "carnet":              { s: "other",      fr: "le carnet de 5 heures (250 €)",         en: "the 5-hour pack (€250)" },
    "regie":               { s: "other",      fr: "une mission au jour (à partir de sept. 2027)", en: "a daily engagement (from Sept. 2027)" },
    "dashboard-starter":   { s: "powerbi",    fr: "la formule Dashboard Starter (390 €)",  en: "the Dashboard Starter package (€390)" },
    "dashboard-essentiel": { s: "powerbi",    fr: "la formule Dashboard Essentiel (690 €)", en: "the Dashboard Essential package (€690)" },
    "dashboard-pro":       { s: "powerbi",    fr: "la formule Dashboard Pro (1 490 €)",    en: "the Dashboard Pro package (€1,490)" },
    "dashboard-mesure":    { s: "powerbi",    fr: "un dashboard sur mesure",               en: "a custom dashboard" },
    "pipeline-import":     { s: "pipeline",   fr: "la formule Import automatisé (890 €)",  en: "the Automated import package (€890)" },
    "pipeline-cloud":      { s: "pipeline",   fr: "un pipeline cloud (Azure / Databricks)", en: "a cloud pipeline (Azure / Databricks)" },
    "auto-flux":           { s: "automation", fr: "la formule Un flux (390 €)",            en: "the One flow package (€390)" },
    "auto-pack":           { s: "automation", fr: "la formule Pack process (1 190 €)",     en: "the Process pack (€1,190)" },
    "site-onepage":        { s: "website",    fr: "la formule site One-page (790 €)",      en: "the One-page website package (€790)" },
    "site-vitrine":        { s: "website",    fr: "la formule site Vitrine (1 690 €)",     en: "the Showcase website package (€1,690)" },
    "site-suivi":          { s: "website",    fr: "le suivi de site (39 €/mois)",          en: "website care (€39/month)" },
  };
  const offerId = new URLSearchParams(window.location.search).get("offre");
  const offer = OFFERS[offerId];
  const msgField = form.elements.message;
  let prefilled = "";
  function offerMessage() {
    const lang = window.currentLang === "en" ? "en" : "fr";
    return lang === "en"
      ? "Hello Ethan,\n\nI'm interested in " + offer.en + ". Here is what I need:\n\n"
      : "Bonjour Ethan,\n\nJe suis intéressé(e) par " + offer.fr + ". Voici mon besoin :\n\n";
  }
  if (offer) {
    const radio = form.querySelector('input[name="subject"][value="' + offer.s + '"]');
    if (radio) radio.checked = true;
    if (!msgField.value.trim()) { prefilled = offerMessage(); msgField.value = prefilled; }
    // Changement de langue : on traduit le message tant qu'il n'a pas été modifié
    document.addEventListener("langchange", () => {
      if (msgField.value === prefilled) { prefilled = offerMessage(); msgField.value = prefilled; }
    });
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

    const openMail = () => {
      statusEl.textContent = t("ct.r.sent", "Ouverture de votre messagerie…");
      note.textContent = t("ct.f.ok", "Votre messagerie s'ouvre : il ne reste qu'à cliquer sur Envoyer.");
      note.className = "cform__note is-ok";
      window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    };
    if (!FORM_ENDPOINT) { openMail(); return; }

    data.set("_subject", subject);
    data.set("subject", subjectLabel);
    const btn = $('[type="submit"]', form);
    if (btn) btn.disabled = true;
    statusEl.textContent = t("ct.r.sending", "Envoi en cours…");
    fetch(FORM_ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        statusEl.textContent = t("ct.r.done", "200 OK · message envoyé");
        note.textContent = t("ct.f.sent", "Merci ! Votre message est bien parti : je vous réponds sous 48 h ouvrées.");
        note.className = "cform__note is-ok";
        form.reset();
        render();
      })
      .catch(openMail)
      .finally(() => { if (btn) btn.disabled = false; });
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
