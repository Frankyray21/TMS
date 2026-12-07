/* ============================================================================
   manutention.js — Lecture « manutention » d'une image : les cinq points que
   regarde un préventionniste quand quelqu'un soulève ou dépose une charge

     1. Dos penché            (flexion du tronc)
     2. Torsion du tronc      (épaules tournées par rapport aux hanches)
     3. Bras levés            (charge au-dessus des épaules)
     4. Genoux / dos          (soulever « dos plié, jambes tendues »)
     5. Charge loin du corps  (distance horizontale mains–chevilles)

   Chaque point reçoit un feu : 0 = vert (OK), 1 = jaune (à surveiller),
   2 = rouge (à corriger). Les seuils ne sont pas inventés : chacun cite la
   bande de la méthode publiée dont il vient (REBA, NIOSH). Le module ne
   touche pas au DOM : il est testé seul (tests/manutention.test.mjs).

   Ce n'est pas une cote de plus : REBA et NIOSH restent les méthodes de
   référence de l'outil. C'est leur traduction en mots de terrain, image par
   image, pour voir pendant la lecture ce qui passe au rouge et combien de
   temps.
   ============================================================================ */

import { P, angleEntre } from "./angles.js";

export const FEUX = ["ok", "attention", "corriger"];
export const COULEURS_FEU = ["#16a34a", "#eab308", "#dc2626"];
export const LIBELLES_FEU = ["OK", "À surveiller", "À corriger"];

/* Les seuils, chacun avec sa source. Modifiables ici et nulle part ailleurs. */
export const SEUILS = {
  /* REBA, tronc : 0–20° = 2, 20–60° = 3, > 60° = 4 (Hignett et McAtamney, 2000). */
  dos: { jaune: 20, rouge: 60,
         source: "REBA, bandes du tronc : 20° et 60° (Hignett et McAtamney, 2000)" },
  /* REBA majore le tronc tordu ; l'outil fixe ce seuil à 20° (config.js). En
     dessous de 10°, le décalage épaules–hanches reste dans le bruit de mesure. */
  torsion: { jaune: 10, rouge: 20,
             source: "REBA, majoration « tronc en torsion » (seuil de l'outil : 20°)" },
  /* REBA, bras : 20–45° = 2, 45–90° = 3, > 90° = 4 (au-dessus de l'épaule). */
  bras: { jaune: 45, rouge: 90,
          source: "REBA, bandes du bras : 45° et 90° (au-dessus de l'épaule)" },
  /* Soulever dos plié et jambes tendues : le tronc porte tout le moment de la
     charge. Seuils : tronc au-delà de la bande REBA « 20–60° » (45° = milieu)
     avec des genoux sous la bande REBA « 30–60° ». Accroupi au-delà de 60° :
     majoration REBA des jambes (+2). */
  genoux: { troncPenche: 45, genouTendu: 30, accroupi: 60,
            source: "REBA, jambes : 30° et 60° de flexion du genou ; dos plié jambes tendues" },
  /* NIOSH, distance horizontale H : multiplicateur 25/H, qui vaut 1 jusqu'à
     25 cm, 0,63 à 40 cm et 0 au-delà de 63 cm (Waters et coll., 1993). */
  charge: { jaune: 25, rouge: 40,
            source: "NIOSH révisée, distance horizontale : 25 cm (HM = 1) et 40 cm (HM ≈ 0,6)" }
};

const feu3 = (valeur, { jaune, rouge }) => valeur > rouge ? 2 : valeur > jaune ? 1 : 0;

/** Hauteur d'un bras pour la manutention : l'angle entre le bras et la
    verticale vers le bas (gravité), pas l'axe du tronc. Ce qui compte ici,
    c'est si la charge monte au-dessus des épaules ; quand on se penche pour
    saisir au sol, le bras pend à la verticale et ne doit pas passer au rouge
    (REBA, lui, mesure le bras par rapport au tronc : les deux lectures
    diffèrent volontairement dans ce cas). */
function elevation(image, cote) {
  const pts = image.monde;
  if (pts) {
    const ep = pts[cote === "G" ? P.EPAULE_G : P.EPAULE_D], co = pts[cote === "G" ? P.COUDE_G : P.COUDE_D];
    if (ep && co) {
      /* Repères MediaPipe : y vers le bas. */
      return angleEntre({ x: co.x - ep.x, y: co.y - ep.y, z: (co.z ?? 0) - (ep.z ?? 0) }, { x: 0, y: 1, z: 0 });
    }
  }
  const b = cote === "G" ? image.angles?.brasG : image.angles?.brasD;
  return b ? Math.max(Math.abs(b.flexionBras ?? 0), b.abductionDeg ?? 0) : 0;
}

