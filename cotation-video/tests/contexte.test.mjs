/* Le contexte de la tâche : ce que l'observateur déclare doit compter dans le score.
   `node tests/contexte.test.mjs` */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { P } from "../js/angles.js";
import { coter } from "../js/analyse.js";
import { declarationsPosture, declarationsLevage, reglagesAnalyse } from "../js/declare.js";
import { choisirLangue } from "../js/textes.js";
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

const BRAS_D = ["COUDE_D", "POIGNET_D"], BRAS_G = ["COUDE_G", "POIGNET_G"];
const serie = (postures, params) => coter(postures.map((p, t) => ({ t, monde: corps(p), ecran: corps(p) })), { lissage: 0, ...params });

test("côté imposé mais caché : l'image est écartée et comptée, jamais cotée sur un bras inventé", () => {
  const a = serie([{ bras: 60 }, { bras: 60, caches: BRAS_D }, { bras: 60, caches: BRAS_D }], { cote: "D" });
  assert.deepEqual(a.images.map(i => i.fiable), [true, false, false]);
  assert.equal(a.synthese.images, 1);
  assert.equal(a.synthese.ignorees, 2);
  assert.equal(serie([{ caches: BRAS_D }], { cote: "D" }).synthese, null, "aucune image utilisable : aucun score");
  assert.equal(serie([{ caches: BRAS_D }], { cote: "G" }).synthese.images, 1, "le bras gauche, lui, est visible");
});

test("en automatique, le bras visible est retenu, même quand l'autre semble plus levé", () => {
  for (const [caches, attendu] of [[BRAS_D, "G"], [BRAS_G, "D"]]) {
    const im = serie([{ bras: 60, caches }], { cote: "auto" }).images[0];
    assert.equal(im.angles.cote, attendu);
    assert.equal(im.fiable, true);
  }
  /* Deux visibilités voisines, de part et d'autre du seuil : le bras bien vu passe avant le plus levé. */
  const pts = corps({ bras: 20 });
  for (const [nom, visibility] of [["COUDE_G", 0.55], ["COUDE_D", 0.45]]) pts[P[nom]].visibility = visibility;
  const im = coter([{ t: 0, monde: pts, ecran: pts }], { lissage: 0 }).images[0];
  assert.deepEqual([im.angles.cote, im.fiable], ["G", true]);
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

/** Les clés d'un objet renvoyé par une fonction de l'interface, lues dans son code. */
const cles = (nom, fin) => {
  const app = lire("../js/app.js"), corpsFn = app.slice(app.indexOf(`function ${nom}()`), app.indexOf(fin));
  return [...corpsFn.matchAll(/^\s+(\w+): /gm)].map(m => m[1]);
};

test("le rapport reprend tous les renseignements du contexte, en français et en anglais", () => {
  const defaut = { chargeKg: 0, prise: 0, cote: "auto", jambesManuel: "auto", siege: null, precision: "full", echantillonnage: 6, lissage: 3 };
  const saisi = { chargeKg: 12, prise: 2, statique: true, repete: true, instable: true, effortBrusque: true, cote: "D", jambesManuel: "accroupi",
                  siege: true, dosAppuye: true, epauleHaussee: true, brasSoutenu: true, pronosupination: true,
                  precision: "lite", echantillonnage: 10, lissage: 5 };
  const ailleurs = ["methode", "tailleCm"];              // le titre du rapport, et la ligne du levage
  const champs = cles("lireParams", "function appliquerParamsAuFormulaire");
  assert.ok(champs.includes("chargeKg") && champs.includes("brasSoutenu"), "les clés sont bien lues dans le code");
  for (const l of ["fr", "en"]) {
    choisirLangue(l);
    const dire = p => [...declarationsPosture(p), ...reglagesAnalyse(p)].join(" · "), depart = dire(defaut);
    for (const cle of champs.filter(c => !ailleurs.includes(c))) {
      assert.ok(cle in saisi, `${cle} : nouveau renseignement, à ajouter au rapport et ici`);
      assert.notEqual(dire({ ...defaut, [cle]: saisi[cle] }), depart, `${l}, ${cle} : absent du rapport`);
    }
    const levage = { origine: { H: 44, V: 60, A: 10 }, destination: { H: 41, V: 80, A: 25 }, controleDestination: true, poids: 12.5, frequence: 3.5,
                     duree: "longue", prise: "mauvaise", tailleCm: 181 };
    const texte = declarationsLevage(levage).join(" · ");
    for (const v of [44, 60, 10, 41, 80, 25, l === "fr" ? "12,5" : "12.5", l === "fr" ? "3,5" : "3.5", 181]) assert.ok(texte.includes(String(v)), `${l} : ${v}`);
    for (const [cle, autre] of [["controleDestination", false], ["duree", "courte"], ["prise", "bonne"]])
      assert.notEqual(declarationsLevage({ ...levage, [cle]: autre }).join(), declarationsLevage(levage).join(), `${l}, ${cle}`);
    for (const cle of cles("entreesNiosh", "function resultatNiosh")) assert.ok(cle in levage, `${cle} : à ajouter au rapport`);
  }
  choisirLangue("fr");
});
