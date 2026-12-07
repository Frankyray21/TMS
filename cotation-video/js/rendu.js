/* ============================================================================
   rendu.js — Dessin du squelette, de la jauge et de la chronologie

   Règle qui traverse tout le fichier : la couleur ne voyage jamais seule.
   L'échelle vert-jaune-orange-rouge est indiscernable pour une partie des
   daltoniens (l'écart orange/jaune tombe à ΔE 0,6 en deutéranopie), donc
   chaque élément coloré porte aussi son chiffre ou son nom.
   ============================================================================ */

import { severite, ETIQUETTES_SEVERITE, NIVEAUX } from "./reba.js";
import { P } from "./angles.js";

/* Les quatre teintes de sévérité, et les cinq du niveau REBA. */
export const COULEURS = ["#16a34a", "#eab308", "#f97316", "#dc2626"];
export const COULEURS_NIVEAU = { vert: "#16a34a", jaune: "#eab308", orange: "#f97316", rouge: "#dc2626" };

/* Les os dessinés, chacun rattaché au segment REBA qui le cote. */
const OS = [
  [P.EPAULE_G, P.EPAULE_D, "tronc"], [P.HANCHE_G, P.HANCHE_D, "tronc"],
  [P.EPAULE_G, P.HANCHE_G, "tronc"], [P.EPAULE_D, P.HANCHE_D, "tronc"],
  [P.EPAULE_G, P.COUDE_G, "brasG"], [P.COUDE_G, P.POIGNET_G, "avantBrasG"],
  [P.EPAULE_D, P.COUDE_D, "brasD"], [P.COUDE_D, P.POIGNET_D, "avantBrasD"],
  [P.POIGNET_G, P.INDEX_G, "poignetG"], [P.POIGNET_D, P.INDEX_D, "poignetD"],
  [P.HANCHE_G, P.GENOU_G, "jambes"], [P.GENOU_G, P.CHEVILLE_G, "jambes"],
  [P.HANCHE_D, P.GENOU_D, "jambes"], [P.GENOU_D, P.CHEVILLE_D, "jambes"],
  [P.CHEVILLE_G, P.PIED_G, "jambes"], [P.CHEVILLE_D, P.PIED_D, "jambes"]
];

/* Le cou n'est pas dans OS : il relie deux milieux, pas deux repères. */
function osDuCou(pts) {
  return {
    a: { x: (pts[P.EPAULE_G].x + pts[P.EPAULE_D].x) / 2, y: (pts[P.EPAULE_G].y + pts[P.EPAULE_D].y) / 2 },
    b: { x: (pts[P.OREILLE_G].x + pts[P.OREILLE_D].x) / 2, y: (pts[P.OREILLE_G].y + pts[P.OREILLE_D].y) / 2 }
  };
}

/** Distance d'un point au segment [a,b], en coordonnées écran. */
function distanceAuSegment(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const long2 = dx * dx + dy * dy;
  const k = long2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / long2));
  return Math.hypot(px - (a.x + k * dx), py - (a.y + k * dy));
}

/**
 * Quel os se trouve sous ce point ? Sert à rendre le squelette cliquable :
 * le dessin est la partie la plus lisible de l'analyse, autant qu'on puisse
 * l'interroger directement plutôt que de chercher la ligne correspondante
 * dans le tableau.
 *
 * @returns {string|null} la clé de l'os ('tronc', 'brasD', 'cou'…)
 */
export function osAuPoint(image, px, py, { largeur, hauteur, tolerance = 16 } = {}) {
  if (!image?.ecran) return null;
  const pts = image.ecran;
  const ecran = i => ({ x: pts[i].x * largeur, y: pts[i].y * hauteur });
  let meilleur = null;

  const cou = osDuCou(pts);
  const dCou = distanceAuSegment(px, py, { x: cou.a.x * largeur, y: cou.a.y * hauteur },
                                          { x: cou.b.x * largeur, y: cou.b.y * hauteur });
  if (dCou <= tolerance) meilleur = { nom: "cou", d: dCou };

  for (const [a, b, nom] of OS) {
    if ((pts[a]?.visibility ?? 1) < 0.3 || (pts[b]?.visibility ?? 1) < 0.3) continue;
    const d = distanceAuSegment(px, py, ecran(a), ecran(b));
    if (d <= tolerance && (!meilleur || d < meilleur.d)) meilleur = { nom, d };
  }
  return meilleur?.nom ?? null;
}

