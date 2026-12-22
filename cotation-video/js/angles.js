/* ============================================================================
   angles.js — Des points du squelette aux angles articulaires

   Entrée  : les 33 repères 3D de MediaPipe Pose (worldLandmarks, en mètres,
             origine au milieu des hanches, y vers le bas).
   Sortie  : les angles dont reba.js a besoin, plus un indice de fiabilité.

   Deux principes tiennent tout le fichier :
   1. Les angles sont mesurés dans le repère du corps, pas dans celui de la
      caméra. Un tronc penché reste penché même si la caméra est de biais.
   2. Le sens « avant » n'est jamais supposé : il est déduit de l'orientation
      du visage. Le sujet peut donc être filmé de face, de dos ou de profil.
   ============================================================================ */

/* Indices des repères MediaPipe Pose. */
export const P = {
  NEZ: 0, OEIL_G: 2, OEIL_D: 5, OREILLE_G: 7, OREILLE_D: 8, BOUCHE_G: 9, BOUCHE_D: 10,
  EPAULE_G: 11, EPAULE_D: 12, COUDE_G: 13, COUDE_D: 14,
  POIGNET_G: 15, POIGNET_D: 16, AURICULAIRE_G: 17, AURICULAIRE_D: 18,
  INDEX_G: 19, INDEX_D: 20,
  HANCHE_G: 23, HANCHE_D: 24, GENOU_G: 25, GENOU_D: 26,
  CHEVILLE_G: 27, CHEVILLE_D: 28, TALON_G: 29, TALON_D: 30, PIED_G: 31, PIED_D: 32
};

/* ---------- Algèbre vectorielle minimale ---------- */
const v  = p => ({ x: p.x, y: p.y, z: p.z ?? 0 });
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const mul = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const milieu = (a, b) => mul(add(a, b), 0.5);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x
});
const norme = a => Math.hypot(a.x, a.y, a.z);
const unite = a => { const n = norme(a); return n < 1e-9 ? { x: 0, y: 0, z: 0 } : mul(a, 1 / n); };
/* Composante de `a` orthogonale à `n` (n unitaire). */
const projPlan = (a, n) => sub(a, mul(n, dot(a, n)));

const DEG = 180 / Math.PI;
const enDeg = rad => rad * DEG;

/** Angle non signé entre deux vecteurs, en degrés (0–180). */
export function angleEntre(a, b) {
  const na = norme(a), nb = norme(b);
  if (na < 1e-9 || nb < 1e-9) return 0;
  return enDeg(Math.acos(Math.min(1, Math.max(-1, dot(a, b) / (na * nb)))));
}

/**
 * Angle signé de `vec` autour de l'axe `ref`, mesuré vers `sens`.
 * Positif quand `vec` penche du côté de `sens`.
 */
function angleSigne(vec, ref, sens) {
  return enDeg(Math.atan2(dot(vec, sens), dot(vec, ref)));
}

/**
 * Écart d'un segment par rapport à un plan, donné par sa normale (0 à 90°).
 * Une projection ne convient pas ici : elle grossit l'écart dès que le segment s'éloigne de son
 * repos, et un bras levé droit devant à 85° passait pour écarté du corps à 45°.
 */
function angleHorsPlan(vec, normale) {
  const n = norme(vec);
  return n < 1e-9 ? 0 : enDeg(Math.asin(Math.min(1, Math.abs(dot(vec, normale)) / n)));
}

/** Angle intérieur en B dans la chaîne A–B–C (180° = segment tendu). */
export function angleArticulaire(a, b, c) {
  return angleEntre(sub(a, b), sub(c, b));
}

