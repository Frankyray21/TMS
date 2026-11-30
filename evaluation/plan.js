/* ================================================================
   Autoévaluation TMS : « Mon plan d'action »
   Pour chaque contrainte cochée, le travailleur choisit les mesures qu'il va
   mettre en place (avec qui, quand), ajoute les siennes, puis imprime ou
   partage son plan pour en parler avec son superviseur.

   Données : l'évaluation en cours est publiée par app.js / app.en.js
   (window.TMS_EVAL + événement « tms:evaluation »). Les mesures proposées
   viennent du conseil de chaque contrainte et des pistes de prévention de
   ses fiches : une seule source de contenu avec le reste du site.
   Le plan reste sur l'appareil (localStorage), rien n'est envoyé.
   ================================================================ */
(function () {
  "use strict";
  var racine = document.getElementById("planApp");
  if (!racine) return;

  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var T = EN ? {
    vide: "First check the strains at your workstation above: the possible measures will appear here.",
    aChoisir: "To choose",
    nMesures: function (n) { return n + (n > 1 ? " measures chosen" : " measure chosen"); },
    conseil: "Recommended",
    ajoutPh: "Another measure you have in mind…",
    ajout: "Add",
    ajoutLabel: function (l) { return "Add your own measure for: " + l; },
    qui: "With whom", quand: "When",
    QUI: ["Myself", "With my supervisor", "With the OHS committee"],
    QUAND: ["From my next shift", "This week", "This month"],
    fiches: "Learn more:",
    progres: function (a, t) { return "Strains with a measure: " + a + " of " + t; },
    sep: ": ",
    cta: "Go to my action plan ↓",
    complet: "✓ Every strain has its measure. Well done: now put it into practice!",
    resumeT: "My plan",
    resumeVide: "No measure chosen yet. Pick at least one per strain above.",
    imprimer: "🖨️ Print my plan",
    partager: "📤 Share my plan",
    copier: "📋 Copy my plan",
    copie: "✓ Plan copied",
    effacer: "Clear my plan",
    effacerQ: "Clear all the measures in your plan on this device?",
    note: "Your plan stays on this device only. Talk about it with your supervisor: some measures need their agreement or resources.",
    docT: "My action plan",
    docApp: "MSD self-assessment · Machines Roger International",
    docNiveau: "Rough risk level",
    docContrainte: "Strain",
    docMesure: "Measure I will put in place",
    docSign: ["Worker", "Supervisor", "Follow-up date"],
    docPied: "Rough risk level calculated from the strains checked. Not a diagnosis. If you are in pain, report it to your supervisor.",
    partageTitre: "My MSD action plan",
    date: function (d) { return d.toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" }); }
  } : {
    vide: "Coche d'abord les contraintes de ton poste plus haut : les mesures possibles apparaîtront ici.",
    aChoisir: "À choisir",
    nMesures: function (n) { return n + (n > 1 ? " mesures choisies" : " mesure choisie"); },
    conseil: "Recommandé",
    ajoutPh: "Une autre mesure à laquelle tu penses…",
    ajout: "Ajouter",
    ajoutLabel: function (l) { return "Ajouter ta propre mesure pour : " + l; },
    qui: "Avec qui", quand: "Quand",
    QUI: ["Moi", "Avec mon superviseur", "Avec le comité SST"],
    QUAND: ["Dès mon prochain quart", "Cette semaine", "Ce mois-ci"],
    fiches: "Pour en savoir plus :",
    progres: function (a, t) { return "Contraintes avec une mesure : " + a + " sur " + t; },
    sep: " : ",
    cta: "Passer à mon plan d'action ↓",
    complet: "✓ Chaque contrainte a sa mesure. Bien joué : il reste à passer à l'action !",
    resumeT: "Mon plan",
    resumeVide: "Aucune mesure choisie pour l'instant. Choisis-en au moins une par contrainte ci-dessus.",
    imprimer: "🖨️ Imprimer mon plan",
    partager: "📤 Partager mon plan",
    copier: "📋 Copier mon plan",
    copie: "✓ Plan copié",
    effacer: "Effacer mon plan",
    effacerQ: "Effacer toutes les mesures de ton plan sur cet appareil ?",
    note: "Ton plan reste seulement sur cet appareil. Parles-en à ton superviseur : certaines mesures demandent son accord ou des moyens.",
    docT: "Mon plan d'action",
    docApp: "Autoévaluation TMS · Machines Roger International",
    docNiveau: "Niveau de risque indicatif",
    docContrainte: "Contrainte",
    docMesure: "Mesure que je mets en place",
    docSign: ["Travailleur", "Superviseur", "Date de suivi"],
    docPied: "Niveau de risque indicatif calculé à partir des contraintes cochées. Ce n'est pas un diagnostic. Une douleur ? Signale-la à ton superviseur.",
    partageTitre: "Mon plan d'action TMS",
    date: function (d) { return d.toLocaleDateString("fr-CA", { year: "numeric", month: "long", day: "numeric" }); }
  };

  /* ---- Stockage : les cases cochées (communes FR/EN) et le plan (par langue, les textes diffèrent) ---- */
  var CLE_PLAN = "tms-plan-" + (EN ? "en" : "fr");
  var CLE_COCHES = "tms-eval-coches";
  function lire(cle, defaut) { try { var v = JSON.parse(localStorage.getItem(cle)); return v == null ? defaut : v; } catch (e) { return defaut; } }
  function ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch (e) {} }

  /* plan = { "s-efforts": [ { t: "texte", qui: 0, quand: 0, perso: false }, … ], … } */
  var plan = lire(CLE_PLAN, {});
  if (!plan || typeof plan !== "object") plan = {};
  var evalEnCours = window.TMS_EVAL || { coches: [] };

  function el(tag, classe, texte) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  function choix(cle) { return plan[cle] || []; }
  function trouve(cle, t) { var l = choix(cle); for (var i = 0; i < l.length; i++) if (l[i].t === t) return l[i]; return null; }
  function sauver() { ecrire(CLE_PLAN, plan); }

  /* Mesures proposées pour une contrainte : son conseil d'abord, puis les pistes de ses fiches (sans doublon) */
  function propositions(c) {
    var vu = {}, out = [];
    [c.conseil].concat(c.pistes || []).forEach(function (t) {
      if (!t) return;
      var k = t.toLowerCase();
      if (vu[k]) return;
      vu[k] = 1; out.push(t);
    });
    return out.slice(0, 6);
  }

  function selectEl(libelle, options, valeur, onChange) {
    var lab = el("label", "pl-champ");
    lab.appendChild(el("span", "pl-champ-l", libelle));
    var s = el("select");
    options.forEach(function (o, i) { var op = el("option", null, o); op.value = i; s.appendChild(op); });
    s.value = String(valeur || 0);
    s.addEventListener("change", function () { onChange(+s.value); });
    lab.appendChild(s);
    return lab;
  }

  /* Une mesure : case à cocher + (si choisie) avec qui / quand + retrait des mesures personnelles */
  function ligneMesure(c, t, perso, recommande) {
    var li = el("li", "pl-mesure");
    var choisi = trouve(c.cle, t);
    if (choisi) li.classList.add("on");
    var lab = el("label", "pl-option");
    var cb = el("input"); cb.type = "checkbox"; cb.checked = !!choisi;
    lab.appendChild(cb);
    lab.appendChild(el("span", "pl-boite"));
    var txt = el("span", "pl-texte", t);
    if (recommande) { var tag = el("span", "pl-tag", T.conseil); txt.appendChild(document.createTextNode(" ")); txt.appendChild(tag); }
    lab.appendChild(txt);
    li.appendChild(lab);
    cb.addEventListener("change", function () {
      var l = plan[c.cle] = choix(c.cle).slice();
      if (cb.checked) { if (!trouve(c.cle, t)) l.push({ t: t, qui: 0, quand: 0, perso: !!perso }); }
      else plan[c.cle] = l.filter(function (m) { return m.t !== t; });   /* une mesure personnelle décochée disparaît */
      if (!plan[c.cle].length) delete plan[c.cle];
      sauver(); rendre(c.cle, t);
    });
    if (choisi) {
      var det = el("div", "pl-details");
      det.appendChild(selectEl(T.qui, T.QUI, choisi.qui, function (v) { choisi.qui = v; sauver(); rendreResume(); }));
      det.appendChild(selectEl(T.quand, T.QUAND, choisi.quand, function (v) { choisi.quand = v; sauver(); rendreResume(); }));
      li.appendChild(det);
    }
    return li;
  }

  function carte(c) {
    var art = el("article", "pl-facteur c-" + c.cat);
    art.id = "pl-" + c.cle;
    var n = choix(c.cle).length;
    if (n) art.classList.add("fait");
    var tete = el("header", "pl-tete");
    var bloc = el("div");
    bloc.appendChild(el("span", "pl-cat", c.catNom));
    bloc.appendChild(el("h4", "pl-libelle", c.libelle));
    tete.appendChild(bloc);
    tete.appendChild(el("span", "pl-etat", n ? T.nMesures(n) : T.aChoisir));
    art.appendChild(tete);

    var ul = el("ul", "pl-mesures");
    var props = propositions(c);
    props.forEach(function (t, i) { ul.appendChild(ligneMesure(c, t, false, i === 0)); });
    /* mesures ajoutées par le travailleur */
    choix(c.cle).forEach(function (m) { if (props.indexOf(m.t) < 0) ul.appendChild(ligneMesure(c, m.t, true, false)); });
    art.appendChild(ul);

    var f = el("form", "pl-ajout");
    var inp = el("input"); inp.type = "text"; inp.maxLength = 160; inp.placeholder = T.ajoutPh;
    inp.setAttribute("aria-label", T.ajoutLabel(c.libelle));
    var b = el("button", "pl-ajout-btn", T.ajout); b.type = "submit";
    f.appendChild(inp); f.appendChild(b);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = inp.value.replace(/\s+/g, " ").trim();
      if (!t) { inp.focus(); return; }
      if (!trouve(c.cle, t)) { (plan[c.cle] = choix(c.cle).slice()).push({ t: t, qui: 0, quand: 0, perso: props.indexOf(t) < 0 }); sauver(); }
      rendre(c.cle, null, true);
    });
    art.appendChild(f);

    if (c.fiches && c.fiches.length) {
      var p = el("div", "pl-fiches");
      p.appendChild(el("span", "pl-fiches-l", T.fiches));
      /* data-cle : app.js ouvre la fiche correspondante au clic */
      c.fiches.forEach(function (fi) { var bt = el("button", "puce", fi.icone + " " + fi.titre); bt.type = "button"; bt.setAttribute("data-cle", fi.cle); p.appendChild(bt); });
      art.appendChild(p);
    }
    return art;
  }

  var zoneCartes, zoneProgres, zoneResume, boutons = {};

  function construire() {
    racine.innerHTML = "";
    var astuce = el("p", "pl-astuce");
    astuce.innerHTML = EN
      ? "💡 <strong>Aim at the source first:</strong> changing the workstation, the tool or how the work is organized protects better than extra vigilance or protective equipment alone."
      : "💡 <strong>Vise d'abord la source :</strong> changer le poste, l'outil ou l'organisation du travail protège mieux qu'un simple effort de vigilance ou un équipement de protection.";
    racine.appendChild(astuce);
    zoneProgres = el("div", "pl-progres"); zoneProgres.setAttribute("role", "status"); zoneProgres.setAttribute("aria-live", "polite");
    racine.appendChild(zoneProgres);
    zoneCartes = el("div", "pl-cartes");
    racine.appendChild(zoneCartes);

    var res = el("div", "pl-resume");
    res.appendChild(el("h4", "pl-resume-t", T.resumeT));
    zoneResume = el("div", "pl-resume-corps");
    res.appendChild(zoneResume);
    var act = el("div", "pl-actions");
    boutons.imprimer = el("button", "ev-btn ev-btn-plein", T.imprimer);
    boutons.partager = el("button", "ev-btn", navigator.share ? T.partager : T.copier);
    boutons.effacer = el("button", "pl-effacer", T.effacer);
    [boutons.imprimer, boutons.partager, boutons.effacer].forEach(function (b) { b.type = "button"; act.appendChild(b); });
    res.appendChild(act);
    res.appendChild(el("p", "pl-note", T.note));
    racine.appendChild(res);

    boutons.imprimer.addEventListener("click", imprimer);
    boutons.partager.addEventListener("click", partager);
    boutons.effacer.addEventListener("click", function () {
      if (!window.confirm(T.effacerQ)) return;
      plan = {}; sauver(); rendre();
    });
  }

  /* Mesures choisies pour les contraintes actuellement cochées, dans l'ordre d'affichage */
  function planActuel() {
    return evalEnCours.coches.map(function (c) { return { c: c, m: choix(c.cle) }; });
  }

  function rendreResume() {
    var lignes = planActuel(), total = lignes.length;
    var faites = lignes.filter(function (x) { return x.m.length; }).length;
    zoneProgres.innerHTML = "";
    if (total) {
      var barre = el("span", "pl-barre"); var i = el("i"); i.style.width = Math.round(100 * faites / total) + "%"; barre.appendChild(i);
      zoneProgres.appendChild(el("span", "pl-progres-t", faites === total ? T.complet : T.progres(faites, total)));
      zoneProgres.appendChild(barre);
      zoneProgres.classList.toggle("complet", faites === total);
    }
    zoneResume.innerHTML = "";
    var choisies = lignes.filter(function (x) { return x.m.length; });
    if (!choisies.length) { zoneResume.appendChild(el("p", "pl-resume-vide", T.resumeVide)); }
    else {
      var ol = el("ol", "pl-resume-liste");
      choisies.forEach(function (x) {
        x.m.forEach(function (m) {
          var li = el("li");
          li.appendChild(el("strong", null, m.t));
          li.appendChild(el("span", "pl-resume-meta", T.QUI[m.qui || 0] + " · " + T.QUAND[m.quand || 0] + " · " + x.c.libelle));
          ol.appendChild(li);
        });
      });
      zoneResume.appendChild(ol);
    }
    var aucun = !choisies.length;
    boutons.imprimer.disabled = aucun; boutons.partager.disabled = aucun; boutons.effacer.hidden = aucun;
  }

  /* Redessine tout ; garde le focus sur l'élément manipulé (case ou champ d'ajout) */
  function rendre(cleFocus, texteFocus, focusAjout) {
    var y = window.scrollY;
    var coches = evalEnCours.coches || [];
    racine.classList.toggle("pl-inactif", !coches.length);
    if (cta) cta.hidden = !coches.length;
    zoneCartes.innerHTML = "";
    if (!coches.length) {
      zoneCartes.appendChild(el("p", "pl-vide", T.vide));
    } else {
      coches.slice().sort(function (a, b) { return b.poids - a.poids; }).forEach(function (c) { zoneCartes.appendChild(carte(c)); });
    }
    rendreResume();
    if (cleFocus) {
      var art = document.getElementById("pl-" + cleFocus);
      if (art) {
        var cible = null;
        if (focusAjout) cible = art.querySelector(".pl-ajout input");
        else if (texteFocus != null) {
          art.querySelectorAll(".pl-texte").forEach(function (s) { if (!cible && s.firstChild && s.firstChild.nodeValue === texteFocus) cible = s.parentNode.querySelector("input"); });
        }
        if (!cible) cible = art.querySelector(".pl-ajout input");
        if (cible) cible.focus({ preventScroll: true });
      }
      window.scrollTo(0, y);
    }
  }

  /* ---- Texte du plan (partage, copie) ---- */
  function texteDuPlan() {
    var l = [T.partageTitre + " · " + T.date(new Date())];
    if (evalEnCours.niveauTexte) l.push(T.docNiveau + T.sep + evalEnCours.score + "/100 · " + evalEnCours.niveauTexte);
    planActuel().forEach(function (x) {
      if (!x.m.length) return;
      l.push("", "• " + x.c.libelle);
      x.m.forEach(function (m) { l.push("   → " + m.t + " (" + T.QUI[m.qui || 0] + ", " + T.QUAND[m.quand || 0].toLowerCase() + ")"); });
    });
    l.push("", "frankyray21.github.io/TMS/evaluation");
    return l.join("\n");
  }

  function partager() {
    var txt = texteDuPlan();
    if (navigator.share) { navigator.share({ title: T.partageTitre, text: txt }).catch(function () {}); return; }
    var b = boutons.partager;
    function ok() { b.textContent = T.copie; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = T.copier; }, 2500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { window.prompt("", txt); });
    else window.prompt("", txt);
  }

  /* ---- Impression : un document propre dans un cadre caché (fonctionne hors ligne) ---- */
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function imprimer() {
    var rangs = "";
    planActuel().forEach(function (x) {
      if (!x.m.length) return;
      x.m.forEach(function (m, i) {
        rangs += "<tr>" + (i === 0 ? "<td rowspan='" + x.m.length + "' class='c'><span class='cat'>" + esc(x.c.catNom) + "</span>" + esc(x.c.libelle) + "</td>" : "") +
          "<td>" + esc(m.t) + "</td><td>" + esc(T.QUI[m.qui || 0]) + "</td><td>" + esc(T.QUAND[m.quand || 0]) + "</td><td class='ok'></td></tr>";
      });
    });
    var html = "<!doctype html><html lang='" + (EN ? "en" : "fr") + "'><head><meta charset='utf-8'><title>" + esc(T.docT) + "</title><style>" +
      "@page{size:letter;margin:14mm}body{font:11pt/1.45 'Barlow',Arial,sans-serif;color:#0a0e17;margin:0}" +
      "h1{font:800 22pt/1.1 'Barlow Condensed','Arial Narrow',sans-serif;text-transform:uppercase;margin:0}" +
      ".app{color:#d22325;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:9pt}" +
      ".barre{width:70px;height:4px;background:#d22325;margin:8px 0 12px}.meta{margin:0 0 14px}" +
      "table{width:100%;border-collapse:collapse;font-size:10pt}th,td{border:1px solid #9aa3b2;padding:6px 7px;text-align:left;vertical-align:top}" +
      "th{background:#eef1f5;font-size:8.5pt;text-transform:uppercase;letter-spacing:.04em}td.c{font-weight:700;width:30%}.cat{display:block;font-weight:600;font-size:8pt;color:#4b5563;text-transform:uppercase}" +
      "td.ok{width:9%}.sign{display:flex;gap:18px;margin-top:28px}.sign div{flex:1;border-top:1px solid #0a0e17;padding-top:4px;font-size:9pt;color:#4b5563}" +
      "p.pied{margin-top:18px;font-size:8.5pt;color:#4b5563}</style></head><body>" +
      "<div class='app'>" + esc(T.docApp) + "</div><h1>" + esc(T.docT) + "</h1><div class='barre'></div>" +
      "<p class='meta'>" + esc(T.date(new Date())) + (evalEnCours.niveauTexte ? " · " + esc(T.docNiveau) + esc(T.sep) + "<strong>" + evalEnCours.score + "/100</strong> · " + esc(evalEnCours.niveauTexte) : "") + "</p>" +
      "<table><thead><tr><th>" + esc(T.docContrainte) + "</th><th>" + esc(T.docMesure) + "</th><th>" + esc(T.qui) + "</th><th>" + esc(T.quand) + "</th><th>✓</th></tr></thead><tbody>" + rangs + "</tbody></table>" +
      "<div class='sign'>" + T.docSign.map(function (s) { return "<div>" + esc(s) + "</div>"; }).join("") + "</div>" +
      "<p class='pied'>" + esc(T.docPied) + "</p></body></html>";
    var fr = document.createElement("iframe");
    fr.setAttribute("aria-hidden", "true"); fr.tabIndex = -1;
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(fr);
    var d = fr.contentDocument; d.open(); d.write(html); d.close();
    setTimeout(function () {
      try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) {}
      setTimeout(function () { if (fr.parentNode) fr.parentNode.removeChild(fr); }, 1500);
    }, 250);
  }

  /* ---- Sous le bilan : inviter à passer à l'action ---- */
  var bilan = document.getElementById("sim-bilan");
  var cta = null;
  if (bilan) {
    cta = el("a", "pl-cta", T.cta);
    cta.href = "#plan";
    cta.setAttribute("data-local", "");   /* evaluation.js : défile vers la section sans quitter la page (<base>) */
    cta.hidden = true;
    bilan.parentNode.insertBefore(cta, bilan.nextSibling);
  }

  /* ---- Branchement sur l'évaluation ---- */
  construire();
  document.addEventListener("tms:evaluation", function (e) {
    evalEnCours = e.detail || { coches: [] };
    ecrire(CLE_COCHES, evalEnCours.coches.map(function (c) { return c.cle; }));
    rendre();
  });
  rendre();

  /* Reprendre l'évaluation là où le travailleur l'avait laissée (cases cochées mémorisées sur l'appareil) */
  var form = document.getElementById("form-sim");
  var memo = lire(CLE_COCHES, []);
  if (form && Array.isArray(memo) && memo.length && !form.querySelector("input:checked")) {
    memo.forEach(function (k) { var i = form.querySelector("input[data-cle='" + k + "']"); if (i) i.checked = true; });
    form.dispatchEvent(new Event("change"));
  }
})();