/* Visibilité minimale pour lire un point en manutention : celle du dessin du
   squelette (0,3). En vue de trois quarts, la jambe du fond est souvent
   masquée ; on lit alors le côté le mieux vu plutôt que de tout écarter. */
const VIS_MIN = 0.3;
const vis = (image, i) => image.ecran?.[i]?.visibility ?? image.monde?.[i]?.visibility ?? 1;
function coteJambeVu(image) {
  const cotes = [["G", [P.HANCHE_G, P.GENOU_G, P.CHEVILLE_G]], ["D", [P.HANCHE_D, P.GENOU_D, P.CHEVILLE_D]]]
    .map(([c, idx]) => [c, Math.min(...idx.map(i => vis(image, i)))])
    .sort((a, b) => b[1] - a[1]);
  return cotes[0][1] >= VIS_MIN ? cotes[0][0] : null;
}

/**
 * Les cinq points pour une image analysée.
 * @param {object} image — une entrée de analyse.images (angles, mesures, ecran)
 * @returns {Array<{cle, nom, valeur, unite, feu, texte, ancre, mesure}>}
 *   `ancre` : repère MediaPipe (ou paire) près duquel poser l'étiquette ;
 *   `mesure` : false quand la valeur n'est pas observable sur cette image.
 */
export function lireManutention(image) {
  const a = image?.angles;
  if (!a) return [];
  const points = [];

  /* 1. Dos */
  const flex = a.tronc?.flexion ?? 0;
  const dosVal = Math.abs(flex);
  const dosFeu = feu3(dosVal, SEUILS.dos);
  points.push({
    cle: "dos", nom: "Dos", valeur: dosVal, unite: "°",
    feu: dosFeu, mesure: true,
    texte: flex < -SEUILS.dos.jaune && flex > -SEUILS.dos.rouge ? "dos en extension"
         : dosFeu === 2 ? "dos très penché" : dosFeu === 1 ? "dos penché" : "dos droit",
    ancre: [P.EPAULE_G, P.EPAULE_D, P.HANCHE_G, P.HANCHE_D]
  });

  /* 2. Torsion */
  const tor = a.tronc?.torsionDeg ?? 0;
  const torFeu = feu3(tor, SEUILS.torsion);
  points.push({
    cle: "torsion", nom: "Torsion", valeur: tor, unite: "°",
    feu: torFeu, mesure: true,
    texte: torFeu ? "tronc tordu" : "épaules face aux hanches",
    ancre: [P.EPAULE_G, P.EPAULE_D]
  });

  /* 3. Bras — le plus levé des deux : en manutention, on porte à deux mains. */
  const eG = elevation(image, "G"), eD = elevation(image, "D");
  const brasVal = Math.max(eG, eD);
  const brasFeu = feu3(brasVal, SEUILS.bras);
  points.push({
    cle: "bras", nom: "Bras", valeur: brasVal, unite: "°",
    feu: brasFeu, mesure: true,
    texte: brasFeu === 2 ? "bras à hauteur d'épaule ou plus haut" : brasFeu === 1 ? "bras levés" : "bras près du corps",
    ancre: eD >= eG ? [P.COUDE_D, P.EPAULE_D] : [P.COUDE_G, P.EPAULE_G]
  });

  /* 4. Genoux — c'est leur rapport avec le dos qui compte en levage. */
  const coteVu = a.jambesObservables !== false ? null : (image.ecran || image.monde ? coteJambeVu(image) : null);
  const genou = coteVu === "G" ? (a.jambes?.flexionGenouG ?? 0)
              : coteVu === "D" ? (a.jambes?.flexionGenouD ?? 0)
              : (a.jambes?.flexionGenou ?? 0);
  const jambesVues = a.jambesObservables !== false || coteVu !== null;
  let genFeu = 0, genTexte = "genoux libres";
  const S = SEUILS.genoux;
  if (jambesVues) {
    if (flex > S.troncPenche && genou < S.genouTendu) { genFeu = 2; genTexte = "dos plié, jambes tendues"; }
    else if (genou > S.accroupi) { genFeu = 1; genTexte = "genoux très fléchis"; }
    else if (genou >= S.genouTendu) { genTexte = "genoux fléchis"; }
  } else genTexte = "jambes hors cadre";
  points.push({
    cle: "genoux", nom: "Genoux", valeur: genou, unite: "°",
    feu: jambesVues ? genFeu : null, mesure: jambesVues,
    texte: genTexte,
    ancre: [coteVu ? (coteVu === "D" ? P.GENOU_D : P.GENOU_G)
                   : a.jambes?.flexionGenouD >= a.jambes?.flexionGenouG ? P.GENOU_D : P.GENOU_G]
  });

  /* 5. Charge loin du corps — distance NIOSH, en cm. */
  const m = image.mesures;
  const H = m?.H;
  const chargeVue = Number.isFinite(H) && (m?.fiable !== false
    || (Math.max(m?.visMains ?? 0) >= VIS_MIN && (m?.visPieds ?? 0) >= VIS_MIN));
  const chFeu = chargeVue ? feu3(H, SEUILS.charge) : null;
  points.push({
    cle: "charge", nom: "Charge", valeur: H ?? null, unite: " cm",
    feu: chFeu, mesure: chargeVue,
    texte: !chargeVue ? "mains ou pieds hors cadre"
         : chFeu === 2 ? "charge loin du corps" : chFeu === 1 ? "charge un peu loin" : "charge près du corps",
    ancre: [P.POIGNET_G, P.POIGNET_D]
  });

  return points;
}

