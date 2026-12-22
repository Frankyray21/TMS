/* Vérification du parcours d'une vidéo. `node tests/analyse.test.mjs`
   Une vidéo illisible ou lue en partie ne doit jamais passer pour une analyse
   complète. La vidéo est simulée : seuls ses événements comptent ici. */

import { analyserVideo, parcourirVideo, recoter, sautsDePersonne } from "../js/analyse.js";
import { ErreurClaire } from "../js/config.js";
import { sequenceDemo } from "../js/demo.js";

let ok = 0, ko = 0;
const eq = (nom, o, a) => o === a ? ok++ : (ko++, console.error(`  ÉCHEC  ${nom} : ${o} ≠ ${a}`));
const vrai = (nom, c) => c ? ok++ : (ko++, console.error(`  ÉCHEC  ${nom}`));

class FausseVideo extends EventTarget {
  constructor(o) { super(); Object.assign(this, { readyState: 4, error: null, videoWidth: 640, duration: 5, bloqueeA: Infinity }, o); this.t = 0; }
  get seekable() { return { length: 0 }; }
  pause() {}
  get currentTime() { return this.t; }
  set currentTime(t) {
    if (t >= this.bloqueeA) throw new Error("déplacement refusé");
    this.t = t;
    queueMicrotask(() => this.dispatchEvent(new Event("seeked")));
  }
}
const echec = promesse => promesse.then(() => null, e => e);

/* Le téléchargement du moteur est compté : un refus doit tomber avant. */
let telechargements = 0;
globalThis.fetch = async () => { telechargements++; throw new Error("réseau coupé"); };

console.log("Vidéo illisible");
for (const [nom, video] of [
  ["erreur de lecture", new FausseVideo({ readyState: 0, error: { code: 4 } })],
  ["son seul, aucune image", new FausseVideo({ videoWidth: 0 })]]) {
  const e = await echec(analyserVideo(video));
  vrai(`${nom} : refusée avec une raison claire`, e instanceof ErreurClaire && /ne peut pas lire cette vidéo/.test(e.message));
}
const tardive = new FausseVideo({ readyState: 0 });
setTimeout(() => { tardive.error = { code: 4 }; tardive.dispatchEvent(new Event("error")); }, 20);
const debut = performance.now();
vrai("erreur qui arrive après coup : refusée", (await echec(analyserVideo(tardive))) instanceof ErreurClaire);
vrai("sans attendre le délai de 8 s", performance.now() - debut < 2000);
eq("rien n'est téléchargé pour une vidéo refusée", telechargements, 0);

console.log("Moteur introuvable");
const sansReseau = await echec(analyserVideo(new FausseVideo({})));
vrai("la panne est dite en français, avec quoi faire",
     sansReseau instanceof ErreurClaire && /connexion Internet/.test(sansReseau.message));

console.log("Vidéo lue en partie");
const entiere = await parcourirVideo(new FausseVideo({}), { echantillonnage: 2 });
eq("vidéo entière : aucune mention", entiere.arret, undefined);
const partielle = await parcourirVideo(new FausseVideo({ bloqueeA: 2 }), { echantillonnage: 2 });
eq("arrêt signalé : où", partielle.arret?.t, 2);
eq("arrêt signalé : sur combien", partielle.arret?.duree, 5);
vrai("bloquée dès la première image : refusée",
     (await echec(parcourirVideo(new FausseVideo({ bloqueeA: 0 })))) instanceof ErreurClaire);
const arretee = new AbortController(); arretee.abort();
eq("arrêt demandé par la personne : pas une panne",
   (await parcourirVideo(new FausseVideo({ bloqueeA: 0 }), { signal: arretee.signal })).arret, undefined);
eq("la mention survit au changement d'un paramètre",
   recoter({ images: [], params: {}, arret: { t: 2, duree: 5 } }, { chargeKg: 5 }).arret.t, 2);

console.log("Réglages changés après coup");
{
  const a = recoter({ images: [], params: { precision: "full", echantillonnage: 6, chargeKg: 0 } },
                    { precision: "lite", echantillonnage: 15, chargeKg: 5 }).params;
  eq("la charge se change sans refaire l'analyse", a.chargeKg, 5);
  eq("la cadence reste celle de l'analyse", a.echantillonnage, 6);
  eq("la précision aussi", a.precision, "full");
}

console.log("Deux personnes dans l'image");
{
  /* Un cycle de levage simulé, dans une image 16/9. `decale` déplace la personne vers la droite. */
  const seul = sequenceDemo({ fps: 6 });
  const decale = (r, dx) => ({ ...r, ecran: r.ecran.map(p => ({ ...p, x: p.x + dx })) });
  const instants = l => sautsDePersonne(l, 16 / 9).join(" ");
  eq("une personne qui se penche et se relève : rien à signaler", instants(seul), "");
  eq("une personne qui marche à 1,5 m/s : rien à signaler",
     instants(seul.map(r => decale(r, r.t * 1.5 / 1.75 * 0.68 * 9 / 16 - 0.5))), "");
  const saut = seul.map((r, i) => i < 10 ? r : decale(r, 0.25));
  eq("le squelette passe à une personne voisine : l'instant est donné", instants(saut), String(seul[10].t));
  eq("un trou de 2 s dans la détection laisse le temps de se déplacer",
     instants([seul[0], decale({ ...seul[12], t: 2 }, 0.25)]), "");
  eq("les sauts survivent au changement d'un paramètre",
     recoter({ images: [], params: {}, sauts: [1.5] }, { chargeKg: 5 }).sauts.join(), "1.5");
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko ? 1 : 0);
