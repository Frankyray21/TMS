/* ============================================================================
   analyse.js — La chaîne complète : vidéo → série de cotes

   Trois passes, volontairement séparées :
   1. parcours  — on traverse la vidéo et on relève une pose par échantillon ;
   2. lissage   — médiane glissante sur chaque angle, pour absorber le
                  tremblement du détecteur sans écraser les vrais pics ;
   3. cotation  — REBA image par image, puis synthèse de la séquence.

   Le lissage porte sur les angles, jamais sur le score : moyenner des cotes
   issues de tables non linéaires produirait un chiffre qui ne correspond à
   aucune posture réelle.
   ============================================================================ */

import { chargerDetecteur, detecterImage, detecterVideo } from "./pose.js";
import { extraireAngles, P } from "./angles.js";
import { calculerREBA, synthetiser, NIVEAUX as NIVEAUX_REBA } from "./reba.js";
import { calculerRULA, NIVEAUX as NIVEAUX_RULA } from "./rula.js";
import { mesuresLevage } from "./mesures.js";
import { DEFAUTS, ErreurClaire } from "./config.js";
import { t as T } from "./textes.js";

/* Positions des jambes que l'observateur peut déclarer. REBA : genou plié de plus de 60° = +2, sauf assis. */
const POSTURES_JAMBES = {
  debout:     { appuiBilateral: true,  flexionGenou: 0,  assis: false },
  unilateral: { appuiBilateral: false, flexionGenou: 0,  assis: false },
  flechi:     { appuiBilateral: true,  flexionGenou: 45, assis: false },
  accroupi:   { appuiBilateral: true,  flexionGenou: 75, assis: false },
  assis:      { appuiBilateral: true,  flexionGenou: 90, assis: true  }
};

/* Les angles soumis au lissage. */
const CANAUX = [
  ["tronc", "flexion"], ["tronc", "inclinaisonDeg"], ["tronc", "torsionDeg"],
  ["cou", "flexion"], ["cou", "inclinaisonDeg"], ["cou", "torsionDeg"],
  ["jambes", "flexionGenou"],
  ["bras", "flexionBras"], ["bras", "abductionDeg"],
  ["bras", "flexionCoude"], ["bras", "flexionPoignet"], ["bras", "deviationDeg"]
];

/**
 * Parcourt une vidéo et relève une pose tous les 1/échantillonnage de seconde.
 *
 * On se déplace d'un instant à l'autre plutôt que de lire la vidéo. La lecture
 * paraissait plus naturelle — `requestVideoFrameCallback` donne l'horodatage
 * exact de chaque image décodée — mais elle a deux défauts rédhibitoires :
 * ce rappel ne se déclenche que lorsqu'une image est *présentée à l'écran*, donc
 * il se tait dans un onglet en arrière-plan ou quand rien ne compose la vidéo ;
 * et la lecture impose un plancher de durée/vitesse, même quand la machine
 * pourrait aller plus vite.
 *
 * Le déplacement, lui, est déterministe : on obtient exactement les instants
 * demandés, l'analyse avance en arrière-plan, et sa durée ne dépend que de la
 * vitesse d'inférence.
 *
 * @param {HTMLVideoElement} video, déjà prête (voir pret)
 * @param {object} o — { echantillonnage, signal, onProgres }
 * @returns {Promise<Array>} images relevées : { t, ecran, monde }. Le tableau porte `arret`,
 *   { t, duree }, quand la vidéo n'a pas pu être parcourue jusqu'au bout.
 */