/* ---------- Repère du corps -------------------------------------------------
   On construit un trièdre attaché au tronc : haut (hanches → épaules),
   droite (épaule gauche → épaule droite) et avant (produit vectoriel, dont le
   signe est fixé par la direction du visage). Tous les angles s'y rapportent.
---------------------------------------------------------------------------- */
export function repereDuCorps(pts) {
  const epauleG = v(pts[P.EPAULE_G]), epauleD = v(pts[P.EPAULE_D]);
  const hancheG = v(pts[P.HANCHE_G]), hancheD = v(pts[P.HANCHE_D]);
  const midEpaules = milieu(epauleG, epauleD);
  const midHanches = milieu(hancheG, hancheD);

  const haut = unite(sub(midEpaules, midHanches));       // axe du tronc
  const axeEpaules = sub(epauleD, epauleG);
  const droite = unite(projPlan(axeEpaules, haut));      // orthogonal au tronc

  /* Deux « avant » possibles ; on garde celui vers lequel regarde la tête. */
  let avant = unite(cross(droite, haut));
  const tete = sub(milieu(v(pts[P.OREILLE_G]), v(pts[P.OREILLE_D])), midEpaules);
  const nez = sub(v(pts[P.NEZ]), midEpaules);
  const versage = projPlan(sub(nez, mul(unite(tete), dot(nez, unite(tete)))), haut);
  const sens = dot(versage, avant) < 0 ? -1 : 1;
  avant = mul(avant, sens);

  /* Verticale gravitaire : dans le repère MediaPipe, y croît vers le bas. */
  const vertical = { x: 0, y: -1, z: 0 };

  return { haut, droite, avant, sens, vertical, midEpaules, midHanches, axeEpaules,
           axeHanches: sub(hancheD, hancheG) };
}

/* ---------- Tronc ---------- */
export function anglesTronc(pts, R) {
  const T = sub(R.midEpaules, R.midHanches);

  /* Flexion mesurée par rapport à la verticale, dans le plan sagittal. L'avant horizontal vient de
     la ligne des épaules : tiré de l'avant du tronc, il se retournerait passé 90°, et un dos plié à
     100° se lirait comme un dos cambré. */
  const droiteH = unite(projPlan(R.droite, R.vertical));
  const avantH = mul(unite(cross(droiteH, R.vertical)), R.sens);
  const flexion = angleSigne(T, R.vertical, avantH);

  /* Inclinaison latérale : ce qui sort du plan sagittal. Les épaules tournent avec le dos : sur leur
     seule ligne, un dos penché et tordu paraissait aussi incliné, et un dos penché et vraiment incliné
     ne le paraissait plus. Les hanches seules tremblent trop de profil, où l'une cache l'autre. Le plan
     est donc pris à mi-chemin des deux lignes. */
  const hanchesH = unite(projPlan(R.axeHanches, R.vertical));
  const inclinaisonDeg = angleHorsPlan(T, unite(add(droiteH, hanchesH)));

  /* Torsion : décalage entre la ligne des épaules et celle des hanches, vues dans l'axe du tronc.
     Vue du dessus, la torsion disparaît quand le dos est plié : c'est là qu'elle est la plus dure. */
  const torsionDeg = angleEntre(projPlan(R.axeEpaules, R.haut), projPlan(R.axeHanches, R.haut));

  return { flexion, inclinaisonDeg, torsionDeg };
}

/* ---------- Cou ----------
   REBA mesure le cou par rapport au tronc, pas à la verticale.

   Tête droite, l'oreille n'est pas au-dessus de l'épaule : elle est un peu devant. Relevé avec le
   moteur de pose sur 16 personnes, tête droite : 13° en moyenne, de -1 à 21°. Sans correction, 12 de
   ces têtes droites passaient pour penchées dans RULA, et 11 têtes renversées de 20° pour droites.
   L'outil retire donc 10° : assez pour ramener la tête droite près de 0. Voir le README. */
export const AVANCE_OREILLE = 10;
/* La ligne de la bouche aux yeux part aussi vers l'avant : 13° en moyenne, sur les mêmes personnes. */
const AVANCE_VISAGE = 13;

export function anglesCou(pts, R) {
  const tete = sub(milieu(v(pts[P.OREILLE_G]), v(pts[P.OREILLE_D])), R.midEpaules);
  let flexion = angleSigne(tete, R.haut, R.avant) - AVANCE_OREILLE;
  /* Nuque pliée vers l'arrière : c'est le score le plus fort de RULA. L'oreille seule recule déjà chez
     certaines têtes droites. Il faut que le visage se lève aussi, et l'on garde le plus petit angle. */
  const visage = sub(milieu(v(pts[P.OEIL_G]), v(pts[P.OEIL_D])), milieu(v(pts[P.BOUCHE_G]), v(pts[P.BOUCHE_D])));
  if (flexion < 0 && norme(visage) > 1e-3)
    flexion = Math.min(0, Math.max(flexion, angleSigne(visage, R.haut, R.avant) - AVANCE_VISAGE));
  const inclinaisonDeg = angleHorsPlan(tete, R.droite);

  /* Torsion : le regard part-il de côté par rapport aux épaules ? */
  const axeOreilles = sub(v(pts[P.OREILLE_D]), v(pts[P.OREILLE_G]));
  const torsionDeg = angleEntre(projPlan(axeOreilles, R.haut), projPlan(R.axeEpaules, R.haut));

  return { flexion, inclinaisonDeg, torsionDeg };
}