/** Le segment REBA qui donne sa couleur à chaque os. */
function severiteDesOs(image) {
  const s = image.resultat.segments;
  const cote = image.angles.cote;                 // côté effectivement coté
  /* Chaque segment porte son propre maximum : les échelles diffèrent d'un
     segment à l'autre, et d'une méthode à l'autre. */
  const sev = nom => s[nom] ? severite(s[nom].cote, s[nom].max) : null;
  const brasSev = sev("bras");
  const avantSev = sev("avantBras");
  const poignetSev = sev("poignet");
  /* Le côté non coté est dessiné en gris : REBA ne le note pas, l'afficher
     coloré laisserait croire à une mesure qui n'a pas été faite. */
  const autre = null;
  return {
    tronc: sev("tronc"),
    jambes: sev("jambes"),
    cou: sev("cou"),
    brasG: cote === "G" ? brasSev : autre, brasD: cote === "D" ? brasSev : autre,
    avantBrasG: cote === "G" ? avantSev : autre, avantBrasD: cote === "D" ? avantSev : autre,
    poignetG: cote === "G" ? poignetSev : autre, poignetD: cote === "D" ? poignetSev : autre
  };
}

/**
 * Dessine le squelette sur un canvas déjà dimensionné à la vidéo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} image — une entrée de analyse.images
 */
