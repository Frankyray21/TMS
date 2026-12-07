/* Lecture « manutention » : seuils, feux et bilan. `node --test tests/manutention.test.mjs`
   Les images sont fabriquées à la main (angles connus) : on vérifie que chaque
   point passe au bon feu de part et d'autre de son seuil publié. */

import test from "node:test";
import assert from "node:assert/strict";
import { lireManutention, bilanManutention, resumeInstant, SEUILS } from "../js/manutention.js";
import { coter } from "../js/analyse.js";
import { sequenceDemo, PARAMS_DEMO } from "../js/demo.js";

/** Une image minimale : angles du tronc, des jambes et des bras, distance H. */
function image({ t = 0, dos = 0, torsion = 0, brasG = 0, brasD = 0, genou = 0, H = 15,
                 jambesVues = true, mainsVues = true } = {}) {
  return {
    t, fiable: true,
    angles: {
      tronc: { flexion: dos, torsionDeg: torsion, inclinaisonDeg: 0 },
      jambes: { flexionGenou: genou, flexionGenouG: genou, flexionGenouD: genou },
      brasG: { flexionBras: brasG, abductionDeg: 0 },
      brasD: { flexionBras: brasD, abductionDeg: 0 },
      jambesObservables: jambesVues
    },
    mesures: { H, fiable: mainsVues }
  };
}
const feu = (img, cle) => lireManutention(img).find(p => p.cle === cle).feu;

test("dos : vert jusqu'à 20°, jaune jusqu'à 60°, rouge au-delà (bandes REBA du tronc)", () => {
  assert.equal(feu(image({ dos: 15 }), "dos"), 0);
  assert.equal(feu(image({ dos: 20 }), "dos"), 0);
  assert.equal(feu(image({ dos: 21 }), "dos"), 1);
  assert.equal(feu(image({ dos: 60 }), "dos"), 1);
  assert.equal(feu(image({ dos: 61 }), "dos"), 2);
  assert.equal(feu(image({ dos: -30 }), "dos"), 1, "l'extension compte aussi");
});

test("torsion : rouge à partir du seuil REBA de l'outil (20°)", () => {
  assert.equal(feu(image({ torsion: 5 }), "torsion"), 0);
  assert.equal(feu(image({ torsion: 15 }), "torsion"), 1);
  assert.equal(feu(image({ torsion: 25 }), "torsion"), 2);
});

test("bras : on retient le plus levé des deux ; rouge au-delà de 90°", () => {
  assert.equal(feu(image({ brasG: 10, brasD: 30 }), "bras"), 0);
  assert.equal(feu(image({ brasG: 70, brasD: 10 }), "bras"), 1);
  assert.equal(feu(image({ brasG: 10, brasD: 120 }), "bras"), 2);
});

test("genoux : dos plié jambes tendues = rouge ; dos plié genoux fléchis = vert", () => {
  const raide = lireManutention(image({ dos: 70, genou: 10 })).find(p => p.cle === "genoux");
  assert.equal(raide.feu, 2);
  assert.match(raide.texte, /jambes tendues/);
  assert.equal(feu(image({ dos: 40, genou: 45 }), "genoux"), 0);
  assert.equal(feu(image({ dos: 10, genou: 90 }), "genoux"), 1, "très fléchi : majoration REBA");
});

test("genoux hors cadre : pas de feu, pas de mesure inventée", () => {
  const p = lireManutention(image({ jambesVues: false })).find(p => p.cle === "genoux");
  assert.equal(p.feu, null);
  assert.equal(p.mesure, false);
});

test("charge : distance NIOSH, vert ≤ 25 cm, rouge > 40 cm, inconnue si mains hors cadre", () => {
  assert.equal(feu(image({ H: 20 }), "charge"), 0);
  assert.equal(feu(image({ H: 30 }), "charge"), 1);
  assert.equal(feu(image({ H: 55 }), "charge"), 2);
  assert.equal(feu(image({ mainsVues: false }), "charge"), null);
});

test("chaque seuil cite sa source", () => {
  for (const [cle, s] of Object.entries(SEUILS)) assert.match(s.source, /REBA|NIOSH/, cle);
});

test("bilan : durées en rouge et en jaune, pire instant, verdicts", () => {
  /* 2 s au total, une image toutes les 0,5 s : dos rouge pendant 1 s. */
  const analyse = { images: [
    image({ t: 0,   dos: 10 }),
    image({ t: 0.5, dos: 70, genou: 10 }),
    image({ t: 1.0, dos: 80, genou: 10 }),
    image({ t: 1.5, dos: 10 }),
    image({ t: 2.0, dos: 10 })
  ] };
  const b = bilanManutention(analyse);
  const dos = b.points.find(p => p.cle === "dos");
  assert.equal(dos.verdict, 2);
  assert.equal(dos.secondes[2], 1);
  assert.equal(dos.pire.valeur, 80);
  assert.equal(dos.pire.t, 1);
  assert.ok(b.aCorriger.some(p => p.cle === "genoux"), "dos plié jambes tendues repéré");
  assert.ok(b.ok.some(p => p.cle === "bras"));
  assert.ok(dos.conseil.length > 10);
});

test("bilan : un passage jaune bref (< 10 % du temps) n'est pas signalé", () => {
  const images = Array.from({ length: 21 }, (_, k) => image({ t: k * 0.5, dos: k === 10 ? 30 : 5 }));
  const dos = bilanManutention({ images }).points.find(p => p.cle === "dos");
  assert.equal(dos.verdict, 0);
});

test("résumé d'instant : OK d'un côté, à corriger de l'autre", () => {
  const r = resumeInstant(lireManutention(image({ dos: 70, genou: 5, brasD: 10 })));
  assert.ok(r.ok.includes("bras près du corps"));
  assert.ok(r.aCorriger.some(x => x.texte === "dos très penché" && x.feu === 2));
});

test("chaîne complète sur le levage simulé : le dos penché ressort", () => {
  const analyse = coter(sequenceDemo(), PARAMS_DEMO);
  const b = bilanManutention(analyse);
  assert.ok(b);
  assert.equal(b.points.length, 5);
  assert.equal(b.points.find(p => p.cle === "dos").verdict, 2);
});

test("bras : mesuré par rapport à la verticale ; penché pour saisir au sol, le bras qui pend reste vert", () => {
  const img = image({ dos: 90, brasD: 95 });           // REBA : bras à 95° du tronc
  img.monde = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 1 }));
  img.monde[12] = { x: 0, y: 0, z: 0, visibility: 1 };     // épaule droite
  img.monde[14] = { x: 0, y: 0.3, z: 0.02, visibility: 1 }; // coude droit, à la verticale
  img.monde[11] = { x: 0.3, y: 0, z: 0, visibility: 1 };
  img.monde[13] = { x: 0.3, y: 0.3, z: 0, visibility: 1 };
  assert.equal(feu(img, "bras"), 0);
  img.monde[14] = { x: 0, y: -0.3, z: 0.05, visibility: 1 }; // coude au-dessus de l'épaule
  assert.equal(feu(img, "bras"), 2);
});

test("genoux : jambe du fond masquée, on lit le côté le mieux vu", () => {
  const img = image({ dos: 80, genou: 10, jambesVues: false });
  img.ecran = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  for (const i of [23, 25, 27]) img.ecran[i].visibility = 0.1;   // côté gauche masqué
  const p = lireManutention(img).find(p => p.cle === "genoux");
  assert.equal(p.mesure, true);
  assert.equal(p.feu, 2);
});
