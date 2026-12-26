/* Position des jambes : accroupi, assis, debout. `node tests/jambes.test.mjs`
   REBA (Hignett & McAtamney, 2000) : genou plié de plus de 60° = +2, sauf assis.
   RULA (McAtamney & Corlett, 1993) : tronc à 1 seulement si la personne est assise ET bien soutenue.
   Une personne accroupie prise pour une personne assise cote trop bas : c'est l'erreur à ne pas refaire. */

import test from "node:test";
import assert from "node:assert/strict";
import { P } from "../js/angles.js";
import { coter } from "../js/analyse.js";
import { corps } from "./corps.mjs";

const CACHEES = { caches: ["GENOU_G", "GENOU_D", "CHEVILLE_G", "CHEVILLE_D"] };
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

test("assis, pieds avancés sur les pédales : le genou peu plié n'en fait pas quelqu'un debout", () => {
  for (const genou of [30, 45, 55, 60]) for (const cuisse of [85, 90, 95]) for (const tronc of [-10, 10, 25]) {
    const posture = { cuisse, tibia: genou - cuisse, tronc }, im = image(posture), cas = JSON.stringify(posture);
    assert.equal(Math.round(im.angles.jambes.flexionGenou), genou, cas);
    assert.equal(im.angles.jambes.hanchesBasses, true, "la question se pose : " + cas);
    assert.deepEqual(jambes(im), [1, 1], cas);
    assert.deepEqual(jambes(image(posture, { siege: true })), [1, 1], cas);
  }
  /* Debout, genoux pliés d'autant : les hanches sont bien plus hautes, la question ne se pose pas. */
  for (const [genou, attendu] of [[30, 1], [45, 2], [55, 2]]) {
    const im = image({ tibia: genou / 2, cuisse: genou / 2 });
    assert.equal(im.angles.jambes.hanchesBasses, false);
    assert.equal(jambes(im)[0], attendu, `debout, genou plié de ${genou}°`);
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
      const im = image({ ...ACCROUPI, ...(jambesVues ? {} : CACHEES) }, { jambesManuel: choix });
      assert.deepEqual(jambes(im), attendu, `${choix}, jambes ${jambesVues ? "vues" : "cachées"}`);
      assert.equal(im.jambes, "declarees");
    }
  }
});

test("jambes mal vues, rien de déclaré : comptées debout, et c'est dit", () => {
  const im = image({ ...ACCROUPI, ...CACHEES });
  assert.deepEqual(jambes(im), [1, 1]);
  assert.equal(im.jambes, "supposees");
  assert.deepEqual(im.avertissements, ["jambes"]);
  assert.deepEqual(jambes(image({ ...ACCROUPI, ...CACHEES }, { siege: false })), [3, 2], "la réponse compte aussi");
});

test("de profil, la jambe qu'on voit suffit : le genou est mesuré, pas supposé droit", () => {
  const derriere = { caches: ["GENOU_G", "CHEVILLE_G"] };
  const im = image({ tibia: 20, cuisse: 50, tronc: 30, ...derriere });
  assert.equal(im.jambes, "mesurees");
  assert.equal(Math.round(im.angles.jambes.flexionGenou), 70);
  assert.deepEqual(jambes(im), [3, 2]);
  /* La jambe cachée est devinée : son genou plié et son pied levé ne comptent pas. */
  const pts = corps(derriere);
  pts[P.GENOU_G].z += 0.4; pts[P.CHEVILLE_G].y -= 0.3;
  const debout = () => coter([{ t: 0, monde: pts, ecran: pts }], { cote: "D", lissage: 0 }).images[0];
  assert.deepEqual(jambes(debout()), [1, 1]);
  pts[P.GENOU_G].visibility = pts[P.CHEVILLE_G].visibility = 0.9;
  assert.deepEqual(jambes(debout()), [4, 2], "bien vue, elle compte : genou plié, un seul pied au sol");
});

test("RULA : le tronc d'une personne assise reste à 1 seulement si le dos est appuyé", () => {
  const tronc = (posture, params) => image(posture, params).resultats.rula.segments.tronc.cote;
  assert.equal(tronc(ASSIS), 2);
  assert.equal(tronc(ASSIS, { dosAppuye: true }), 1);
  assert.equal(tronc({ tronc: 12 }, { dosAppuye: true }), 2, "debout, la case ne change rien");
});
