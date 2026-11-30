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
