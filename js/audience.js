/* Mesure d'audience NEPSEE (PostHog, hébergement UE).
   Sans cookie ni stockage local, sans enregistrement de session, sans capture automatique.
   Aucune valeur saisie dans un formulaire n'est lue ni transmise. */
import posthog from "./posthog.js";

const enLigne = /^(www\.)?nepsee\.fr$/.test(location.hostname);
const refus = navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";

if (enLigne && !refus) {
  // Retire les paramètres et ancres des adresses, et les identifiants publicitaires.
  const nettoie = u => (typeof u === "string" && /^https?:/.test(u) ? u.split(/[?#]/)[0] : u);
  const identifiantsPub = /^(\$initial_|\$session_entry_)?(gclid|gclsrc|dclid|gbraid|wbraid|fbclid|msclkid|twclid|li_fat_id|mc_cid|igshid|ttclid|rdt_cid|epik|qclid|sccid|irclid|_kx)$/;

  posthog.init("phc_txnvXS5sofpTjEWxgw7ACLe8BVouuzrsERS8L8XUWbqD", {
    api_host: "https://eu.i.posthog.com",
    ui_host: "https://eu.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "identified_only",
    autocapture: false,
    capture_pageview: true,
    capture_pageleave: true,
    capture_heatmaps: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    before_send: e => {
      if (!e) return e;
      for (const groupe of [e.properties, e.$set, e.$set_once]) {
        if (!groupe) continue;
        for (const k of Object.keys(groupe)) {
          if (identifiantsPub.test(k)) delete groupe[k];
          else groupe[k] = nettoie(groupe[k]);
        }
      }
      return e;
    }
  });

  // 1. Clic sur un numéro de téléphone
  document.addEventListener("click", ev => {
    const lien = ev.target.closest && ev.target.closest('a[href^="tel:"]');
    if (lien) posthog.capture("clic_telephone");
  }, true);

  // 2. Début du formulaire : première saisie, une seule fois par page
  let commence = false;
  document.addEventListener("input", ev => {
    const f = !commence && ev.target.closest && ev.target.closest("#qf, #ctF");
    if (!f) return;
    commence = true;
    posthog.capture("devis_commence", { formulaire: f.id === "qf" ? "fenetre_devis" : "section_contact" });
  }, true);

  // 3. Demande de devis envoyée : seulement quand la confirmation s'affiche
  const merci = document.querySelector("#done");
  if (merci) {
    let envoye = false;
    new MutationObserver(() => {
      if (envoye || merci.hidden) return;
      envoye = true;
      posthog.capture("devis_envoye");
    }).observe(merci, { attributes: true, attributeFilter: ["hidden"] });
  }
}
