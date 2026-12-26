/* App autonome « Autoévaluation TMS » : partage par code QR et petits ajustements de la coquille.
   La logique de l'évaluation elle-même reste dans app.js / app.en.js (une seule source pour le site et l'app). */
(function () {
  "use strict";
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  /* Adresse canonique de l'app (celle du code QR), dans la langue de la page */
  var URL_APP = "https://frankyray21.github.io/TMS/evaluation/" + (EN ? "index.en.html" : "");

  /* La page a un <base href="../"> : un lien « #ancre » viserait l'accueil du site.
     Les liens marqués data-local restent dans la page. */
  /* ---- Une partie à la fois ----
     L'accueil n'offre que deux choix ; chacun ouvre seulement sa partie : « eval » (cases, bilan, plan)
     ou « info » (définition, chiffres, corps, facteurs). Le mode initial est posé dans la page (script en ligne)
     selon l'adresse. L'adresse garde la partie (#autoevaluation, #informer) : le bouton Retour revient à l'accueil. */
  var coquille = document.querySelector(".layout.ev-app");
  var ANCRE = { eval: "autoevaluation", info: "informer" };
  function modeActuel() { return coquille ? coquille.getAttribute("data-mode") : null; }
  function partieDe(n) { var p = n && n.closest && n.closest("[data-part]"); p = p && p.getAttribute("data-part"); return p === "eval" || p === "info" || p === "accueil" ? p : null; }
  function poserMode(m, pousser) {
    if (!coquille || modeActuel() === m) return false;
    var prof = m === "accueil" ? 0 : modeActuel() === "accueil" ? 1 : surAccueil() ? surAccueil() + 1 : 0;
    coquille.setAttribute("data-mode", m);
    if (pousser) { try { history.pushState({ mode: m, prof: prof }, "", location.pathname + location.search + (ANCRE[m] ? "#" + ANCRE[m] : "")); } catch (e) {} }
    /* les sections qui réapparaissent se remesurent (corps 3D, liaisons du schéma, compteurs) */
    try { window.dispatchEvent(new Event("resize")); window.dispatchEvent(new Event("scroll")); } catch (e) {}
    return true;
  }
  /* Nombre d'écrans ouverts depuis l'accueil : « ← Accueil » y revient en reculant. Sinon Retour, depuis l'accueil,
     rouvrirait la partie qu'on vient de fermer au lieu de quitter. 0 : l'app s'est ouverte directement dans une partie. */
  function surAccueil() { return (history.state && history.state.prof) || 0; }
  function ouvrirPartie(m, pousser) {
    if (m === "accueil" && pousser && surAccueil()) { history.go(-surAccueil()); return; }
    poserMode(m, pousser);
    window.scrollTo({ top: 0, behavior: "instant" });
    var t = m === "accueil" ? document.getElementById("accueil") : m === "eval" ? document.getElementById("evaluation") : document.getElementById("definition");
    if (t && t.focus) t.focus({ preventScroll: true });
  }
  window.addEventListener("popstate", function () {
    var h = (location.hash || "").slice(1), cible = h && document.getElementById(h);
    var m = h === ANCRE.eval ? "eval" : h === ANCRE.info ? "info" : (partieDe(cible) || "accueil");
    if (m !== modeActuel()) ouvrirPartie(m, false);
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-mode-aller]");
    if (!b || !coquille) return;
    e.preventDefault();
    ouvrirPartie(b.getAttribute("data-mode-aller"), true);
  });

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-local]");
    if (!a) return;
    var cible = document.getElementById((a.getAttribute("href") || "").replace(/^#/, ""));
    if (!cible) return;
    e.preventDefault();
    /* cible dans l'autre partie (ex. « Les voir sur le corps ») : on ouvre cette partie d'abord */
    var part = partieDe(cible);
    if (part && part !== modeActuel()) poserMode(part, true);
    cible.scrollIntoView({ block: "start" });
    cible.focus({ preventScroll: true });
    /* Pendant le défilement doux, des sections plus haut changent de hauteur (images, corps 3D) :
       la cible bouge. À la fin du défilement, on recale une fois, sans animation. */
    var t0 = Date.now(), fait = false;
    function recaler() {
      if (fait) return; fait = true;
      window.removeEventListener("scrollend", recaler);
      if (Date.now() - t0 < 2500) cible.scrollIntoView({ block: "start", behavior: "instant" });
    }
    window.addEventListener("scrollend", recaler);
    setTimeout(recaler, 1600);
  });

  /* ---- Hors ligne : téléchargement forcé et vérifié ----
     L'app sert sous terre. À chaque ouverture avec du réseau, à l'installation et au retour du réseau,
     on demande au service worker de vérifier que TOUT ce qu'il faut à l'app est sur l'appareil et de
     télécharger ce qui manque. L'état est affiché au bas de la page, à côté de « Installer l'app ». */
  (function () {
    var zone = document.querySelector(".foot-app");
    if (!zone) return;
    var TH = EN ? {
      verif: "Checking the offline download…", prog: function (a, b) { return "Downloading for offline use: " + a + " / " + b; },
      ok: "✓ Ready offline: the whole app is saved on this device.",
      echec: function (n) { return "⚠ Offline download incomplete (" + n + " file" + (n > 1 ? "s" : "") + " missing). Stay connected."; },
      reessayer: "Try again", non: "This browser cannot use the app offline.",
      horsLigne: "⚠ Offline and the app is incomplete: reconnect to finish the download.",
      toast: "<b>✓ Ready offline.</b> The app now works without a network.",
      bOk: function (n) { return "<b>✓ Ready offline.</b> " + n + " files checked on this device."; },
      bEchec: function (n) { return "<b>⚠ Not complete.</b> " + n + " file" + (n > 1 ? "s" : "") + " missing: stay connected and tap again."; },
      bHorsLigne: "<b>⚠ No network.</b> Reconnect, then tap again to finish the download.",
      bVerif: "Checking the offline download…",
      lOk: "Ready offline (tap to check again)", lManque: "Offline download incomplete: tap to finish", lVerif: "Checking the offline download…"
    } : {
      verif: "Vérification du téléchargement hors ligne…", prog: function (a, b) { return "Téléchargement hors ligne : " + a + " / " + b; },
      ok: "✓ Prête hors ligne : toute l'app est enregistrée sur cet appareil.",
      echec: function (n) { return "⚠ Téléchargement hors ligne incomplet (" + n + " fichier" + (n > 1 ? "s" : "") + " manquant" + (n > 1 ? "s" : "") + "). Reste connecté."; },
      reessayer: "Réessayer", non: "Ce navigateur ne permet pas l'usage hors ligne.",
      horsLigne: "⚠ Hors ligne et app incomplète : reconnecte-toi pour finir le téléchargement.",
      toast: "<b>✓ Prête hors ligne.</b> L'app fonctionne maintenant sans réseau.",
      bOk: function (n) { return "<b>✓ Prête hors ligne.</b> " + n + " fichiers vérifiés sur cet appareil."; },
      bEchec: function (n) { return "<b>⚠ Pas complète.</b> " + n + " fichier" + (n > 1 ? "s" : "") + " manquant" + (n > 1 ? "s" : "") + " : reste connecté et touche de nouveau."; },
      bHorsLigne: "<b>⚠ Pas de réseau.</b> Reconnecte-toi, puis touche de nouveau pour finir le téléchargement.",
      bVerif: "Vérification du téléchargement hors ligne…",
      lOk: "Prête hors ligne (toucher pour revérifier)", lManque: "Téléchargement hors ligne incomplet : toucher pour finir", lVerif: "Vérification du téléchargement hors ligne…"
    };
    /* bouton discret dans l'en-tête : montre l'état (point vert / orange) et relance la vérification */
    var bouton = document.getElementById("evHorsLigneB"), labelBase = bouton ? bouton.getAttribute("aria-label") : "", manuel = false;
    function etatBouton(e, label) {
      if (!bouton) return;
      bouton.setAttribute("data-etat", e);
      bouton.setAttribute("aria-label", label || labelBase); bouton.title = label || labelBase;
    }
    var etat = document.createElement("p"); etat.className = "foot-app-note ev-horsligne"; etat.id = "evHorsLigne"; etat.setAttribute("role", "status");
    var barre = document.createElement("span"); barre.className = "foot-app-bar"; barre.hidden = true; barre.appendChild(document.createElement("i"));
    var encore = document.createElement("button"); encore.type = "button"; encore.className = "foot-app-btn ev-horsligne-b"; encore.textContent = TH.reessayer; encore.hidden = true;
    zone.appendChild(etat); zone.appendChild(barre); zone.appendChild(encore);
    if (!("serviceWorker" in navigator) || !("caches" in window)) {
      etat.textContent = TH.non;
      if (bouton) { etatBouton("manque", TH.non); bouton.addEventListener("click", function () { toastLocal("<b>⚠</b> " + TH.non); }); }
      return;
    }
    var enCours = false;
    function toastLocal(msg) { toast(msg); }
    function toast(msg) {
      var t = document.getElementById("pwaToast");
      if (!t) { t = document.createElement("div"); t.id = "pwaToast"; t.className = "pwa-toast"; t.addEventListener("click", function () { t.classList.remove("show"); }); document.body.appendChild(t); }
      t.innerHTML = msg; t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 6000);
    }
    function verifier() {
      if (enCours) return;
      enCours = true; encore.hidden = true; etatBouton("verif", TH.lVerif);
      if (!etat.classList.contains("ok")) etat.textContent = TH.verif;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});   /* demander au navigateur de ne pas vider le cache */
      navigator.serviceWorker.ready.then(function (reg) {
        if (reg.active) reg.active.postMessage({ type: "app-download" }); else { enCours = false; etatBouton("manque", TH.lManque); }
      }).catch(function () { enCours = false; etatBouton("manque", TH.lManque); });
    }
    navigator.serviceWorker.addEventListener("message", function (e) {
      var d = e.data || {};
      if (d.type === "app-progress") {
        etat.classList.remove("ok"); barre.hidden = false; barre.firstChild.style.width = Math.round(100 * d.done / d.total) + "%";
        etat.textContent = TH.prog(d.done, d.total);
      } else if (d.type === "app-done") {
        enCours = false; barre.hidden = true;
        var parBouton = manuel; manuel = false;
        if (d.failed) {
          etat.classList.remove("ok"); etat.textContent = navigator.onLine === false ? TH.horsLigne : TH.echec(d.failed); encore.hidden = false;
          etatBouton("manque", TH.lManque);
          if (parBouton) toast(navigator.onLine === false ? TH.bHorsLigne : TH.bEchec(d.failed));
        } else {
          etatBouton("ok", TH.lOk);
          if (parBouton) { etat.classList.add("ok"); etat.textContent = TH.ok; toast(TH.bOk(d.total)); return; }
          var deja = etat.classList.contains("ok");
          etat.classList.add("ok"); etat.textContent = TH.ok;
          var vu = false; try { vu = localStorage.getItem("tms-eval-horsligne") === "1"; localStorage.setItem("tms-eval-horsligne", "1"); } catch (err) {}
          if (!deja && (d.fetched || !vu)) toast(TH.toast);
        }
      }
    });
    encore.addEventListener("click", verifier);
    if (bouton) bouton.addEventListener("click", function () {
      manuel = true;
      if (enCours) { toast(TH.bVerif); return; }
      verifier();
    });
    window.addEventListener("online", verifier);
    window.addEventListener("appinstalled", verifier);
    /* le bouton « Installer l'app » relance aussi la vérification */
    Array.prototype.forEach.call(document.querySelectorAll("[data-pwa-install], #pwaGo"), function (b) { b.addEventListener("click", verifier); });
    /* un nouveau service worker (mise à jour) repart d'un cache neuf : revérifier */
    navigator.serviceWorker.addEventListener("controllerchange", function () { etat.classList.remove("ok"); verifier(); });
    if (document.readyState === "complete") verifier(); else window.addEventListener("load", function () { setTimeout(verifier, 400); });
  })();

  /* ---- App Android (APK) ----
     Carte « code QR + bouton » à l'accueil et au pied de page, bouton dans « Partager » : visibles sur tous les
     appareils (le code QR se scanne avec un téléphone Android), cachés seulement quand on est déjà dans l'APK.
     L'APK ouvre l'adresse de l'app : le contenu se met à jour tout seul, pas besoin de la retélécharger. */
  (function () {
    var dansApk = false;
    try {
      if ((document.referrer || "").indexOf("android-app://") === 0) sessionStorage.setItem("tms-dans-apk", "1");
      dansApk = sessionStorage.getItem("tms-dans-apk") === "1";
    } catch (e) {}
    /* v2.73 : cachée seulement dans l'APK lui-même ; l'app installée depuis le navigateur (tablette, ordi) la montre */
    var installee = dansApk;
    Array.prototype.forEach.call(document.querySelectorAll("[data-apk]"), function (a) {
      a.hidden = !!installee;
      if (installee) return;
      var lien = a.tagName === "A" ? a : a.querySelector("a.ev-apk");
      if (lien) lien.addEventListener("click", function () {
        var t = document.getElementById("pwaToast");
        if (!t) { t = document.createElement("div"); t.id = "pwaToast"; t.className = "pwa-toast"; t.addEventListener("click", function () { t.classList.remove("show"); }); document.body.appendChild(t); }
        t.innerHTML = EN ? "<b>📥 Downloading…</b> Open the file, then allow the install. After that, the app updates itself."
                         : "<b>📥 Téléchargement…</b> Ouvre le fichier, puis autorise l’installation. Ensuite, l’app se met à jour toute seule.";
        t.classList.add("show"); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove("show"); }, 8000);
      });
    });
  })();

  /* ---- Fenêtre de partage ---- */
  var dlg = document.getElementById("evPartage");
  var ouvrir = document.getElementById("evPartager");
  if (!dlg || !ouvrir) return;
  var fermer = document.getElementById("evPartageX");
  var copier = document.getElementById("evCopier");
  var natif = document.getElementById("evNatif");
  var layout = document.querySelector(".layout");
  var declencheur = null;
  var libelleCopier = copier.textContent;

  function focusables() {
    return Array.prototype.filter.call(
      dlg.querySelectorAll("button,[href],[tabindex]:not([tabindex='-1'])"),
      function (el) { return !el.hidden && el.offsetParent !== null; }
    );
  }
  function ouvre() {
    declencheur = document.activeElement;
    dlg.hidden = false;
    if (layout) layout.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    fermer.focus();
  }
  function ferme() {
    if (dlg.hidden) return;
    dlg.hidden = true;
    if (layout) layout.removeAttribute("inert");
    document.body.style.overflow = "";
    if (declencheur && declencheur.focus) declencheur.focus();
  }
  ouvrir.addEventListener("click", ouvre);
  fermer.addEventListener("click", ferme);
  dlg.addEventListener("click", function (e) { if (e.target === dlg) ferme(); });
  dlg.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); ferme(); return; }
    if (e.key !== "Tab") return;
    var f = focusables(); if (!f.length) return;
    var premier = f[0], dernier = f[f.length - 1];
    if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
  });

  copier.addEventListener("click", function () {
    function ok() {
      copier.textContent = "✓ " + copier.getAttribute("data-ok");
      clearTimeout(copier._t);
      copier._t = setTimeout(function () { copier.textContent = libelleCopier; }, 2500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(URL_APP).then(ok, function () { window.prompt("", URL_APP); });
    } else {
      window.prompt("", URL_APP);
    }
  });

  /* Partage natif (téléphone) : seulement si le navigateur le propose */
  if (navigator.share) {
    natif.hidden = false;
    natif.addEventListener("click", function () {
      navigator.share({
        title: EN ? "MSD self-assessment" : "Autoévaluation TMS",
        text: EN ? "MSD self-assessment: assess your workstation in 2 minutes (about 10 with the action plan)." : "Autoévaluation TMS : évalue ton poste de travail en 2 minutes (environ 10 avec le plan d'action).",
        url: URL_APP
      }).catch(function () {});
    });
  }
})();

