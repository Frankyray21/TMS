/* Envoi différé des plans d'action vers Airtable (Worker, POST /plan) : une seule logique pour tout le site.
   Un plan enregistré sans réseau attend sur l'appareil (localStorage, « tms-plan-envois »). Il part dès
   qu'une page est ouverte avec du réseau : l'autoévaluation (evaluation/plan.js) ou n'importe quelle page
   du site (session.js). Chaque plan reste dans la file tant que le Worker n'a pas confirmé. La même
   « ref » met à jour la même ligne : réessayer ne crée jamais de doublon. */
(function (root) {
  "use strict";
  var CLE = "tms-plan-envois";   /* { ref: { ref, payload, etat, empreinte, maj, envoyeLe, id } } */

  function aEnvoyer(f) { return Object.keys(f).map(function (r) { return f[r]; }).filter(function (x) { return x && x.payload && x.etat !== "envoye"; }).sort(function (a, b) { return a.maj - b.maj; }); }
  function avecDelai(promesse, ms) {
    return Promise.race([promesse, new Promise(function (_, ko) { setTimeout(function () { ko(new Error("délai")); }, ms); })]);
  }
  /* Deux onglets ouverts : l'un après l'autre. Le second relit la file et ne renvoie pas ce qui est parti. */
  function verrou(action) {
    if (!root.navigator.locks || !root.navigator.locks.request) return action();
    return root.navigator.locks.request("tms-plans", action);
  }

  /* o : ENDPOINT, lireFile(), majEntree(ref, modif), enLigne(), rendre() à chaque changement, fini(nombre de plans partis) */
  function creer(o) {
    var ENDPOINT = o.ENDPOINT, lireFile = o.lireFile, majEntree = o.majEntree, enLigne = o.enLigne, rendre = o.rendre || function () {};
    var envoiEnCours = false;

    function envoyer() {
      if (envoiEnCours) return;
      var liste = aEnvoyer(lireFile()), partis = 0;
      if (!liste.length) { rendre(); return; }
      if (!enLigne()) { liste.forEach(function (x) { majEntree(x.ref, function (e) { e.etat = "attente"; }); }); rendre(); return; }
      envoiEnCours = true; rendre();
      return Promise.resolve(verrou(function () {
        if (!aEnvoyer(lireFile()).length) return;   /* partis d'un autre onglet entre-temps */
        /* l'ancien Worker traiterait le plan comme une attestation : on vérifie d'abord qu'il connaît /plan */
        return avecDelai(fetch(ENDPOINT + "/plan", { method: "GET", cache: "no-store" }).then(function (r) { return r.json(); }), 12000)
          .then(function (d) {
            if (!d || d.plans !== true) { var e = new Error("service"); e.service = true; throw e; }
            /* les plans en attente partent l'un après l'autre, du plus ancien au plus récent */
            return aEnvoyer(lireFile()).reduce(function (suite, x) {
              return suite.then(function () { return envoyerUn(x); }).then(function () { if ((lireFile()[x.ref] || {}).etat === "envoye") partis++; });
            }, Promise.resolve());
          });
      }))
        .catch(function (e) {
          aEnvoyer(lireFile()).forEach(function (x) { majEntree(x.ref, function (g) { g.etat = e && e.service ? "service" : (enLigne() ? "erreur" : "attente"); }); });
        })
        .then(function () {
          envoiEnCours = false; rendre();
          if (partis && o.fini) o.fini(partis);
          /* réenregistré pendant l'envoi : la nouvelle version part tout de suite */
          if (aEnvoyer(lireFile()).some(function (x) { return x.etat === "attente"; }) && enLigne()) envoyer();
        });
    }
    function envoyerUn(x) {
      var version = x.maj;
      return avecDelai(fetch(ENDPOINT + "/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(x.payload) }), 45000)
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }, function () { return { ok: false }; }); })
        .then(function (res) {
          var recu = res.ok && res.d && res.d.ok === true && res.d.id;
          /* ligne reçue mais PDF signé non déposé : pas encore « Transmis », le plan repart avec son PDF */
          var sansPdf = recu && res.d.pdf === false && !!x.payload.pdf, reussi = recu && !sansPdf;
          majEntree(x.ref, function (g) {
            if (g.maj !== version) return;   /* une version plus récente a été enregistrée entre-temps */
            if (sansPdf) g.essaisPdf = (g.essaisPdf || 0) + 1;
            if (reussi) { g.etat = "envoye"; g.envoyeLe = new Date().toISOString(); g.id = res.d.id; g.payload.pdf = ""; }   /* PDF libéré : il est dans Airtable et sur l'appareil */
            else g.etat = "erreur";
          });
        }, function () {
          majEntree(x.ref, function (g) { if (g.maj === version) g.etat = enLigne() ? "erreur" : "attente"; });
        });
    }
    /* Un PDF refusé cinq fois ne repart plus chaque minute : seulement à l'ouverture, au retour du réseau ou avec « Réessayer » */
    function minute() { if (aEnvoyer(lireFile()).some(function (x) { return !(x.essaisPdf >= 5); }) && enLigne()) envoyer(); }
    return { envoyer: envoyer, minute: minute, enCours: function () { return envoiEnCours; } };
  }

  /* Pages du site : la file est celle que l'app a laissée sur l'appareil. Une seule par page. Essais à
     l'ouverture, au retour du réseau, au retour sur la page et chaque minute. « tms:plans » dit combien sont partis. */
  var site = null, copie = null;   /* copie : ce que l'appareil refuse d'écrire reste dans la page */
  function lireFile() {
    if (copie) return copie;
    try { var f = JSON.parse(localStorage.getItem(CLE) || "{}"); return f && typeof f === "object" && !Array.isArray(f) ? f : {}; } catch (e) { return {}; }
  }
  function duSite(endpoint) {
    if (site) return site;
    site = creer({
      ENDPOINT: endpoint, lireFile: lireFile,
      majEntree: function (ref, modif) {
        var f = lireFile(); if (!f[ref]) return;
        modif(f[ref]);
        try { localStorage.setItem(CLE, JSON.stringify(f)); copie = null; } catch (e) { copie = f; }
      },
      enLigne: function () { return root.navigator.onLine !== false; },
      fini: function (n) { try { root.dispatchEvent(new CustomEvent("tms:plans", { detail: { partis: n } })); } catch (e) {} }
    });
    root.addEventListener("online", site.envoyer);
    document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") site.envoyer(); });
    setInterval(site.minute, 60000);
    site.envoyer();
    return site;
  }
  root.TMSPlanEnvoi = { creer: creer, aEnvoyer: aEnvoyer, duSite: duSite };
})(window);