export async function parcourirVideo(video, o = {}) {
  const pas = 1 / (o.echantillonnage || DEFAUTS.echantillonnage);
  const releves = [];
  let sansDetection = 0;
  const depart = performance.now();

  video.pause();
  video.muted = true;

  const duree = Number.isFinite(video.duration) && video.duration > 0
    ? video.duration
    : (video.seekable.length ? video.seekable.end(0) : 0);
  if (!duree) throw new ErreurClaire(VIDEO_ILLISIBLE);

  let dernierHorodatage = -1;
  for (let t = 0; t <= duree - 1e-3; t += pas) {
    if (o.signal?.aborted) break;
    if (!(await allerA(video, t))) {
      /* Déplacement impossible : on s'arrête là, et on le dit. Sans ça, les scores du début
         passeraient pour ceux de la vidéo entière. */
      if (o.signal?.aborted) break;
      if (t === 0) throw new ErreurClaire(VIDEO_ILLISIBLE);
      releves.arret = { t, duree };
      break;
    }

    /* MediaPipe exige des horodatages strictement croissants. */
    const tMs = Math.max(dernierHorodatage + 1, Math.round(t * 1000));
    dernierHorodatage = tMs;
    try {
      const pose = detecterVideo(video, tMs);
      if (pose) releves.push({ t: video.currentTime, ...pose });
      else sansDetection++;
    } catch (e) { sansDetection++; }

    /* Assez d'information pour que l'utilisateur sache où en est l'analyse :
       position dans la vidéo, images retenues, images sans personne détectée,
       et temps écoulé — dont se déduit le temps restant. */
    o.onProgres?.({
      part: Math.min(1, t / duree),
      t, duree,
      retenues: releves.length, sansDetection,
      ecoule: (performance.now() - depart) / 1000
    });
    /* Rendre la main au navigateur : sans ça l'interface se fige et le bouton
       « Arrêter » ne répond plus. */
    await new Promise(r => setTimeout(r, 0));
  }
  return releves;
}

const VIDEO_ILLISIBLE = "msg.videoIllisible";

/**
 * À deux dans l'image, l'outil n'en suit qu'une, et peut sauter de l'une à l'autre : les scores
 * mêlent alors deux personnes. Entre deux images proches, le bassin d'une même personne ne franchit
 * pas le tiers de la taille qu'elle occupe à l'écran.
 * @param {Array} releves
 * @param {number} rapport — largeur / hauteur de l'image
 * @returns {number[]} les instants où le squelette change de place d'un coup
 */
export function sautsDePersonne(releves, rapport = 1) {
  const bassin = ({ ecran: e }) => ({
    x: (e[P.HANCHE_G].x + e[P.HANCHE_D].x) / 2 * rapport,
    y: (e[P.HANCHE_G].y + e[P.HANCHE_D].y) / 2
  });
  const etendue = v => Math.max(...v) - Math.min(...v);
  const taille = ({ ecran: e }) => Math.max(etendue(e.map(p => p.x * rapport)), etendue(e.map(p => p.y)));
  return releves.slice(1).filter((r, i) => {
    const avant = releves[i], a = bassin(avant), b = bassin(r);
    const permis = Math.max(taille(avant), taille(r)) * Math.max(0.3, 2 * (r.t - avant.t));
    return Math.hypot(a.x - b.x, a.y - b.y) > permis;
  }).map(r => r.t);
}

/**
 * Attend que la vidéo ait assez de données pour être déplacée.
 * Un fichier illisible échoue tout de suite, avec une raison. Une vidéo sans image (format
 * d'image inconnu du navigateur, son seul) ne montrerait jamais personne : même refus.
 */
async function pret(video) {
  if (!video.error && video.readyState < 2) {
    await new Promise(resolve => {
      const fini = () => {
        clearTimeout(minuteur);
        for (const nom of ["loadeddata", "error"]) video.removeEventListener(nom, fini);
        resolve();
      };
      const minuteur = setTimeout(fini, 8000);
      for (const nom of ["loadeddata", "error"]) video.addEventListener(nom, fini);
    });
  }
  if (video.error || (video.readyState >= 1 && !video.videoWidth)) throw new ErreurClaire(VIDEO_ILLISIBLE);
}

/**
 * Positionne la vidéo sur un instant et attend que l'image soit disponible.
 * @returns {Promise<boolean>} faux si le déplacement n'aboutit pas
 */