export function dessinerSquelette(ctx, image, { largeur, hauteur, epaisseur = 1, selection = null } = {}) {
  if (!image?.ecran) return;
  const pts = image.ecran;
  const sev = severiteDesOs(image);
  const X = i => pts[i].x * largeur;
  const Y = i => pts[i].y * hauteur;
  const ep = Math.max(3, Math.min(largeur, hauteur) * 0.008) * epaisseur;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  /* Cou : du milieu des épaules au milieu des oreilles. */
  const mx = (X(P.EPAULE_G) + X(P.EPAULE_D)) / 2, my = (Y(P.EPAULE_G) + Y(P.EPAULE_D)) / 2;
  const tx = (X(P.OREILLE_G) + X(P.OREILLE_D)) / 2, ty = (Y(P.OREILLE_G) + Y(P.OREILLE_D)) / 2;
  trait(ctx, mx, my, tx, ty, sev.cou, ep, selection === "cou");

  for (const [a, b, nom] of OS) {
    if ((pts[a]?.visibility ?? 1) < 0.3 || (pts[b]?.visibility ?? 1) < 0.3) continue;
    trait(ctx, X(a), Y(a), X(b), Y(b), sev[nom], ep, selection === nom);
  }

  /* Articulations : un point blanc cerclé, lisible sur n'importe quel fond. */
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "rgba(0,0,0,.55)";
  ctx.lineWidth = Math.max(1, ep * 0.22);
  for (const i of [P.EPAULE_G, P.EPAULE_D, P.COUDE_G, P.COUDE_D, P.POIGNET_G, P.POIGNET_D,
                   P.HANCHE_G, P.HANCHE_D, P.GENOU_G, P.GENOU_D, P.CHEVILLE_G, P.CHEVILLE_D]) {
    if ((pts[i]?.visibility ?? 1) < 0.3) continue;
    ctx.beginPath();
    ctx.arc(X(i), Y(i), ep * 0.42, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

function trait(ctx, x1, y1, x2, y2, severite, ep, choisi = false) {
  /* Le segment sélectionné reçoit un halo clair : la fiche ouverte doit se
     rattacher visuellement à l'os cliqué, sinon c'est juste une bulle. */
  if (choisi) {
    ctx.strokeStyle = "rgba(255,255,255,.9)";
    ctx.lineWidth = ep + Math.max(6, ep * 1.4);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  /* Contour sombre : garde le trait lisible sur un fond clair comme sur un
     fond sombre, sans dépendre de la seule teinte. */
  ctx.strokeStyle = "rgba(0,0,0,.45)";
  ctx.lineWidth = ep + Math.max(2, ep * 0.5);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

  ctx.strokeStyle = severite === null ? "rgba(226,232,240,.55)" : COULEURS[severite];
  ctx.lineWidth = ep;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

/* ---------- Jauge ---------- */

/** Arc de progression + chiffre. Le chiffre est l'information ; l'arc l'illustre. */
export function dessinerJauge(svg, valeur, risque, echelle = { min: 1, max: 15 }, texte = null) {
  const etendue = Math.max(1, echelle.max - echelle.min);
  const pct = Math.max(0, Math.min(1, (valeur - echelle.min) / etendue));
  const arc = svg.querySelector(".jauge-arc");
  const val = svg.querySelector(".jauge-valeur");
  const circonference = 2 * Math.PI * 42;
  arc.style.strokeDasharray = `${pct * circonference} ${circonference}`;
  arc.style.stroke = COULEURS_NIVEAU[risque.couleur];
  val.textContent = texte ?? valeur;
  /* Un indice à virgule ou un « ∞ » ne tient pas dans le corps prévu pour un
     entier de deux chiffres : on rétrécit plutôt que de laisser déborder. */
  val.style.fontSize = String(val.textContent).length > 2 ? "1.7rem" : "";
  val.style.fill = COULEURS_NIVEAU[risque.couleur];
}

/* ---------- Chronologie ----------
   Une courbe du score dans le temps, sur les bandes des cinq niveaux REBA.
   C'est là que se lit ce qu'une cote isolée ne dit pas : combien de temps la
   posture reste en zone rouge, et où se situe le pire instant du cycle.
---------------------------------------------------------------------------- */

/**
 * Le curseur de lecture. Il dit « vous êtes ici » : c'est le repère qu'on
 * cherche des yeux en permanence, il doit se voir sans qu'on le cherche.
 *
 * Trois traits plutôt qu'un : un halo sombre pour détacher le curseur de la
 * courbe et des bandes de niveau, qui sont claires par endroits ; le trait
 * clair par-dessus ; une tête en haut, parce qu'un trait fin qui traverse une
 * bande de couleur se perd, alors qu'une tête pleine reste repérable.
 *
 * Le décalage d'un demi-pixel est ce qui rend le trait net : sans lui, un
 * trait de largeur impaire tombe à cheval sur deux pixels et le navigateur
 * l'affiche deux fois plus pâle sur deux fois plus large.
 */
const TETE = 5;

function curseurLecture(ctx, px, L, H) {
  /* Aux deux extrémités, une tête centrée sur la position exacte serait rognée
     par le bord du canevas et le curseur deviendrait un moignon — précisément
     là où on le cherche, au début et à la fin de la séquence. On la rentre de
     sa demi-largeur : l'écart vaut cinq pixels, et seulement aux extrêmes. */
  const x = Math.round(Math.min(Math.max(px, TETE), L - TETE)) + 0.5;

  ctx.strokeStyle = "rgba(10,14,23,.75)";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.moveTo(x - TETE, 0); ctx.lineTo(x + TETE, 0); ctx.lineTo(x, 7);
  ctx.closePath(); ctx.fill();
}

export function dessinerChronologie(canvas, analyse, { curseur = null, niveaux = NIVEAUX } = {}) {
  const ctx = canvas.getContext("2d");
  const r = window.devicePixelRatio || 1;
  const L = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = L * r; canvas.height = H * r;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  ctx.clearRect(0, 0, L, H);

  const images = analyse.images;
  if (!images.length) return;
  const tMax = Math.max(...images.map(i => i.t)) || 1;
  const ech = images[0].resultat.echelle || { min: 1, max: 15 };
  const etendue = Math.max(1, ech.max - ech.min);
  const x = t => (t / tMax) * (L - 2) + 1;
  const y = v => H - ((v - ech.min) / etendue) * (H - 10) - 5;

  /* Bandes de niveau en fond, très discrètes. */
  for (const n of niveaux) {
    ctx.fillStyle = COULEURS_NIVEAU[n.couleur] + "1f";
    const y1 = y(Math.min(ech.max, n.max + 0.5)), y2 = y(Math.max(ech.min, n.min - 0.5));
    ctx.fillRect(0, y1, L, Math.max(1, y2 - y1));
  }

  /* Aire sous la courbe, puis la courbe. */
  ctx.beginPath();
  ctx.moveTo(x(images[0].t), H);
  images.forEach(i => ctx.lineTo(x(i.t), y(i.resultat.score)));
  ctx.lineTo(x(images[images.length - 1].t), H);
  ctx.closePath();
  ctx.fillStyle = "rgba(148,163,184,.18)";
  ctx.fill();

  ctx.beginPath();
  images.forEach((i, k) => k ? ctx.lineTo(x(i.t), y(i.resultat.score)) : ctx.moveTo(x(i.t), y(i.resultat.score)));
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 2;
  ctx.stroke();

  /* Les images écartées : marquées, jamais silencieusement effacées. */
  ctx.fillStyle = "rgba(100,116,139,.5)";
  images.forEach(i => { if (!i.fiable) ctx.fillRect(x(i.t) - 1, H - 4, 2, 4); });

  /* Le pire instant. */
  const pire = analyse.synthese?.pire;
  if (pire) {
    const px = x(pire.t), py = y(pire.score);
    const n = niveaux.find(n => pire.score >= n.min && pire.score <= n.max) || niveaux[niveaux.length - 1];
    ctx.strokeStyle = COULEURS_NIVEAU[n.couleur];
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, H); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
  }

  if (curseur != null) curseurLecture(ctx, x(curseur), L, H);
}

/**
 * En mode NIOSH, la chronologie ne montre pas une cote mais la hauteur des
 * mains : c'est ce qui permet de repérer d'un coup d'œil la saisie et la dépose,
 * les deux instants que la méthode demande.
 */
export function dessinerHauteurMains(canvas, analyse, { curseur = null, origine = null, destination = null } = {}) {
  const ctx = canvas.getContext("2d");
  const r = window.devicePixelRatio || 1;
  const L = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = L * r; canvas.height = H * r;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  ctx.clearRect(0, 0, L, H);

  const pts = analyse.images.filter(i => i.mesures);
  if (!pts.length) return;
  const tMax = Math.max(...pts.map(i => i.t)) || 1;
  const vMax = Math.max(100, ...pts.map(i => i.mesures.V)) * 1.1;
  const x = t => (t / tMax) * (L - 2) + 1;
  const y = v => H - (v / vMax) * (H - 14) - 7;

  /* Repère des 75 cm : la hauteur où le multiplicateur vertical vaut 1. */
  ctx.strokeStyle = "rgba(34,197,94,.45)";
  ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, y(75)); ctx.lineTo(L, y(75)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(148,163,184,.9)";
  ctx.font = "11px Barlow, sans-serif";
  ctx.fillText("75 cm · hauteur optimale", 6, y(75) - 5);

  ctx.beginPath();
  pts.forEach((i, k) => k ? ctx.lineTo(x(i.t), y(i.mesures.V)) : ctx.moveTo(x(i.t), y(i.mesures.V)));
  ctx.strokeStyle = "#94a2b8"; ctx.lineWidth = 2; ctx.stroke();

  for (const [t, libelle, couleur] of [[origine, "origine", "#f97316"], [destination, "destination", "#22c55e"]]) {
    if (t == null) continue;
    const proche = pts.reduce((a, b) => Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a);
    const px = x(t), py = y(proche.mesures.V);
    ctx.strokeStyle = couleur; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, H); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = couleur; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = couleur; ctx.font = "600 11px 'Barlow Condensed', sans-serif";
    ctx.fillText(libelle, Math.min(L - 60, px + 7), 13);
  }

  if (curseur != null) curseurLecture(ctx, x(curseur), L, H);
}

/** L'image analysée la plus proche d'un instant donné. */
export function imageALInstant(analyse, t) {
  if (!analyse?.images?.length) return null;
  let meilleure = analyse.images[0], ecart = Infinity;
  for (const i of analyse.images) {
    const d = Math.abs(i.t - t);
    if (d < ecart) { ecart = d; meilleure = i; }
  }
  return meilleure;
}

export { ETIQUETTES_SEVERITE };

/* ---------- Étiquettes « manutention » sur la vidéo ----------
   Comme sur un retour vidéo d'entraînement : l'angle s'affiche à côté de
   l'articulation, dans une pastille dont la bordure prend le feu du point
   (vert, jaune, rouge). Le texte porte toujours le nom et le chiffre : la
   couleur ne voyage jamais seule.
---------------------------------------------------------------------------- */
const COUL_FEU = ["#16a34a", "#eab308", "#dc2626"];

export function dessinerEtiquettesManutention(ctx, image, points, { largeur, hauteur } = {}) {
  if (!image?.ecran || !points?.length) return;
  const pts = image.ecran;
  const taille = Math.max(11, Math.min(16, Math.min(largeur, hauteur) * 0.026));
  ctx.font = `600 ${taille}px "Barlow Condensed", "Barlow", system-ui, sans-serif`;
  ctx.textBaseline = "middle";
  const hPast = taille * 1.7, marge = 6;

  /* Position de chaque étiquette : à droite de l'ancre, à gauche si ça déborde. */
  const etiquettes = [];
  for (const p of points) {
    if (!p.mesure || p.feu == null) continue;
    /* Repère peu visible (bras du fond) : la valeur est quand même mesurée,
       on pose l'étiquette sur la position estimée plutôt que de la taire. */
    let visibles = p.ancre.filter(i => (pts[i]?.visibility ?? 1) >= 0.3);
    if (!visibles.length) visibles = p.ancre.filter(i => pts[i]);
    if (!visibles.length) continue;
    const ax = visibles.reduce((s, i) => s + pts[i].x, 0) / visibles.length * largeur;
    const ay = visibles.reduce((s, i) => s + pts[i].y, 0) / visibles.length * hauteur;
    const texte = `${p.nom} ${Math.round(p.valeur)}${p.unite}`;
    const l = ctx.measureText(texte).width + taille * 1.6;
    let x = ax + taille * 1.4;
    if (x + l > largeur - marge) x = ax - taille * 1.4 - l;
    x = Math.max(marge, Math.min(largeur - l - marge, x));
    etiquettes.push({ p, ax, ay, x, y: ay - hPast / 2, l, texte });
  }
  /* Pas de chevauchement : on trie de haut en bas et on pousse vers le bas. */
  etiquettes.sort((a, b) => a.y - b.y);
  for (let k = 1; k < etiquettes.length; k++) {
    const prec = etiquettes[k - 1], e = etiquettes[k];
    const recouvreX = e.x < prec.x + prec.l && prec.x < e.x + e.l;
    if (recouvreX && e.y < prec.y + hPast + 3) e.y = prec.y + hPast + 3;
  }

  for (const e of etiquettes) {
    const c = COUL_FEU[e.p.feu];
    const cy = e.y + hPast / 2;
    /* Filet de rappel vers l'articulation. */
    ctx.strokeStyle = c; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(e.ax, e.ay);
    ctx.lineTo(e.x < e.ax ? e.x + e.l : e.x, cy); ctx.stroke();
    ctx.beginPath(); ctx.arc(e.ax, e.ay, 3, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
    /* Pastille. */
    ctx.fillStyle = "rgba(10,14,23,.82)";
    arrondi(ctx, e.x, e.y, e.l, hPast, hPast / 2); ctx.fill();
    ctx.strokeStyle = c; ctx.lineWidth = 2;
    arrondi(ctx, e.x, e.y, e.l, hPast, hPast / 2); ctx.stroke();
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(e.x + taille * 0.75, cy, taille * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(e.texte, e.x + taille * 1.25, cy + 0.5);
  }
}

function arrondi(ctx, x, y, l, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + l, y, x + l, y + h, r);
  ctx.arcTo(x + l, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + l, y, r);
  ctx.closePath();
}
