/* Les tables de l'outil, comparées case par case aux tables publiées, plus des cas suivis à la main.
   `node tests/tables-publiees.test.mjs`

   Les tables ci-dessous ont été recopiées à part, depuis les feuilles, et non depuis le code :
   - REBA : Hignett et McAtamney, « Rapid Entire Body Assessment », Applied Ergonomics 31 (2000), 201-205.
     Feuille de l'Université South Florida (T. Bernard) :
     https://health.usf.edu/-/media/v3/usf-health/COPH/Thomas-Bernard/Ergonomics/REBA.ashx
   - RULA : McAtamney et Corlett, Applied Ergonomics 24 (1993), 91-99. Même source :
     https://health.usf.edu/-/media/v3/usf-health/COPH/Thomas-Bernard/Ergonomics/RULA_r1.ashx
   - NIOSH : Waters, Putz-Anderson et Garg, Applications Manual for the Revised NIOSH Lifting Equation,
     DHHS (NIOSH) 94-110, tableaux 5 et 7, exemples 1 et 2 : https://stacks.cdc.gov/view/cdc/5434 */

import test from "node:test";
import assert from "node:assert/strict";
import { calculerREBA, TABLES as REBA } from "../js/reba.js";
import { calculerRULA, TABLES as RULA } from "../js/rula.js";
import { calculerNIOSH, multiplicateurF, multiplicateurC } from "../js/niosh.js";

const lignes = texte => texte.trim().split("\n").map(l => l.trim().split(/\s+/).map(Number));

/* ---------- REBA ---------- */
/* Table A : une ligne par tronc (1 à 5) ; colonnes : cou 1 (jambes 1 à 4), cou 2, cou 3. */
const REBA_A = lignes(`
  1 2 3 4   1 2 3 4   3 3 5 6
  2 3 4 5   3 4 5 6   4 5 6 7
  2 4 5 6   4 5 6 7   5 6 7 8
  3 5 6 7   5 6 7 8   6 7 8 9
  4 6 7 8   6 7 8 9   7 8 9 9`);
/* Table B : une ligne par bras (1 à 6) ; colonnes : avant-bras 1 (poignet 1 à 3), avant-bras 2. */
const REBA_B = lignes(`
  1 2 2   1 2 3
  1 2 3   2 3 4
  3 4 5   4 5 5
  4 5 5   5 6 7
  6 7 8   7 8 8
  7 8 8   8 9 9`);
/* Table C : une ligne par score A (1 à 12), une colonne par score B (1 à 12). */
const REBA_C = lignes(`
   1  1  1  2  3  3  4  5  6  7  7  7
   1  2  2  3  4  4  5  6  6  7  7  8
   2  3  3  3  4  5  6  7  7  8  8  8
   3  4  4  4  5  6  7  8  8  9  9  9
   4  4  4  5  6  7  8  8  9  9  9  9
   6  6  6  7  8  8  9  9 10 10 10 10
   7  7  7  8  9  9  9 10 10 11 11 11
   8  8  8  9 10 10 10 10 10 11 11 11
   9  9  9 10 10 10 11 11 11 12 12 12
  10 10 10 11 11 11 11 12 12 12 12 12
  11 11 11 11 12 12 12 12 12 12 12 12
  12 12 12 12 12 12 12 12 12 12 12 12`);

test("REBA : les tables A, B et C sont celles de la feuille publiée", () => {
  for (let cou = 1; cou <= 3; cou++) for (let tronc = 1; tronc <= 5; tronc++) for (let jambes = 1; jambes <= 4; jambes++)
    assert.equal(REBA.TABLE_A[cou][tronc][jambes], REBA_A[tronc - 1][(cou - 1) * 4 + jambes - 1], `A : cou ${cou}, tronc ${tronc}, jambes ${jambes}`);
  for (let av = 1; av <= 2; av++) for (let bras = 1; bras <= 6; bras++) for (let poignet = 1; poignet <= 3; poignet++)
    assert.equal(REBA.TABLE_B[av][bras][poignet], REBA_B[bras - 1][(av - 1) * 3 + poignet - 1], `B : avant-bras ${av}, bras ${bras}, poignet ${poignet}`);
  for (let a = 1; a <= 12; a++) for (let b = 1; b <= 12; b++)
    assert.equal(REBA.TABLE_C[a][b], REBA_C[a - 1][b - 1], `C : A ${a}, B ${b}`);
});

