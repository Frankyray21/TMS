/* Position des jambes : accroupi, assis, debout. `node tests/jambes.test.mjs`
   REBA (Hignett & McAtamney, 2000) : genou plié de plus de 60° = +2, sauf assis.
   RULA (McAtamney & Corlett, 1993) : tronc à 1 seulement si la personne est assise ET bien soutenue.
   Une personne accroupie prise pour une personne assise cote trop bas : c'est l'erreur à ne pas refaire. */

import test from "node:test";
import assert from "node:assert/strict";
import { P } from "../js/angles.js";
import { coter } from "../js/analyse.js";

const rad = d => d * Math.PI / 180;

/** Personne de profil. Tibia vers l'avant, cuisse vers l'arrière, tronc vers l'avant, en degrés de la verticale. */
function corps({ tibia = 0, cuisse = 0, tronc = 0, jambesVues = true } = {}) {
  const pts = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.95 }));
  const poser = (i, x, y, z) => Object.assign(pts[i], { x, y, z });
  const genou = { y: -0.42 * Math.cos(rad(tibia)), z: 0.42 * Math.sin(rad(tibia)) };
  const hanche = { y: genou.y - 0.44 * Math.cos(rad(cuisse)), z: genou.z - 0.44 * Math.sin(rad(cuisse)) };
  const surTronc = (h, avant = 0) => ({ y: hanche.y - h * Math.cos(rad(tronc)) + avant * Math.sin(rad(tronc)),
                                        z: hanche.z + h * Math.sin(rad(tronc)) + avant * Math.cos(rad(tronc)) });
  for (const [c, s] of [["G", 1], ["D", -1]]) {
    poser(P["CHEVILLE_" + c], s * 0.12, 0, 0);
    poser(P["GENOU_" + c], s * 0.12, genou.y, genou.z);
    poser(P["HANCHE_" + c], s * 0.12, hanche.y, hanche.z);
    const epaule = surTronc(0.5), oreille = surTronc(0.7, 0.02), coude = surTronc(0.22), main = surTronc(0.2, 0.25);
    poser(P["EPAULE_" + c], s * 0.18, epaule.y, epaule.z);
    poser(P["OREILLE_" + c], s * 0.08, oreille.y, oreille.z);
    poser(P["COUDE_" + c], s * 0.2, coude.y, coude.z);
    poser(P["POIGNET_" + c], s * 0.2, main.y, main.z);
    const bout = surTronc(0.2, 0.33);
    poser(P["INDEX_" + c], s * 0.18, bout.y, bout.z);
    poser(P["AURICULAIRE_" + c], s * 0.22, bout.y, bout.z);
    if (!jambesVues) for (const r of ["GENOU_", "CHEVILLE_"]) pts[P[r + c]].visibility = 0.1;
  }
  const nez = surTronc(0.7, 0.13);
  poser(P.NEZ, 0, nez.y, nez.z);
  return pts;
}
const ACCROUPI = { tibia: 25, cuisse: 90, tronc: 35 }, ASSIS = { cuisse: 90, tronc: 12 };
const image = (posture, params = {}) => {
  const pts = corps(posture);
  return coter([{ t: 0, monde: pts, ecran: pts }], { cote: "D", lissage: 0, jambesManuel: "auto", ...params }).images[0];
};
const jambes = im => [im.resultats.reba.segments.jambes.cote, im.resultats.rula.segments.jambes.cote];

test("accroupi, cuisses à l'horizontale : les jambes forcent, elles ne sont pas assises", () => {
  for (const posture of [ACCROUPI, { ...ACCROUPI, cuisse: 75, tibia: 22 }, { tibia: 30, cuisse: 95, tronc: 20 }]) {
    const im = image(posture);
    assert.equal(im.angles.jambes.hanchesBasses, true);
    assert.deepEqual(jambes(im), [3, 2], JSON.stringify(posture));
  }
});

test("assis sur un siège : le genou plié n'ajoute rien, pieds avancés ou dos penché", () => {
  for (const posture of [ASSIS, { cuisse: 90, tronc: 35 }, { tibia: -20, cuisse: 90 }, { tibia: 15, cuisse: 90 }]) {
    assert.deepEqual(jambes(image(posture)), [1, 1], JSON.stringify(posture));
  }
});

test("la réponse à « assis ou accroupi ? » l'emporte sur la lecture de l'image", () => {
  assert.deepEqual(jambes(image(ACCROUPI, { siege: true })), [1, 1]);
  assert.deepEqual(jambes(image(ASSIS, { siege: false })), [3, 2]);
  assert.deepEqual(jambes(image({}, { siege: false })), [1, 1], "une image debout garde sa mesure");
});

test("la position choisie l'emporte, jambes visibles ou non", () => {
  for (const jambesVues of [true, false]) {
    for (const [choix, attendu] of [["accroupi", [3, 2]], ["assis", [1, 1]], ["debout", [1, 1]], ["unilateral", [2, 2]], ["flechi", [2, 1]]]) {
      const im = image({ ...ACCROUPI, jambesVues }, { jambesManuel: choix });
      assert.deepEqual(jambes(im), attendu, `${choix}, jambes ${jambesVues ? "vues" : "cachées"}`);
      assert.equal(im.jambes, "declarees");
    }
  }
});

test("jambes mal vues, rien de déclaré : comptées debout, et c'est dit", () => {
  const im = image({ ...ACCROUPI, jambesVues: false });
  assert.deepEqual(jambes(im), [1, 1]);
  assert.equal(im.jambes, "supposees");
  assert.deepEqual(im.avertissements, ["jambes"]);
  assert.deepEqual(jambes(image({ ...ACCROUPI, jambesVues: false }, { siege: false })), [3, 2], "la réponse compte aussi");
});

test("RULA : le tronc d'une personne assise reste à 1 seulement si le dos est appuyé", () => {
  const tronc = (posture, params) => image(posture, params).resultats.rula.segments.tronc.cote;
  assert.equal(tronc(ASSIS), 2);
  assert.equal(tronc(ASSIS, { dosAppuye: true }), 1);
  assert.equal(tronc({ tronc: 12 }, { dosAppuye: true }), 2, "debout, la case ne change rien");
});
