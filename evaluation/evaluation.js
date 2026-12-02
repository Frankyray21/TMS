/* App autonome « Autoévaluation TMS » : partage par code QR et petits ajustements de la coquille.
   La logique de l'évaluation elle-même reste dans app.js / app.en.js (une seule source pour le site et l'app). */
(function () {
  "use strict";
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  /* Adresse canonique de l'app (celle du code QR), dans la langue de la page */
  var URL_APP = "https://frankyray21.github.io/TMS/evaluation/" + (EN ? "index.en.html" : "");

  /* La page a un <base href="../"> : un lien « #ancre » viserait l'accueil du site.
     Les liens marqués data-local restent dans la page. */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-local]");
    if (!a) return;
    var cible = document.getElementById((a.getAttribute("href") || "").replace(/^#/, ""));
    if (!cible) return;
    e.preventDefault();
    cible.scrollIntoView({ block: "start" });
    cible.focus({ preventScroll: true });
  });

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
        text: EN ? "MSD self-assessment: assess your workstation in 2 minutes." : "Autoévaluation TMS : évalue ton poste de travail en 2 minutes.",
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
    lienCorps();
  }
  document.addEventListener("tms:evaluation", function (e) { majZones(e.detail); });
  majZones(window.TMS_EVAL);
})();
