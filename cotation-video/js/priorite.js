/* ============================================================================
   priorite.js : que corriger en premier ?

   Un score dit que ça presse, pas par où commencer. On refait donc le même
   calcul en ramenant au repos un seul élément à la fois : le dos, le bras, la
   charge… Celui qui fait le plus baisser le score passe en premier.

   Rien n'est ajouté aux méthodes : ce sont leurs tables, relues avec une seule
   entrée changée. « Au repos » veut dire ce que la méthode cote au plus bas.
   ============================================================================ */

import { calculerREBA } from "./reba.js";
import { calculerRULA } from "./rula.js";

const DROIT = { flexion: 0 };
const COUDE = { flexion: 80 };        // la bande de 60 à 100° est la moins cotée des deux méthodes

const METHODES = {
  reba: {
    calculer: calculerREBA,
    repos: { tronc: DROIT, bras: DROIT, charge: {}, jambes: { appuiBilateral: true }, cou: DROIT,
             poignet: DROIT, avantBras: COUDE, prise: {}, activite: {} }
  },
  rula: {
    calculer: calculerRULA,
    repos: { bras: DROIT, tronc: DROIT, cou: DROIT, charge: {}, poignet: DROIT, avantBras: COUDE,
             jambes: { appuiEquilibre: true }, pronosupination: {}, activite: {} }
  }
};

/**
 * Ce qui fait baisser le score, du plus utile au moins utile.
 * @param {"reba"|"rula"} methode
 * @param {object} entrees — les entrées exactes de la cotation (image.entrees)
 * @returns {Array<{cle:string, score:number}>} score obtenu si ce seul élément était au repos
 */
export function leviers(methode, entrees) {
  const { calculer, repos } = METHODES[methode];
  const depart = calculer(entrees).score;
  return Object.entries(repos)
    .map(([cle, neutre]) => ({ cle, score: calculer({ ...entrees, [cle]: neutre }).score }))
    .filter(l => l.score < depart)
    .sort((a, b) => a.score - b.score);
}

/**
 * La même question pour un levage : quel multiplicateur retire le plus de poids permis ?
 * @param {object} niosh — sortie de calculerNIOSH
 * @returns {Array<{cle:string, plr:number|null, motif:string|null}>} poids limite sans ce facteur ;
 *   nul quand la méthode ne s'applique plus, avec la raison
 */
export function leviersLevage(niosh) {
  return Object.entries(niosh.multiplicateurs)
    .filter(([, m]) => m.valeur < 0.995)              // affiché 1,00 : ce facteur ne retire rien
    .sort(([, a], [, b]) => a.valeur - b.valeur)
    .map(([cle, m]) => ({ cle, motif: m.motif, plr: m.valeur > 0 && niosh.plr > 0 ? niosh.plr / m.valeur : null }));
}