/* ---------- Jambes ---------- */

/* Assis ou accroupi ? Dans les deux cas, les hanches sont à la hauteur des genoux. Sans siège, le
   poids du corps doit tomber au-dessus des pieds, sinon la personne tombe : s'il tombe loin derrière
   les chevilles, c'est qu'un siège le porte. Parts du poids et centres des segments : Winter,
   « Biomechanics and Motor Control of Human Movement », table 4.1 (tête, bras et tronc 67,8 % du
   poids, à 62,6 % du trajet hanche-épaule ; cuisses 20 %, à 43,3 % ; jambes et pieds 12,2 %, à 60,6 %).
   Le seuil, lui, est celui de l'outil : un cinquième de la longueur de la jambe, soit environ 17 cm. */
const SEUIL_SIEGE = 0.2;

/** De combien le poids du corps tombe derrière les chevilles, rapporté à la longueur de la jambe. */
function reculDuPoids(epaules, hanches, genoux, chevilles) {
  const sur = (a, b, part) => add(a, mul(sub(b, a), part));
  const poids = [[sur(hanches, epaules, 0.626), 0.678], [sur(hanches, genoux, 0.433), 0.2], [sur(genoux, chevilles, 0.606), 0.122]]
    .reduce((somme, [centre, part]) => add(somme, mul(centre, part)), { x: 0, y: 0, z: 0 });
  const avant = unite(projPlan(sub(genoux, hanches), { x: 0, y: -1, z: 0 }));
  return dot(sub(chevilles, poids), avant)
    / Math.max(0.15, norme(sub(genoux, hanches)) + norme(sub(chevilles, genoux)));
}

/* Hanche, genou et cheville d'une même jambe. */
const JAMBES = {
  G: [P.HANCHE_G, P.GENOU_G, P.CHEVILLE_G],
  D: [P.HANCHE_D, P.GENOU_D, P.CHEVILLE_D]
};

export function anglesJambes(pts, R, seuil = 0.5) {
  const flexionG = 180 - angleArticulaire(v(pts[P.HANCHE_G]), v(pts[P.GENOU_G]), v(pts[P.CHEVILLE_G]));
  const flexionD = 180 - angleArticulaire(v(pts[P.HANCHE_D]), v(pts[P.GENOU_D]), v(pts[P.CHEVILLE_D]));

  /* Appui : on compare la hauteur des deux chevilles, rapportée à la longueur
     de la jambe pour rester indépendant de la taille du sujet. */
  const chevilleG = v(pts[P.CHEVILLE_G]), chevilleD = v(pts[P.CHEVILLE_D]);
  const longueurJambe = Math.max(0.15, norme(sub(v(pts[P.HANCHE_G]), chevilleG)));
  const denivele = Math.abs(chevilleG.y - chevilleD.y) / longueurJambe;

  /* De profil, une jambe cache l'autre. Celle qu'on voit suffit pour mesurer le genou ; celle qu'on
     devine ne compte pas, et l'appui sur un seul pied ne se juge que si on voit les deux. */
  const vues = Object.keys(JAMBES).filter(c => JAMBES[c].every(i => (pts[i].visibility ?? 1) >= seuil));
  const appuiBilateral = denivele < 0.15 || vues.length === 1;
  const flexions = { G: flexionG, D: flexionD };
  const flexionGenou = Math.max(...(vues.length ? vues : ["G", "D"]).map(c => flexions[c]));

  /* Hanches et genoux à peu près à la même hauteur, genoux fléchis : la personne est assise ou
     accroupie. L'image ne montre pas toujours le siège, donc l'interface pose la question. En
     attendant la réponse, seul un poids porté loin derrière les pieds se lit « assis » : le doute
     reste du côté accroupi, qui cote plus haut.
     Assis, pieds avancés sur des pédales, le genou ne plie que de 30 à 60°. Sous 30°, REBA n'ajoute
     rien aux jambes : la réponse n'y changerait rien. On garde 5° de marge. */
  const genoux = milieu(v(pts[P.GENOU_G]), v(pts[P.GENOU_D]));
  const hanchesBasses = (Math.abs(genoux.y - R.midHanches.y) / longueurJambe < 0.25) && flexionGenou > 25;
  const recul = reculDuPoids(R.midEpaules, R.midHanches, genoux, milieu(chevilleG, chevilleD));

  return {
    flexionGenou,
    flexionGenouG: flexionG, flexionGenouD: flexionD,
    appuiBilateral, hanchesBasses, assis: hanchesBasses && recul > SEUIL_SIEGE, recul, denivele
  };
}