/* ---- Ton corps : récit au défilement (3D) + carte du corps (2D) reliés à l'évaluation ----
   Le corps 3D (anatomy-hero-model, mode section) et la carte interactive (app.js) viennent du site ;
   ici : étape du récit en cours, et zones du travailleur (window.TMS_EVAL.zones) mises en avant. */
(function () {
  "use strict";
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var recit = document.getElementById("evRecit");
  if (!recit) return;
  var etapes = recit.querySelectorAll(".ev-etape");
  var corps3d = recit.querySelector("anatomy-hero-model");
  var carte = document.getElementById("corps");
  var mineTxt = document.getElementById("evMineTxt");
  var txtDefaut = mineTxt ? mineTxt.textContent : "";

  /* Étape au milieu de l'écran (même calcul que le corps 3D : chaque étape = 1/N de la section) */
  var courante = -1, attente = false;
  function majEtape() {
    attente = false;
    var r = recit.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    var p = (vh / 2 - r.top) / Math.max(r.height - vh / 2, 1);
    var k = Math.max(0, Math.min(etapes.length - 1, Math.floor(p * etapes.length)));
    if (k === courante) return;
    courante = k;
    for (var i = 0; i < etapes.length; i++) etapes[i].classList.toggle("on", i === k);
  }
  function demande() { if (!attente) { attente = true; requestAnimationFrame(majEtape); } }
  window.addEventListener("scroll", demande, { passive: true });
  window.addEventListener("resize", demande, { passive: true });
  majEtape();

  function nomZone(z) {
    // nom lu sur la planche 2D (« Bas du dos : ouvrir la fiche »), dans la langue de la page
    var b = carte && carte.querySelector('.cp-box[data-zone="' + z + '"]');
    return b ? (b.getAttribute("aria-label") || "").split(":")[0].trim() || z : z;
  }

  /* Lien « Voir sur le corps » sous les zones sollicitées de la jauge */
  function lienCorps() {
    var bloc = document.getElementById("sim-zones");
    if (!bloc || bloc.hidden || bloc.querySelector(".ev-voir-corps")) return;
    var a = document.createElement("a");
    a.className = "ev-voir-corps";
    a.href = "#carte-corps";
    a.setAttribute("data-local", "");
    a.textContent = EN ? "See them on the body ↑" : "Les voir sur le corps ↑";
    bloc.appendChild(a);
  }

  function majZones(ev) {
    var zones = (ev && ev.zones) || [];
    if (corps3d) {
      if (zones.length) corps3d.setAttribute("data-mine", zones.join(","));
      else corps3d.removeAttribute("data-mine");
    }
    if (carte) {
      carte.classList.toggle("a-mes-zones", zones.length > 0);
      carte.querySelectorAll(".hotspot3d[data-zone], .cp-spot[data-zone]").forEach(function (el) {
        el.classList.toggle("mine", zones.indexOf(el.getAttribute("data-zone")) !== -1);
      });
    }
    if (mineTxt) {
      mineTxt.textContent = zones.length
        ? (EN ? "Based on your answers, watch these first: " : "Selon tes réponses, surveille d'abord : ") +
          zones.map(nomZone).join(", ") +
          (EN ? ". They light up on the body. Tap one to open its details." : ". Elles s'allument sur le corps. Touche-en une pour ouvrir sa fiche.")
        : txtDefaut;
    }
  }
  document.addEventListener("tms:evaluation", function (e) { majZones(e.detail); });
  majZones(window.TMS_EVAL);
})();

