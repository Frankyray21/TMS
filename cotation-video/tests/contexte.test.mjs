/* Le contexte de la tâche : ce que l'observateur déclare doit compter dans le score.
   `node tests/contexte.test.mjs` */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { coter } from "../js/analyse.js";
import { corps } from "./corps.mjs";

const lire = f => readFileSync(new URL(f, import.meta.url), "utf8");
const image = (posture, params = {}) => {
  const pts = corps(posture);
  return coter([{ t: 0, monde: pts, ecran: pts }], { cote: "D", ...params }).images[0];
};

test("épaule haussée +1 et bras soutenu −1, dans REBA et dans RULA", () => {
  /* REBA (2000) et RULA (1993), ajustements du bras. */
  for (const methode of ["reba", "rula"]) {
    const bras = params => image({ bras: 60 }, params).resultats[methode].segments.bras.cote;
    assert.equal(bras({}), 3, `${methode} : bras levé à 60°`);
    assert.equal(bras({ epauleHaussee: true }), 4, methode);
    assert.equal(bras({ brasSoutenu: true }), 2, methode);
    assert.equal(bras({ epauleHaussee: true, brasSoutenu: true }), 3, methode);
  }
});

test("chaque champ de « Ce que la vidéo ne montre pas » est lu, et recote aussitôt", () => {
  const page = lire("../index.html"), app = lire("../js/app.js");
  const panneau = page.slice(page.indexOf('id="panneauPostural"'), page.indexOf('id="reglagesAnalyse"'));
  const champs = [...panneau.matchAll(/<(?:input|select)[^>]*\bid="(\w+)"/g)].map(m => m[1]);
  assert.ok(champs.length >= 12, `${champs.length} champs trouvés`);
  const lecture = app.slice(app.indexOf("function lireParams()"), app.indexOf("function appliquerParamsAuFormulaire"));
  const recote = app.slice(app.indexOf('for (const id of ["charge"'), app.indexOf("function recoterTout()"));
  for (const id of champs) {
    assert.ok(lecture.includes(`$("#${id}")`), `${id} : lu dans les paramètres`);
    assert.ok(recote.includes(`"${id}"`), `${id} : recote dès qu'il change`);
  }
});