function allerA(video, t) {
  return new Promise(resolve => {
    let repondu = false;
    const fini = ok => {
      if (repondu) return;
      repondu = true;
      video.removeEventListener("seeked", surSeek);
      clearTimeout(minuteur);
      resolve(ok);
    };
    const surSeek = () => fini(true);
    video.addEventListener("seeked", surSeek);
    /* Un déplacement qui n'aboutit pas ne doit pas bloquer toute l'analyse. */
    const minuteur = setTimeout(() => fini(false), 4000);
    try { video.currentTime = t; } catch (e) { fini(false); }
  });
}

/** Une image fixe : même chaîne, un seul relevé. */
export function releverImage(element) {
  const pose = detecterImage(element);
  return pose ? [{ t: 0, ...pose }] : [];
}

/* ---------- Lissage ---------- */

/** Médiane glissante sur une fenêtre impaire centrée. */
function medianeGlissante(valeurs, fenetre) {
  if (!fenetre || fenetre < 3) return valeurs.slice();
  const demi = Math.floor(fenetre / 2);
  return valeurs.map((_, i) => {
    const t = valeurs.slice(Math.max(0, i - demi), Math.min(valeurs.length, i + demi + 1))
                     .filter(Number.isFinite)
                     .sort((a, b) => a - b);
    return t.length ? t[Math.floor(t.length / 2)] : valeurs[i];
  });
}

/** Même médiane glissante sur les distances du levage. */
export function lisserMesures(mesures, fenetre = DEFAUTS.lissage) {
  if (!fenetre || fenetre < 3 || mesures.length < fenetre) return mesures;
  const copie = mesures.map(m => ({ ...m }));
  for (const champ of ["H", "V", "A"]) {
    const lisse = medianeGlissante(copie.map(m => m[champ]), fenetre);
    copie.forEach((m, i) => { m[champ] = lisse[i]; });
  }
  return copie;
}

/** Applique le lissage sur chaque canal d'angle, en place sur une copie. */
export function lisser(anglesParImage, fenetre = DEFAUTS.lissage) {
  if (!fenetre || fenetre < 3 || anglesParImage.length < fenetre) return anglesParImage;
  const copie = anglesParImage.map(a => ({
    ...a,
    tronc: { ...a.tronc }, cou: { ...a.cou }, jambes: { ...a.jambes }, bras: { ...a.bras }
  }));
  for (const [groupe, champ] of CANAUX) {
    const serie = copie.map(a => a[groupe]?.[champ]);
    if (!serie.some(Number.isFinite)) continue;
    const lisse = medianeGlissante(serie, fenetre);
    copie.forEach((a, i) => { if (a[groupe]) a[groupe][champ] = lisse[i]; });
  }
  /* Les seuils booléens sont recalculés après lissage, jamais lissés eux-mêmes. */
  return copie;
}

/* ---------- Cotation ---------- */

/**
 * Jambes retenues pour une image, et d'où elles viennent. Ce que l'observateur déclare l'emporte
 * toujours sur l'image, jambes visibles ou non. Sinon on lit l'image ; si les jambes y sont mal vues,
 * on ne cote pas sur des repères inventés : on les suppose debout, et l'interface le dit.
 * `siege` (vrai ou faux) est sa réponse à « assis sur un siège ou accroupi ? » : elle règle seulement
 * les images où les hanches sont à la hauteur des genoux.
 * @returns {{ jambes: object, source: "declarees"|"mesurees"|"supposees" }}
 */
function jambesRetenues(a, { jambesManuel, siege }) {
  if (POSTURES_JAMBES[jambesManuel]) return { jambes: POSTURES_JAMBES[jambesManuel], source: "declarees" };
  const tranche = a.jambes.hanchesBasses && typeof siege === "boolean";
  if (!a.jambesObservables && jambesManuel !== "mesure") {
    return tranche ? { jambes: POSTURES_JAMBES[siege ? "assis" : "accroupi"], source: "declarees" }
                   : { jambes: POSTURES_JAMBES.debout, source: "supposees" };
  }
  const { appuiBilateral, flexionGenou, assis } = a.jambes;
  return { jambes: { appuiBilateral, flexionGenou, assis: tranche ? siege : assis }, source: "mesurees" };
}

