/* Que corriger en premier ? `node tests/priorite.test.mjs`
   L'ordre doit venir du calcul lui-même : chaque élément est remis au repos à la main, puis comparé. */

import test from "node:test";
import assert from "node:assert/strict";
import { carte, conseil, leviers, leviersLevage, raison } from "../js/priorite.js";
import { coter } from "../js/analyse.js";
import { sequenceDemo } from "../js/demo.js";
import { calculerREBA } from "../js/reba.js";
import { calculerRULA } from "../js/rula.js";
import { calculerNIOSH } from "../js/niosh.js";
import { t, choisirLangue, TEXTES } from "../js/textes.js";
import { P } from "../js/angles.js";
import { corps } from "./corps.mjs";
import { photo } from "./photos.mjs";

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

/* La carte « À corriger en premier », telle que l'écran et le rapport la montrent. */
const cotee = (releve, params) => coter([releve], { cote: "auto", lissage: 0, ...params }).images[0];

test("lever du sol genoux pliés : on monte la charge, on ne tend pas les genoux", () => {
  const attendu = {
    fr: [/Monte la charge ou le travail entre les hanches et les épaules/, / : le score passerait de (\d+) à (\d+)\./, /au sol, plier les genoux reste le bon geste\.$/],
    en: [/Raise the load or the work to a height between the hips and the shoulders/, /: the score would go from (\d+) to (\d+)\./, /on the ground, bending the knees is still the right way to lift\.$/]
  };
  for (const l of ["fr", "en"]) {
    choisirLangue(l);
    const [hauteur, effet, sol] = attendu[l];
    for (const methode of ["reba", "rula"]) for (const chargeKg of [0, 8, 12]) {
      const image = cotee(photo("principe2"), { methode, chargeKg }), c = carte(methode, image);
      const cas = `${l}, ${methode}, ${chargeKg} kg : ${JSON.stringify(c)}`;
      const jambes = c.lignes.find(x => x.cle === "jambes");
      /* REBA cote les genoux, le conseil a sa ligne et son effet. RULA ne les cote presque pas : il suit la liste. */
      if (methode === "reba") {
        const [, avant, apres] = jambes.texte.match(effet);
        assert.equal(+avant, image.resultat.score, cas);
        assert.equal(+apres, calculerREBA({ ...image.entrees.reba, jambes: { appuiBilateral: true } }).score, cas);
      }
      const conseille = jambes ? jambes.texte : c.hauteur;
      assert.match(conseille, hauteur, cas);
      assert.match(conseille, sol, cas);
    }
  }
  choisirLangue("fr");
  for (const [cle, textes] of Object.entries(TEXTES))
    for (const texte of textes) assert.doesNotMatch(texte, /genoux (presque )?(droits|tendus)|knees (almost )?straight/i, cle);
});

test("jambes : le conseil suit ce qui est coté, l'appui, les genoux, ou les deux", () => {
  const debout = corps({ tronc: 25 }), plie = corps({ tibia: 25, cuisse: 30, tronc: 25 });
  const dire = (monde, params) => {
    const c = carte("reba", cotee({ t: 0, monde, ecran: monde }, { cote: "D", chargeKg: 12, methode: "reba", ...params }));
    return (c.lignes.find(x => x.cle === "jambes")?.texte ?? "") + c.hauteur;
  };
  assert.match(dire(debout, { jambesManuel: "unilateral" }), / Appui sur les deux pieds, le score passerait de \d+ à \d+\.$/);
  assert.match(dire(plie), /^Genoux pliés de 55°\. Monte la charge/);
  assert.match(dire(debout, { jambesManuel: "accroupi" }), /Monte la charge/);
  assert.equal(dire(debout), "", "debout sur deux pieds, rien à dire des jambes");
  assert.equal(dire(debout, { jambesManuel: "assis" }), "", "assis non plus");
  /* Un pied levé, genou plié : les deux conseils. */
  for (const nom of ["CHEVILLE_G", "TALON_G", "PIED_G", "GENOU_G"]) plie[P[nom]].y -= 0.25;
  assert.match(dire(plie), /Garde les deux pieds au sol\. Monte la charge/);
  /* RULA ne compte le genou qu'à partir de 60° : à 45° sur un pied, seul l'appui est à corriger. */
  const image = { entrees: { reba: { jambes: { appuiBilateral: false, flexionGenou: 45, assis: false } } } };
  assert.match(conseil("rula", "jambes", image, 4, 3), /^Appui sur les deux pieds, /);
  assert.match(conseil("reba", "jambes", image, 4, 3), /^Garde les deux pieds au sol\. Monte la charge/);
});

test("la carte : au plus trois lignes, et rien quand le score est au plus bas", () => {
  const debout = corps(), rien = carte("reba", cotee({ t: 0, monde: debout, ecran: debout }, { methode: "reba", cote: "D" }));
  assert.deepEqual(rien, { lignes: [], hauteur: "", ensemble: false });
  const c = carte("reba", cotee(photo("principe2"), { methode: "reba", chargeKg: 12 }));
  assert.equal(c.lignes.length, 3);
  assert.equal(c.lignes[0].cle, "tronc");
  /* Tout est au pire : aucun élément seul ne suffit. La carte nomme le plus lourd, sans promettre d'effet. */
  const segments = { score: 7, echelle: { min: 1, max: 7 }, dominant: { nom: "jambes" } };
  const pire = { cou: { flexion: 60, torsion: true }, tronc: { flexion: 80, torsion: true, inclinaison: true }, jambes: { appuiEquilibre: false },
                 bras: { flexion: 100, abduction: true }, avantBras: { flexion: 10, horsAxe: true }, poignet: { flexion: 40, deviation: true },
                 pronosupination: { extreme: true }, charge: { chargeKg: 15 }, activite: { repete: true } };
  assert.deepEqual(leviers("rula", pire), []);
  const seul = carte("rula", { resultats: { rula: segments }, jambes: "mesurees",
                               entrees: { rula: pire, reba: { jambes: { appuiBilateral: true, flexionGenou: 100, assis: false } } } });
  assert.equal(seul.ensemble, true);
  assert.equal(seul.lignes[0].texte, "Genoux pliés de 100°. Monte la charge ou le travail entre les hanches et les épaules. Si la charge est au sol, plier les genoux reste le bon geste.");
});
