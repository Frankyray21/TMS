/* Décrit la visibilité des repères pour l'interface, sans modifier les angles
   ni les règles de cotation. Un repère visible ne garantit pas sa précision. */

import { t } from "./textes.js";

const SEGMENTS = [
  { cle: "tronc", nom: "seg.tronc" },
  { cle: "cou", nom: "seg.cou" },
  { cle: "bras", nom: "q.brasEvalue" },
  { cle: "jambes", nom: "seg.jambes" },
  { cle: "poignet", nom: "seg.poignet" }
];
const tousLesSegments = (etat, detail) =>
  SEGMENTS.map(s => ({ cle: s.cle, libelle: t(s.nom), etat, detail: t(detail) }));

/**
 * @returns {{etat: string, titre: string, description: string,
 *   cote: ('G'|'D'|null), segments: Array, avertissements: string[]}}
 * Les états portent sur les repères affichés, jamais sur la validité du score.
 */
export function decrireQualite(image, { demo = false, seuil = 0.5 } = {}) {
  if (demo) {
    return {
      etat: "demo",
      titre: t("q.demo"),
      description: t("q.demoTexte"),
      cote: image?.angles?.cote || null,
      segments: tousLesSegments("simule", "q.demoRepere"),
      avertissements: [t("q.demoAvis")]
    };
  }

  if (!image) {
    return {
      etat: "attente",
      titre: t("q.attente"),
      description: t("q.attenteTexte"),
      cote: null,
      segments: tousLesSegments("inconnu", "q.aucune"),
      avertissements: []
    };
  }

  const angles = image.angles || {};
  const visibilite = angles.fiabilite?.visibilite || {};
  const cote = ["G", "D"].includes(angles.cote) ? angles.cote : null;
  const borne = Number.isFinite(seuil) ? seuil : 0.5;
  const visible = valeur => Number.isFinite(valeur) && valeur >= borne;
  const decrireRepere = (cle, nom, valeur) => ({
    cle, libelle: t(nom),
    etat: visible(valeur) ? "visible" : "a_verifier",
    detail: t(visible(valeur) ? "q.visibles"
      : Number.isFinite(valeur) ? "q.peuVisibles" : "q.indisponible")
  });

  // Le meilleur des deux bras ne dit rien du bras effectivement retenu.
  const segments = [
    decrireRepere("tronc", "seg.tronc", visibilite.tronc),
    decrireRepere("cou", "seg.cou", visibilite.cou),
    decrireRepere("bras", cote ? `seg.bras.${cote}` : "q.brasEvalue",
      cote ? visibilite[`bras${cote}`] : undefined)
  ];

  /* Déclarées par l'observateur, ou supposées debout parce qu'elles sont mal vues : pas la même chose. */
  const jambesSupposees = image.jambes === "supposees";
  const jambesDeclarees = !jambesSupposees && (image.avertissements?.includes("jambes") || false);
  const jambes = jambesDeclarees
    ? { cle: "jambes", libelle: t("seg.jambes"), etat: "declare", detail: t("q.jambesDeclarees") }
    : angles.jambesObservables === false
      ? { cle: "jambes", libelle: t("seg.jambes"), etat: "a_verifier", detail: t(jambesSupposees ? "q.jambesSupposees" : "q.jambesVerifier") }
      : decrireRepere("jambes", "seg.jambes", visibilite.jambes);
  segments.push(jambes, {
    cle: "poignet", libelle: t("seg.poignet"), etat: "a_verifier", detail: t("q.poignet")
  });

  const avertissements = [];
  if (segments[0].etat !== "visible") avertissements.push(t("q.avisTronc"));
  if (segments[1].etat !== "visible") avertissements.push(t("q.avisCou"));
  if (segments[2].etat !== "visible") avertissements.push(t(cote ? `q.avisBras.${cote}` : "q.avisCote"));
  if (jambesDeclarees) avertissements.push(t("q.avisJambesDeclarees"));
  else if (jambes.etat !== "visible") avertissements.push(t("q.avisJambes"));
  avertissements.push(t("q.avisPoignet"));

  // Le poignet impose toujours une vérification, sans faire passer l'ensemble
  // des repères pour une détection insuffisante à chaque image.
  // Des jambes bien vues dont la position est déclarée non plus : c'est un choix, pas un défaut.
  const jambesBienVues = jambesDeclarees && angles.jambesObservables !== false;
  const aVerifier = segments.slice(0, 4).some(s => s.etat !== "visible" && !(s === jambes && jambesBienVues));
  return {
    etat: aVerifier ? "a_verifier" : "visible",
    titre: t(aVerifier ? "q.aVerifier" : "q.visibles"),
    description: t("q.texte"),
    cote, segments, avertissements
  };
}