/**
 * Transforme des relevés en série cotée.
 * @param {Array} releves — sortie de parcourirVideo / releverImage
 * @param {object} params — paramètres non observables et seuils :
 *   { chargeKg, effortBrusque, prise, statique, repete, instable,
 *     cote, epauleHaussee, brasSoutenu, jambesManuel, siege, dosAppuye, seuils… }
 */
export function coter(releves, params = {}) {
  const opts = {
    cote: params.cote || "auto",
    seuilTorsion: params.seuilTorsion ?? DEFAUTS.seuilTorsion,
    seuilInclinaison: params.seuilInclinaison ?? DEFAUTS.seuilInclinaison,
    seuilDeviation: params.seuilDeviation ?? DEFAUTS.seuilDeviation,
    seuilVisibilite: params.seuilVisibilite ?? DEFAUTS.seuilVisibilite
  };

  const methode = ["rula", "niosh"].includes(params.methode) ? params.methode : "reba";
  /* NIOSH ne se cote pas image par image : il porte sur un levage entier, entre
     deux instants que l'opérateur désigne. L'affichage par image reste donc sur
     REBA, et l'onglet NIOSH travaille sur les mesures de la séquence. */
  const optsMesure = { tailleCm: params.tailleCm, seuilVisibilite: opts.seuilVisibilite };
  const bruts = releves.map(r => ({
    releve: r,
    angles: extraireAngles(r.monde, opts),
    mesures: mesuresLevage(r.monde, optsMesure)
  }));
  /* Les distances sont lissées comme les angles : mêmes tremblements, même
     remède. On lisse la mesure, jamais la cote qui en découle. */
  const mesuresLissees = lisserMesures(bruts.map(b => b.mesures), params.lissage ?? DEFAUTS.lissage);
  const lisses = lisser(bruts.map(b => b.angles), params.lissage ?? DEFAUTS.lissage);

  const images = bruts.map((b, i) => {
    const a = lisses[i];
    const { jambes, source } = jambesRetenues(a, params);
    /* Les seuils booléens sont réévalués sur les angles lissés. */
    const versREBA = {
      tronc: { flexion: a.tronc.flexion,
               torsion: a.tronc.torsionDeg > opts.seuilTorsion,
               inclinaison: a.tronc.inclinaisonDeg > opts.seuilInclinaison },
      cou:   { flexion: a.cou.flexion,
               torsion: a.cou.torsionDeg > opts.seuilTorsion,
               inclinaison: a.cou.inclinaisonDeg > opts.seuilInclinaison },
      jambes,
      bras:  { flexion: a.bras.flexionBras,
               abduction: a.bras.abductionDeg > 45,
               epauleHaussee: !!params.epauleHaussee,
               brasSoutenu: !!params.brasSoutenu },
      avantBras: { flexion: a.bras.flexionCoude },
      poignet:   { flexion: a.bras.flexionPoignet,
                   deviation: a.bras.deviationDeg > opts.seuilDeviation },
      /* Non observables : ils viennent de l'opérateur, pas de l'image. */
      charge:   { chargeKg: params.chargeKg || 0, effortBrusque: !!params.effortBrusque },
      prise:    { prise: params.prise || 0 },
      activite: { statique: !!params.statique, repete: !!params.repete, instable: !!params.instable }
    };
    /* Les deux méthodes sont calculées à chaque image : ce ne sont que des
       lectures de tables, et ça permet de basculer de l'une à l'autre sans
       relancer quoi que ce soit. */
    const versRULA = {
      bras:      { ...versREBA.bras },
      avantBras: { flexion: a.bras.flexionCoude, horsAxe: !!a.bras.horsAxe },
      poignet:   { flexion: a.bras.flexionPoignet,
                   deviation: a.bras.deviationDeg > opts.seuilDeviation },
      pronosupination: { finDeCourse: !!params.pronosupination },
      cou:       { ...versREBA.cou },
      /* Tronc à 1 : assis ET bien soutenu. L'image ne dit pas si le dos s'appuie : l'observateur le dit. */
      tronc:     { ...versREBA.tronc, assisSoutenu: jambes.assis && !!params.dosAppuye },
      /* RULA ne demande qu'une chose des jambes : appuyées et équilibrées, ou
         non. Assis avec appui compte comme équilibré ; debout, il faut les deux
         pieds au sol et pas d'accroupissement marqué. */
      jambes:    { appuiEquilibre: jambes.assis || (jambes.appuiBilateral && jambes.flexionGenou < 60) },
      charge:    { ...versREBA.charge },
      activite:  { ...versREBA.activite }
    };
    const resultats = { reba: calculerREBA(versREBA), rula: calculerRULA(versRULA) };

    return {
      t: b.releve.t,
      ecran: b.releve.ecran,
      /* D'où viennent les jambes : déclarées, mesurées ou supposées. L'avertissement dit qu'aucun
         angle de genou n'est mesuré. */
      jambes: source,
      avertissements: source === "mesurees" ? [] : ["jambes"],
      /* Conservés pour pouvoir recoter (charge, prise, activité) sans
         repasser par la détection, qui est la partie coûteuse. */
      monde: b.releve.monde,
      angles: a,
      mesures: mesuresLissees[i],
      fiable: a.fiabilite.fiable,
      confiance: a.fiabilite.global,
      resultats,
      /* Les entrées exactes de chaque cotation sont conservées : le détail
         affiché au clic peut ainsi dire quelle majoration s'est appliquée et
         pourquoi, au lieu de la redéduire depuis les angles et les seuils. */
      entrees: { reba: versREBA, rula: versRULA },
      resultat: resultats[methode === "niosh" ? "reba" : methode]
    };
  });

  return {
    images, methode,
    synthese: synthetiser(images, methode === "rula" ? NIVEAUX_RULA : NIVEAUX_REBA),
    params: { ...params }
  };
}