/* ---------- RULA ---------- */
/* Table A : bras 1 à 6, avant-bras 1 à 3 ; colonnes : poignet 1 (torsion 1, 2), poignet 2, 3, 4. */
const RULA_A = lignes(`
  1 2 2 2 2 3 3 3
  2 2 2 2 3 3 3 3
  2 3 3 3 3 3 4 4
  2 3 3 3 3 4 4 4
  3 3 3 3 3 4 4 4
  3 4 4 4 4 4 5 5
  3 3 4 4 4 4 5 5
  3 4 4 4 4 4 5 5
  4 4 4 4 4 5 5 5
  4 4 4 4 4 5 5 5
  4 4 4 4 4 5 5 5
  4 4 4 5 5 5 6 6
  5 5 5 5 5 6 6 7
  5 6 6 6 6 7 7 7
  6 6 6 7 7 7 7 8
  7 7 7 7 7 8 8 9
  8 8 8 8 8 9 9 9
  9 9 9 9 9 9 9 9`);
/* Table B : cou 1 à 6 ; colonnes : tronc 1 (jambes 1, 2), tronc 2, … tronc 6. */
const RULA_B = lignes(`
  1 3 2 3 3 4 5 5 6 6 7 7
  2 3 2 3 4 5 5 5 6 7 7 7
  3 3 3 4 4 5 5 6 6 7 7 7
  5 5 5 6 6 7 7 7 7 7 8 8
  7 7 7 7 7 8 8 8 8 8 8 8
  8 8 8 8 8 8 8 9 9 9 9 9`);
/* Table C : score C 1 à 8 et plus, score D 1 à 7 et plus. */
const RULA_C = lignes(`
  1 2 3 3 4 5 5
  2 2 3 4 4 5 5
  3 3 3 4 4 5 6
  3 3 3 4 5 6 6
  4 4 4 5 6 7 7
  4 4 5 6 6 7 7
  5 5 6 6 7 7 7
  5 5 6 7 7 7 7`);

test("RULA : les tables A, B et C sont celles de la feuille publiée", () => {
  for (let bras = 1; bras <= 6; bras++) for (let av = 1; av <= 3; av++) for (let poignet = 1; poignet <= 4; poignet++) for (let torsion = 1; torsion <= 2; torsion++)
    assert.equal(RULA.TABLE_A[bras][av][poignet][torsion], RULA_A[(bras - 1) * 3 + av - 1][(poignet - 1) * 2 + torsion - 1], `A : bras ${bras}, avant-bras ${av}, poignet ${poignet}, torsion ${torsion}`);
  for (let cou = 1; cou <= 6; cou++) for (let tronc = 1; tronc <= 6; tronc++) for (let jambes = 1; jambes <= 2; jambes++)
    assert.equal(RULA.TABLE_B[cou][tronc][jambes], RULA_B[cou - 1][(tronc - 1) * 2 + jambes - 1], `B : cou ${cou}, tronc ${tronc}, jambes ${jambes}`);
  for (let c = 1; c <= 8; c++) for (let d = 1; d <= 7; d++)
    assert.equal(RULA.TABLE_C[c][d], RULA_C[c - 1][d - 1], `C : C ${c}, D ${d}`);
});

/* ---------- NIOSH ---------- */
/* Tableau 5 : levages par minute, puis ≤ 1 h (V < 75, V ≥ 75), ≤ 2 h, ≤ 8 h. */
const NIOSH_5 = lignes(`
  0.2 1.00 1.00  .95  .95  .85  .85
  0.5  .97  .97  .92  .92  .81  .81
  1    .94  .94  .88  .88  .75  .75
  2    .91  .91  .84  .84  .65  .65
  3    .88  .88  .79  .79  .55  .55
  4    .84  .84  .72  .72  .45  .45
  5    .80  .80  .60  .60  .35  .35
  6    .75  .75  .50  .50  .27  .27
  7    .70  .70  .42  .42  .22  .22
  8    .60  .60  .35  .35  .18  .18
  9    .52  .52  .30  .30  .00  .15
  10   .45  .45  .26  .26  .00  .13
  11   .41  .41  .00  .23  .00  .00
  12   .37  .37  .00  .21  .00  .00
  13   .00  .34  .00  .00  .00  .00
  14   .00  .31  .00  .00  .00  .00
  15   .00  .28  .00  .00  .00  .00`);