/* ---------- Membre supérieur ----------
   Coté séparément à gauche et à droite : REBA s'applique à un côté à la fois. */
export function anglesBras(pts, R, cote /* 'G' | 'D' */) {
  const g = cote === "G";
  const epaule  = v(pts[g ? P.EPAULE_G  : P.EPAULE_D]);
  const coude   = v(pts[g ? P.COUDE_G   : P.COUDE_D]);
  const poignet = v(pts[g ? P.POIGNET_G : P.POIGNET_D]);
  const index   = v(pts[g ? P.INDEX_G   : P.INDEX_D]);
  const auric   = v(pts[g ? P.AURICULAIRE_G : P.AURICULAIRE_D]);

  const bas = mul(R.haut, -1);                       // bras au repos = vers le bas

  /* Bras : flexion sagittale (positive vers l'avant) et abduction latérale. Au-dessus de l'épaule,
     c'est l'angle avec le bras au repos : un bras levé de côté à 95° n'est pas à 180°. */
  const U = sub(coude, epaule);
  const flexionBras = dot(U, bas) < 0 ? angleEntre(U, bas) : angleSigne(U, bas, R.avant);
  const abductionDeg = angleHorsPlan(U, R.droite);

  /* Avant-bras : angle du coude, 180° = tendu → on renvoie la flexion. */
  const flexionCoude = 180 - angleArticulaire(epaule, coude, poignet);

  /* Poignet : la main va du poignet au milieu des jointures de l'index et de l'auriculaire.
     Fléchir ou étendre la sort du plan de la paume ; dévier la couche dans ce plan, vers l'un des
     deux doigts. Les axes sont unitaires : sinon la longueur de l'avant-bras gonfle l'angle. */
  const F = unite(sub(poignet, coude));
  const main = sub(milieu(index, auric), poignet);
  const versIndex = unite(projPlan(sub(index, auric), F));
  const versPaume = mul(cross(F, versIndex), g ? -R.sens : R.sens);
  const flexionPoignet = angleSigne(main, F, versPaume);
  const deviationDeg = angleHorsPlan(main, versIndex);

  /* RULA majore l'avant-bras qui travaille en travers du corps ou nettement
     à l'écart. On compare la position latérale du poignet à celle de l'épaule,
     dans le repère du corps : signe opposé = la main a croisé l'axe médian. */
  const latPoignet = dot(sub(poignet, R.midEpaules), R.droite);
  const latEpaule  = dot(sub(epaule,  R.midEpaules), R.droite);
  const croiseAxe  = latEpaule !== 0 && Math.sign(latPoignet) !== Math.sign(latEpaule)
                     && Math.abs(latPoignet) > Math.abs(latEpaule) * 0.3;
  const ecarte     = Math.abs(latPoignet) > Math.abs(latEpaule) * 1.6;
  const horsAxe    = croiseAxe || ecarte;

  return {
    cote,
    flexionBras, abductionDeg,
    flexionCoude, horsAxe,
    flexionPoignet, deviationDeg
  };
}

/* ---------- Fiabilité ----------
   MediaPipe donne une visibilité par repère. Un angle calculé sur un point
   masqué ne vaut rien : on préfère écarter l'image que coter dans le vide. */
const GROUPES_CRITIQUES = {
  tronc:  [P.EPAULE_G, P.EPAULE_D, P.HANCHE_G, P.HANCHE_D],
  cou:    [P.OREILLE_G, P.OREILLE_D, P.EPAULE_G, P.EPAULE_D],
  brasG:  [P.EPAULE_G, P.COUDE_G, P.POIGNET_G],
  brasD:  [P.EPAULE_D, P.COUDE_D, P.POIGNET_D]
};

