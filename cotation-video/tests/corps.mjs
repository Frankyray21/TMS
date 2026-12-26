/* Un squelette de profil aux angles choisis, pour les essais. */

import { P, AVANCE_OREILLE } from "../js/angles.js";

const rad = d => d * Math.PI / 180;

/**
 * Angles en degrés, à partir de la verticale : tibia et tronc vers l'avant, cuisse vers l'arrière,
 * bras levé vers l'avant du tronc. `caches` : repères mal vus (« GENOU_G », « COUDE_D »…).
 */
export function corps({ tibia = 0, cuisse = 0, tronc = 0, bras = 0, caches = [] } = {}) {
  const pts = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.95 }));
  const poser = (nom, x, { y, z }) => Object.assign(pts[P[nom]], { x, y, z });
  const genou = { y: -0.42 * Math.cos(rad(tibia)), z: 0.42 * Math.sin(rad(tibia)) };
  const hanche = { y: genou.y - 0.44 * Math.cos(rad(cuisse)), z: genou.z - 0.44 * Math.sin(rad(cuisse)) };
  const surTronc = (h, avant = 0) => ({ y: hanche.y - h * Math.cos(rad(tronc)) + avant * Math.sin(rad(tronc)),
                                        z: hanche.z + h * Math.sin(rad(tronc)) + avant * Math.cos(rad(tronc)) });
  /* Tête droite : l'oreille, 20 cm au-dessus des épaules, est déjà un peu devant. */
  const oreille = 0.2 * Math.tan(rad(AVANCE_OREILLE));
  /* Le long du bras, puis de l'avant-bras plié à 80° : la bande la moins cotée. */
  const surBras = (l1, l2) => surTronc(0.5 - l1 * Math.cos(rad(bras)) - l2 * Math.cos(rad(bras + 80)),
                                       l1 * Math.sin(rad(bras)) + l2 * Math.sin(rad(bras + 80)));
  for (const [c, s] of [["G", 1], ["D", -1]]) {
    poser("CHEVILLE_" + c, s * 0.12, { y: 0, z: 0 });
    poser("GENOU_" + c, s * 0.12, genou);
    poser("HANCHE_" + c, s * 0.12, hanche);
    poser("EPAULE_" + c, s * 0.18, surTronc(0.5));
    poser("OREILLE_" + c, s * 0.08, surTronc(0.7, oreille));
    poser("COUDE_" + c, s * 0.2, surBras(0.28, 0));
    poser("POIGNET_" + c, s * 0.2, surBras(0.28, 0.25));
    poser("INDEX_" + c, s * 0.18, surBras(0.28, 0.33));
    poser("AURICULAIRE_" + c, s * 0.22, surBras(0.28, 0.33));
  }
  poser("NEZ", 0, surTronc(0.7, oreille + 0.11));
  for (const nom of caches) pts[P[nom]].visibility = 0.1;
  return pts;
}