test("NIOSH : la fréquence (tableau 5) et la prise (tableau 7) sont celles du guide", () => {
  for (const [f, ...cases] of NIOSH_5) ["courte", "moyenne", "longue"].forEach((duree, i) => {
    assert.equal(multiplicateurF(f, duree, 74).valeur, cases[i * 2], `${f}/min, ${duree}, mains sous 75 cm`);
    assert.equal(multiplicateurF(f, duree, 75).valeur, cases[i * 2 + 1], `${f}/min, ${duree}, mains à 75 cm ou plus`);
  });
  for (const [prise, bas, haut] of [["bonne", 1, 1], ["correcte", .95, 1], ["mauvaise", .9, .9]]) {
    assert.equal(multiplicateurC(prise, 74).valeur, bas); assert.equal(multiplicateurC(prise, 75).valeur, haut);
  }
});

/* ---------- Cas suivis à la main ---------- */
test("REBA à la main : caisse de 12 kg prise dos plié et tordu, geste répété", () => {
  const r = calculerREBA({
    tronc: { flexion: 30, torsion: true },               // 20 à 60° : 3, torsion +1 → 4
    cou: { flexion: 25 },                                // plus de 20° : 2
    jambes: { appuiBilateral: true, flexionGenou: 40 },  // deux pieds : 1, genou 30 à 60° +1 → 2
    charge: { chargeKg: 12 },                            // plus de 10 kg : 2
    bras: { flexion: 60, abduction: true },              // 45 à 90° : 3, écarté +1 → 4
    avantBras: { flexion: 40 },                          // hors de 60 à 100° : 2
    poignet: { flexion: 20 },                            // plus de 15° : 2
    prise: { prise: 1 },                                 // acceptable : 1
    activite: { repete: true }                           // +1
  });
  assert.equal(r.tableA, 6);   // cou 2, tronc 4, jambes 2
  assert.equal(r.scoreA, 8);   // + charge 2
  assert.equal(r.tableB, 6);   // avant-bras 2, bras 4, poignet 2
  assert.equal(r.scoreB, 7);   // + prise 1
  assert.equal(r.scoreC, 10);  // A 8, B 7
  assert.equal(r.reba, 11);    // + activité 1
});

test("RULA à la main : poste d'assemblage, pièce de 5 kg, geste répété", () => {
  const poste = {
    bras: { flexion: 30 },         // 20 à 45° : 2
    avantBras: { flexion: 80 },    // 60 à 100° : 1
    poignet: { flexion: 10 },      // jusqu'à 15° : 2
    cou: { flexion: 15 },          // 10 à 20° : 2
    tronc: { flexion: 10 },        // jusqu'à 20° : 2
    jambes: { appuiEquilibre: true }
  };
  const vide = calculerRULA(poste);
  assert.deepEqual([vide.postureA, vide.postureB, vide.rula], [3, 2, 3]);
  const charge = calculerRULA({ ...poste, charge: { chargeKg: 5 }, activite: { repete: true } });
  assert.deepEqual([charge.scoreC, charge.scoreD, charge.rula], [6, 5, 6]);   // + muscle 1, + force 2
});

/* Les exemples 1 et 2 du guide sont en pouces et en livres. L'équation métrique est la même avec un
   pouce arrondi à 2,5 cm (25 cm pour 10 po, 75 cm pour 30 po). Le guide arrondit chaque
   multiplicateur à deux décimales : on accepte donc 2 % sur le poids limite et 0,1 sur l'indice. */
test("NIOSH : les exemples 1 et 2 du guide redonnent les indices publiés", () => {
  const po = n => n * 2.5, lb = 23 / 51;
  const exemples = [
    { nom: "presse, exemple 1", poids: 44, prise: "correcte", origine: [23, 15], depose: [23, 63], plr: [16.3, 14.5], il: [2.7, 3.0] },
    { nom: "rouleaux, exemple 2", poids: 35, prise: "mauvaise", origine: [15, 27], depose: [20, 10], plr: [28.0, 18.1], il: [1.3, 1.9] }
  ];
  for (const x of exemples) {
    const point = ([H, V]) => ({ H: po(H), V: po(V), A: 0 });
    const r = calculerNIOSH({ origine: point(x.origine), destination: point(x.depose), controleDestination: true,
                              poids: x.poids * lb, frequence: 0.2, duree: "courte", prise: x.prise });
    [r.origine, r.destination].forEach((p, i) => {
      const ou = `${x.nom}, ${i ? "dépose" : "saisie"}`;
      assert.ok(Math.abs(p.plr / lb / x.plr[i] - 1) < 0.02, `${ou} : poids limite ${(p.plr / lb).toFixed(1)} lb, publié ${x.plr[i]} lb`);
      assert.ok(Math.abs(p.il - x.il[i]) < 0.1, `${ou} : indice ${p.il.toFixed(2)}, publié ${x.il[i]}`);
    });
    assert.equal(r.gouverne, "destination", x.nom);
  }
});
