/* App « Autoévaluation TMS » : le parcours guidé.
   - barre d'étapes toujours visible sous l'en-tête : 1. Autoévaluation, 2. Mon bilan, 3. Mon plan ;
   - bouton fixe en bas de l'écran, qui propose la suite selon l'étape.
   Rien ici ne calcule l'évaluation ni le plan : on lit window.TMS_EVAL (app.js) et window.TMS_PLAN (plan.js).
   Sans ce script, l'app marche comme avant (rien ne casse). */
(function () {
  "use strict";
  var barre = document.querySelector(".ev-bar"), coquille = document.querySelector(".layout.ev-app");
  var secEval = document.getElementById("evaluation"), bilan = document.getElementById("sim-bilan"), secPlan = document.getElementById("plan");
  if (!barre || !coquille || !secEval || !secPlan) return;
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var T = EN ? {
    nav: "Steps of the self-assessment", pas: ["Self-assessment", "My report", "My plan"],
    debut: "Start my self-assessment ↓", coche: "Check what applies to your workstation",
    bilan: function () { return "See my self-assessment report ↓"; },
    plan: "See my control measures ↓", ajout: "+ 1 strain to address in your plan", mesure: "Choose at least one measure ↑",
    signe: "Sign my plan ↓", enreg: "💾 Save my plan (PDF)", fini: "✓ I'm done: clear the screen"
  } : {
    nav: "Étapes de l'autoévaluation", pas: ["Autoévaluation", "Mon bilan", "Mon plan"],
    debut: "Commencer mon autoévaluation ↓", coche: "Coche ce qui s'applique à ton poste",
    bilan: function () { return "Voir le bilan de mon autoévaluation ↓"; },
    plan: "Voir mes moyens de contrôle ↓", ajout: "+ 1 contrainte à traiter dans ton plan", mesure: "Choisis au moins une mesure ↑",
    signe: "Signer mon plan ↓", enreg: "💾 Enregistrer mon plan (PDF)", fini: "✓ J'ai fini : effacer l'écran"
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function aller(cible, focus) {
    if (!cible) return;
    cible.scrollIntoView({ block: "start" });
    var f = focus || cible;
    if (f && f.focus) f.focus({ preventScroll: true });
  }
  function nbCoches() { var e = window.TMS_EVAL; return e && e.coches ? e.coches.length : 0; }
  function etatPlan() { return (window.TMS_PLAN && window.TMS_PLAN.etat) ? window.TMS_PLAN.etat() : {}; }

  /* ---- barre d'étapes ---- */
  var nav = el("nav", "ev-pas"); nav.setAttribute("aria-label", T.nav);
  var ol = el("ol"), pas = [];
  T.pas.forEach(function (nom, i) {
    var li = el("li"), b = el("button", "ev-pas-b"); b.type = "button";
    b.appendChild(el("span", "ev-pas-n", String(i + 1)));
    b.appendChild(el("span", "ev-pas-t", nom));
    b.addEventListener("click", function () { aller(i === 0 ? secEval : i === 1 ? bilan : secPlan); });
    li.appendChild(b); ol.appendChild(li); pas.push(b);
  });
  nav.appendChild(ol); barre.appendChild(nav);

  /* ---- bouton fixe du bas ---- */
  var bas = el("div", "ev-suite"), bouton = el("button", "ev-suite-b"); bouton.type = "button";
  /* à chaque case : un court message montre que la case vient d'ajouter un moyen de contrôle au plan */
  var ajout = el("p", "ev-ajout"); ajout.setAttribute("role", "status"); ajout.setAttribute("aria-live", "polite");
  bas.appendChild(ajout);
  bas.appendChild(bouton); coquille.appendChild(bas);
  var form = document.getElementById("form-sim"), tAjout = null;
  if (form) form.addEventListener("change", function (e) {
    var c = e.target;
    if (!c || c.type !== "checkbox" || !c.checked) return;
    ajout.textContent = T.ajout;
    ajout.classList.remove("on"); void ajout.offsetWidth; ajout.classList.add("on");
    clearTimeout(tAjout); tAjout = setTimeout(function () { ajout.classList.remove("on"); ajout.textContent = ""; }, 2200);
  });
  document.body.classList.add("a-suite");
  var action = null, sigVu = false;
  bouton.addEventListener("click", function () { if (action) action(); });

  /* étape à l'écran : -1 avant l'évaluation, 0 les cases, 1 le bilan, 2 le plan */
  function etape() {
    var repere = (window.innerHeight || 1) * 0.45;
    if (secPlan.getBoundingClientRect().top < repere) return 2;
    if (bilan && !bilan.hidden && bilan.getBoundingClientRect().top < repere) return 1;
    return secEval.getBoundingClientRect().top < repere ? 0 : -1;
  }
  var attente = false;
  function maj() {
    attente = false;
    var n = nbCoches(), e = etape(), p = etatPlan();
    pas.forEach(function (b, i) {
      var actif = e >= 0 && i === (n ? e : 0) && (n || e === 0);
      b.classList.toggle("on", actif);
      if (actif) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.classList.toggle("fait", i === 0 ? n > 0 : i === 1 ? n > 0 && e >= 2 : !!p.enregistre);
      b.disabled = i > 0 && !n;
    });
    var txt, inactif = false;
    if (!n) {
      if (e !== 0) { txt = T.debut; action = function () { aller(secEval); }; }
      else { txt = T.coche; inactif = true; action = null; }
    } else if (e <= 0) { txt = T.bilan(n); action = function () { aller(bilan || secPlan); }; }
    else if (e === 1) { txt = T.plan; action = function () { aller(secPlan); }; }
    else if (p.enregistre) { txt = T.fini; action = function () { var f = secPlan.querySelector(".pl-fini"); if (f) f.click(); }; }
    else if (!p.mesures) { txt = T.mesure; action = function () { aller(secPlan); }; }
    else if (!p.signe && !sigVu) { txt = T.signe; action = function () { sigVu = true; var s = secPlan.querySelector(".pl-sigs"); if (s) s.scrollIntoView({ block: "center" }); demande(); }; }
    else { txt = T.enreg; action = function () { var s = secPlan.querySelector(".pl-enregistrer"); if (s && !s.disabled) s.click(); }; }
    /* tout en haut, le bouton « Commencer » de la page est déjà à l'écran : pas de doublon */
    var vue = function (sel) { var x = document.querySelector(sel), r = x ? x.getBoundingClientRect() : null; return !!(r && r.bottom > 0 && r.top < (window.innerHeight || 0)); };
    bas.hidden = !n && (vue(".ev-debut-cta") || vue(".ev-choix"));   /* idem pour les deux choix de l'accueil */
    if (bouton.textContent !== txt) bouton.textContent = txt;
    bouton.classList.toggle("inactif", inactif);
    bouton.setAttribute("aria-disabled", inactif ? "true" : "false");
  }
  function demande() { if (!attente) { attente = true; requestAnimationFrame(maj); } }
  function plusTard() { setTimeout(demande, 80); }
  window.addEventListener("scroll", demande, { passive: true });
  window.addEventListener("resize", demande, { passive: true });
  ["tms:evaluation", "tms:plan", "click", "input", "change", "pointerup", "keyup"].forEach(function (t) { document.addEventListener(t, plusTard, true); });
  setInterval(demande, 2000);   /* envoi terminé, effacement après inactivité : pas d'événement à écouter */
  maj();
})();
