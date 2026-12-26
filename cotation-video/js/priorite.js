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
import { t, nombre } from "./textes.js";

const DROIT = { flexion: 0 };
const COUDE = { flexion: 80 };        // la bande de 60 à 100° est la moins cotée des deux méthodes

const METHODES = {
  reba: {
    calculer: calculerREBA,
    /* À effet égal, l'ordre d'ici tranche : la hauteur du travail (les jambes) avant le poids. */
    repos: { tronc: DROIT, jambes: { appuiBilateral: true }, bras: DROIT, charge: {}, cou: DROIT,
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

/* Pourquoi cet élément compte : ce que la méthode a reçu, seulement ce qui dépasse sa bande la plus basse. */
const RAISONS = {
  tronc: e => [Math.abs(e.flexion) >= 5 && [e.flexion > 0 ? "tronc.avant" : "tronc.arriere", e.flexion],
               e.torsion && ["torsion"], e.inclinaison && ["inclinaison"]],
  cou: (e, rula) => [e.flexion > (rula ? 10 : 20) && ["cou.avant", e.flexion], e.flexion <= -5 && ["cou.arriere", e.flexion],
                     e.torsion && ["cou.torsion"], e.inclinaison && ["cou.inclinaison"]],
  bras: e => [Math.abs(e.flexion) > 20 && [e.flexion > 0 ? "bras.avant" : "bras.arriere", e.flexion],
              e.abduction && ["bras.ecarte"], e.epauleHaussee && ["bras.epaule"]],
  avantBras: e => [e.flexion < 60 && ["avantBras.tendu", e.flexion], e.flexion > 100 && ["avantBras.plie", e.flexion],
                   e.horsAxe && ["avantBras.horsAxe"]],
  poignet: (e, rula) => [(rula ? Math.abs(e.flexion) >= 5 : Math.abs(e.flexion) > 15) && ["poignet.plie", e.flexion], e.deviation && ["poignet.devie"]],
  pronosupination: () => [["pronosupination"]],
  charge: e => [e.chargeKg > 0 && ["charge.poids", e.chargeKg], e.effortBrusque && ["charge.brusque"]]
};

/**
 * La raison en mots simples : « Penché de 45°, tordu. »
 * @param {"reba"|"rula"} methode
 * @param {object} image — une image cotée (entrees, jambes)
 */
export function raison(methode, cle, image) {
  const e = image.entrees[methode][cle] || {};
  let l;
  if (cle === "prise") l = [t("prise." + e.prise).split(/ ?: /)[0]];
  else if (cle === "activite") l = ["statique", "repete", "instable"].filter(c => e[c]).map(c => t("rap." + c));
  /* RULA ne reçoit des jambes qu'un oui ou un non : le détail vient des entrées de REBA. */
  else if (cle === "jambes") {
    const j = image.entrees.reba.jambes;
    l = image.jambes === "declarees" ? [t("raison.jambes.declarees")]
      : [!j.appuiBilateral && t("raison.jambes.appui"), !j.assis && j.flexionGenou > 30 && t("raison.jambes.genoux", { v: Math.round(j.flexionGenou) })];
  } else {
    l = RAISONS[cle](e, methode === "rula").filter(Boolean)
      .map(([texte, v]) => t("raison." + texte, { v: nombre(Math.round(Math.abs(v ?? 0))) }));
  }
  const phrase = l.filter(Boolean).join(", ");
  return phrase && phrase[0].toUpperCase() + phrase.slice(1) + ".";
}

/* Genoux pliés au point de peser dans le score : au-delà de 30° pour REBA, dès 60° pour RULA. */
const genouxPlies = (methode, { assis, flexionGenou }) => !assis && (methode === "rula" ? flexionGenou >= 60 : flexionGenou > 30);

/**
 * Le conseil et son effet : « Dos droit, le score passerait de 8 à 5. »
 * Des genoux pliés demandent de corriger la hauteur du travail, pas le geste : pour lever du sol,
 * la formation enseigne de plier les genoux.
 * @param {number} depart — le score d'aujourd'hui
 * @param {number|null} apres — le score si ce seul élément était au repos ; nul quand aucun changement seul ne suffit
 */
export function conseil(methode, cle, image, depart, apres = null) {
  const j = image.entrees.reba.jambes;
  if (cle !== "jambes" || !genouxPlies(methode, j))
    return apres === null ? "" : t("prio.effet", { si: t("prio.si." + cle), a: depart, b: apres });
  const hauteur = t("prio.genoux.hauteur");
  return [!j.appuiBilateral && t("prio.genoux.appui"),
          apres === null ? hauteur + "." : t("prio.genoux.effet", { si: hauteur, a: depart, b: apres }),
          t("prio.genoux.sol")].filter(Boolean).join(" ");
}

/**
 * La carte « À corriger en premier », la même à l'écran et dans le rapport.
 * @param {"reba"|"rula"} methode
 * @param {object} image — l'image cotée la plus dure
 * @returns {{ lignes: Array<{cle:string, texte:string}>, hauteur: string, ensemble: boolean }}
 *   au plus trois lignes, du plus utile au moins utile, aucune quand le score est au plus bas ;
 *   `hauteur` : le conseil des genoux pliés, quand les jambes n'ont pas leur ligne ;
 *   `ensemble` : aucun changement seul ne fait baisser le score
 */
export function carte(methode, image) {
  const { score, echelle, dominant } = image.resultats[methode];
  const trouves = leviers(methode, image.entrees[methode]).slice(0, 3);
  const ensemble = !trouves.length && score > echelle.min && !!dominant;
  const lignes = (ensemble ? [{ cle: dominant.nom, score: null }] : trouves).map(l => ({ cle: l.cle,
    texte: [raison(methode, l.cle, image), conseil(methode, l.cle, image, score, l.score)].filter(Boolean).join(" ") }));
  const hauteur = lignes.length && !lignes.some(l => l.cle === "jambes") ? conseil(methode, "jambes", image, score) : "";
  return { lignes, hauteur, ensemble };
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
