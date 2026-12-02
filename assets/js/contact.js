/* =========================================================
   Page Contact — formulaire
   Sur Netlify : envoi direct via Netlify Forms, sans quitter la page.
   Ailleurs (GitHub Pages, serveur local) ou en cas d'échec :
   la messagerie du visiteur s'ouvre avec le message pré-rempli (mailto).
   ========================================================= */
(function () {
  "use strict";

  // Adresse email publique (utilisée partout sur cette page)
  const CONTACT_EMAIL = "ethancorcher@gmail.com";

  // Netlify Forms ne fonctionne que sur un site hébergé par Netlify
  const host = window.location.hostname;
  const DIRECT = !/(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$|^\[::1\]$|^$/.test(host);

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
  const note = $("#formNote");
  if (DIRECT) {
    note.setAttribute("data-i18n", "ct.f.note.direct");
    note.textContent = t("ct.f.note.direct", "Votre message m'arrive directement, sans ouvrir votre messagerie.");
  }

  /* -------------------------------------------------------
     1. Arrivée depuis la page Services (contact.html?offre=…) :
        sujet présélectionné et message pré-rempli
     ------------------------------------------------------- */
  const OFFERS = {
    "appel":               { s: "call",       fr: "un appel découverte de 30 min",         en: "a 30-min discovery call" },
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
  const offer = OFFERS[new URLSearchParams(window.location.search).get("offre")];
  const msgField = form.elements.message;
  let prefilled = "";
  function offerMessage() {
    return window.currentLang === "en"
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

  /* -------------------------------------------------------
     2. Envoi : validation, puis envoi direct ou messagerie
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
    const budgetLabel = form.elements.budget.selectedOptions[0].textContent.trim();
    const org = String(data.get("organisation") || "").trim();
    const subject = "[Portfolio] " + subjectLabel + " — " + data.get("name") + (org ? " (" + org + ")" : "");
    const details = [
      org ? t("ct.f.org", "Structure") + " : " + org : "",
      t("ct.f.budget", "Budget indicatif") + " : " + budgetLabel,
    ].filter(Boolean).join("\n");
    const body = data.get("message") + "\n\n" + details + "\n\n— " + data.get("name") + " (" + data.get("email") + ")";

    const openMail = () => {
      note.textContent = t("ct.f.ok", "Votre messagerie s'ouvre : il ne reste qu'à cliquer sur Envoyer.");
      note.className = "cform__note is-ok";
      window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    };
    if (!DIRECT) { openMail(); return; }

    // Netlify utilise le champ « subject » comme objet de l'email de notification
    data.set("subject", subject);
    data.set("budget", budgetLabel);
    const btn = $('[type="submit"]', form);
    if (btn) btn.disabled = true;
    note.textContent = t("ct.r.sending", "Envoi en cours…");
    note.className = "cform__note";
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(data).toString(),
    })
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        note.textContent = t("ct.f.sent", "Merci ! Votre message est bien parti : je vous réponds sous 48 h ouvrées.");
        note.className = "cform__note is-ok";
        form.reset();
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
