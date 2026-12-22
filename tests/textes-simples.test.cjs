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
