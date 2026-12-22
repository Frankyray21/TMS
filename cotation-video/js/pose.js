/* ============================================================================
   pose.js — Détection de pose (MediaPipe Pose Landmarker)

   Isole complètement la dépendance : le reste de l'application ne connaît que
   `detecterImage` / `detecterVideo` et reçoit des repères bruts. Changer de
   détecteur ne toucherait que ce fichier.
   ============================================================================ */

import { SOURCES, DEFAUTS, ErreurClaire, sourceDisponible } from "./config.js";
import { t } from "./textes.js";

let detecteur = null;
let modeCourant = null;      // 'IMAGE' | 'VIDEO'
let sourceUtilisee = null;

const CACHE_MODELES = "cotation-video-modeles-v1";

/**
 * Télécharge le modèle en rapportant l'avancement, et le garde en cache.
 *
 * MediaPipe sait charger un modèle depuis une URL, mais sans rien rapporter :
 * l'utilisateur voit une barre figée pendant plusieurs mégaoctets. En lisant le
 * flux nous-mêmes, on affiche les octets reçus — et on peut conserver le
 * fichier, si bien que les analyses suivantes démarrent tout de suite.
 *
 * @param {string} url
 * @param {(info:{recu:number,total:number,cache:boolean})=>void} onProgres
 * @returns {Promise<Uint8Array>}
 */
async function chargerModele(url, onProgres) {
  /* L'API Cache n'existe qu'en contexte sécurisé (https ou localhost). Sur
     file://, on télécharge simplement à chaque fois. */
  let cache = null;
  try { if (self.caches) cache = await caches.open(CACHE_MODELES); } catch (_) {}

  if (cache) {
    const garde = await cache.match(url).catch(() => null);
    if (garde) {
      const octets = new Uint8Array(await garde.arrayBuffer());
      onProgres?.({ recu: octets.length, total: octets.length, cache: true });
      return octets;
    }
  }

  const rep = await fetch(url);
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);

  const total = Number(rep.headers.get("content-length")) || 0;
  /* Sans corps lisible en flux (vieux navigateur, réponse opaque), on retombe
     sur un téléchargement d'un bloc : pas d'avancement, mais ça fonctionne. */
  if (!rep.body?.getReader) {
    const octets = new Uint8Array(await rep.arrayBuffer());
    onProgres?.({ recu: octets.length, total: octets.length, cache: false });
    return octets;
  }

  const lecteur = rep.body.getReader();
  const morceaux = [];
  let recu = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    morceaux.push(value);
    recu += value.length;
    onProgres?.({ recu, total, cache: false });
  }
  const octets = new Uint8Array(recu);
  let position = 0;
  for (const m of morceaux) { octets.set(m, position); position += m.length; }

  /* La copie est faite après coup : si la mise en cache échoue (quota, mode
     privé), l'analyse se poursuit quand même. */
  cache?.put(url, new Response(octets)).catch(() => {});
  return octets;
}

const telecharger = promesse => promesse.catch(e => {
  console.error(e);
  throw new ErreurClaire("msg.telechargement");
});

/* Un module qui n'a pas pu se charger reste en échec tant que la page est ouverte : le navigateur ne
   redemande pas la même adresse, même quand le réseau est revenu. Après un échec, on la change. */
let echecsMoteur = 0;
const importerMoteur = adresse =>
  import(/* @vite-ignore */ echecsMoteur ? `${adresse}?essai=${echecsMoteur}` : adresse)
    .catch(e => { echecsMoteur++; throw e; });

/**
 * Charge le détecteur. Long au premier appel (téléchargement du modèle).
 * @param {object} o — { precision, source, mode, onProgres }
 */
export async function chargerDetecteur(o = {}) {
  const precision = o.precision || DEFAUTS.precision;
  const mode = o.mode || "VIDEO";
  const source = o.source && o.source !== "auto" ? o.source : await sourceDisponible();
  const S = SOURCES[source];

  if (detecteur && modeCourant === mode && sourceUtilisee === `${source}:${precision}`) {
    return detecteur;
  }
  o.onEtape?.({ etape: "moteur", libelle: t("suivi.moteur", { s: S.nom }), part: null });
  const { FilesetResolver, PoseLandmarker } = await telecharger(importerMoteur(S.bundle));
  const fileset = await telecharger(FilesetResolver.forVisionTasks(S.wasm));

  const octets = await telecharger(chargerModele(S.modele[precision], info => {
    o.onEtape?.({
      etape: "modele",
      libelle: t(info.cache ? "suivi.modeleCache" : "suivi.modele"),
      part: info.total ? info.recu / info.total : null,
      recu: info.recu, total: info.total, cache: info.cache
    });
  }));

  o.onEtape?.({ etape: "modele", libelle: t("suivi.preparation"), part: 1 });
  detecteur?.close?.();
  detecteur = await PoseLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetBuffer: octets, delegate: "GPU" },
    runningMode: mode,
    /* Une vidéo ne suit qu'une personne. Sur une photo, on en cherche une deuxième : si elle est là,
       l'outil prévient qu'il n'en évalue qu'une. */
    numPoses: mode === "IMAGE" ? 2 : 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    outputSegmentationMasks: false
  });
  modeCourant = mode;
  sourceUtilisee = `${source}:${precision}`;
  return detecteur;
}

export function sourceActive() {
  return sourceUtilisee;
}

/** Une image fixe (HTMLImageElement, canvas, ImageBitmap). */
export function detecterImage(image) {
  if (!detecteur) throw new Error("detector not loaded");
  return normaliser(detecteur.detect(image));
}

/** Une image de vidéo, horodatée en millisecondes (strictement croissantes). */
export function detecterVideo(video, tMs) {
  if (!detecteur) throw new Error("detector not loaded");
  return normaliser(detecteur.detectForVideo(video, tMs));
}

/* MediaPipe renvoie des tableaux de poses ; on n'en suit qu'une. On sépare
   clairement les deux jeux de repères :
   - `ecran` (normalisés 0–1) pour dessiner sur la vidéo ;
   - `monde` (mètres, origine aux hanches) pour mesurer les angles. */
function normaliser(res) {
  if (!res || !res.landmarks?.length) return null;
  const ecran = res.landmarks[0];
  const monde = res.worldLandmarks?.[0];
  if (!monde) return null;
  /* La visibilité n'est portée que par les repères écran : on la recopie sur
     les repères monde, que le calcul d'angles utilise. */
  const mondeAvecVisibilite = monde.map((p, i) => ({
    x: p.x, y: p.y, z: p.z,
    visibility: ecran[i]?.visibility ?? 0
  }));
  return { ecran, monde: mondeAvecVisibilite, personnes: res.landmarks.length };
}

export function libererDetecteur() {
  detecteur?.close?.();
  detecteur = null; modeCourant = null; sourceUtilisee = null;
}
