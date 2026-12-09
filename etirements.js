/* ================================================================
   Étirements de micro-pause (app « Autoévaluation TMS »)
   4 zones (cou, épaules, poignets, dos) × 3 étirements, avec pictogrammes.
   Un complément pour le confort et la récupération, jamais une solution
   à la place de la correction de la tâche ou du poste.
   Utilisé par le plan d'action (evaluation/plan.js : sous la mesure et dans le PDF)
   et par les fiches « Situation à risque » (app.js / app.en.js).
   ================================================================ */
(function () {
  "use strict";

  /* Pictogrammes 48 × 48, trait seulement (couleur = currentColor) */
  var BUSTE = "M11 46V33q0-6 7-6h12q7 0 7 6v13";
  var P = {
    "cou-penche": '<path d="' + BUSTE + '"/><path d="M24 27l-3-6"/><circle cx="18" cy="15" r="6.5"/><path d="M33 13q-1-7-8-9"/><path d="M28 2.5l-3 1.5 2 3"/>',
    "cou-tourne": '<path d="' + BUSTE + '"/><path d="M24 27v-5"/><circle cx="24" cy="15" r="6.5"/><path d="M24 15l5 1"/><path d="M14 6q10-6 20 0"/><path d="M31 3l3 3-4 1"/>',
    "cou-menton": '<path d="M18 46V33q0-6 6-6h2q6 0 6 6v13"/><path d="M24 27l1-5"/><circle cx="24" cy="15" r="6.5"/><path d="M30.5 13.5l2.5 2-2.5 .5"/><path d="M40 20h-7"/><path d="M35.5 17.5L33 20l2.5 2.5"/>',
    "epaules-roule": '<path d="' + BUSTE + '"/><path d="M24 27v-5"/><circle cx="24" cy="15" r="6.5"/><path d="M8 30a5 5 0 1 1 6-7"/><path d="M11 22.5l3 .5-.5 3"/><path d="M40 30a5 5 0 1 0-6-7"/><path d="M37 22.5l-3 .5.5 3"/>',
    "epaules-croise": '<path d="' + BUSTE + '"/><path d="M24 27v-5"/><circle cx="24" cy="15" r="6.5"/><path d="M36 31L9 32"/><path d="M12 29.5L9 32l3 2.5"/><path d="M12 37q5 7 11-2"/>',
    "epaules-ouvre": '<path d="M20 46V33q0-6 5-6t5 6v13"/><path d="M25 27v-5"/><circle cx="25" cy="15" r="6.5"/><path d="M23 30l-7 9 6 3"/><path d="M33 31h7"/><path d="M37.5 28.5L40 31l-2.5 2.5"/>',
    "poignets-tire": '<path d="M3 34h24"/><path d="M27 34q3-9 2-20"/><path d="M29 14q-3-2-5 0"/><path d="M41 30q2-10-6-14l-5-1"/><path d="M38 6q-5-2-9 2"/><path d="M31.5 5.5L29 8l3 1.5"/>',
    "poignets-plie": '<path d="M3 18h24"/><path d="M27 18q4 8 3 20"/><path d="M30 38q-3 2-5 0"/><path d="M41 21q2 10-6 15"/><path d="M40 40q-3 4-8 4"/><path d="M34.5 41.5L32 44l3 1.5"/>',
    "poignets-main": '<path d="M5 40q-1-9 2-13h9q3 4 2 13z"/><path d="M7 27l-3-9M10 27V15M13 27V14M16 27l3-11M17 32l6-5"/><path d="M33 26h9q3 0 3 4v6q0 5-5 5h-6q-4 0-4-5v-7q0-3 3-3z"/><path d="M33 31h9M33 35h9"/><path d="M22 10h8"/><path d="M27.5 7.5L30 10l-2.5 2.5"/>',
    "dos-arriere": '<circle cx="29" cy="8" r="5"/><path d="M24.5 7.5l-2 1"/><path d="M22 28q2-8 6-15"/><path d="M22 28l-3 17M22 28l3 17"/><path d="M27 17l6 5-10 5"/><path d="M36 3q6 3 6 11"/><path d="M39.5 11.5L42 14l2-3"/>',
    "dos-tourne": '<circle cx="24" cy="8" r="5"/><path d="M24 13v15"/><path d="M24 28l-5 17M24 28l5 17"/><path d="M13 19h22"/><path d="M10 24q14 8 28 0"/><path d="M35.5 21.5L38 24l-3 1.5"/>',
    "dos-cote": '<circle cx="16" cy="10" r="5"/><path d="M19 14q3 7 5 15"/><path d="M24 29l-5 16M24 29l5 16"/><path d="M21 19q9-8 3-17"/><path d="M20 20l-6 8"/><path d="M38 14q-2-8-9-10"/><path d="M31.5 2.5L29 4l2 3"/>'
  };

  var D = {
    fr: {
      resume: "🧘 Voir les étirements",
      titre: "Étirements de micro-pause",
      pastilles: ["⏱ 10 à 15 s chacun", "🌬 En douceur, sans douleur", "➕ Complément, pas solution"],
      note: "Ça aide le confort et la récupération. La vraie solution : corriger la tâche ou le poste.",
      zones: [
        { z: "Cou", e: [["cou-penche", "Penche la tête sur le côté"], ["cou-tourne", "Tourne la tête"], ["cou-menton", "Rentre le menton"]] },
        { z: "Épaules", e: [["epaules-roule", "Roule les épaules vers l'arrière"], ["epaules-croise", "Croise un bras devant toi"], ["epaules-ouvre", "Mains dans le dos, ouvre la poitrine"]] },
        { z: "Poignets", e: [["poignets-tire", "Paume devant, tire les doigts vers toi"], ["poignets-plie", "Plie le poignet vers le bas"], ["poignets-main", "Ouvre grand la main, puis ferme le poing"]] },
        { z: "Dos", e: [["dos-arriere", "Mains aux hanches, penche-toi un peu en arrière"], ["dos-tourne", "Tourne le tronc"], ["dos-cote", "Bras levé, penche-toi sur le côté"]] }
      ]
    },
    en: {
      resume: "🧘 See the stretches",
      titre: "Micro-break stretches",
      pastilles: ["⏱ 10 to 15 s each", "🌬 Gently, no pain", "➕ An extra, not the fix"],
      note: "Helps comfort and recovery. The real fix: change the task or the workstation.",
      zones: [
        { z: "Neck", e: [["cou-penche", "Tilt your head to the side"], ["cou-tourne", "Turn your head"], ["cou-menton", "Tuck your chin in"]] },
        { z: "Shoulders", e: [["epaules-roule", "Roll your shoulders back"], ["epaules-croise", "Pull one arm across your chest"], ["epaules-ouvre", "Hands behind you, open your chest"]] },
        { z: "Wrists", e: [["poignets-tire", "Palm out, pull your fingers back"], ["poignets-plie", "Bend your wrist down"], ["poignets-main", "Spread your fingers, then make a fist"]] },
        { z: "Back", e: [["dos-arriere", "Hands on hips, lean back a little"], ["dos-tourne", "Twist your trunk"], ["dos-cote", "Arm up, lean to the side"]] }
      ]
    }
  };

  /* Mesures du plan qui renvoient à ces étirements (FR et EN) */
  var MESURES = [
    "Pendant tes micro-pauses, fais quelques étirements doux (cou, épaules, poignets, dos).",
    "During your micro-breaks, do a few gentle stretches (neck, shoulders, wrists, back).",
    "Lève-toi, marche et étire-toi régulièrement.",
    "Get up, walk and stretch regularly."
  ];

  function langue(l) { return D[l] ? l : ((document.documentElement.lang || "fr").indexOf("en") === 0 ? "en" : "fr"); }
  function svg(cle, couleur) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="' + (couleur || "currentColor") +
      '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + P[cle] + "</svg>";
  }
  function el(tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; }

  /* Le guide : 3 pastilles, 4 zones de 3 pictogrammes, une ligne de rappel */
  function guide(l) {
    var d = D[langue(l)], box = el("div", "etir");
    var pas = el("ul", "etir-pastilles");
    d.pastilles.forEach(function (t, i) { pas.appendChild(el("li", i === 2 ? "etir-pas etir-cpl" : "etir-pas", t)); });
    box.appendChild(pas);
    var grille = el("div", "etir-zones");
    d.zones.forEach(function (z) {
      var g = el("div", "etir-zone");
      g.appendChild(el("h6", "etir-zone-t", z.z));
      var ul = el("ul", "etir-liste");
      z.e.forEach(function (e) {
        var li = el("li", "etir-item");
        var pic = el("span", "etir-pic"); pic.innerHTML = svg(e[0]);
        li.appendChild(pic); li.appendChild(el("span", "etir-lib", e[1]));
        ul.appendChild(li);
      });
      g.appendChild(ul); grille.appendChild(g);
    });
    box.appendChild(grille);
    box.appendChild(el("p", "etir-note", d.note));
    return box;
  }

  /* Replié par défaut : « Voir les étirements » */
  function bloc(l, classe) {
    var d = D[langue(l)], det = el("details", "etir-details" + (classe ? " " + classe : ""));
    det.appendChild(el("summary", "etir-resume", d.resume));
    det.addEventListener("toggle", function () { if (det.open && !det.querySelector(".etir")) det.appendChild(guide(l)); });
    return det;
  }

  /* Pour le PDF : chaque pictogramme en PNG (dessiné sur l'appareil, hors ligne) */
  var pngs = null;
  function pictosPNG(couleur) {
    if (pngs) return pngs;
    var cles = Object.keys(P), out = {};
    pngs = Promise.all(cles.map(function (k) {
      return new Promise(function (ok) {
        var im = new Image(), t = 144;
        im.onload = function () {
          try {
            var c = document.createElement("canvas"); c.width = c.height = t;
            var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, t, t); x.drawImage(im, 0, 0, t, t);
            out[k] = c.toDataURL("image/png");
          } catch (e) {}
          ok();
        };
        im.onerror = function () { ok(); };
        im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(k, couleur || "#0a0e17").replace('width="48" height="48"', 'width="144" height="144"'));
      });
    })).then(function () { return out; });
    return pngs;
  }

  window.TMS_ETIREMENTS = {
    donnees: function (l) { return D[langue(l)]; },
    estMesure: function (t) { return MESURES.indexOf(t) >= 0; },
    mesure: function (l) { return langue(l) === "en" ? MESURES[1] : MESURES[0]; },
    svg: svg, guide: guide, bloc: bloc, pictosPNG: pictosPNG
  };
})();