/* ---------- Conseils de terrain, par point ---------- */
export const CONSEILS = {
  dos: "Fléchir les genoux plutôt que le dos ; prendre la charge plus haut (table, palette surélevée).",
  torsion: "Tourner avec les pieds, pas avec le tronc ; rapprocher le point de dépose.",
  bras: "Déposer entre la mi-cuisse et les épaules ; étagère plus basse ou marchepied.",
  genoux: "Plier les genoux, dos droit, charge entre les jambes ; éviter de rester accroupi.",
  charge: "Coller la charge au corps ; s'approcher avant de soulever."
};

/** Durée de chaque image : l'écart jusqu'à la suivante (comme la synthèse REBA). */
function durees(images) {
  if (images.length === 1) return [1];
  const d = images.map((img, k) => k < images.length - 1 ? Math.max(0, images[k + 1].t - img.t) : 0);
  d[d.length - 1] = d[d.length - 2] || 0;
  return d;
}

/**
 * Bilan d'une séquence : pour chaque point, le temps passé en jaune et en
 * rouge, la pire valeur et son instant ; puis ce qui est OK et ce qui est à
 * corriger.
 * @param {object} analyse — { images }
 */
export function bilanManutention(analyse) {
  const images = (analyse?.images || []).filter(i => i.angles && i.fiable !== false);
  if (!images.length) return null;
  const d = durees(images);
  const total = d.reduce((s, x) => s + x, 0);

  const parPoint = {};
  images.forEach((img, k) => {
    for (const p of lireManutention(img)) {
      const b = parPoint[p.cle] ??= { cle: p.cle, nom: p.nom, unite: p.unite,
        secondes: [0, 0, 0], mesurees: 0, pire: null, textes: {} };
      if (p.feu == null) continue;
      b.secondes[p.feu] += d[k];
      b.mesurees += 1;
      if (p.feu > 0) b.textes[p.texte] = (b.textes[p.texte] || 0) + d[k];
      if (!b.pire || p.feu > b.pire.feu || (p.feu === b.pire.feu && p.valeur > b.pire.valeur)) {
        b.pire = { feu: p.feu, valeur: p.valeur, t: img.t, texte: p.texte };
      }
    }
  });

  const points = Object.values(parPoint).map(b => {
    /* Rouge dès qu'un instant passe au rouge ; jaune si l'on reste en jaune
       au moins 10 % du temps observé. Un pic jaune isolé n'est pas un problème. */
    const mesure = b.secondes[0] + b.secondes[1] + b.secondes[2];
    const verdict = !b.mesurees ? null
      : b.secondes[2] > 0 ? 2
      : mesure && b.secondes[1] / mesure >= 0.10 ? 1 : 0;
    const motif = Object.entries(b.textes).sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
    return { ...b, verdict, motif, conseil: CONSEILS[b.cle] };
  });

  return {
    duree: total,
    images: images.length,
    points,
    aCorriger: points.filter(p => p.verdict === 2),
    aSurveiller: points.filter(p => p.verdict === 1),
    ok: points.filter(p => p.verdict === 0),
    sources: Object.fromEntries(Object.entries(SEUILS).map(([k, s]) => [k, s.source]))
  };
}

/** Résumé d'une ligne pour l'instant affiché : « OK : … » et « À corriger : … ». */
export function resumeInstant(points) {
  const ok = points.filter(p => p.feu === 0).map(p => p.texte);
  const mal = points.filter(p => p.feu >= 1).sort((a, b) => b.feu - a.feu);
  return { ok, aCorriger: mal.map(p => ({ texte: p.texte, feu: p.feu })) };
}

/** « 1,4 s » */
export const sec = s => `${(Math.round(s * 10) / 10).toFixed(1).replace(".", ",")} s`;
