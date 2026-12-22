/* Textes que lit une personne peu à l'aise en lecture : exacts d'abord, puis courts et en mots courants. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const lire = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

/* Inconfort, douleur, lésion : les signes disent où on en est. Une durée (« 0 à 6 semaines ») faisait croire
   à une personne qui a mal au repos depuis deux semaines qu'elle en était au premier stade. */
for (const f of ["index.html", "index.en.html", "formation.html", "formation.en.html", "formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : les trois étapes montrent un signe, jamais une durée", () => {
    const etapes = [...lire(f).matchAll(/class="eb-phase">([^<]+)</g)].map(m => m[1]);
    assert.equal(etapes.length, 3);
    for (const e of etapes) assert.doesNotMatch(e, /\d|semaine|week|phase/i, e);
  });
}

/* Le quiz de la formation guidée est lu dans son vrai code. */
function quiz(fichier) {
  const s = lire(fichier), i = s.indexOf("var MODULES = ["), j = s.indexOf("\n  ];", i);
  return new Function("return " + s.slice(i + 14, j + 4))().flatMap(m => m.quiz.map((q, n) => ({ ou: m.id + " " + (n + 1), ...q })));
}
const mots = t => t.split(/\s+/).filter(x => /[\p{L}\d]/u.test(x)).length;

for (const f of ["formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : aucune phrase d'explication du quiz ne dépasse 20 mots", () => {
    for (const q of quiz(f)) for (const phrase of q.explain.split(/(?<=[.!?…])\s+/)) {
      assert.ok(mots(phrase) <= 20, `${q.ou} : ${mots(phrase)} mots : ${phrase}`);
    }
  });
}

test("titres du bilan, familles de contraintes et leçons : des mots courants", () => {
  const savants = /chronicisation|chronicité|chronicity|biomécanique des mouvements|movement biomechanics|biomechanics of your movements|\((?:biomécanique|individuel|environnement|biomechanical|individual|environmental)\)/i;
  for (const f of ["evaluation/bilan.js", "index.html", "index.en.html", "partie-2.html", "partie-2.en.html", "formation.html", "formation.en.html",
    "formation-2.html", "formation-2.en.html", "formation-guidee.js", "formation-guidee.en.js", "app.js", "app.en.js"]) {
    assert.doesNotMatch(lire(f), savants, f);
  }
});
