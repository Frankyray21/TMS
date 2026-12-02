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
    intro: "Built from the strains you checked. Start with your 3 priorities.",
    postures: { t: "Awkward positions", sous: "Shoulders, wrists and hands",
      zones: ["0° to 20°: comfort / neutral zone", "20° to 45°: zone to watch", ">45°: straining zone"],
      et: ["0° to 20°", "20° to 45°", ">45°"], po: " in.", mains: ["Spread", "Neutral"],
      cartes: [
        { t: "Arm too far out", p: "An arm stretched far from the body increases the strain on the shoulder.", l: "Equivalent to a load held at 8 in.", l2: "Horizontal distance from the shoulder",
          lignes: [["8 in.", "10 lb"], ["16 in.", "20 lb"], ["24 in.", "30 lb"]], nb: "Real load of 10 lb", n: "Load alone, held still" },
        { t: "Raised arm", p: "Working with the arm up puts more demand on the shoulder and neck.", l: "Arm relative to the body", nb: "Sustained work >60°:", n: "the risk rises sharply." },
        { t: "Bent trunk", p: "A bent trunk increases the strain on the back and muscles.", l: "Forward bend of the body (flexion)", n: "The risk rises further when the bend nears or passes 60°." },
        { t: "Fingers spread wide", p: "A grip with the fingers spread wide takes more effort.", nb: "Neutral grip =", n: "fingers closer together" }],
      regle: "The further the position is from neutral, the greater the strain.",
      source: "Simplified guides (inspired by RULA and NIOSH):" },
    chrono: { sur: "Progression", t: "How pain becomes chronic",
      etapes: [["discomfort", "pain that comes and goes"], ["constant", "there every day"], ["chronic", "over 12 weeks (3 months)"]],
      axe: "How long the pain has lasted (weeks)",
      points: ["Discomfort can settle in, then become constant pain.", "Pain lasting more than 3 months is called chronic.", "Caught early, it is easy to manage."],
      retenirT: "Remember", retenir: "The earlier you act, the simpler the recovery." },
    cadran: function (n, t) { return "Risk level: " + n + " out of 100. " + t; },
    resume: "In short", priorites: "Your priorities", zones: "Areas to watch",
    onglets: ["What to do", "My advice", "My body", "Go further"],
    ongletsLabel: "Sections of your report",
    priorite: "Priority", autres: function (n) { return "See the " + n + " other tip" + (n > 1 ? "s" : ""); },
    ajouter: "＋ Add to my plan", dans: "✓ In my plan", retirer: "Remove from my plan",
    plan: function (n, t) { return n + " of " + t + " in your plan"; }, voirPlan: "Go to my action plan ↓",
    corpsIntro: "Pick an area: here are the tips that protect it.",
    corpsVide: "Check the strains at your workstation: the areas to watch will show here.",
    fiche: "Open the area details", pour: function (z) { return "Tips for: " + z; },
    aucun: "No tip from your answers targets this area directly.", voir: "See the tip"
  } : {
    intro: "Établi à partir des contraintes que tu as cochées. Commence par tes 3 priorités.",
    postures: { t: "Positions contraignantes", sous: "Épaules, poignets et mains",
      zones: ["0° à 20° : zone de confort / neutre", "20° à 45° : zone à surveiller", ">45° : zone contraignante"],
      et: ["0° à 20°", "20° à 45°", ">45°"], po: " po", mains: ["Écartés", "Neutre"],
      cartes: [
        { t: "Bras trop loin", p: "Le bras tendu loin du corps augmente la contrainte sur l'épaule.", l: "Équivalents tenus à 8 po", l2: "Distance horizontale à l'épaule",
          lignes: [["8 po", "10 lb"], ["16 po", "20 lb"], ["24 po", "30 lb"]], nb: "Charge réelle de 10 lb", n: "Charge seule, en position statique" },
        { t: "Bras élevé", p: "Travailler avec le bras haut sollicite davantage l'épaule et le cou.", l: "Bras par rapport au corps", nb: "Travail soutenu >60° :", n: "le risque augmente fortement." },
        { t: "Tronc incliné", p: "Un tronc incliné augmente la contrainte sur le dos et les muscles.", l: "Inclinaison du corps (flexion)", n: "Le risque augmente davantage quand la flexion approche ou dépasse 60°." },
        { t: "Doigts écartés", p: "Une prise avec les doigts très écartés demande plus d'effort.", nb: "Prise neutre =", n: "doigts plus rapprochés" }],
      regle: "Plus la position s'éloigne de la position neutre, plus la contrainte augmente.",
      source: "Repères simplifiés (inspirés de RULA et NIOSH) :" },
    chrono: { sur: "Évolution", t: "Chronicisation de la douleur",
      etapes: [["inconfort", "douleur passagère"], ["constante", "présente au quotidien"], ["chronique", "plus de 12 semaines (3 mois)"]],
      axe: "Durée de la douleur (semaines)",
      points: ["Un inconfort peut s'installer puis devenir une douleur constante.", "Une douleur de plus de 3 mois est dite chronique.", "Repérée tôt, elle se gère bien."],
      retenirT: "À retenir", retenir: "Plus tôt on agit, plus la récupération est simple." },
    cadran: function (n, t) { return "Niveau de risque : " + n + " sur 100. " + t; },
    resume: "En bref", priorites: "Tes priorités", zones: "Zones à surveiller",
    onglets: ["Quoi faire", "Mes conseils", "Mon corps", "Aller plus loin"],
    ongletsLabel: "Sections de ton bilan",
    priorite: "Priorité", autres: function (n) { return "Voir " + (n > 1 ? "les " + n + " autres conseils" : "l'autre conseil"); },
    ajouter: "＋ Ajouter à mon plan", dans: "✓ Dans mon plan", retirer: "Retirer de mon plan",
    plan: function (n, t) { return n + " sur " + t + " dans ton plan"; }, voirPlan: "Aller à mon plan d'action ↓",
    corpsIntro: "Choisis une zone : voici les conseils qui la protègent.",
    corpsVide: "Coche les contraintes de ton poste : les zones à surveiller s'afficheront ici.",
    fiche: "Ouvrir la fiche de la zone", pour: function (z) { return "Conseils pour : " + z; },
    aucun: "Aucun conseil de tes réponses ne vise directement cette zone.", voir: "Voir le conseil"
  };

  /* État gardé d'un rendu à l'autre (le bilan est redessiné à chaque case cochée) */
  var onglet = 0, zoneChoisie = null, ouvert, autresOuverts = false;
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

  function montrerOnglet(i, focus) {
    onglet = i;
    var tabs = bilan.querySelectorAll(".bl-onglet"), pans = bilan.querySelectorAll(".bl-panneau");
    for (var k = 0; k < tabs.length; k++) {
      var on = k === i;
      tabs[k].classList.toggle("on", on);
      tabs[k].setAttribute("aria-selected", on ? "true" : "false");
      tabs[k].tabIndex = on ? 0 : -1;
      pans[k].hidden = !on;
    }
    if (focus && tabs[i]) tabs[i].focus({ preventScroll: true });
  }

  /* Ouvre un conseil précis dans l'onglet « Mes conseils » (depuis le résumé ou l'onglet « Mon corps ») */
  function allerAuConseil(cle) {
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
  /* Diapo « Positions contraignantes » : les 4 cartes de la diapo (dessins, zones verte, jaune et rouge, repères)
     redessinées en SVG pour rester nettes, bilingues et légères hors ligne. */
  var COUL = ["#4caf50", "#e3c54a", "#e8404a"], PEAU = "#d7dde6";
  function txt(x, y, t, coul, ancre, taille) {
    return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (ancre || "start") + '" font-size="' + (taille || 12) + '" font-weight="800" fill="' + (coul || "#fff") + '">' + t + "</text>";
  }
  /* éventail d'angles : sens = 1 (bras, 0° vers le bas) ou -1 (tronc, 0° vers le haut) */
  function secteurs(cx, cy, r, sens, bornes) {
    function pt(a) { var t = a * Math.PI / 180; return (cx + r * Math.sin(t)).toFixed(1) + " " + (cy + sens * r * Math.cos(t)).toFixed(1); }
    var h = "";
    for (var i = 0; i < 3; i++) h += '<path d="M ' + cx + " " + cy + " L " + pt(bornes[i]) + " A " + r + " " + r + " 0 0 " + (sens < 0 ? 1 : 0) + " " + pt(bornes[i + 1]) + ' Z" fill="' + COUL[i] + '" stroke="#0b0d12" stroke-width="1.5"/>';
    return h;
  }
  function pol(cx, cy, r, sens, a) { var t = a * Math.PI / 180; return [cx + r * Math.sin(t), cy + sens * r * Math.cos(t)]; }
  function trait(x1, y1, x2, y2, w, coul) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + (coul || PEAU) + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function figBrasLoin(P) {
    var h = '<svg viewBox="0 0 260 132" aria-hidden="true"><circle cx="34" cy="22" r="13" fill="' + PEAU + '"/><rect x="21" y="38" width="26" height="94" rx="11" fill="' + PEAU + '"/>' + trait(38, 52, 232, 52, 9);
    [[92, 0], [154, 1], [216, 2]].forEach(function (b) {
      h += trait(b[0], 56, b[0], 70, 2, "#94a3b8") + '<rect x="' + (b[0] - 24) + '" y="70" width="48" height="30" rx="4" fill="' + COUL[b[1]] + '"/>' +
        txt(b[0], 90, P.cartes[0].lignes[b[1]][1], "#0b0d12", "middle", 13) + txt(b[0], 118, P.cartes[0].lignes[b[1]][0], "#fff", "middle", 12);
    });
    return h + "</svg>";
  }
  function figBrasEleve(P) {
    var cx = 62, cy = 54, r = 92, q;
    var h = '<svg viewBox="0 0 260 172" aria-hidden="true">' + secteurs(cx, cy, r, 1, [0, 20, 45, 112]) +
      '<circle cx="56" cy="22" r="14" fill="' + PEAU + '"/><rect x="42" y="40" width="28" height="132" rx="12" fill="' + PEAU + '"/>';
    q = pol(cx, cy, 80, 1, 68); h += trait(cx, cy, q[0], q[1], 10, "#f8fafc") + '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#0b0d12"/>';
    q = pol(cx, cy, r + 8, 1, 10); h += txt(q[0] + 2, q[1] + 6, P.et[0], COUL[0]);
    q = pol(cx, cy, r + 8, 1, 33); h += txt(q[0] + 2, q[1] + 6, P.et[1], COUL[1]);
    q = pol(cx, cy, r + 8, 1, 80); h += txt(q[0] + 2, q[1] + 4, P.et[2], COUL[2], "start", 14);
    q = pol(cx, cy, r + 8, 1, 0); h += txt(q[0] - 30, q[1] + 2, "0°", "#fff");
    return h + "</svg>";
  }
  function figTronc(P) {
    var cx = 64, cy = 150, r = 100, q, t;
    var h = '<svg viewBox="0 0 260 180" aria-hidden="true">' + secteurs(cx, cy, r, -1, [0, 20, 45, 90]) + trait(cx, cy, cx, 178, 16);
    t = pol(cx, cy, 78, -1, 42); h += trait(cx, cy, t[0], t[1], 18);
    q = pol(cx, cy, 98, -1, 42); h += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="13" fill="' + PEAU + '"/>';
    h += '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="#0b0d12"/>';
    h += txt(cx, cy - r - 8, "0°", "#fff", "middle");
    q = pol(cx, cy, r + 8, -1, 11); h += txt(q[0], q[1], P.et[0], COUL[0]);
    q = pol(cx, cy, r + 8, -1, 33); h += txt(q[0], q[1] + 2, P.et[1], COUL[1]);
    q = pol(cx, cy, r + 8, -1, 66); h += txt(q[0], q[1] + 4, P.et[2], COUL[2], "start", 14);
    h += txt(cx + r + 8, cy + 5, "90°", "#fff");
    return h + "</svg>";
  }
  function figDoigts(P) {
    function main(cx, angles, pouce, coul, nom) {
      var h = "", q;
      angles.forEach(function (a) { q = pol(cx, 96, 62, -1, a); h += trait(cx + a * 0.32, 92, q[0], q[1], 12); });
      q = pol(cx, 104, 46, -1, pouce); h += trait(cx + 14, 108, q[0], q[1], 13);
      return h + '<ellipse cx="' + cx + '" cy="108" rx="30" ry="26" fill="' + PEAU + '"/>' +
        '<rect x="' + (cx - 54) + '" y="8" width="108" height="140" rx="10" fill="none" stroke="' + coul + '" stroke-width="2" stroke-dasharray="5 5"/>' + txt(cx, 168, nom, coul, "middle", 13);
    }
    return '<svg viewBox="0 0 260 174" aria-hidden="true">' + main(66, [-46, -16, 14, 44], 88, COUL[2], P.mains[0]) + main(194, [-18, -6, 6, 18], 52, COUL[0], P.mains[1]) + "</svg>";
  }
  function legendeZones(P, cls) {
    var leg = el("ul", cls);
    P.zones.forEach(function (z, k) { var l = el("li"); var pc = el("i"); pc.style.background = COUL[k]; l.appendChild(pc); l.appendChild(document.createTextNode(z)); leg.appendChild(l); });
    return leg;
  }
  function blocPostures() {
    var P = T.postures, b = el("section", "bl-postures");
    b.setAttribute("aria-label", P.t);
    b.appendChild(el("h5", "bl-postures-t", P.t));
    b.appendChild(el("p", "bl-postures-sous", P.sous));
    var g = el("ol", "bl-postures-cartes"), FIG = [figBrasLoin, figBrasEleve, figTronc, figDoigts];
    P.cartes.forEach(function (c, i) {
      var li = el("li", "bl-posture");
      var tete = el("div", "bl-posture-tete");
      tete.appendChild(el("span", "bl-posture-n", String(i + 1)));
      tete.appendChild(el("strong", null, c.t));
      li.appendChild(tete);
      li.appendChild(el("p", "bl-posture-p", c.p));
      var d = el("div", "bl-posture-fig"); d.innerHTML = FIG[i](P); li.appendChild(d);
      if (c.l) li.appendChild(el("p", "bl-posture-l", c.l));
      if (c.l2) li.appendChild(el("p", "bl-posture-l2", c.l2));
      if (c.lignes) {
        var ul = el("ul", "bl-posture-eq");
        c.lignes.forEach(function (x, k) {
          var l = el("li"); var pc = el("i"); pc.style.background = COUL[k]; l.appendChild(pc);
          var v = el("b", null, x[0]); v.style.color = COUL[k]; l.appendChild(v);
          l.appendChild(el("span", null, "→"));
          var w = el("b", null, x[1]); w.style.color = COUL[k]; l.appendChild(w);
          ul.appendChild(l);
        });
        li.appendChild(ul);
      } else if (i === 1 || i === 2) li.appendChild(legendeZones(P, "bl-posture-eq zones"));
      var note = el("p", "bl-posture-note" + (i === 3 ? " neutre" : ""));
      if (c.nb) { note.appendChild(el("strong", i === 0 ? "bloc" : null, c.nb)); note.appendChild(document.createTextNode(" ")); }
      note.appendChild(document.createTextNode(c.n));
      li.appendChild(note);
      g.appendChild(li);
    });
    b.appendChild(g);
    b.appendChild(el("p", "bl-postures-regle", P.regle));
    var pied = el("div", "bl-postures-pied");
    var src = el("p", "bl-postures-source"); src.appendChild(el("span", "bl-postures-i", "i")); src.appendChild(document.createTextNode(P.source));
    pied.appendChild(src); pied.appendChild(legendeZones(P, "bl-postures-zones"));
    b.appendChild(pied);
    return b;
  }
  function ouvrirSeul(det, cle) {
    Object.keys(detParCle).forEach(function (k) { if (detParCle[k] !== det) detParCle[k].open = false; });
    det.open = true;
    ouvert = cle;
  }

  function construire(ev) {
    evalCourante = ev;
    detParCle = {}; boutonsPlan = []; compteur = null;
    if (!ev || !ev.coches || !ev.coches.length || bilan.hidden) return;
    if (bilan.querySelector(".bl-onglets")) return; /* déjà réorganisé (aucun nouveau rendu d'app.js) */

    var blocAction = bilan.querySelector(".sb-action"), blocCombos = bilan.querySelector(".sb-combos");
    var blocConseils = bilan.querySelector(".sb-conseils"), blocSuites = bilan.querySelector(".sb-suites");
    if (!blocAction || !blocConseils) return;
    var intro = bilan.querySelector(".sb-intro");
    if (intro) intro.textContent = T.intro;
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
    var cadTxt = el("div", "bl-cadran-txt");
    var cadV = el("b", "bl-cadran-v", String(pct)); cadV.style.color = coul; cadTxt.appendChild(cadV);
    var cadN = el("span", "bl-cadran-n", ev.niveauTexte || ""); cadN.style.color = coul; cadTxt.appendChild(cadN);
    cad.appendChild(cadTxt);
    resume.appendChild(cad);
    resume.appendChild(el("p", "bl-sous", T.priorites));
    var ol = el("ol", "bl-priorites");
    top.forEach(function (c) {
      var li = el("li"), b = el("button", "bl-prio c-" + c.cat);
      b.type = "button";
      b.appendChild(el("strong", null, c.conseil));
      b.appendChild(el("span", null, c.libelle));
      b.addEventListener("click", function () { allerAuConseil(c.cle); });
      li.appendChild(b); ol.appendChild(li);
    });
    resume.appendChild(ol);
    var zi = ev.zonesInfo || [];
    if (zi.length) {
      resume.appendChild(el("p", "bl-sous", T.zones));
      var pz = el("div", "puces");
      zi.forEach(function (z) {
        var b = el("button", "puce", z.icone + " " + z.nom);
        b.type = "button";
        b.addEventListener("click", function () { zoneChoisie = z.cle; rendreCorps(); montrerOnglet(2); panCorps.scrollIntoView({ block: "nearest" }); });
        pz.appendChild(b);
      });
      resume.appendChild(pz);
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
      barre.appendChild(b);
      var p = el("div", "bl-panneau");
      p.id = "bl-pan-" + i; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "bl-tab-" + i);
      panneaux.push(p);
    });
    barre.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      montrerOnglet((onglet + d + panneaux.length) % panneaux.length, true);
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
    panneaux[0].appendChild(ch);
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
      if (c.cle === "s-postures") corps.insertBefore(blocPostures(), corps.querySelector(".puces"));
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
      if (!zoneChoisie || !zi.some(function (z) { return z.cle === zoneChoisie; })) zoneChoisie = zi[0].cle;
      var choix = el("div", "bl-zones");
      choix.setAttribute("role", "group"); choix.setAttribute("aria-label", T.zones);
      zi.forEach(function (z) {
        var b = el("button", "bl-zone" + (z.cle === zoneChoisie ? " on" : ""), z.icone + " " + z.nom);
        b.type = "button";
        b.setAttribute("aria-pressed", z.cle === zoneChoisie ? "true" : "false");
        b.addEventListener("click", function () { zoneChoisie = z.cle; rendreCorps(); });
        choix.appendChild(b);
      });
      bloc.appendChild(choix);
      var z0 = zi.filter(function (z) { return z.cle === zoneChoisie; })[0];
      bloc.appendChild(el("p", "bl-sous", T.pour(z0.nom)));
      var lies = priorites.filter(function (c) { return (c.zones || []).indexOf(zoneChoisie) !== -1; });
      if (!lies.length) bloc.appendChild(el("p", "sb-texte", T.aucun));
      var ul = el("ul", "bl-lies");
      lies.forEach(function (c) {
        var li = el("li"), b = el("button", "bl-lie c-" + c.cat);
        b.type = "button";
        b.appendChild(el("strong", null, c.conseil));
        b.appendChild(el("span", null, c.libelle));
        b.setAttribute("aria-label", T.voir + " : " + c.conseil);
        b.addEventListener("click", function () { allerAuConseil(c.cle); });
        li.appendChild(b); ul.appendChild(li);
      });
      bloc.appendChild(ul);
      /* la fiche de la zone : on rejoue le clic sur la carte du corps (même fiche que le site) */
      var cible = document.querySelector('#corps .cp-box[data-zone="' + zoneChoisie + '"]');
      if (cible) {
        var f = el("button", "puce", "📖 " + T.fiche);
        f.type = "button";
        f.addEventListener("click", function () { cible.click(); });
        bloc.appendChild(f);
      }
      panCorps.appendChild(bloc);
    }
    rendreCorps();

    /* Aller plus loin */
    if (blocSuites) panneaux[3].appendChild(blocSuites);

    var ancre = intro || bilan.querySelector(".sb-titre");
    var apres = ancre ? ancre.nextSibling : bilan.firstChild;
    bilan.insertBefore(resume, apres);
    bilan.insertBefore(barre, apres);
    panneaux.forEach(function (p) { bilan.insertBefore(p, apres); });
    var tabs = barre.querySelectorAll(".bl-onglet");
    if (!blocSuites) { tabs[3].hidden = true; if (onglet === 3) onglet = 0; }
    montrerOnglet(onglet);
    majPlan();
  }

  document.addEventListener("tms:evaluation", function (e) { construire(e.detail); });
  document.addEventListener("tms:plan", majPlan);
  construire(window.TMS_EVAL);
})();
