/* App autonome « Autoévaluation TMS » : bilan plus facile à consulter.
   Le contenu du bilan reste produit par app.js / app.en.js (rendreBilan, une seule source avec le site).
   Ici, on le RÉORGANISE dans l'app seulement, après chaque évaluation (événement « tms:evaluation ») :
     1. un résumé en tête (niveau, 3 priorités, zones du corps) ;
     2. des onglets (Quoi faire / Mes conseils / Mon corps / Aller plus loin) ;
     3. les conseils triés par priorité, le reste replié, avec « Ajouter à mon plan » (pont window.TMS_PLAN de plan.js) ;
     4. les conseils par zone du corps ;
     5. un seul conseil déplié à la fois.
   Sans ce script, le bilan s'affiche tel que le site le produit (rien ne casse). */
(function () {
  "use strict";
  var bilan = document.getElementById("sim-bilan");
  if (!bilan) return;
  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var T = EN ? {
    intro: "Built from your self-assessment. Your control measures follow right below.",
    plus: ["Learn more: how pain becomes chronic", "Learn more: awkward positions"],
    sections: ["", "", "My body: the areas to watch", "Go further"],
    postures: { t: "Awkward positions", aide: "Swipe sideways to see the whole slide (in French).",
      alt: "Slide “Awkward positions – shoulders, wrists and hands”: 1. arm too far out, 2. raised arm, 3. bent trunk, 4. fingers spread wide. 0° to 20°: comfort zone; 20° to 45°: zone to watch; over 45°: straining zone. The further the position is from neutral, the greater the strain." },
    chrono: { sur: "Progression", t: "How pain becomes chronic",
      etapes: [["discomfort", "pain that comes and goes"], ["constant", "there every day"], ["chronic", "over 12 weeks (3 months)"]],
      axe: "How long the pain has lasted (weeks)",
      points: ["Discomfort can settle in, then become constant pain.", "Pain lasting more than 3 months is called chronic.", "Caught early, it is easy to manage."],
      retenirT: "Remember", retenir: "The earlier you act, the simpler the recovery." },
    cadran: function (n, t) { return "Risk level: " + n + " out of 100. " + t; },
    resume: "In short", priorites: "Your priorities", zones: "Areas to watch",
    zonesAide: "Tap an area for your tips", bulle: "Tap an area to see your personalized tips", compris: "Got it",
    onglets: ["What to do", "My advice", "My body", "Go further"],
    ongletsLabel: "Sections of your report",
    priorite: "Priority", autres: function (n) { return "See the " + n + " other tip" + (n > 1 ? "s" : ""); },
    ajouter: "＋ Add to my plan", dans: "✓ In my plan", retirer: "Remove from my plan",
    plan: function (n, t) { return n + " of " + t + " in your plan"; }, voirPlan: "Go to my action plan ↓",
    corpsIntro: "Tap an area to open its details.",
    corpsVide: "Check the strains at your workstation: the areas to watch will show here.",
    fiche: "Open the area details", pour: function (z) { return "Tips for: " + z; },
    aucun: "No tip from your answers targets this area directly.", voir: "See the tip"
  } : {
    intro: "Établi à partir de ton autoévaluation. Tes moyens de contrôle suivent juste en dessous.",
    plus: ["En savoir plus : comment la douleur devient chronique", "En savoir plus : les positions contraignantes"],
    sections: ["", "", "Mon corps : les zones à surveiller", "Aller plus loin"],
    postures: { t: "Positions contraignantes", aide: "Glisse de côté pour voir toute la diapo.",
      alt: "Diapo « Positions contraignantes – épaules, poignets et mains » : 1. bras trop loin, 2. bras élevé, 3. tronc incliné, 4. doigts écartés. 0° à 20° : zone de confort ; 20° à 45° : zone à surveiller ; plus de 45° : zone contraignante. Plus la position s'éloigne de la position neutre, plus la contrainte augmente." },
    chrono: { sur: "Évolution", t: "Chronicisation de la douleur",
      etapes: [["inconfort", "douleur passagère"], ["constante", "présente au quotidien"], ["chronique", "plus de 12 semaines (3 mois)"]],
      axe: "Durée de la douleur (semaines)",
      points: ["Un inconfort peut s'installer puis devenir une douleur constante.", "Une douleur de plus de 3 mois est dite chronique.", "Repérée tôt, elle se gère bien."],
      retenirT: "À retenir", retenir: "Plus tôt on agit, plus la récupération est simple." },
    cadran: function (n, t) { return "Niveau de risque : " + n + " sur 100. " + t; },
    resume: "En bref", priorites: "Tes priorités", zones: "Zones à surveiller",
    zonesAide: "Touche une zone pour tes conseils", bulle: "Touche une zone pour voir tes conseils personnalisés", compris: "Compris",
    onglets: ["Quoi faire", "Mes conseils", "Mon corps", "Aller plus loin"],
    ongletsLabel: "Sections de ton bilan",
    priorite: "Priorité", autres: function (n) { return "Voir " + (n > 1 ? "les " + n + " autres conseils" : "l'autre conseil"); },
    ajouter: "＋ Ajouter à mon plan", dans: "✓ Dans mon plan", retirer: "Retirer de mon plan",
    plan: function (n, t) { return n + " sur " + t + " dans ton plan"; }, voirPlan: "Aller à mon plan d'action ↓",
    corpsIntro: "Touche une zone pour ouvrir sa fiche.",
    corpsVide: "Coche les contraintes de ton poste : les zones à surveiller s'afficheront ici.",
    fiche: "Ouvrir la fiche de la zone", pour: function (z) { return "Conseils pour : " + z; },
    aucun: "Aucun conseil de tes réponses ne vise directement cette zone.", voir: "Voir le conseil"
  };

  /* État gardé d'un rendu à l'autre (le bilan est redessiné à chaque case cochée) */
  var onglet = 0, zoneChoisie = null, ouvert, autresOuverts = false, plusOuverts = {};
  var detParCle = {}, boutonsPlan = [], compteur = null, evalCourante = null;

  function el(tag, classe, texte) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }

  /* Même ordre que app.js : par famille (bio, ind, env), puis poids décroissant (tri stable) */
  function ordreDuSite(coches) {
    var out = [];
    ["bio", "ind", "env"].forEach(function (cat) {
      coches.filter(function (c) { return c.cat === cat; })
        .sort(function (a, b) { return b.poids - a.poids; })
        .forEach(function (c) { out.push(c); });
    });
    return out;
  }
  /* La fiche d'une zone : on rejoue le clic sur la carte du corps (même fiche que le site).
     À la fermeture, la fiche rend le focus à la carte (plus haut dans la page) :
     on revient au bouton touché, sans que la page saute. */
  function ouvrirFiche(cle, bouton) {
    var cible = document.querySelector('#corps .cp-box[data-zone="' + cle + '"]');
    if (!cible) return;
    var y = window.scrollY, voile = document.getElementById("voile");
    cible.click();
    if (!voile || !voile.classList.contains("ouvert") || !window.MutationObserver) return;
    var obs = new MutationObserver(function () {
      if (voile.classList.contains("ouvert")) return;
      obs.disconnect();
      window.scrollTo({ top: y, behavior: "instant" });
      if (bouton && document.contains(bouton)) bouton.focus({ preventScroll: true });
    });
    obs.observe(voile, { attributes: true, attributeFilter: ["class"] });
  }
  /* Bulle d'aide des zones : montrée une seule fois par appareil */
  var CLE_BULLE = "tms-bilan-bulle-zones";
  function lireBulle() { try { return localStorage.getItem(CLE_BULLE) === "1"; } catch (e) { return false; } }
  function bulleVue() {
    try { localStorage.setItem(CLE_BULLE, "1"); } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll(".bl-bulle"), function (b) { b.remove(); });
    Array.prototype.forEach.call(document.querySelectorAll(".bl-zones-aide"), function (a) { a.hidden = false; });
  }
  function parPriorite(coches) { return coches.slice().sort(function (a, b) { return b.poids - a.poids; }); }

  function majPlan() {
    var P = window.TMS_PLAN, n = 0;
    boutonsPlan.forEach(function (x) {
      var on = !!(P && P.contient(x.c.cle, x.c.conseil));
      if (on) n++;
      x.b.textContent = on ? T.dans : T.ajouter;
      x.b.classList.toggle("on", on);
      x.b.setAttribute("aria-pressed", on ? "true" : "false");
      x.b.title = on ? T.retirer : "";
      if (x.det) x.det.classList.toggle("au-plan", on);
    });
    if (compteur) compteur.textContent = boutonsPlan.length ? T.plan(n, boutonsPlan.length) : "";
  }

  /* Plus d'onglets : le bilan se lit d'un trait (résumé, quoi faire, puis des sections repliées).
     « Montrer » une section, c'est déplier son repli. */
  var replis = {};
  function montrerOnglet(i) {
    onglet = i;
    if (replis[i]) { replis[i].open = true; plusOuverts["o" + i] = true; }
  }

  /* Ouvre un conseil précis dans l'onglet « Mes conseils » (depuis le résumé ou l'onglet « Mon corps ») */
  function allerAuConseil(cle) {
    /* plus d'onglet « Mes conseils » : la priorité ouvre sa contrainte dans le plan d'action */
    if (window.TMS_PLAN && window.TMS_PLAN.ouvrir) { window.TMS_PLAN.ouvrir(cle); return; }
    var det = detParCle[cle];
    if (!det) return;
    montrerOnglet(1);
    var repli = det.closest(".bl-autres");
    if (repli) { repli.open = true; autresOuverts = true; }
    ouvrirSeul(det, cle);
    det.scrollIntoView({ block: "center" });
    var s = det.querySelector("summary");
    if (s) s.focus({ preventScroll: true });
  }
  /* Diapo « Positions contraignantes » : l'image originale de la formation, telle quelle (images/positions-contraignantes.webp,
     en cache hors ligne). Sur téléphone, elle défile de côté pour rester lisible. */
  function blocPostures() {
    var P = T.postures, b = el("figure", "bl-postures");
    var cadre = el("div", "bl-postures-cadre"); cadre.tabIndex = 0;
    cadre.setAttribute("role", "group"); cadre.setAttribute("aria-label", P.t);
    var img = document.createElement("img");
    img.src = "images/positions-contraignantes.webp"; img.alt = P.alt;
    img.width = 786; img.height = 473; img.loading = "lazy"; img.decoding = "async";
    cadre.appendChild(img); b.appendChild(cadre);
    b.appendChild(el("figcaption", "bl-postures-aide", P.aide));
    return b;
  }
  function ouvrirSeul(det, cle) {
    Object.keys(detParCle).forEach(function (k) { if (detParCle[k] !== det) detParCle[k].open = false; });
    det.open = true;
    ouvert = cle;
  }

  /* v2.43 : le bilan ne garde que le résumé (cadran, zones) ; le plan d'action (moyens de contrôle) suit tout de suite.
     Quoi faire, combinaisons, diapos, « Mon corps » et « Aller plus loin » vont après le plan, dans #bilan-suite. */
  var suite = document.getElementById("bilan-suite");
  function viderSuite() {
    if (!suite) return;
    Array.prototype.slice.call(suite.children).forEach(function (n) { if (n.tagName !== "H3" && !n.classList.contains("bl-schema")) n.remove(); });
  }
  function construire(ev) {
    evalCourante = ev;
    if (!ev || !ev.coches || !ev.coches.length || bilan.hidden) {
      detParCle = {}; boutonsPlan = []; compteur = null;
      if (suite) { viderSuite(); suite.hidden = true; }
      return;
    }
    detParCle = {}; boutonsPlan = []; compteur = null;
    if (bilan.querySelector(".bl-onglets")) return; /* déjà réorganisé (aucun nouveau rendu d'app.js) */

    var blocAction = bilan.querySelector(".sb-action"), blocCombos = bilan.querySelector(".sb-combos");
    var blocConseils = bilan.querySelector(".sb-conseils"), blocSuites = bilan.querySelector(".sb-suites");
    if (!blocAction || !blocConseils) return;
    var intro = bilan.querySelector(".sb-intro");
    if (intro) intro.hidden = true;   /* phrase sous le titre du bilan retirée (v2.45, demande de François) */
    bilan.classList.add("bl");

    var priorites = parPriorite(ev.coches);
    var top = priorites.slice(0, 3);

    /* ---- 1. Résumé ---- */
    var resume = el("div", "bl-resume");
    var tete = el("div", "bl-resume-tete");
    tete.appendChild(el("h4", null, T.resume));
    resume.appendChild(tete);
    /* le même cadran que la jauge du haut : le niveau de risque se lit d'un coup d'œil */
    var pct = Math.max(0, Math.min(100, Number(ev.score) || 0)), coul = ev.couleur || "#e3c54a";
    var cad = el("div", "bl-cadran");
    cad.setAttribute("role", "img");
    cad.setAttribute("aria-label", T.cadran(pct, ev.niveauTexte || ""));
    cad.innerHTML = '<svg viewBox="0 0 220 130" aria-hidden="true"><defs><linearGradient id="bl-grad" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0%" stop-color="#6fc24a"/><stop offset="45%" stop-color="#e3c54a"/><stop offset="75%" stop-color="#f08a2e"/><stop offset="100%" stop-color="#e8404a"/></linearGradient></defs>' +
      '<path class="bl-cadran-fond" d="M 22 112 A 88 88 0 0 1 198 112" fill="none" stroke-width="16" stroke-linecap="round"/>' +
      '<path d="M 22 112 A 88 88 0 0 1 198 112" fill="none" stroke="url(#bl-grad)" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray="' + pct + ' 100"/>' +
      '<g transform="rotate(' + (-90 + pct * 1.8) + ' 110 112)"><line x1="110" y1="112" x2="110" y2="38" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="110" cy="112" r="8" fill="#fff"/></g></svg>';
    /* même présentation que la jauge du haut : titre, grand cadran, score, niveau, message sur les familles */
    var titreHaut = document.querySelector(".sim-resultat--haut h3");
    cad.insertBefore(el("span", "bl-cadran-titre", titreHaut ? titreHaut.textContent : ""), cad.firstChild);
    var cadV = el("b", "bl-cadran-v", String(pct)); cadV.style.color = coul; cad.appendChild(cadV);
    var cadN = el("span", "bl-cadran-n", ev.niveauTexte || ""); cadN.style.color = coul; cad.appendChild(cadN);
    var combo = document.getElementById("sim-combo");
    if (combo && combo.textContent) cad.appendChild(el("span", "bl-cadran-combo", combo.textContent));
    resume.appendChild(cad);
    /* les priorités ne sont plus listées ici : elles sont indiquées dans le plan d'action (plan.js) */
    var zi = ev.zonesInfo || [];
    if (zi.length) {
      resume.appendChild(el("p", "bl-sous", T.zones));
      var pz = el("div", "puces");
      /* Les pastilles s'ouvrent : un léger pouls et une flèche › le montrent en permanence,
         plus une ligne d'aide ; la première fois, une bulle « Compris » (mémorisée sur l'appareil). */
      pz.className = "puces bl-zones-puces";
      zi.forEach(function (z) {
        var b = el("button", "puce bl-zone-puce");
        b.type = "button";
        b.setAttribute("aria-haspopup", "dialog");
        b.appendChild(document.createTextNode(z.icone + " " + z.nom));
        var fl = el("span", "bl-zone-fl", "›"); fl.setAttribute("aria-hidden", "true");
        b.appendChild(fl);
        b.addEventListener("click", function () { bulleVue(); ouvrirFiche(z.cle, b); });
        pz.appendChild(b);
      });
      resume.appendChild(pz);
      var aide = el("p", "bl-zones-aide");
      var main = el("span", null, "👆"); main.setAttribute("aria-hidden", "true");
      aide.appendChild(main); aide.appendChild(document.createTextNode(" " + T.zonesAide));
      if (!lireBulle()) {
        aide.hidden = true;
        var bu = el("div", "bl-bulle");
        bu.setAttribute("role", "note");
        var bt = el("p", "bl-bulle-t");
        var m2 = el("span", "bl-bulle-main", "👆"); m2.setAttribute("aria-hidden", "true");
        bt.appendChild(m2); bt.appendChild(document.createTextNode(" " + T.bulle));
        bu.appendChild(bt);
        var ok = el("button", "bl-bulle-ok", T.compris);
        ok.type = "button";
        ok.addEventListener("click", function () {
          bulleVue();
          var f = pz.querySelector("button"); if (f) f.focus({ preventScroll: true });
        });
        bu.appendChild(ok);
        resume.appendChild(bu);
      }
      resume.appendChild(aide);
    }

    /* ---- 2. Onglets ---- */
    var barre = el("div", "bl-onglets");
    barre.setAttribute("role", "tablist");
    barre.setAttribute("aria-label", T.ongletsLabel);
    var panneaux = [];
    T.onglets.forEach(function (nom, i) {
      var b = el("button", "bl-onglet", nom);
      b.type = "button"; b.id = "bl-tab-" + i;
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "bl-pan-" + i);
      b.addEventListener("click", function () { montrerOnglet(i); });
      if (i === 1) b.hidden = true;   /* « Mes conseils » retiré : les priorités mènent droit au plan d'action */
      barre.appendChild(b);
      var p = el("div", "bl-panneau");
      p.id = "bl-pan-" + i; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "bl-tab-" + i);
      panneaux.push(p);
    });
    barre.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = (onglet + d + panneaux.length) % panneaux.length;
      if (n === 1) n = (n + d + panneaux.length) % panneaux.length;
      montrerOnglet(n, true);
    });

    /* Quoi faire : action selon le niveau + combinaisons */
    panneaux[0].appendChild(blocAction);
    /* diapo « Chronicisation de la douleur » : pourquoi agir dès les premiers signaux */
    var C = T.chrono, ch = el("section", "bl-chrono");
    ch.setAttribute("aria-label", C.t);
    ch.appendChild(el("span", "bl-chrono-sur", C.sur));
    ch.appendChild(el("h4", "bl-chrono-t", C.t));
    var fl = el("ol", "bl-chrono-etapes");
    C.etapes.forEach(function (e, i) {
      var li = el("li", "bl-chrono-etape e" + (i + 1));
      li.appendChild(el("span", "bl-chrono-n", String(i + 1)));
      var tx = el("span", "bl-chrono-tx");
      tx.appendChild(el("strong", null, e[0])); tx.appendChild(el("span", null, e[1]));
      li.appendChild(tx); fl.appendChild(li);
    });
    ch.appendChild(fl);
    var axe = el("div", "bl-chrono-axe"); axe.setAttribute("aria-hidden", "true");
    ["0", "4–6", "6", "9", "12", "18", "21+"].forEach(function (v) { axe.appendChild(el("span", null, v)); });
    ch.appendChild(axe);
    ch.appendChild(el("p", "bl-chrono-axe-l", C.axe));
    var bas = el("div", "bl-chrono-bas"), ul = el("ul", "bl-chrono-points");
    C.points.forEach(function (t) { ul.appendChild(el("li", null, t)); });
    bas.appendChild(ul);
    var ret = el("div", "bl-chrono-retenir");
    ret.appendChild(el("span", "bl-chrono-retenir-t", C.retenirT));
    ret.appendChild(el("p", null, "💡 " + C.retenir));
    bas.appendChild(ret);
    ch.appendChild(bas);
    /* bilan court : les diapos sont repliées sous « En savoir plus » (l'état ouvert survit aux recalculs) */
    function replie(i, contenu) {
      var d = el("details", "bl-plus"); d.open = !!plusOuverts[i];
      d.appendChild(el("summary", null, T.plus[i]));
      d.appendChild(contenu);
      d.addEventListener("toggle", function () { plusOuverts[i] = d.open; });
      panneaux[0].appendChild(d);
    }
    replie(0, ch);
    if (ev.coches.some(function (c) { return c.cle === "s-postures"; })) replie(1, blocPostures());
    if (blocCombos) panneaux[0].appendChild(blocCombos);

    /* ---- 3 et 5. Mes conseils : par priorité, un seul déplié, « Ajouter à mon plan » ---- */
    var dets = blocConseils.querySelectorAll("details.sb-conseil");
    ordreDuSite(ev.coches).forEach(function (c, i) { if (dets[i]) detParCle[c.cle] = dets[i]; });
    blocConseils.querySelectorAll(".sb-groupe").forEach(function (g) { g.remove(); });
    var enTete = el("div", "bl-conseils-tete");
    var h = blocConseils.querySelector("h4");
    if (h) { h.textContent = T.onglets[1]; enTete.appendChild(h); }
    compteur = el("span", "bl-compteur");
    enTete.appendChild(compteur);
    blocConseils.insertBefore(enTete, blocConseils.firstChild);
    var repli = null;
    if (priorites.length > 3) {
      repli = el("details", "bl-autres");
      repli.open = autresOuverts;
      repli.appendChild(el("summary", null, T.autres(priorites.length - 3)));
      repli.addEventListener("toggle", function () { autresOuverts = repli.open; });
    }
    if (ouvert === undefined || (ouvert && !detParCle[ouvert])) ouvert = top[0].cle;
    priorites.forEach(function (c, rang) {
      var det = detParCle[c.cle];
      if (!det) return;
      det.open = ouvert === c.cle;
      var sum = det.querySelector("summary");
      if (rang < 3) {
        det.classList.add("bl-top");
        sum.insertBefore(el("span", "bl-badge", T.priorite + " " + (rang + 1)), sum.firstChild);
      }
      /* on gère nous-mêmes l'ouverture : un seul conseil déplié à la fois */
      sum.addEventListener("click", function (e) {
        e.preventDefault();
        if (det.open) { det.open = false; ouvert = null; } else ouvrirSeul(det, c.cle);
      });
      var corps = det.querySelector(".sbc-corps") || det;
      var b = el("button", "bl-plan-btn");
      b.type = "button";
      b.addEventListener("click", function () { if (window.TMS_PLAN) { window.TMS_PLAN.basculer(c.cle, c.conseil); majPlan(); } });
      corps.appendChild(b);
      boutonsPlan.push({ b: b, c: c, det: det });
      (rang < 3 || !repli ? blocConseils : repli).appendChild(det);
    });
    if (repli) blocConseils.appendChild(repli);
    var lienPlan = el("a", "bl-vers-plan", T.voirPlan);
    lienPlan.href = "#plan"; lienPlan.setAttribute("data-local", "");
    blocConseils.appendChild(lienPlan);
    panneaux[1].appendChild(blocConseils);

    /* ---- 4. Mon corps ---- */
    var panCorps = panneaux[2];
    function rendreCorps() {
      panCorps.innerHTML = "";
      var bloc = el("div", "sb-bloc bl-corps");
      bloc.appendChild(el("h4", null, T.zones));
      if (!zi.length) { bloc.appendChild(el("p", "sb-texte", T.corpsVide)); panCorps.appendChild(bloc); return; }
      bloc.appendChild(el("p", "sb-texte", T.corpsIntro));
      var choix = el("div", "bl-zones");
      choix.setAttribute("role", "group"); choix.setAttribute("aria-label", T.zones);
      zi.forEach(function (z) {
        var b = el("button", "bl-zone", z.icone + " " + z.nom);
        b.type = "button";
        b.setAttribute("aria-haspopup", "dialog");
        b.addEventListener("click", function () { ouvrirFiche(z.cle, b); });
        choix.appendChild(b);
      });
      bloc.appendChild(choix);
      panCorps.appendChild(bloc);
    }
    rendreCorps();

    /* Aller plus loin */
    if (blocSuites) panneaux[3].appendChild(blocSuites);

    var ancre = intro || bilan.querySelector(".sb-titre");
    var apres = ancre ? ancre.nextSibling : bilan.firstChild;
    bilan.insertBefore(resume, apres);
    /* le reste du bilan part après le plan d'action ; sans #bilan-suite, il reste dans le bilan comme avant */
    var dest = bilan;
    if (suite) { viderSuite(); dest = suite; apres = null; suite.hidden = false; }
    replis = {};
    panneaux.forEach(function (p, i) {
      p.removeAttribute("role"); p.removeAttribute("aria-labelledby");
      if (i === 1 || (i === 3 && !blocSuites)) return;
      if (i === 0) { dest.insertBefore(p, apres); return; }
      var d = el("details", "bl-plus bl-section"); d.open = !!plusOuverts["o" + i];
      d.appendChild(el("summary", null, T.sections[i]));
      d.appendChild(p);
      d.addEventListener("toggle", function () { plusOuverts["o" + i] = d.open; });
      dest.insertBefore(d, apres);
      replis[i] = d;
    });
    majPlan();
  }


  /* v2.48 : le schéma interactif « Les facteurs de risque » s'affiche aussi dans « Pour mieux comprendre ton bilan »,
     avec en rouge les éléments repérés dans l'autoévaluation. C'est le même schéma (app.js : fiches, liaisons) :
     on le déplace dans le bilan en mode autoévaluation et on le remet dans la partie « M'informer » sinon. */
  var SCH = EN ? { aide: "Tap an item to open its sheet.", rep: "Found in your assessment", dec: "Not seen yet", vu: "Already seen",
                   reste: function (n) { return n + " factor" + (n > 1 ? "s" : "") + " not seen yet"; }, fini: "You've seen every factor" }
               : { aide: "Touche un élément pour ouvrir sa fiche.", rep: "Repéré chez toi", dec: "Pas encore vu", vu: "Déjà vu",
                   reste: function (n) { return n + " facteur" + (n > 1 ? "s" : "") + " pas encore vu" + (n > 1 ? "s" : ""); }, fini: "Tu as vu tous les facteurs" };
  /* Légende du schéma dans le bilan : rouge = repéré, point doré = pas encore vu (fiche jamais ouverte), vert = déjà vu.
     Le compteur suit le marqueur « visite » posé par app.js quand une fiche est ouverte. */
  var compteDec = null;
  function legendeSchema() {
    var box = el("div", "bl-schema-leg");
    var ul = el("ul", "bl-leg");
    [["rep", SCH.rep], ["dec", SCH.dec], ["vu", SCH.vu]].forEach(function (x) {
      var li = el("li", "bl-leg-" + x[0]);
      var i = el("i"); i.setAttribute("aria-hidden", "true"); li.appendChild(i);
      li.appendChild(document.createTextNode(x[1])); ul.appendChild(li);
    });
    box.appendChild(ul);
    var bas = el("p", "bl-schema-aide");
    compteDec = el("strong", "bl-leg-compte"); compteDec.setAttribute("aria-live", "polite");
    bas.appendChild(compteDec); bas.appendChild(document.createTextNode(" " + SCH.aide));
    box.appendChild(bas);
    return box;
  }
  function majDecouvrir() {
    if (!compteDec) return;
    var n = document.querySelectorAll("#schema .pastille[data-cle]:not(.visite), #schema .sous-item[data-cle]:not(.visite)").length;
    compteDec.textContent = n ? "👀 " + SCH.reste(n) + "." : "🏆 " + SCH.fini + ".";
    compteDec.classList.toggle("fini", !n);
  }
  var schemaEl = document.getElementById("schema");
  if (schemaEl && window.MutationObserver) {
    var majPrevue = false;
    new MutationObserver(function () {
      if (majPrevue) return; majPrevue = true;
      requestAnimationFrame(function () { majPrevue = false; majDecouvrir(); });
    }).observe(schemaEl, { subtree: true, attributes: true, attributeFilter: ["class"] });
  }
  var ALIAS = { sommeil: "recuperation", fatigue: "recuperation", torsion: "postures", "posture-statique": "postures", outils: "prise-serree" };
  var FAM = { bio: "biomecanique", ind: "individuel", env: "environnement" };
  var schemaBloc = document.querySelector(".ev-facteurs .insitu"), schemaMaison = schemaBloc ? schemaBloc.parentNode : null;
  var coquilleApp = document.querySelector(".layout.ev-app"), slot = null;
  function marquerSchema(ev) {
    var cles = {}, fams = {};
    ((ev && ev.coches) || []).forEach(function (c) {
      if (FAM[c.cat]) fams[FAM[c.cat]] = 1;
      (c.fiches || []).forEach(function (f) { var k = f.cle || f; cles[k] = 1; if (ALIAS[k]) cles[ALIAS[k]] = 1; });
    });
    document.querySelectorAll("#schema .sous-item, #schema .pastille").forEach(function (b) {
      var on = !!cles[b.getAttribute("data-cle")];
      b.classList.toggle("repere", on);
    });
    document.querySelectorAll("#schema .cercle").forEach(function (c) { c.classList.toggle("repere", !!fams[c.getAttribute("data-famille")]); });
  }
  function placerSchema() {
    if (!schemaBloc || !suite) return;
    var dansBilan = (!coquilleApp || coquilleApp.getAttribute("data-mode") === "eval") && !suite.hidden;
    if (dansBilan) {
      if (!slot) {
        slot = el("div", "bl-schema");
        slot.appendChild(legendeSchema());
      }
      var h3 = suite.querySelector("h3");
      if (slot.parentNode !== suite) suite.insertBefore(slot, h3 ? h3.nextSibling : suite.firstChild);
      majDecouvrir();
      if (schemaBloc.parentNode !== slot) { slot.appendChild(schemaBloc); schemaBloc.classList.add("visible", "in"); window.dispatchEvent(new Event("resize")); }
    } else if (schemaMaison && schemaBloc.parentNode !== schemaMaison) {
      schemaMaison.appendChild(schemaBloc); window.dispatchEvent(new Event("resize"));
    }
  }
  if (coquilleApp && window.MutationObserver) new MutationObserver(placerSchema).observe(coquilleApp, { attributes: true, attributeFilter: ["data-mode"] });
  document.addEventListener("tms:evaluation", function (e) { marquerSchema(e.detail); setTimeout(placerSchema, 0); });
  document.addEventListener("tms:evaluation", function (e) { construire(e.detail); });
  document.addEventListener("tms:plan", majPlan);
  construire(window.TMS_EVAL);
  marquerSchema(window.TMS_EVAL); placerSchema();
})();