/** `cote` : le bras qu'on évalue. L'autre, bien visible, ne dit rien de celui-là. Sans côté : le mieux vu. */
export function evaluerFiabilite(pts, seuil = 0.5, cote = null) {
  const visibilite = {};
  for (const [nom, idx] of Object.entries(GROUPES_CRITIQUES)) {
    visibilite[nom] = Math.min(...idx.map(i => pts[i]?.visibility ?? 0));
  }
  /* Une jambe entière bien vue suffit : de profil, l'autre est derrière. */
  visibilite.jambes = Math.max(...Object.values(JAMBES).map(idx => Math.min(...idx.map(i => pts[i]?.visibility ?? 0))));
  const bras = cote ? visibilite["bras" + cote] : Math.max(visibilite.brasG, visibilite.brasD);
  const global = Math.min(visibilite.tronc, bras);
  return {
    visibilite, global,
    fiable: global >= seuil,             // le tronc et le bras évalué au minimum
    jambesFiables: visibilite.jambes >= seuil
  };
}

/* ---------- Point d'entrée ---------- */

/**
 * Extrait tous les angles d'une pose.
 * @param {Array} pts — worldLandmarks (33 points)
 * @param {object} opts — { cote: 'auto'|'G'|'D', seuilTorsion, seuilInclinaison }
 */
export function extraireAngles(pts, opts = {}) {
  const { seuilTorsion = 20, seuilInclinaison = 12, seuilDeviation = 15, seuilVisibilite = 0.5 } = opts;
  const R = repereDuCorps(pts);

  const tronc = anglesTronc(pts, R);
  const cou = anglesCou(pts, R);
  const jambes = anglesJambes(pts, R, seuilVisibilite);
  const brasG = anglesBras(pts, R, "G");
  const brasD = anglesBras(pts, R, "D");

  /* Côté retenu. En automatique, la visibilité prime sur l'amplitude : coter le
     bras le plus levé n'a aucun sens s'il est hors champ, ses angles ne sont
     alors que du bruit d'extrapolation. */
  let choisi = opts.cote;
  if (!choisi || choisi === "auto") {
    const { brasG: vG, brasD: vD } = evaluerFiabilite(pts).visibilite;
    const unSeulVu = (vG >= seuilVisibilite) !== (vD >= seuilVisibilite);
    if (unSeulVu || Math.abs(vG - vD) > 0.25) choisi = vD > vG ? "D" : "G";
    else choisi = Math.abs(brasD.flexionBras) >= Math.abs(brasG.flexionBras) ? "D" : "G";
  }
  const bras = choisi === "G" ? brasG : brasD;
  const fiabilite = evaluerFiabilite(pts, seuilVisibilite, choisi);

  /* Les jambes sont le segment le plus souvent hors cadre : un plan taille
     coupe genoux et chevilles, et le détecteur les extrapole quand même. Un
     angle de genou inventé fait monter la cote REBA sans que rien ne l'indique,
     donc on marque le cas plutôt que de le laisser passer. */
  const jambesObservables = fiabilite.jambesFiables;

  return {
    repere: R, fiabilite, cote: choisi, jambesObservables,
    tronc, cou, jambes, bras, brasG, brasD,
    /* Traduit en entrées REBA. Les paramètres non observables (charge, prise,
       activité) sont laissés à l'appelant : ils viennent de l'opérateur. */
    versREBA: {
      tronc: {
        flexion: tronc.flexion,
        torsion: tronc.torsionDeg > seuilTorsion,
        inclinaison: tronc.inclinaisonDeg > seuilInclinaison
      },
      cou: {
        flexion: cou.flexion,
        torsion: cou.torsionDeg > seuilTorsion,
        inclinaison: cou.inclinaisonDeg > seuilInclinaison
      },
      jambes: {
        appuiBilateral: jambes.appuiBilateral,
        flexionGenou: jambes.flexionGenou,
        assis: jambes.assis
      },
      bras: {
        flexion: bras.flexionBras,
        abduction: bras.abductionDeg > 45
      },
      avantBras: { flexion: bras.flexionCoude },
      poignet: {
        flexion: bras.flexionPoignet,
        deviation: bras.deviationDeg > seuilDeviation
      }
    }
  };
}
