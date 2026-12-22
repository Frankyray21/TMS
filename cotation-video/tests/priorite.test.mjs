/* Que corriger en premier ? `node tests/priorite.test.mjs`
   L'ordre doit venir du calcul lui-même : chaque élément est remis au repos à la main, puis comparé. */

import test from "node:test";
import assert from "node:assert/strict";
import { leviers, leviersLevage, raison } from "../js/priorite.js";
import { coter } from "../js/analyse.js";
import { sequenceDemo } from "../js/demo.js";
import { calculerREBA } from "../js/reba.js";
import { calculerRULA } from "../js/rula.js";
import { calculerNIOSH } from "../js/niosh.js";
import { t, choisirLangue } from "../js/textes.js";
import { corps } from "./corps.mjs";

const neutre = { tronc: { flexion: 0 }, cou: { flexion: 0 }, jambes: { appuiBilateral: true }, bras: { flexion: 0 },
                 avantBras: { flexion: 80 }, poignet: { flexion: 0 }, charge: {}, prise: {}, activite: {} };

test("REBA : dos plié et tordu avec 12 kg, le dos passe en premier", () => {
  /* A : tronc 4, cou 1, jambes 1 → 3, charge +2 → 5 ; B : bras 2, avant-bras 1, poignet 1 → 1. C(5, 1) = 4.
     Dos droit : A = 1 + 2 = 3, C(3, 1) = 2. Sans la charge : A = 3, C(3, 1) = 2. */
  const e = { ...neutre, tronc: { flexion: 30, torsion: true }, charge: { chargeKg: 12 }, bras: { flexion: 30 } };
  assert.equal(calculerREBA(e).score, 4);
  assert.deepEqual(leviers("reba", e), [{ cle: "tronc", score: 2 }, { cle: "charge", score: 2 }]);
});

test("chaque score annoncé est celui que la méthode donne vraiment", () => {
  const e = { tronc: { flexion: 65, torsion: true }, cou: { flexion: 30 }, jambes: { appuiBilateral: false, flexionGenou: 70 },
              bras: { flexion: 95, abduction: true }, avantBras: { flexion: 20 }, poignet: { flexion: 30, deviation: true },
              charge: { chargeKg: 15 }, prise: { prise: 2 }, activite: { repete: true } };
  const l = leviers("reba", e), depart = calculerREBA(e).score;
  assert.ok(l.length);
  for (const { cle, score } of l) {
    assert.equal(score, calculerREBA({ ...e, [cle]: neutre[cle] }).score, cle);
    assert.ok(score < depart, `${cle} : un élément sans effet n'est pas proposé`);
  }
  assert.deepEqual(l.map(x => x.score), l.map(x => x.score).sort((a, b) => a - b), "du plus utile au moins utile");
});

test("posture neutre : rien à corriger, dans les deux méthodes", () => {
  assert.deepEqual(leviers("reba", neutre), []);
  assert.deepEqual(leviers("rula", { ...neutre, jambes: { appuiEquilibre: true } }), []);
});

test("RULA : poste de précision, le geste répété compte dans le muscle et dans la force", () => {
  const e = { ...neutre, jambes: { appuiEquilibre: true }, cou: { flexion: 25 }, charge: { chargeKg: 3 }, activite: { repete: true } };
  const l = leviers("rula", e);
  assert.ok(l.some(x => x.cle === "activite"));
  for (const { cle, score } of l) assert.ok(score < calculerRULA(e).score, cle);
});

test("NIOSH : le facteur qui retire le plus de poids permis passe en premier", () => {
  /* Saisie : HM = 25/50 = 0,50 ; VM = 0,835 ; DM = 0,902 ; AM = 0,856 ; FM = 0,55 ; CM = 0,90. */
  const r = calculerNIOSH({ origine: { H: 50, V: 20, A: 45 }, destination: { H: 40, V: 75, A: 45 },
                            poids: 15, frequence: 3, duree: "longue", prise: "mauvaise" });
  const l = leviersLevage(r);
  assert.deepEqual(l.map(x => x.cle), ["HM", "FM", "VM", "AM", "CM", "DM"]);
  /* Charge collée au corps : le poids limite double, de 3,7 à 7,3 kg. */
  assert.ok(Math.abs(l[0].plr - 2 * r.plr) < 1e-9);
  const proche = calculerNIOSH({ origine: { H: 25, V: 20, A: 45 }, destination: { H: 40, V: 75, A: 45 },
                                 poids: 15, frequence: 3, duree: "longue", prise: "mauvaise" });
  assert.ok(Math.abs(l[0].plr - proche.plr) < 1e-9, "même résultat que le calcul refait à H = 25 cm");
});

test("NIOSH : hors du domaine, la raison est donnée, pas un poids inventé", () => {
  const l = leviersLevage(calculerNIOSH({ origine: { H: 70, V: 75, A: 0 }, destination: { V: 75 }, poids: 5, frequence: 1, duree: "courte" }));
  assert.equal(l[0].cle, "HM");
  assert.equal(l[0].plr, null);
  assert.match(l[0].motif, /63 cm/);
});

test("chaque élément a son nom et son conseil", () => {
  for (const cle of ["tronc", "cou", "jambes", "bras", "avantBras", "poignet", "pronosupination", "charge", "prise", "activite",
                     "HM", "VM", "DM", "AM", "FM", "CM"])
    for (const partie of ["nom", "si"]) assert.notEqual(t(`prio.${partie}.${cle}`), `prio.${partie}.${cle}`);
});

test("chaque élément à corriger dit pourquoi, avec la valeur que la méthode a reçue", () => {
  const cas = [corps({ tronc: 45, bras: 70 }), corps({ tibia: 25, cuisse: 90, tronc: 35, bras: 30 }), corps({ tronc: 70, bras: 95 }), corps({ tronc: -15 })]
    .map((monde, t) => ({ t, monde, ecran: monde }));
  const contextes = [{}, { chargeKg: 12, effortBrusque: true, prise: 2, repete: true, statique: true, epauleHaussee: true, pronosupination: true },
                     { jambesManuel: "unilateral", cote: "G" }];
  for (const l of ["fr", "en"]) {
    choisirLangue(l);
    for (const contexte of contextes) for (const methode of ["reba", "rula"]) {
      const releves = [...sequenceDemo(), ...cas.map(c => ({ ...c, t: c.t + 100 }))];
      for (const image of coter(releves, { ...contexte, methode, lissage: 0 }).images) {
        for (const { cle } of leviers(methode, image.entrees[methode])) {
          const phrase = raison(methode, cle, image);
          assert.match(phrase, /^[A-ZÉÀ0-9].*\.$/, `${l}, ${methode}, ${cle} à ${image.t} s : « ${phrase} »`);
          assert.doesNotMatch(phrase, /raison\.|undefined|NaN/, phrase);
        }
      }
    }
  }
  choisirLangue("fr");
  const [dos, accroupi] = coter(cas, { cote: "D", lissage: 0, chargeKg: 12 }).images;
  assert.equal(raison("reba", "tronc", dos), "Penché de 45°.");
  assert.equal(raison("reba", "bras", dos), "Levé à 70°.");
  assert.equal(raison("reba", "charge", dos), "Elle pèse 12 kg.");
  assert.equal(raison("rula", "jambes", accroupi), "Genoux pliés de 115°.");
});