/** Chaîne complète, du fichier au résultat. */
export async function analyserVideo(video, params = {}, o = {}) {
  /* Avant le téléchargement du modèle : inutile d'attendre des mégaoctets pour un refus. */
  await pret(video);
  await chargerDetecteur({ mode: "VIDEO", precision: params.precision, source: params.source, onEtape: o.onEtape });
  const releves = await parcourirVideo(video, {
    echantillonnage: params.echantillonnage,
    signal: o.signal,
    onProgres: o.onProgres
  });
  o.onEtape?.({ etape: "cotation", libelle: T("suivi.cotation", { n: releves.length }), part: null });
  return { ...coter(releves, params), arret: releves.arret || null,
           sauts: sautsDePersonne(releves, (video.videoWidth || 1) / (video.videoHeight || 1)) };
}

export async function analyserImage(element, params = {}, o = {}) {
  await chargerDetecteur({ mode: "IMAGE", precision: params.precision, source: params.source, onEtape: o.onEtape });
  const releves = releverImage(element);
  return { ...coter(releves, params), personnes: releves[0]?.personnes ?? 0 };
}

/**
 * Recote une analyse déjà faite avec d'autres paramètres.
 * Sert à répondre en direct à « et si la caisse pesait 15 kg ? » : les repères
 * sont conservés, seule la cotation est refaite.
 */
export function recoter(analyse, params) {
  const releves = analyse.images.map(i => ({ t: i.t, ecran: i.ecran, monde: i.monde }));
  /* La détection n'est pas refaite : la précision et la cadence restent celles de l'analyse, sinon le
     rapport annoncerait des réglages qui n'ont pas servi. */
  const { precision, echantillonnage } = analyse.params;
  return { ...coter(releves, { ...analyse.params, ...params, precision, echantillonnage }),
           arret: analyse.arret || null, sauts: analyse.sauts || [], personnes: analyse.personnes };
}