/* v2.62 : mini-cadran « Niveau de risque », dès que le grand cadran sort de l'écran (autoévaluation et plan) ;
   mis à jour en direct quand on coche ; toucher = remonter au grand cadran. Il vit dans l'en-tête, à côté du titre
   (à sa place au téléphone) : flottant sous l'en-tête, il cachait le texte des cases. */
(function () {
  var grand = document.querySelector(".sim-resultat--haut");
  var zone = document.querySelector(".panneau-sim.sim-page");
  var titre = document.querySelector(".ev-bar .ev-nom");
  if (!grand || !zone || !titre || !("IntersectionObserver" in window)) return;
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var b = document.createElement("button");
  b.type = "button"; b.className = "mini-risque"; b.hidden = true;
  b.setAttribute("aria-label", EN ? "Risk level: back to the gauge" : "Niveau de risque : revenir au cadran");
  b.innerHTML = '<svg viewBox="0 0 44 26" aria-hidden="true"><path d="M4 23 A18 18 0 0 1 40 23" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="5" stroke-linecap="round"/>' +
    '<path class="mr-arc" d="M4 23 A18 18 0 0 1 40 23" fill="none" stroke-width="5" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg>' +
    '<span class="mr-score">0</span><span class="mr-txt"></span>';
  titre.parentNode.insertBefore(b, titre.nextSibling);
  var arc = b.querySelector(".mr-arc"), sc = b.querySelector(".mr-score"), tx = b.querySelector(".mr-txt");
  var grandVisible = true, zoneVisible = false, aDesCoches = false;
  function maj(ev) {
    ev = ev || window.TMS_EVAL || {};
    var n = Math.max(0, Math.min(100, Math.round(ev.score || 0)));
    aDesCoches = !!(ev.coches && ev.coches.length);
    var coul = ev.couleur || "#999";
    arc.setAttribute("stroke-dasharray", n + " 100"); arc.setAttribute("stroke", coul);
    sc.textContent = n; sc.style.color = coul;
    tx.textContent = aDesCoches ? String(ev.niveauTexte || "").split(":")[0].trim() : (EN ? "Risk level" : "Niveau de risque");
    afficher();
  }
  function afficher() {
    var mode = document.querySelector("[data-mode]");
    var enEval = !mode || mode.getAttribute("data-mode") === "eval";
    var montrer = enEval && zoneVisible && !grandVisible && aDesCoches;
    b.hidden = !montrer;
    document.body.classList.toggle("mini-risque-on", montrer);
  }
  new IntersectionObserver(function (es) { grandVisible = es[0].isIntersecting; afficher(); }, { threshold: 0 }).observe(grand);
  new IntersectionObserver(function (es) { zoneVisible = es[0].isIntersecting; afficher(); }, { threshold: 0 }).observe(zone);
  b.addEventListener("click", function () { grand.scrollIntoView({ behavior: "smooth", block: "center" }); });
  document.addEventListener("tms:evaluation", function (e) { maj(e.detail); });
  maj();
})();
