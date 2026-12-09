/* ================================================================
   Routine d'échauffement (app « Autoévaluation TMS »)
   Tirée du document de François « Routine d'échauffement – forage
   souterrain » : ses images telles quelles (images/echauffement/),
   textes raccourcis pour l'app. Moins de 5 minutes, au meeting du matin.
   Utilisée par le plan d'action (evaluation/plan.js : sous la mesure
   d'échauffement et dans le PDF) et par les fiches (app.js / app.en.js).
   ================================================================ */
(function () {
  "use strict";
  var IMG = "images/echauffement/";
  var D = {
    fr: {
      resume: "🤸 Voir la routine (7 exercices)",
      titre: "Routine d'échauffement",
      pastilles: ["⏱ Moins de 5 min", "☀ Au meeting du matin", "🌬 En douceur, sans douleur"],
      note: "Un complément : corriger la tâche et le poste reste la priorité.",
      ex: [
        ["epaules-rotation", "Rotation des épaules", "2 × 15 s", "Roule lentement les épaules vers l'avant, puis vers l'arrière."],
        ["dos-lateral", "Étirement latéral du dos", "20 s par côté", "Bras levé, penche-toi doucement sur le côté."],
        ["deltoide-posterieur", "Arrière de l'épaule", "20 à 30 s par bras", "Ramène le bras devant toi avec l'autre main, au-dessus du coude."],
        ["deltoide-anterieur", "Avant de l'épaule", "20 s", "Mains sur un cadre, avance le buste sans cambrer le bas du dos."],
        ["poignets", "Poignets", "20 s par main", "Bras tendu, tire doucement les doigts, paume vers le haut puis vers le bas."],
        ["cou", "Cou", "30 à 40 s", "Mains derrière la tête, approche doucement le menton de la poitrine."],
        ["elevateur-omoplate", "Côté du cou", "20 à 30 s par côté", "Tiens le siège derrière toi, menton vers la poitrine, oreille vers l'autre épaule."]
      ]
    },
    en: {
      resume: "🤸 See the routine (7 exercises)",
      titre: "Warm-up routine",
      pastilles: ["⏱ Under 5 min", "☀ At the morning meeting", "🌬 Gently, no pain"],
      note: "An extra: fixing the task and the workstation comes first.",
      ex: [
        ["epaules-rotation", "Shoulder rolls", "2 × 15 s", "Slowly roll your shoulders forward, then back."],
        ["dos-lateral", "Side stretch", "20 s each side", "Arm up, gently lean to the side."],
        ["deltoide-posterieur", "Back of the shoulder", "20 to 30 s each arm", "Pull your arm across your chest with the other hand, above the elbow."],
        ["deltoide-anterieur", "Front of the shoulder", "20 s", "Hands on a frame, lean your chest forward without arching your lower back."],
        ["poignets", "Wrists", "20 s each hand", "Arm straight, gently pull your fingers back, palm up then palm down."],
        ["cou", "Neck", "30 to 40 s", "Hands behind your head, gently bring your chin toward your chest."],
        ["elevateur-omoplate", "Side of the neck", "20 to 30 s each side", "Hold the seat behind you, chin down, ear toward the other shoulder."]
      ]
    }
  };

  /* Mesures du plan qui renvoient à la routine (FR et EN) */
  var MESURES = [
    "Fais la routine d'échauffement de moins de 5 minutes avant ton quart (au meeting du matin).",
    "Do the under-5-minute warm-up routine before your shift (at the morning meeting).",
    "Échauffe-toi avant l'effort.",
    "Warm up before effort."
  ];

  function langue(l) { return D[l] ? l : ((document.documentElement.lang || "fr").indexOf("en") === 0 ? "en" : "fr"); }
  function el(tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; }

  function routine(l) {
    var d = D[langue(l)], box = el("div", "ech");
    var pas = el("ul", "ech-pastilles");
    d.pastilles.forEach(function (t) { pas.appendChild(el("li", "ech-pas", t)); });
    box.appendChild(pas);
    var ol = el("ol", "ech-liste");
    d.ex.forEach(function (e, i) {
      var li = el("li", "ech-item");
      /* toucher l'image = l'agrandir (et la réduire) */
      var fig = el("button", "ech-img"); fig.type = "button"; fig.setAttribute("aria-expanded", "false");
      fig.setAttribute("aria-label", (langue(l) === "en" ? "Enlarge the image: " : "Agrandir l'image : ") + e[1]);
      var im = document.createElement("img");
      im.src = IMG + e[0] + ".webp"; im.alt = ""; im.loading = "lazy"; im.decoding = "async";
      fig.appendChild(im); li.appendChild(fig);
      fig.addEventListener("click", function () { var g = li.classList.toggle("grand"); fig.setAttribute("aria-expanded", g ? "true" : "false"); });
      var tx = el("div", "ech-tx");
      var t = el("p", "ech-t"); t.appendChild(el("span", "ech-n", String(i + 1))); t.appendChild(document.createTextNode(e[1]));
      tx.appendChild(t);
      tx.appendChild(el("span", "ech-duree", "⏱ " + e[2]));
      tx.appendChild(el("p", "ech-d", e[3]));
      li.appendChild(tx); ol.appendChild(li);
    });
    box.appendChild(ol);
    box.appendChild(el("p", "ech-note", d.note));
    return box;
  }

  /* Repliée par défaut */
  function bloc(l, classe) {
    var d = D[langue(l)], det = el("details", "ech-details" + (classe ? " " + classe : ""));
    det.appendChild(el("summary", "ech-resume", d.resume));
    det.addEventListener("toggle", function () { if (det.open && !det.querySelector(".ech")) det.appendChild(routine(l)); });
    return det;
  }

  /* Pour le PDF : chaque image en JPEG (fond blanc), lue depuis le cache hors ligne */
  var jpegs = null;
  function imagesPDF() {
    if (jpegs) return jpegs;
    var out = {};
    jpegs = Promise.all(D.fr.ex.map(function (e) {
      return new Promise(function (ok) {
        var im = new Image();
        im.onload = function () {
          try {
            var c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
            var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
            out[e[0]] = { src: c.toDataURL("image/jpeg", 0.9), w: c.width, h: c.height };
          } catch (er) {}
          ok();
        };
        im.onerror = function () { ok(); };
        im.src = IMG + e[0] + ".webp";
      });
    })).then(function () { return out; });
    return jpegs;
  }

  window.TMS_ECHAUFFEMENT = {
    donnees: function (l) { return D[langue(l)]; },
    estMesure: function (t) { return MESURES.indexOf(t) >= 0; },
    routine: routine, bloc: bloc, imagesPDF: imagesPDF
  };
})();
