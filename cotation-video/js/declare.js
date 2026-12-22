/* ============================================================================
   declare.js : ce que l'observateur a déclaré, en mots, pour le rapport

   Un score se refait seulement si on sait tout ce qui l'a changé. Le pied du
   rapport reprend donc chaque renseignement du contexte, sans exception :
   tests/contexte.test.mjs échoue si un nouveau champ n'arrive pas jusqu'ici.
   ============================================================================ */

import { t, nombre } from "./textes.js";

const phrases = l => l.filter(Boolean);

/** D'où vient la position des jambes : choisie, répondue, lue sur l'image, ou supposée faute de mieux. */
function positionDesJambes(p, supposees) {
  if (!["auto", "mesure", undefined].includes(p.jambesManuel)) return t("rap.jambes", { v: t("jambes." + p.jambesManuel).toLowerCase() });
  if (supposees) return t("rap.jambesSupposees");
  if (typeof p.siege === "boolean") return t("rap.jambes", { v: t(p.siege ? "siege.oui" : "siege.non").toLowerCase() });
  return t(p.jambesManuel === "mesure" ? "rap.jambesMesure" : "rap.jambesImage");
}

/**
 * Ce qui compte dans REBA et RULA.
 * @param {object} p — les paramètres de l'analyse
 * @param {boolean} jambesSupposees — mal vues à l'instant retenu, et rien de déclaré
 */
export function declarationsPosture(p, jambesSupposees = false) {
  const activite = ["statique", "repete", "instable"].filter(c => p[c]).map(c => t("rap." + c)).join(", ");
  return phrases([
    t("rap.charge", { v: nombre(p.chargeKg || 0) }),
    p.effortBrusque && t("rap.brusque"),
    t("rap.prise" + (p.prise || 0)),
    activite || t("rap.sansActivite"),
    p.pronosupination && t("rap.pronosupination"),
    positionDesJambes(p, jambesSupposees),
    p.dosAppuye && t("rap.dosAppuye"),
    p.epauleHaussee && t("rap.epauleHaussee"),
    p.brasSoutenu && t("rap.brasSoutenu"),
    t({ G: "rap.coteG", D: "rap.coteD" }[p.cote] || "rap.coteAuto")
  ]);
}

/** Ce qui compte dans l'équation du NIOSH. `e` : ses entrées, plus la taille du travailleur. */
export function declarationsLevage(e) {
  const point = (cle, { H, V, A }) => t(cle, { h: nombre(H), v: nombre(V), a: nombre(A) });
  return phrases([
    point("rap.saisie", e.origine),
    point("rap.depose", e.destination),
    t(e.controleDestination ? "rap.controle" : "rap.sansControle"),
    t("rap.charge", { v: nombre(e.poids) }),
    t("rap.frequence", { v: nombre(e.frequence) }),
    t("rap.duree", { v: t("duree." + e.duree).toLowerCase() }),
    t({ bonne: "rap.prise0", correcte: "rap.prise1", mauvaise: "rap.prise2" }[e.prise]),
    t("rap.taille", { v: nombre(e.tailleCm) })
  ]);
}

/** Les réglages qui changent les angles lus sur l'image. */
export function reglagesAnalyse(p, { photo = false } = {}) {
  return phrases([
    t("rap.precision." + (p.precision || "full")),
    !photo && t("rap.cadence", { n: nombre(p.echantillonnage) }),
    !photo && t(p.lissage ? "rap.lissage" : "rap.sansLissage", { n: p.lissage })
  ]);
}
