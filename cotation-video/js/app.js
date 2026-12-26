/* ============================================================================
   app.js — Orchestration de l'interface

   Ne contient aucune règle de cotation : tout vient de reba.js et angles.js.
   Son travail est de brancher un fichier, une timeline et des champs de
   saisie sur ces modules, puis d'afficher le résultat.
   ============================================================================ */

import { analyserVideo, analyserImage, coter, recoter } from "./analyse.js";
import { sequenceDemo, PARAMS_DEMO } from "./demo.js";
import { NIVEAUX as NIVEAUX_REBA, ETIQUETTES_SEVERITE, severite } from "./reba.js";
import { NIVEAUX as NIVEAUX_RULA } from "./rula.js";
import { calculerNIOSH, mesuresManquantes, NIVEAUX as NIVEAUX_NIOSH, ETIQUETTES as ETIQ_MULT } from "./niosh.js";
import { suggererLevage } from "./mesures.js";
import { dessinerHauteurMains, osAuPoint } from "./rendu.js";
import { dessinerSquelette, dessinerJauge, dessinerChronologie,
         imageALInstant, COULEURS, COULEURS_NIVEAU } from "./rendu.js";
import { sourceActive, libererDetecteur } from "./pose.js";
import { DEFAUTS, ErreurClaire } from "./config.js";
import { pictogramme } from "./picto.js";
import { decrireQualite } from "./qualite.js";
import { carte, leviersLevage } from "./priorite.js";
import { declarationsPosture, declarationsLevage, reglagesAnalyse } from "./declare.js";
import { t as T, tn as TN, nombre, pourcent, secondes, dateLongue, ponctuation,
         langue, choisirLangue, ecrireTextes } from "./textes.js";

const $ = s => document.querySelector(s);
const dateDuJour = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const el = {
  fichier: $("#fichier"), video: $("#video"), photo: $("#photo"), calque: $("#calque"),
  scene: $("#scene"), etatVide: $("#etatVide"),
  progres: $("#progres"), progresJauge: $("#progresJauge"), progresTexte: $("#progresTexte"),
  annuler: $("#annuler"), lecture: $("#lecture"), etapes: $("#etapes"),
  progresChiffres: $("#progresChiffres"), allerPire: $("#allerPire"), tCourant: $("#tCourant"),
  chrono: $("#chrono"), chronoLegende: $("#chronoLegende"), noteChrono: $("#noteChrono"),
  jauge: $(".jauge"), niveauLibelle: $("#niveauLibelle"), niveauAction: $("#niveauAction"),
  corpsSegments: $("#corpsSegments"), calcul: $("#calcul"),
  stats: $("#stats"), barres: $("#barres"), conclusion: $("#conclusion"),
  badgeMoteur: $("#badgeMoteur"),
  exportJson: $("#exportJson"), imprimer: $("#imprimer"), synthese: $("#synthese"),
  pleinEcran: $("#pleinEcran")
};

/* Les trois méthodes, et ce qui change de l'une à l'autre. Les mots sont dans textes.js. */
const METHODES = {
  reba: {
    nom: "REBA", niveaux: NIVEAUX_REBA,
    lignes: [
      { cle: "tronc",     angle: a => a.tronc.flexion,       unite: "flexion" },
      { cle: "cou",       angle: a => a.cou.flexion,         unite: "flexion" },
      { cle: "jambes",    angle: a => a.jambes.flexionGenou, unite: "genou" },
      { cle: "bras",      angle: a => a.bras.flexionBras,    unite: "elevation" },
      { cle: "avantBras", angle: a => a.bras.flexionCoude,   unite: "coude" },
      { cle: "poignet",   angle: a => a.bras.flexionPoignet, unite: "flexion" }
    ],
    calcul: r => T("m.reba.calcul", { ta: r.tableA, ch: r.segments.charge.cote, a: r.scoreA,
      tb: r.tableB, pr: r.segments.prise.cote, b: r.scoreB, tc: r.scoreC, ac: r.activite.cote, r: r.reba })
  },
  niosh: { nom: "NIOSH", niveaux: NIVEAUX_NIOSH, levage: true },
  rula: {
    nom: "RULA", niveaux: NIVEAUX_RULA,
    lignes: [
      { cle: "bras",            angle: a => a.bras.flexionBras,    unite: "elevation" },
      { cle: "avantBras",       angle: a => a.bras.flexionCoude,   unite: "coude" },
      { cle: "poignet",         angle: a => a.bras.flexionPoignet, unite: "flexion" },
      { cle: "pronosupination", angle: () => null },
      { cle: "cou",             angle: a => a.cou.flexion,         unite: "flexion" },
      { cle: "tronc",           angle: a => a.tronc.flexion,       unite: "flexion" },
      { cle: "jambes",          angle: a => a.jambes.flexionGenou, unite: "genou" }
    ],
    calcul: r => T("m.rula.calcul", { pa: r.postureA, mu: r.muscle.cote, fo: r.force.cote, c: r.scoreC,
      pb: r.postureB, d: r.scoreD, r: r.rula })
  }
};

const etat = {
  analyse: null,
  methode: "reba",
  /* Les deux repères du levage, en secondes, avec les mesures relevées à ces
     instants. L'opérateur peut corriger chaque valeur à la main. */
  niosh: { origine: null, destination: null },
  saisies: new Set(),      // les cases H, V, A corrigées à la main
  osSelectionne: null,
  focusDetail: null,
  mode: "vide",            // 'vide' | 'demo' | 'video' | 'image'
  t: 0,
  lecture: false,
  abandon: null,
  horlogeDemo: null,
  enCours: false,
  rapportEnCours: false,
  urlMedia: null,
  nomFichier: null,        // null pour l'exemple simulé
  fichier: null,           // gardé pour reprendre l'analyse sans le rechercher
  conserve: false,         // un rapport ou les données ont été produits
  message: null,           // { cle, valeurs, relance } : relu si la langue change
  contexteVerifie: false,
  siege: null              // réponse à « assis ou accroupi ? » : vrai, faux, ou null tant qu'elle manque
};

/* ---------- Parcours et présentation ---------- */
function ouvrirPanneau(nom, focus = false) {
  for (const cle of ["Resultats", "Contexte"]) {
    const actif = cle.toLowerCase() === nom;
    const onglet = $("#onglet" + cle);
    onglet.setAttribute("aria-selected", String(actif));
    onglet.tabIndex = actif ? 0 : -1;
    $("#vue" + cle).hidden = !actif;
    if (actif && focus) onglet.focus();
  }
}

function majQualite(image = null) {
  const q = decrireQualite(image, { demo: etat.mode === "demo" });
  $("#carteQualite").dataset.etat = q.etat;
  $("#qualiteEtat").textContent = q.titre;
  $("#qualiteDescription").textContent = q.description;
  $("#qualiteSegments").replaceChildren(...q.segments.map(s => {
    const li = document.createElement("li");
    li.dataset.etat = s.etat;
    li.textContent = `${s.libelle} · ${T("q.etat." + s.etat)}`;
    li.title = s.detail;
    return li;
  }));
  $("#qualiteAvertissements").textContent = q.avertissements.join(" ");
}

function majInterface() {
  const a = etat.analyse;
  const dispo = !!a?.images.length;
  const photo = etat.mode === "image";
  const demo = etat.mode === "demo";
  const niosh = etat.methode === "niosh";
  const resultatDisponible = dispo && (niosh ? !!resultatNiosh() : !!a.synthese);
  $("#accueil").hidden = etat.mode !== "vide";
  $("#atelier").hidden = etat.mode === "vide";
  $("#badgeSource").textContent = T(demo ? "i.demo" : photo ? "i.photo" : "i.video");
  $("#badgeSource").classList.toggle("demo", demo);
  $("#typeMedia").textContent = T(demo ? "i.typeDemo" : photo ? "i.typePhoto" : "i.typeVideo");
  $("#nomMedia").textContent = etat.nomFichier ?? T(demo ? "i.nomDemo" : "p.nomMedia");
  el.etatVide.hidden = !demo;
  $(".transport").hidden = photo || !dispo;
  $("#navigationTemps").hidden = photo || !dispo;
  $(".chrono-bloc").hidden = photo || !dispo;
  $("#notePhoto").hidden = !photo;
  $("#noteNioshPhoto").hidden = !(niosh && photo);
  majManques();
  $("#panneauNiosh").hidden = !niosh || photo;
  $("#carteNiosh").hidden = !niosh || !resultatDisponible;
  $("#panneauPostural").hidden = niosh && !photo;
  $("#carteSegments").hidden = niosh || !dispo;
  $(".jauge-bloc").hidden = !resultatDisponible;
  $("#carteSynoptique").hidden = !dispo;
  el.synthese.hidden = niosh || photo || !a?.synthese;
  $("#exportBarre").hidden = !dispo;
  el.exportJson.disabled = !resultatDisponible || etat.rapportEnCours;
  el.imprimer.disabled = !resultatDisponible || etat.rapportEnCours;
  el.allerPire.disabled = !a?.synthese || niosh;
  $("#libelleScore").textContent = niosh ? T("i.scoreNiosh") : T(photo ? "i.scorePhoto"
    : a?.synthese && imageALInstant(a, etat.t)?.t === a.synthese.pire.t ? "i.scorePire" : "i.scoreInstant", { m: etat.methode.toUpperCase() });
  $("#pastilleContexte").textContent = T(etat.contexteVerifie ? "i.verifie" : "i.aVerifier");
  $("#ouvrirContexte").textContent = T(etat.contexteVerifie ? "i.lienVerifie" : "i.lienACompleter");
  $("#contexteVerifie").checked = etat.contexteVerifie;
  $("#exportNote").textContent = T(demo ? "i.exportDemo" : etat.contexteVerifie ? "i.exportVerifie" : "i.exportAVerifier");
  el.lecture.textContent = T(etat.lecture ? "bt.pause" : "bt.lecture");
  el.imprimer.textContent = T(etat.rapportEnCours ? "bt.preparation" : "bt.rapport");
  const source = sourceActive()?.split(":")[0];
  el.badgeMoteur.textContent = source ? T("i.moteur", { s: T("source." + source) }) : T("p.moteur");
  const etape = !dispo ? "Import" : etat.contexteVerifie ? "Resultats" : "Verification";
  for (const cle of ["Import", "Verification", "Resultats"]) {
    const li = $("#etape" + cle);
    if (cle === etape) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
  }
  $("#statutSession").textContent = T(etat.enCours ? "i.enCours" : demo ? "i.exemple"
    : !dispo ? "i.nouvelle" : etat.contexteVerifie ? "i.contexteVerifie" : "i.contexteACompleter");
  document.querySelectorAll("[data-importer], [data-relancer], #voirDemo, .methode").forEach(b => { b.disabled = etat.enCours || etat.rapportEnCours; });
  majReglages();
  majPriorite();
  majSiege();
  $("#vueContexte").inert = etat.enCours || etat.rapportEnCours;
  $("#atelier").inert = etat.rapportEnCours;
  if (dispo) {
    const duree = a.images[a.images.length - 1].t;
    $("#positionTemps").max = duree;
    $("#positionTemps").value = etat.t;
    $("#dureeMedia").textContent = secondes(duree);
  }
}

/**
 * Le message garde sa clé : si la langue change, il se relit. `valeurs` peut être une fonction.
 * @param {object} o — { relance : propose de refaire l'analyse du même fichier,
 *                       discret : n'amène pas la page sur le message }
 */
function messageSession(cle = "", valeurs = {}, { relance = false, discret = false } = {}) {
  etat.message = cle ? { cle, valeurs, relance } : null;
  ecrireMessage();
  /* Sur un téléphone, le bouton d'importation est loin du haut : le message resterait hors de vue. */
  if (cle && !discret) $("#blocMessage").scrollIntoView({ block: "nearest" });
}
function ecrireMessage() {
  const m = etat.message;
  $("#messageSession").textContent = m ? T(m.cle, typeof m.valeurs === "function" ? m.valeurs() : m.valeurs) : "";
  $("#relancer").hidden = !(m?.relance && etat.fichier);
  $("#blocMessage").hidden = !m;
}

/* La page ne garde ni la vidéo ni les résultats. Un téléphone qui ferme l'onglet en arrière-plan, ou
   une page rechargée, ramène donc à l'accueil : on le dit, avec le nom du fichier à reprendre. */
const FICHIER_EN_COURS = "cotation-video-fichier";
function noterFichier(nom) {
  try { if (nom) sessionStorage.setItem(FICHIER_EN_COURS, nom); else sessionStorage.removeItem(FICHIER_EN_COURS); }
  catch (_) { /* navigation privée : la page s'ouvre sur l'accueil, sans explication */ }
}
function direFichierPerdu() {
  let nom = null;
  try { nom = sessionStorage.getItem(FICHIER_EN_COURS); } catch (_) { /* idem */ }
  noterFichier(null);
  if (nom) messageSession("msg.rechargee", { nom });
}
/** Le rapport ou les données sont enregistrés : quitter la page ne perd plus rien. */
function conserver() {
  etat.conserve = true;
  noterFichier(null);
}
window.addEventListener("beforeunload", e => {
  if (!etat.fichier || etat.conserve || !(etat.enCours || etat.analyse)) return;
  e.preventDefault();
  e.returnValue = "";
});

/** La précision et la cadence servent à la détection : changées après coup, elles n'ont pas d'effet
    sur les résultats affichés. On le dit, avec le bouton pour refaire l'analyse. */
function majReglages() {
  const p = etat.fichier && etat.analyse?.params;
  $("#reglageAttente").hidden = !p || etat.enCours || (p.precision === $("#precision").value
    && (etat.mode === "image" || p.echantillonnage === +$("#fps").value));
}

/* ---------- Langue ----------
   Les deux pages sont jumelles. Passer de l'une à l'autre réécrit les mots sur place : la vidéo,
   l'analyse, le contexte et les mesures restent, et l'adresse devient celle de l'autre page. */
function changerLangue(l) {
  if (l === langue()) return;
  document.documentElement.lang = choisirLangue(l);
  ecrireTextes();
  document.querySelectorAll(".langues a").forEach(a => {
    a.classList.toggle("on", a.lang === l);
    if (a.lang === l) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
  });
  majSorties();
  majPleinEcran();
  ecrireReperes();
  ecrireMessage();
  majQualite();
  choisirMethode(etat.methode);          // recote : les libellés suivent la langue
}

function initialiserParcours() {
  el.scene.before(el.etatVide);
  const resultats = $("#vueResultats"), contexte = $("#vueContexte");
  /* D'abord quoi corriger, puis le score, puis ce qui permet de le vérifier. */
  resultats.prepend(...["#cartePriorite", ".jauge-bloc", "#carteSiege", "#carteNiosh"].map($));
  resultats.append(...["#carteSegments", "#carteSynoptique"].map($));
  for (const sel of ["#panneauPostural", "#panneauNiosh", "#carteIdentification", "#reglagesAnalyse"]) contexte.append($(sel));
  contexte.insertAdjacentHTML("beforeend", `<div class="contexte-validation"><label class="case"><input type="checkbox" id="contexteVerifie"><span data-t="p.verifie">${T("p.verifie")}</span></label><button class="bouton principal" id="retourResultats" type="button" data-t="p.voirResultats">${T("p.voirResultats")}</button></div>`);
  for (const cle of ["Resultats", "Contexte"]) {
    $("#onglet" + cle).addEventListener("click", () => ouvrirPanneau(cle.toLowerCase()));
    $("#onglet" + cle).addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const cible = e.key === "Home" ? "resultats" : e.key === "End" ? "contexte" : cle === "Resultats" ? "contexte" : "resultats";
      ouvrirPanneau(cible, true);
    });
  }
  $("#ouvrirContexte").addEventListener("click", () => ouvrirPanneau("contexte", true));
  $("#versLexique").addEventListener("click", () => {
    $("#lexique").open = true;
    $("#lexique summary").focus({ preventScroll: true });
    $("#lexique").scrollIntoView({ block: "start", behavior: "instant" });
  });
  $("#retourResultats").addEventListener("click", () => ouvrirPanneau("resultats", true));
  $("#contexteVerifie").addEventListener("change", e => { etat.contexteVerifie = e.target.checked; majInterface(); });
  contexte.addEventListener("input", e => {
    if (e.target.id === "contexteVerifie") return;
    etat.contexteVerifie = false;
    majInterface();
  });
  document.querySelectorAll("[data-importer]").forEach(b => b.addEventListener("click", () => { el.fichier.value = ""; el.fichier.click(); }));
  document.querySelectorAll("[data-relancer]").forEach(b => b.addEventListener("click", () => chargerFichier(etat.fichier)));
  $("#voirDemo").addEventListener("click", chargerDemo);
  const depot = $("#depot");
  for (const nom of ["dragenter", "dragover"]) depot.addEventListener(nom, e => { e.preventDefault(); depot.classList.add("survol"); });
  for (const nom of ["dragleave", "drop"]) depot.addEventListener(nom, e => { e.preventDefault(); depot.classList.remove("survol"); });
  depot.addEventListener("drop", e => chargerFichier(e.dataTransfer.files[0]));
  /* Déposé à côté de la zone, le fichier remplacerait la page : l'évaluation serait perdue. */
  for (const nom of ["dragover", "drop"]) window.addEventListener(nom, e => e.preventDefault());
  $("#positionTemps").addEventListener("input", e => {
    etat.t = +e.target.value;
    if (etat.mode === "video") el.video.currentTime = etat.t;
    dessinerInstant(etat.t);
  });
  el.corpsSegments.addEventListener("click", e => {
    const b = e.target.closest("[data-segment]");
    if (!b) return;
    const cle = b.dataset.segment;
    etat.focusDetail = cle;
    const cote = imageALInstant(etat.analyse, etat.t)?.angles.cote || "D";
    const os = ["bras", "avantBras", "poignet"].includes(cle) ? cle + cote : cle;
    afficherDetail(os, 10, el.scene.clientHeight / 2);
    if (!$("#detailSegment").hidden) {
      if (!ficheDessous()) el.scene.scrollIntoView({ block: "center", behavior: "instant" });
      $("#detailFermer").focus({ preventScroll: true });
    }
  });
}

/* ---------- Détail d'un segment ----------
   Le squelette est la partie la plus lisible de l'analyse : on doit pouvoir
   l'interroger directement, plutôt que d'aller chercher la ligne correspondante
   dans le tableau. Le détail dit l'angle mesuré, la cote, la façon dont elle se
   compose, et la règle publiée qui s'applique. */

const OS_VERS_SEGMENT = {
  tronc: "tronc", cou: "cou", jambes: "jambes",
  brasG: "bras", brasD: "bras",
  avantBrasG: "avantBras", avantBrasD: "avantBras",
  poignetG: "poignet", poignetD: "poignet"
};
const COTE_DE_L_OS = { brasG: "G", brasD: "D", avantBrasG: "G", avantBrasD: "D", poignetG: "G", poignetD: "D" };

/* Deux choses que l'échelle des bandes ne peut pas dire, et sans lesquelles un
   chiffre reste incompréhensible : par rapport à quoi l'angle est mesuré, et ce
   qui le fait monter. Le cou en donne l'exemple type — mesuré par rapport au
   tronc, il passe en « extension » chez quelqu'un qui a pourtant la tête
   baissée, simplement parce que son tronc est plus penché que sa tête. */
/* Espace insécable devant « : » et « ? » : au téléphone et sur le rapport, une ligne commençait par le signe seul. */
const insecable = texte => texte.replace(/ (?=[:;?!])/g, "\u00a0");
const REGLE = (methode, cle, partie) => insecable(T(`regle.${methode}.${cle}.${partie}`));

/** Les majorations qui se sont appliquées, avec leur cause. */
function majorations(cle, entrees, angles) {
  const e = entrees[cle] || {};
  const l = [];
  const deg = v => Number.isFinite(v) ? `${Math.round(v)}°` : "";
  const ajouter = (nom, n, angle) => l.push({ t: T("maj." + nom, { deg: deg(angle) }), n });
  if (e.torsion)       ajouter("torsion", 1, angles[cle]?.torsionDeg);
  if (e.inclinaison)   ajouter("inclinaison", 1, angles[cle]?.inclinaisonDeg);
  if (e.abduction)     ajouter("abduction", 1, angles.bras?.abductionDeg);
  if (e.epauleHaussee) ajouter("epaule", 1);
  if (e.brasSoutenu)   ajouter("soutenu", -1);
  if (e.deviation)     ajouter("deviation", 1, angles.bras?.deviationDeg);
  if (e.horsAxe)       ajouter("horsAxe", 1);
  if (cle === "jambes") {
    if (!e.appuiBilateral) ajouter("appui", 0);
    const g = e.flexionGenou;
    if (!e.assis && g > 60) ajouter("genou", 2, g);
    else if (!e.assis && g > 30) ajouter("genou", 1, g);
  }
  return l;
}

/** Un angle sans signe : vers l'arrière, il change de nom. Un « −15° flexion » ne se lit pas. */
function direAngle(ligne, angle) {
  const nom = angle < -0.5 ? { flexion: "extension", elevation: "arriere" }[ligne.unite] || ligne.unite : ligne.unite;
  return { valeur: Math.abs(Math.round(angle)), nom: T("u." + nom) };
}

const ANGLE_SEGMENT = {
  tronc:     a => a.tronc.flexion,
  cou:       a => a.cou.flexion,
  jambes:    a => a.jambes.flexionGenou,
  bras:      a => a.bras.flexionBras,
  avantBras: a => a.bras.flexionCoude,
  poignet:   a => a.bras.flexionPoignet
};

function afficherDetail(os, x, y) {
  const image = etat.analyse && imageALInstant(etat.analyse, etat.t);
  if (!image) return;
  const cle = OS_VERS_SEGMENT[os];
  const methode = etat.methode === "niosh" ? "reba" : etat.methode;
  const r = image.resultats[methode];
  const seg = r.segments[cle];
  if (!seg) return;

  /* Un membre du côté non coté n'a pas de valeur : REBA et RULA s'appliquent à
     un côté à la fois, et prétendre le contraire serait inventer une mesure. */
  const coteOs = COTE_DE_L_OS[os];
  const autreCote = coteOs && coteOs !== image.angles.cote;

  const sev = severite(seg.cote, seg.max);
  const jambesNonMesurees = cle === "jambes" && image.jambes !== "mesurees";
  const mes = jambesNonMesurees ? null : ANGLE_SEGMENT[cle]?.(image.angles);
  const maj = majorations(cle, image.entrees[methode], image.angles);

  const nom = T(`seg.${cle}${coteOs ? "." + coteOs : ""}`);
  $("#detailCorps").innerHTML = autreCote
    ? `<div class="detail-titre">${nom}</div>
       <div class="detail-etat" style="color:var(--sourd)">${T("fiche.nonEvalue")}</div>
       <div class="detail-regle">${T("fiche.unCote." + image.angles.cote, { m: METHODES[methode].nom })}</div>`
    : `<div class="detail-titre">${nom}</div>
       <div class="detail-etat" style="color:${COULEURS[sev]}">${ETIQUETTES_SEVERITE[sev]}</div>
       ${Number.isFinite(mes)
          ? `<div class="detail-mesure">${Math.round(mes)}° <small>${T("de." + cle)}</small></div>` : ""}
       ${Number.isFinite(mes) ? pictogramme(cle, methode, mes, seg.max, { base: seg.base, cote: seg.cote }) : ""}
       <div class="detail-calc">
         ${T("fiche.score", { c: seg.cote, max: seg.max })}
         ${jambesNonMesurees ? `<p>${T(image.jambes === "declarees" ? "fiche.declaree" : "fiche.supposee")}</p>` : ""}
         ${seg.base != null ? `<br>${T("fiche.base", { n: seg.base })}` : ""}
         ${maj.length ? `<ul>${maj.map(m =>
            `<li class="${m.n < 0 ? "moins" : ""}">${m.t}${m.n ? ` (${m.n > 0 ? "+" : "−"}${Math.abs(m.n)})` : ""}</li>`).join("")}</ul>` : ""}
       </div>
       <div class="detail-regle">
         <p><b>${T(jambesNonMesurees ? "fiche.regle" : "fiche.comment")}</b> ${REGLE(methode, cle, "repere")}</p>
         <p><b>${T("fiche.monter")}</b> ${REGLE(methode, cle, "seuils")}</p>
       </div>`;

  $("#detailSegment").style.setProperty("--stripe", autreCote ? "var(--sourd)" : COULEURS[sev]);
  placerDetail(x, y);
}

/* Sur une seule colonne (téléphone, tablette), l'image est trop petite pour contenir la fiche : elle
   s'ouvre dessous, en pleine largeur, et se lit avec la page. En plein écran, on ne voit que la scène :
   la fiche y revient. */
const UNE_COLONNE = matchMedia("(max-width:1079px), (max-height:500px)");
const ficheDessous = () => UNE_COLONNE.matches && !document.fullscreenElement;

function placerDetail(x, y) {
  const d = $("#detailSegment"), dessous = ficheDessous();
  if (dessous !== (d.parentElement !== el.scene)) dessous ? el.scene.after(d) : el.scene.append(d);
  d.classList.toggle("dessous", dessous);
  d.hidden = false;
  if (dessous) {
    d.style.left = d.style.top = "";
    /* On ne bouge la page que si le début de la fiche ne se voit pas. */
    const haut = d.getBoundingClientRect().top;
    if (haut < 0) d.scrollIntoView({ block: "start", behavior: "instant" });
    else if (haut > innerHeight - 160) d.scrollIntoView({ block: "nearest", behavior: "instant" });
    return;
  }
  const boite = el.scene.getBoundingClientRect(), l = d.offsetWidth, h = d.offsetHeight;
  d.style.left = `${Math.max(8, Math.min(boite.width - l - 8, x + 14))}px`;
  d.style.top = `${Math.max(8, Math.min(boite.height - h - 8, y - h / 2))}px`;
}

function fermerDetail(rendreFocus = false) {
  const d = $("#detailSegment"), dessous = !d.hidden && d.classList.contains("dessous");
  d.hidden = true;
  if (etat.osSelectionne) { etat.osSelectionne = null; redessinerSquelette(); }
  if (rendreFocus && etat.focusDetail) {
    /* La fiche ouverte sous l'image laisse un vide en se fermant : on ramène la personne à sa ligne. */
    el.corpsSegments.querySelector(`[data-segment="${etat.focusDetail}"]`)?.focus({ preventScroll: !dessous });
  } else if (rendreFocus && dessous) el.scene.scrollIntoView({ block: "nearest", behavior: "instant" });
  etat.focusDetail = null;
}

/** Redessine le seul squelette, sans toucher au reste du panneau. */
function redessinerSquelette() {
  if (!etat.analyse) return;
  const image = imageALInstant(etat.analyse, etat.t);
  if (!image) return;
  const { ctx, largeur, hauteur } = dimensionnerCalque();
  ctx.clearRect(0, 0, largeur, hauteur);
  dessinerSquelette(ctx, image, { largeur, hauteur, selection: etat.osSelectionne });
}

/* ---------- Suivi de l'analyse ----------
   Quatre étapes, affichées en permanence : l'attente a une carte, pas seulement
   une durée. Le téléchargement du modèle est le plus long à la première
   utilisation — c'est là qu'il faut des octets, pas un message figé. */
const ETAPES = ["moteur", "modele", "analyse", "cotation"];

const mo = o => nombre(o / 1048576, 1);

function reinitialiserEtapes() {
  el.etapes.innerHTML = ETAPES.map(e => `<li data-etape="${e}">${T("etape." + e)}</li>`).join("");
  el.progresJauge.style.width = "0%";
  el.progresChiffres.textContent = "";
  el.progres.classList.remove("indetermine");
  el.progresJauge.parentElement.classList.remove("indetermine");
}

/**
 * @param {string} cle — étape courante
 * @param {object} o — { libelle, part (0–1 ou null), detail }
 */
function majEtat(cle, o = {}) {
  const rang = ETAPES.indexOf(cle);
  el.etapes.querySelectorAll("li").forEach((li, i) => {
    li.classList.toggle("faite", i < rang);
    li.classList.toggle("encours", i === rang);
    li.innerHTML = T("etape." + ETAPES[i]) + (i === rang && o.suffixe ? ` <small>${o.suffixe}</small>` : "");
  });
  if (o.libelle) el.progresTexte.textContent = o.libelle;
  el.progresChiffres.textContent = o.detail || "";

  /* Barre indéterminée tant qu'on ne sait pas mesurer : mieux vaut une barre
     qui bouge sans promettre qu'une barre à zéro qui a l'air bloquée. */
  const barre = el.progresJauge.parentElement;
  if (o.part == null) {
    barre.classList.add("indetermine");
  } else {
    barre.classList.remove("indetermine");
    el.progresJauge.style.width = `${Math.round(Math.max(0, Math.min(1, o.part)) * 100)}%`;
  }
}

const ATTENTE_LONGUE = 120;     // secondes d'attente restantes à partir desquelles on conseille de raccourcir

/* Les rappels passés à la chaîne d'analyse. */
function suivi() {
  return {
    onEtape: info => {
      if (info.etape === "modele" && info.total) {
        majEtat("modele", {
          libelle: info.libelle,
          part: info.part,
          suffixe: info.cache ? T("suivi.enCache") : T("suivi.octets", { recu: mo(info.recu), total: mo(info.total) }),
          detail: info.cache ? "" : T("suivi.premiere")
        });
      } else {
        majEtat(info.etape, { libelle: info.libelle, part: info.part ?? null });
      }
    },
    onProgres: p => {
      const reste = p.part > 0.02 ? p.ecoule / p.part - p.ecoule : null;
      /* Dès que la vitesse de l'appareil est connue, dire comment raccourcir une longue attente. */
      if (reste > ATTENTE_LONGUE && !etat.message) messageSession("msg.longue", { t: secondes(reste) }, { discret: true });
      majEtat("analyse", {
        libelle: T("suivi.images"),
        part: p.part,
        suffixe: p.duree ? `${secondes(p.t)} / ${secondes(p.duree)}` : "",
        detail: TN("suivi.evaluees", p.retenues)
          + (p.sansDetection ? " · " + T("suivi.sans", { n: p.sansDetection }) : "")
          + (reste ? " · " + T("suivi.reste", { t: secondes(reste) }) : "")
      });
    }
  };
}

/* ---------- Paramètres saisis ---------- */
function lireParams() {
  return {
    chargeKg: +$("#charge").value,
    prise: +$("#prise").value,
    statique: $("#statique").checked,
    repete: $("#repete").checked,
    instable: $("#instable").checked,
    effortBrusque: $("#brusque").checked,
    cote: $("#cote").value,
    jambesManuel: $("#jambesManuel").value,
    siege: etat.siege,
    dosAppuye: $("#dosAppuye").checked,
    epauleHaussee: $("#epauleHaussee").checked,
    brasSoutenu: $("#brasSoutenu").checked,
    pronosupination: $("#pronosupination").checked,
    tailleCm: +$("#taille").value,
    methode: etat.methode,
    precision: $("#precision").value,
    echantillonnage: +$("#fps").value,
    lissage: +$("#lissage").value
  };
}

function appliquerParamsAuFormulaire(p) {
  if (p.chargeKg != null) $("#charge").value = p.chargeKg;
  if (p.prise != null) $("#prise").value = p.prise;
  if (p.repete != null) $("#repete").checked = !!p.repete;
  if (p.cote) $("#cote").value = p.cote;
  majSorties();
}

function majSorties() {
  $("#chargeVal").textContent = `${$("#charge").value} kg`;
  $("#poidsChargeVal").textContent = `${nombre($("#poidsCharge").value)} kg`;
  $("#frequenceVal").textContent = `${nombre($("#frequence").value)} /min`;
  $("#tailleVal").textContent = `${$("#taille").value} cm`;
  if (!$("#idDate").value) $("#idDate").value = dateDuJour();
  $("#fpsVal").textContent = $("#fps").value;
  $("#lissageVal").textContent = $("#lissage").value === "0" ? T("r.aucun") : $("#lissage").value;
}

/* ---------- Rendu ---------- */

/** La scène prend le format du média : une vidéo en portrait dans un cadre
    16/9 n'était plus qu'une bande au milieu de l'écran d'un téléphone. Sans
    média — la démonstration — on revient au 16/9 de la feuille de style. */
function ajusterScene(src) {
  const l = src?.videoWidth || src?.naturalWidth, h = src?.videoHeight || src?.naturalHeight;
  if (l > 0 && h > 0) el.scene.style.setProperty("--ratio", (l / h).toFixed(4));
  else el.scene.style.removeProperty("--ratio");
}

function dimensionnerCalque() {
  const src = etat.mode === "image" ? el.photo : el.video;
  /* clientWidth/Height, pas getBoundingClientRect : le calque est positionné
     dans la boîte de contenu de la scène, alors que le rectangle englobant
     inclut la bordure. L'écart d'un pixel se voit sur un trait fin. */
  const boite = { width: el.scene.clientWidth, height: el.scene.clientHeight };
  let l = boite.width, h = boite.height;
  if (etat.mode !== "demo" && src) {
    const r = src.getBoundingClientRect();
    const nl = src.videoWidth || src.naturalWidth, nh = src.videoHeight || src.naturalHeight;
    if (r.width > 2 && r.height > 2 && nl > 0 && nh > 0) {
      /* object-fit: contain — le contenu est la plus grande boîte au format du
         média qui tient dans l'élément. Hors plein écran, c'est l'élément
         entier ; en plein écran, il reste des marges, et c'est ici qu'on les
         retranche, sinon le squelette glisse à côté du corps. */
      const k = Math.min(r.width / nl, r.height / nh);
      l = nl * k; h = nh * k;
    } else if (r.width > 2 && r.height > 2) { l = r.width; h = r.height; }
  }
  const dpr = window.devicePixelRatio || 1;
  el.calque.width = l * dpr; el.calque.height = h * dpr;
  el.calque.style.width = `${l}px`; el.calque.style.height = `${h}px`;
  /* Le calque se centre comme la vidéo, qui n'occupe pas toute la scène. */
  el.calque.style.left = `${(boite.width - l) / 2}px`;
  el.calque.style.top = `${(boite.height - h) / 2}px`;
  const ctx = el.calque.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, largeur: l, hauteur: h };
}

/** Efface la surface de dessin et la chronologie, sans rien y remettre.
    Tout ce qui reste à l'écran d'une analyse précédente peut passer pour une
    mesure du fichier courant. */
function effacerCalque() {
  const { ctx, largeur, hauteur } = dimensionnerCalque();
  ctx.clearRect(0, 0, largeur, hauteur);
  const c = el.chrono.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, el.chrono.width, el.chrono.height);
  el.chronoLegende.innerHTML = "";
  el.noteChrono.textContent = "";
  el.tCourant.textContent = nombre(0, 1);
}

function dessinerInstant(t) {
  if (!etat.analyse) return;
  const image = imageALInstant(etat.analyse, t);
  if (!image) return;
  const { ctx, largeur, hauteur } = dimensionnerCalque();
  ctx.clearRect(0, 0, largeur, hauteur);
  dessinerSquelette(ctx, image, { largeur, hauteur, selection: etat.osSelectionne });
  el.tCourant.textContent = nombre(t, 1);
  /* Changer d'image invalide la sélection : la fiche décrirait une autre pose. */
  $("#detailSegment").hidden = true;
  etat.osSelectionne = null;
  $("#astuce").hidden = false;
  majSynoptique(image);
  majQualite(image);
  if (METHODES[etat.methode].levage) {
    majPanneauNiosh();
  } else {
    majPanneau(image);
    dessinerChronologie(el.chrono, etat.analyse, { curseur: t, niveaux: METHODES[etat.methode].niveaux });
  }
  majInterface();
}

/** Réécrit un bloc sans faire perdre sa place à une personne qui navigue au clavier : le bouton
    qui avait le focus le reprend. Ces blocs changent à chaque image affichée. */
function reecrire(bloc, donnee, html) {
  const cle = bloc.contains(document.activeElement) ? document.activeElement.dataset[donnee] : null;
  bloc.innerHTML = html;
  if (cle) bloc.querySelector(`[data-${donnee}="${cle}"]`)?.focus({ preventScroll: true });
}

function majPanneau(image) {
  const r = image.resultat;
  const M = METHODES[etat.methode];
  dessinerJauge(el.jauge, r.score, r.risque, r.echelle);
  el.niveauLibelle.textContent = T("r.niveau", { libelle: r.risque.libelle, n: r.risque.niveau });
  el.niveauLibelle.style.color = COULEURS_NIVEAU[r.risque.couleur];
  el.niveauAction.textContent = r.risque.action;
  $("#scoreAccessible").textContent = T("r.scoreLu", { m: M.nom, s: r.score, max: r.echelle.max });

  reecrire(el.corpsSegments, "segment", M.lignes.map(l => {
    const seg = r.segments[l.cle];
    const cote = seg.cote;
    const sev = severite(cote, seg.max);
    const val = l.cle === "jambes" && image.jambes !== "mesurees" ? null : l.angle(image.angles);
    const nom = T("seg." + l.cle);
    return `<tr>
      <td>${l.cle === "pronosupination" ? nom : `<button type="button" class="segment-bouton" data-segment="${l.cle}" aria-label="${T("r.detail", { nom })}">${nom}</button>`}</td>
      <td class="num">${Number.isFinite(val) ? `${direAngle(l, val).valeur}<span class="discret"> ° ${direAngle(l, val).nom}</span>` : `<span class="discret">${T(l.cle === "jambes" && image.jambes === "supposees" ? "r.suppose" : "r.declare")}</span>`}</td>
      <td class="cote">${cote}</td>
      <td><span class="etat"><i style="background:${COULEURS[sev]}"></i>${ETIQUETTES_SEVERITE[sev]}</span></td>
    </tr>`;
  }).join(""));

  el.calcul.innerHTML = M.calcul(r)
    + (image.fiable ? "" : ` · <span style="color:${COULEURS[2]}">${T("r.peuVisibles")}</span>`);

  /* Bras imposé mais caché : le dire à côté du choix, avec le nombre d'images perdues. */
  const { params, images } = etat.analyse;
  const caches = ["G", "D"].includes(params.cote) ? images.filter(i => !(i.angles.fiabilite.visibilite["bras" + params.cote] >= DEFAUTS.seuilVisibilite)).length : 0;
  $("#coteEtat").textContent = caches ? TN("r.coteCache", caches) : "";
  $("#coteEtat").style.color = COULEURS[1];

  const jambesSupposees = image.jambes === "supposees";
  $("#jambesEtat").textContent = T("r.jambes." + image.jambes);
  $("#jambesEtat").style.color = jambesSupposees ? COULEURS[1] : "";
  if (jambesSupposees) {
    el.calcul.innerHTML += `<br><span style="color:${COULEURS[1]}">${T("r.jambesMalVues")}</span>`;
  }
}

/** Hanches à la hauteur des genoux : l'image ne tranche pas toujours entre assis et accroupi, et le
    score des jambes passe du simple au triple. On dit ce qui est compté et on laisse corriger. */
function majSiege() {
  const p = etat.analyse?.params;
  const basses = p && !METHODES[etat.methode].levage && ["auto", "mesure", undefined].includes(p.jambesManuel)
    ? etat.analyse.images.filter(i => i.angles.jambes.hanchesBasses) : [];
  $("#carteSiege").hidden = etat.enCours || !basses.length;
  if (!basses.length) return;
  const comptees = new Set(basses.map(i => i.jambes === "supposees" ? "debout" : i.entrees.reba.jambes.assis ? "assis" : "accroupi"));
  $("#siegeLu").textContent = T(etat.siege !== null ? "siege.dit" : "siege.lu." + (comptees.size > 1 ? "melange" : [...comptees][0]));
  for (const b of document.querySelectorAll("[data-siege]")) {
    b.setAttribute("aria-pressed", String(etat.siege === (b.dataset.siege === "oui")));
  }
}

function majSynthese() {
  const M = METHODES[etat.methode];
  if (M.levage) return;             // NIOSH a sa propre sortie
  const NIVEAUX = M.niveaux;
  const s = etat.analyse?.synthese;
  if (!s) { el.stats.innerHTML = ""; el.barres.innerHTML = ""; el.conclusion.textContent = ""; return; }
  if (etat.mode === "image") {
    el.stats.innerHTML = "";
    el.barres.innerHTML = "";
    el.conclusion.textContent = T("r.photo");
    return;
  }

  const niveauMax = NIVEAUX.find(n => s.max >= n.min && s.max <= n.max);
  const niveauMed = NIVEAUX.find(n => s.median >= n.min && s.median <= n.max);
  const pireA = nombre(s.pire.t, 1);
  el.stats.innerHTML = `
    <div class="stat"><div class="v" style="color:${COULEURS_NIVEAU[niveauMed.couleur]}">${s.median}</div><div class="k">${T("r.median")}</div></div>
    <div class="stat"><div class="v" style="color:${COULEURS_NIVEAU[niveauMax.couleur]}">${s.max}</div><div class="k">${T("r.pire", { t: pireA })}</div></div>
    <div class="stat"><div class="v">${s.p90}</div><div class="k">${T("r.decile")}</div></div>
    <div class="stat"><div class="v">${s.images}</div><div class="k">${T("r.images")}${s.ignorees ? " · " + T("r.ecartees", { n: s.ignorees }) : ""}</div></div>`;

  const visibles = s.parNiveau.filter(n => n.part > 0.001);
  el.barres.innerHTML = visibles.map(n =>
    `<div style="width:${(n.part * 100).toFixed(2)}%;background:${COULEURS_NIVEAU[n.couleur]}" title="${n.libelle}${ponctuation(":")}${pourcent(n.part)}">${n.part > 0.09 ? pourcent(n.part) : ""}</div>`).join("");
  el.barres.parentElement.querySelector(".barres-legende")?.remove();
  el.barres.insertAdjacentHTML("afterend",
    `<div class="barres-legende">${visibles.map(n =>
      `<span><i style="background:${COULEURS_NIVEAU[n.couleur]}"></i>${n.libelle}${ponctuation(":")}${pourcent(n.part)}</span>`).join("")}</div>`);

  el.conclusion.innerHTML = conclusionDe(s, NIVEAUX);

  el.chronoLegende.innerHTML = NIVEAUX.map(n =>
    `<span style="color:${COULEURS_NIVEAU[n.couleur]}"><b>${n.max !== n.min ? T("r.bornes", n) : n.min}</b> ${n.libelle.toLowerCase()}</span>`).join("");
  el.noteChrono.textContent = s.ignorees ? TN("r.courbeEcartees", s.ignorees) : T("r.courbe");
}

/** Ce que dit la séquence, en trois phrases. Sert à l'écran et au rapport. */
function conclusionDe(s, niveaux) {
  const pire = niveaux.find(n => s.max >= n.min && s.max <= n.max), dom = s.dominantFrequent;
  return [
    T("r.conclusion", { med: s.median, max: s.max, niveau: pire.libelle.toLowerCase(), t: nombre(s.pire.t, 1) }),
    dom ? T("r.dominant", { seg: T("le." + dom.nom), part: pourcent(dom.part) }) : "",
    pire.action].filter(Boolean).join(" ");
}

/* ---------- À corriger en premier ---------- */

/** Au plus trois éléments, du plus utile au moins utile : quoi, pourquoi, et l'effet sur le résultat.
    Vide tant qu'il n'y a pas de résultat. Même contenu à l'écran et dans le rapport. */
function prioriteHTML() {
  const a = etat.analyse, s = a?.synthese;
  const liste = l => `<ol class="priorites">${l.map(([nom, texte]) => `<li><b>${nom}.</b> ${insecable(texte)}</li>`).join("")}</ol>`;
  const note = texte => `<p class="discret">${insecable(texte)}</p>`;
  if (METHODES[etat.methode].levage) {
    const r = resultatNiosh();
    if (!r) return "";
    if (r.il <= 1) return note(T("prio.levageBon"));
    return liste(leviersLevage(r).slice(0, 3).map(l => [T("prio.nom." + l.cle),
      (l.motif ? "" : enPhrase(mesureDuMultiplicateur(l.cle, r)) + " ") + T("prio.si." + l.cle) + (l.plr ? " " + T("prio.limite", { a: nombre(r.plr, 1), b: nombre(l.plr, 1) })
                              : l.motif ? ` <i>(${l.motif})</i>` : "")])) + note(T("prio.expliqueLevage"));
  }
  if (!s) return "";
  const { lignes, hauteur, ensemble } = carte(etat.methode, imageALInstant(a, s.pire.t));
  if (!lignes.length) return note(T("prio.rien"));
  return liste(lignes.map(l => [T("prio.nom." + l.cle), l.texte])) + (hauteur && `<p>${hauteur}</p>`)
    + note(ensemble ? T("prio.ensemble") : etat.mode === "image" ? T("prio.expliquePhoto") : T("prio.explique", { t: nombre(s.pire.t, 1) }));
}

const enPhrase = texte => texte[0].toUpperCase() + texte.slice(1) + ".";

function majPriorite() {
  const html = etat.enCours ? "" : prioriteHTML();
  $("#cartePriorite").hidden = !html;
  $("#corpsPriorite").innerHTML = html;
}

/* ---------- Chargement d'un fichier ---------- */

/* Certains appareils ne donnent pas le type du fichier : on se fie alors à son extension. */
const EXTENSIONS = {
  image: /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i,
  video: /\.(mp4|m4v|mov|webm|mkv|avi|3gp|ogv)$/i
};
const genreFichier = f => ["image", "video"].find(g => f.type.startsWith(g + "/"))
  || ["image", "video"].find(g => EXTENSIONS[g].test(f.name)) || null;

async function chargerFichier(f) {
  if (!f || etat.enCours) return;
  const genre = genreFichier(f);
  if (!genre) {
    messageSession("msg.genre");
    return;
  }
  // Les paramètres de l'exemple ne deviennent jamais ceux d'un poste réel.
  if (etat.mode === "demo") {
    for (const champ of document.querySelectorAll("#vueContexte input, #vueContexte select")) {
      if (["idPoste", "idTravailleur", "idObservateur", "idDate"].includes(champ.id)) continue;
      if (champ.tagName === "SELECT") {
        champ.selectedIndex = Math.max(0, [...champ.options].findIndex(o => o.defaultSelected));
      } else if (champ.type === "checkbox") champ.checked = champ.defaultChecked;
      else champ.value = champ.defaultValue;
    }
    majSorties();
  }
  etat.abandon?.abort();
  el.video.pause();
  cancelAnimationFrame(etat.horlogeDemo);
  if (etat.urlMedia) URL.revokeObjectURL(etat.urlMedia);
  const url = URL.createObjectURL(f);
  etat.urlMedia = url;
  const controleur = new AbortController();
  etat.abandon = controleur;
  etat.enCours = true;
  if (f !== etat.fichier) {                                // même fichier relancé : même tâche
    etat.contexteVerifie = false;
    /* La posture déclarée appartient à l'image : gardée, elle fausserait le fichier suivant. */
    etat.siege = null;
    $("#jambesManuel").value = "auto";
    for (const id of ["dosAppuye", "epauleHaussee", "brasSoutenu"]) $("#" + id).checked = false;
  }
  etat.mode = genre;
  etat.fichier = f;
  etat.nomFichier = f.name;
  etat.conserve = false;
  noterFichier(f.name);
  messageSession();
  el.etatVide.hidden = true;
  el.progres.hidden = false;
  reinitialiserEtapes();

  /* Abandonner l'analyse précédente AVANT d'afficher le nouveau fichier.
     Sans ça, la vidéo est lue pendant l'analyse, « timeupdate » se déclenche, et
     le squelette de l'analyse précédente — la démonstration, au premier
     chargement — se dessine par-dessus les images de l'utilisateur. Un squelette
     qui ne suit personne, et qui donne l'air d'un calque mal aligné. */
  etat.analyse = null;
  etat.niosh = { origine: null, destination: null };
  etat.saisies.clear();
  ecrireReperes();
  etat.t = 0;
  etat.lecture = false;
  el.lecture.disabled = true;
  viderPanneau();
  effacerCalque();
  fermerDetail();
  $("#astuce").hidden = true;
  majInterface();
  ouvrirPanneau("resultats");

  const params = lireParams();
  const rappels = suivi();
  const suiviActif = Object.fromEntries(Object.entries(rappels).map(([k, fn]) => [k, info => {
    if (!controleur.signal.aborted) fn(info);
  }]));
  try {
    let resultat;
    if (genre === "image") {
      el.video.hidden = true; el.photo.hidden = false; el.photo.src = url;
      await el.photo.decode().catch(() => {
        throw new ErreurClaire("msg.photoIllisible");
      });
      resultat = await analyserImage(el.photo, params, suiviActif);
    } else {
      // Un nouveau flux recommence à zéro et ne reprend pas le suivi du sujet précédent.
      libererDetecteur();
      el.photo.hidden = true; el.video.hidden = false; el.video.src = url;
      resultat = await analyserVideo(el.video, params, { signal: controleur.signal, ...suiviActif });
      el.lecture.disabled = false;
    }
    if (controleur.signal.aborted) throw new DOMException("Analyse interrompue", "AbortError");
    etat.analyse = recoter(resultat, lireParams());
    if (!etat.analyse?.images.length) {
      /* Sans cette remise à zéro, la cote de la démonstration resterait
         affichée par-dessus le fichier de l'utilisateur : un résultat simulé
         passerait pour une mesure. */
      etat.analyse = null;
      effacerCalque();
      viderPanneau();
      messageSession("msg.personne");
      return;
    }
    el.progres.hidden = true;
    /* On ouvre sur l'instant le plus dur, comme l'exemple. Ouverte à son début, une vidéo affichait
       « Négligeable » en grand alors que le geste à corriger venait plus loin. */
    etat.t = etat.analyse.synthese?.pire.t ?? 0;
    if (genre === "video") el.video.currentTime = etat.t;
    etat.niosh = { origine: null, destination: null };
    proposerLevage();
    majAvis();
    majSynthese();
    dessinerInstant(etat.t);
    direResultat();
  } catch (e) {
    if (e.name !== "AbortError") console.error(e);
    /* On efface tout : laisser le squelette et la cote de la démonstration
       par-dessus la photo de l'utilisateur ferait passer un résultat simulé
       pour une mesure. */
    etat.analyse = null;
    effacerCalque();
    viderPanneau();
    /* Un fichier que le navigateur ne sait pas ouvrir ne s'ouvrira pas mieux la deuxième fois. */
    const illisible = ["msg.videoIllisible", "msg.photoIllisible"].includes(e.cle);
    if (e.name === "AbortError") messageSession("msg.arretee", {}, { relance: true });
    else if (e instanceof ErreurClaire) messageSession(e.cle, e.valeurs, { relance: !illisible });
    else messageSession("msg.echec", { d: e.message }, { relance: true });
  } finally {
    if (etat.message?.cle === "msg.longue") messageSession();
    if (!etat.analyse) noterFichier(null);
    etat.enCours = false;
    el.progres.hidden = true;
    el.annuler.disabled = false;
    majInterface();
  }
}

const jusquA = arret => ({ t: secondes(arret.t), duree: secondes(arret.duree) });

/** Ce qu'il faut savoir de l'analyse affichée avant de la croire, le plus grave d'abord. */
function direResultat(o = {}) {
  const { synthese, arret, sauts, personnes, params } = etat.analyse;
  if (!synthese) messageSession(["G", "D"].includes(params.cote) ? "msg.brasCache" : "msg.peuVisible", {}, o);
  else if (arret) messageSession("msg.incompletePartie", () => jusquA(arret), { ...o, relance: true });
  else if (sauts?.length) messageSession("msg.saut", () => ({ t: secondes(sauts[0]) }), o);
  else if (personnes > 1) messageSession("msg.deux", {}, o);
  else messageSession();
}

/** Remet le panneau à zéro : aucune valeur affichée ne doit survivre à un échec. */
function viderPanneau() {
  el.jauge.querySelector(".jauge-valeur").textContent = "";
  el.jauge.querySelector(".jauge-valeur").style.fill = "";
  el.jauge.querySelector(".jauge-arc").style.strokeDasharray = "0 999";
  el.niveauLibelle.textContent = "";
  el.niveauLibelle.style.color = "";
  el.niveauAction.textContent = "";
  el.corpsSegments.innerHTML = "";
  el.calcul.textContent = "";
  $("#synoptique").innerHTML = "";
  el.lecture.disabled = true;
  $(".barres-legende")?.remove();
  $("#corpsMult").replaceChildren();
  for (const id of ["plrValeur", "poidsReel"]) $("#" + id).textContent = "";
  $("#calculNiosh").textContent = "";
  $("#scoreAccessible").textContent = "";
  majQualite();
  majSynthese();
}

/* ---------- Démonstration ---------- */

function chargerDemo() {
  if (etat.enCours) return;
  el.video.pause();
  el.video.hidden = true;
  el.photo.hidden = true;
  etat.lecture = false;
  etat.contexteVerifie = false;
  etat.siege = null;
  messageSession();
  etat.mode = "demo";
  etat.fichier = null;
  etat.nomFichier = null;
  noterFichier(null);
  $("#atelier").hidden = false;
  $("#accueil").hidden = true;
  ajusterScene(null);
  etat.analyse = coter(sequenceDemo(), { ...PARAMS_DEMO, methode: etat.methode });
  appliquerParamsAuFormulaire(PARAMS_DEMO);
  synchroniserPoids("postural");
  proposerLevage();          // pour que le synoptique montre les trois d'emblée
  majAvis();                 // les paramètres viennent de changer
  majSynthese();
  etat.t = etat.analyse.synthese.pire.t;   // on ouvre sur l'instant le plus parlant
  dessinerInstant(etat.t);
  el.lecture.disabled = false;
  majInterface();
}

/* ---------- Lecture ---------- */

function basculerLecture() {
  etat.lecture = !etat.lecture;
  el.lecture.textContent = T(etat.lecture ? "bt.pause" : "bt.lecture");
  if (etat.mode === "video") {
    etat.lecture ? el.video.play() : el.video.pause();
  } else if (etat.lecture) {
    const duree = Math.max(...etat.analyse.images.map(i => i.t));
    let precedent = performance.now();
    const pas = maintenant => {
      if (!etat.lecture) return;
      etat.t += (maintenant - precedent) / 1000;
      precedent = maintenant;
      if (etat.t > duree) etat.t = 0;
      dessinerInstant(etat.t);
      etat.horlogeDemo = requestAnimationFrame(pas);
    };
    etat.horlogeDemo = requestAnimationFrame(pas);
  } else {
    cancelAnimationFrame(etat.horlogeDemo);
  }
}

/* ---------- NIOSH ----------
   Le calcul ne porte pas sur une image mais sur un levage, entre deux repères.
   On les propose (mains au plus bas, mains au plus haut) et on laisse corriger. */

function relever(t) {
  const img = imageALInstant(etat.analyse, t);
  if (!img?.mesures) return null;
  return { t: img.t, H: Math.round(img.mesures.H), V: Math.round(img.mesures.V),
           A: Math.round(img.mesures.A), fiableA: img.mesures.fiableA, fiable: img.mesures.fiable };
}

function proposerLevage() {
  if (!etat.analyse || etat.mode === "image") return;
  const sug = suggererLevage(etat.analyse.images);
  if (!sug) return;
  etat.niosh.origine = relever(sug.origine);
  etat.niosh.destination = relever(sug.destination);
  etat.saisies.clear();
  ecrireReperes();
}

function ecrireReperes() {
  for (const [cle, prefixe] of [["origine", "o"], ["destination", "d"]]) {
    const r = etat.niosh[cle];
    /* Un angle non mesuré laisse la case vide : écrit quand même, il passerait pour une mesure.
       Une valeur corrigée à la main reste celle de l'observateur. */
    const releve = { H: r?.H, V: r?.V, A: r?.fiableA ? r.A : null };
    for (const [m, valeur] of Object.entries(releve)) {
      if (!etat.saisies.has(prefixe + m)) $("#" + prefixe + m).value = Number.isFinite(valeur) ? valeur : "";
    }
    $("#" + prefixe + "T").textContent = r
      ? T("nio.releve", { t: nombre(r.t, 1) }) + (r.fiable ? "" : " · " + T(r.fiableA ? "nio.mains" : "nio.pieds"))
      : T("nio.nonDefini");
  }
}

/** Une case vide, ou un nombre impossible, est une mesure absente : jamais un zéro. */
function lireMesure(id) {
  const texte = $("#" + id).value.trim();
  return texte === "" || !(+texte >= 0) ? NaN : +texte;
}

function lireReperes() {
  const lire = p => ({
    t: etat.niosh[p === "o" ? "origine" : "destination"]?.t ?? null,
    H: lireMesure(p + "H"), V: lireMesure(p + "V"), A: lireMesure(p + "A")
  });
  return { origine: lire("o"), destination: lire("d") };
}

function entreesNiosh() {
  return {
    ...lireReperes(),
    controleDestination: $("#controleDestination").checked,
    poids: +$("#poidsCharge").value,
    frequence: +$("#frequence").value,
    duree: $("#dureeTache").value,
    prise: $("#priseNiosh").value
  };
}

/** Le calcul NIOSH courant, ou null tant qu'il manque une mesure du levage. */
function resultatNiosh() {
  if (!etat.analyse || etat.mode === "image") return null;
  const e = entreesNiosh();
  return mesuresManquantes(e).length ? null : calculerNIOSH(e);
}

/** Dit quelles cases remplir, là où l'on saisit et là où l'on attend le résultat. */
function majManques() {
  const manque = etat.analyse && etat.mode !== "image" ? mesuresManquantes(entreesNiosh()) : [];
  const liste = [["origine", "nio.manqueO"], ["destination", "nio.manqueD"]].map(([point, phrase]) => {
    const cles = manque.filter(m => m.point === point).map(m => m.cle);
    return cles.length ? T(phrase, { cles: cles.join(", ") }) : "";
  }).filter(Boolean).join(ponctuation(";"));
  $("#manqueSaisie").textContent = liste ? T("nio.completer", { liste }) : "";
  $("#manqueResultat").textContent = liste ? T("nio.sansIndice", { liste }) : "";
  $("#manqueSaisie").hidden = $("#manqueResultat").hidden = !liste || etat.methode !== "niosh";
}

function majPanneauNiosh() {
  if (!etat.analyse) return;
  const r = lireReperes();
  const res = resultatNiosh();
  dessinerHauteurMains(el.chrono, etat.analyse, {
    curseur: etat.t, origine: r.origine.t, destination: r.destination.t
  });
  el.noteChrono.textContent = T("nio.courbe");
  el.chronoLegende.innerHTML = "";
  if (!res) return;                 // majInterface() masque alors le résultat précédent

  const fini = Number.isFinite(res.il);
  const texte = fini ? nombre(res.il, 1) : "∞";
  dessinerJauge(el.jauge, fini ? Math.min(3, res.il) : 3, res.risque, { min: 0, max: 3 }, texte);
  el.niveauLibelle.textContent = res.risque.libelle;
  el.niveauLibelle.style.color = COULEURS_NIVEAU[res.risque.couleur];
  el.niveauAction.textContent = res.risque.action;
  $("#scoreAccessible").textContent = T("nio.indiceLu", { v: texte });

  $("#plrValeur").textContent = res.plr > 0 ? nombre(res.plr, 1) : "0";
  $("#plrValeur").style.color = COULEURS_NIVEAU[res.risque.couleur];
  $("#poidsReel").textContent = nombre(+$("#poidsCharge").value);

  $("#corpsMult").innerHTML = Object.entries(res.multiplicateurs).map(([cle, m]) => {
    const pire = cle === res.pire.nom;
    return `<tr class="${pire ? "mult-pire" : ""}">
      <td>${ETIQ_MULT[cle]}</td>
      <td class="num discret">${mesureDuMultiplicateur(cle, res)}</td>
      <td class="num" style="${pire ? `color:${COULEURS[3]}` : ""}">${nombre(m.valeur, 2)}</td>
    </tr>`;
  }).join("");

  const horsDomaine = res.horsDomaine.length
    ? `<br><span style="color:${COULEURS[3]}">${T("nio.hors", { liste: res.horsDomaine.map(x => x.motif).join(ponctuation(";")) })}</span>`
    : "";
  $("#calculNiosh").innerHTML =
    `23 kg × ${Object.values(res.multiplicateurs).map(m => nombre(m.valeur, 2)).join(" × ")} `
    + `= <b>${nombre(res.plr, 1)} kg</b> · ${T("nio.indice", { v: fini ? nombre(res.il, 2) : "∞" })} `
    + T("nio.pirePoint", { point: T("point." + res.gouverne) }) + horsDomaine;
}

/** Ce qui a donné un multiplicateur : la distance, la cadence ou la prise retenue. */
function mesureDuMultiplicateur(cle, res) {
  const point = lireReperes()[res.gouverne];
  if (cle === "FM") return `${nombre($("#frequence").value)}/min · ${T("duree." + $("#dureeTache").value).toLowerCase()}`;
  if (cle === "CM") return T("prise." + $("#priseNiosh").value).split(/ ?: /)[0];
  return T("mes." + cle, { v: Math.round({ HM: point.H, VM: point.V, DM: res.D, AM: point.A }[cle]) });
}

/* Le poids de la charge est un fait physique unique : REBA et NIOSH le
   demandent tous les deux, il n'a pas à être saisi deux fois. Les deux curseurs
   restent visibles là où chaque méthode l'attend, mais ils sont liés. */
function synchroniserPoids(depuis) {
  const source = depuis === "niosh" ? $("#poidsCharge") : $("#charge");
  const cible = depuis === "niosh" ? $("#charge") : $("#poidsCharge");
  const v = Math.min(+cible.max, Math.max(+cible.min, +source.value));
  if (+cible.value !== v) cible.value = v;
}

/* ---------- Vue synoptique ----------
   Les trois verdicts ensemble, chacun sur son échelle. Pas de score composite :
   REBA va de 1 à 15, RULA de 1 à 7, et l'indice NIOSH est un ratio sans borne.
   Les moyenner produirait un chiffre indéfendable — et comme REBA et RULA
   partagent les mêmes angles, une somme compterait le tronc deux fois. */

/** Cette méthode est-elle le bon instrument pour la tâche décrite ? */
function pertinence(cle, image, niosh) {
  const charge = +$("#charge").value;
  const assis = image?.entrees.reba.jambes.assis;
  if (cle === "reba") return T(assis ? "per.rebaAssis" : charge > 0 ? "per.rebaCharge" : "per.reba");
  if (cle === "rula") return T(charge > 10 ? "per.rulaCharge" : assis ? "per.rulaAssis" : "per.rula");
  if (etat.mode === "image") return T("per.nioshPhoto");
  if (!niosh) return T("per.nioshManque");
  if (niosh.horsDomaine.length) return T("per.nioshHors", { motif: niosh.horsDomaine[0].motif });
  return T("per.niosh", { v: nombre(niosh.plr, 1) });
}

function majSynoptique(image) {
  if (!etat.analyse || !image) { $("#synoptique").innerHTML = ""; return; }
  const niosh = resultatNiosh();

  const lignes = [
    { cle: "reba", nom: "REBA",
      cote: image.resultats.reba.reba, risque: image.resultats.reba.risque, dispo: true },
    { cle: "rula", nom: "RULA",
      cote: image.resultats.rula.rula, risque: image.resultats.rula.risque, dispo: true },
    { cle: "niosh", nom: "NIOSH",
      cote: niosh ? (Number.isFinite(niosh.il) ? nombre(niosh.il, 1) : "∞") : "…",
      risque: niosh ? niosh.risque : null, dispo: !!niosh }
  ];

  reecrire($("#synoptique"), "methode", lignes.map(l => `
    <button type="button" class="syn-ligne ${l.cle === etat.methode ? "actif" : ""} ${l.dispo ? "" : "syn-hs"}"
            data-methode="${l.cle}" aria-pressed="${l.cle === etat.methode}">
      <span class="syn-cote" style="${l.risque ? `color:${COULEURS_NIVEAU[l.risque.couleur]}` : ""}">${l.cote}${l.cle !== "niosh" ? `<small> / ${l.cle === "reba" ? "15" : "7"}</small>` : ""}</span>
      <span class="syn-corps">
        <span class="syn-nom"><b>${l.nom}</b> <span class="discret">· ${T(`m.${l.cle}.sous`)}</span>${
          l.risque ? `${ponctuation(":")}<span style="color:${COULEURS_NIVEAU[l.risque.couleur]}">${l.risque.libelle.toLowerCase()}</span>` : ""}</span>
        <span class="syn-note">${pertinence(l.cle, image, niosh)}</span>
      </span>
    </button>`).join(""));

  $("#synoptique").querySelectorAll(".syn-ligne").forEach(b =>
    b.addEventListener("click", () => choisirMethode(b.dataset.methode)));
}

/* ---------- Choix de la méthode ----------
   RULA et REBA sont calculées à chaque image : basculer ne relance rien, ça ne
   fait que réafficher. Un avis prévient quand la méthode choisie n'est pas la
   bonne pour la tâche — RULA sature au-delà de 10 kg, elle n'est pas faite pour
   la manutention de charge. */
function choisirMethode(m) {
  if (!METHODES[m]) return;
  etat.methode = m;
  document.querySelectorAll(".methode").forEach(b => {
    const actif = b.dataset.methode === m;
    b.classList.toggle("actif", actif);
    b.setAttribute("aria-checked", String(actif));
    b.tabIndex = actif ? 0 : -1;
  });
  const levage = !!METHODES[m].levage;
  $("#methodeRef").innerHTML = T(`m.${m}.ref`);
  $("#chronoTitre").textContent = levage ? T("m.niosh.chrono") : T("m.chrono", { m: METHODES[m].nom });
  $("#casePronosupination").hidden = m !== "rula";
  $("#caseDosAppuye").hidden = m !== "rula";
  if (!levage) $("#introParams").textContent = T(`m.${m}.intro`);

  /* NIOSH remplace le panneau postural par le sien : ni les mêmes entrées, ni
     la même sortie. */
  $("#panneauNiosh").hidden = !levage;
  $("#carteNiosh").hidden = !levage;
  $("#panneauPostural").hidden = levage;
  $("#carteSegments").hidden = levage;
  el.synthese.hidden = levage;      // la synthèse par image n'a pas de sens ici

  if (etat.analyse) {
    etat.analyse = recoter(etat.analyse, lireParams());
    majSynthese();
    dessinerInstant(etat.t);
  }
  majAvis();
  majInterface();
}

function majAvis() {
  const charge = +$("#charge").value;
  let texte = "";
  if (etat.methode === "rula" && charge > 10) {
    texte = T("avis.rula", { v: charge });
  } else if (etat.methode === "reba" && charge === 0) {
    texte = T("avis.reba");
  }
  let bloc = document.getElementById("avisMethode");
  if (!texte) { bloc?.remove(); return; }
  if (!bloc) {
    bloc = document.createElement("p");
    bloc.id = "avisMethode";
    bloc.className = "avis";
    el.calcul.parentElement.appendChild(bloc);
  }
  bloc.textContent = texte;
}

document.querySelectorAll(".methode").forEach(b =>
  b.addEventListener("click", () => choisirMethode(b.dataset.methode)));
document.querySelectorAll(".methode").forEach(b => b.addEventListener("keydown", e => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  e.preventDefault();
  const boutons = [...document.querySelectorAll(".methode")];
  const i = boutons.indexOf(b);
  const prochain = e.key === "Home" ? 0 : e.key === "End" ? boutons.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + boutons.length) % boutons.length;
  choisirMethode(boutons[prochain].dataset.methode);
  boutons[prochain].focus();
}));

/* ---------- Branchements ---------- */

el.fichier.addEventListener("change", e => chargerFichier(e.target.files[0]));
el.annuler.addEventListener("click", () => {
  etat.abandon?.abort();
  el.annuler.disabled = true;
  el.progresTexte.textContent = T("suivi.arret");
  el.progresChiffres.textContent = T("suivi.arretDetail");
});
el.lecture.addEventListener("click", basculerLecture);

el.allerPire.addEventListener("click", () => {
  const t = etat.analyse?.synthese?.pire?.t;
  if (t == null) return;
  etat.t = t;
  if (etat.mode === "video") el.video.currentTime = t;
  dessinerInstant(t);
});

el.chrono.addEventListener("click", e => {
  if (!etat.analyse?.images.length) return;
  const r = el.chrono.getBoundingClientRect();
  const tMax = Math.max(...etat.analyse.images.map(i => i.t));
  const t = Math.max(0, Math.min(tMax, ((e.clientX - r.left) / r.width) * tMax));
  etat.t = t;
  if (etat.mode === "video") el.video.currentTime = t;
  dessinerInstant(t);
});

/* Le squelette est cliquable : chaque os ouvre le détail de son segment. */
el.calque.addEventListener("click", e => {
  if (!etat.analyse) return;
  const r = el.calque.getBoundingClientRect();
  const image = imageALInstant(etat.analyse, etat.t);
  const os = osAuPoint(image, e.clientX - r.left, e.clientY - r.top,
                       { largeur: r.width, hauteur: r.height });
  const boite = el.scene.getBoundingClientRect();
  if (os) {
    etat.osSelectionne = os;
    etat.focusDetail = null;          // ouverte depuis l'image : en la fermant, on reste à l'image
    redessinerSquelette();
    afficherDetail(os, e.clientX - boite.left, e.clientY - boite.top);
  } else fermerDetail();
});
el.calque.addEventListener("mousemove", e => {
  if (!etat.analyse) { el.calque.style.cursor = "default"; return; }
  const r = el.calque.getBoundingClientRect();
  const os = osAuPoint(imageALInstant(etat.analyse, etat.t), e.clientX - r.left, e.clientY - r.top,
                       { largeur: r.width, hauteur: r.height });
  el.calque.style.cursor = os ? "pointer" : "crosshair";
});
$("#detailFermer").addEventListener("click", () => fermerDetail(true));
document.addEventListener("keydown", e => { if (e.key === "Escape") fermerDetail(true); });

el.video.addEventListener("timeupdate", () => {
  if (etat.mode === "video" && etat.analyse && !etat.rapportEnCours) { etat.t = el.video.currentTime; dessinerInstant(etat.t); }
});
el.video.addEventListener("ended", () => { etat.lecture = false; el.lecture.textContent = T("bt.lecture"); });
el.video.addEventListener("loadedmetadata", () => { ajusterScene(el.video); dimensionnerCalque(); });
el.photo.addEventListener("load", () => { ajusterScene(el.photo); dimensionnerCalque(); });

/* Plein écran sur la scène — vidéo et calque ensemble, le squelette reste
   cliquable. Pas de bouton là où l'API manque (Safari iOS). */
const majPleinEcran = () => { el.pleinEcran.textContent = T(document.fullscreenElement ? "bt.quitterPlein" : "bt.pleinEcran"); };
if (document.fullscreenEnabled && el.scene.requestFullscreen) {
  el.pleinEcran.hidden = false;
  el.pleinEcran.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else el.scene.requestFullscreen().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => {
    majPleinEcran();
    /* La scène vient de changer de taille : le calque doit suivre. */
    if (etat.analyse) dessinerInstant(etat.t); else effacerCalque();
  });
}

/* Recotation immédiate quand un paramètre non observable change : c'est la
   réponse à « et si la caisse pesait 15 kg ? », sans relancer la détection. */
for (const id of ["charge", "prise", "statique", "repete", "instable", "brusque",
                  "cote", "jambesManuel", "dosAppuye", "epauleHaussee", "brasSoutenu", "pronosupination", "lissage"]) {
  $("#" + id).addEventListener("input", () => {
    if (id === "charge") synchroniserPoids("postural");
    recoterTout();
  });
}
function recoterTout() {
  majSorties();
  majAvis();
  if (!etat.analyse) return;
  const avait = !!etat.analyse.synthese;
  etat.analyse = recoter(etat.analyse, lireParams());
  majSynthese();
  dessinerInstant(etat.t);
  if (avait !== !!etat.analyse.synthese) direResultat({ discret: true });
}
/* Une seconde pression sur la même réponse la retire : on revient à la lecture de l'image. */
document.querySelectorAll("[data-siege]").forEach(b => b.addEventListener("click", () => {
  const reponse = b.dataset.siege === "oui";
  etat.siege = etat.siege === reponse ? null : reponse;
  recoterTout();
}));
$("#siegeAutre").addEventListener("click", () => { ouvrirPanneau("contexte"); $("#jambesManuel").focus(); });
for (const id of ["fps", "precision"]) $("#" + id).addEventListener("input", () => { majSorties(); majReglages(); });

el.exportJson.addEventListener("click", () => {
  if (!etat.analyse) return;
  const s = etat.analyse.synthese;
  const donnees = {
    methode: METHODES[etat.methode].nom,
    methode_posturale: etat.analyse.methode === "rula" ? "RULA" : "REBA",
    genere: new Date().toISOString(),
    source: etat.mode === "demo" ? T("json.demo") : etat.mode,
    fichier: etat.nomFichier,
    contexte_verifie: etat.contexteVerifie,
    analyse_incomplete: etat.analyse.arret || null,
    sauts_de_personne_s: etat.analyse.sauts || [],
    niosh: etat.methode === "niosh" ? { resultat: resultatNiosh(), reperes: lireReperes(),
      poids: +$("#poidsCharge").value, frequence: +$("#frequence").value, duree: $("#dureeTache").value,
      prise: $("#priseNiosh").value, controle_destination: $("#controleDestination").checked } : null,
    parametres: etat.analyse.params,
    synthese: etat.mode !== "image" && s ? {
      images: s.images, ecartees: s.ignorees, duree: +s.duree.toFixed(2),
      median: s.median, p90: s.p90, max: s.max, pire_a_s: +s.pire.t.toFixed(2),
      repartition: s.parNiveau.map(n => ({ niveau: n.niveau, libelle: n.libelle, part: +n.part.toFixed(4) })),
      segment_dominant: s.dominantFrequent
    } : null,
    images: etat.analyse.images.map(i => ({
      t: +i.t.toFixed(3),
      score: i.resultat.score, niveau: i.resultat.risque.niveau,
      /* Les deux cotes sont exportées : le fichier reste exploitable même si
         l'on change d'avis sur la méthode après coup. */
      reba: i.resultats.reba.reba, rula: i.resultats.rula.rula,
      fiable: i.fiable,
      visibilite: i.angles.fiabilite.visibilite,
      avertissements: i.avertissements,
      jambes: i.jambes,
      scores: Object.fromEntries(Object.entries(i.resultat.segments).map(([k, v]) => [k, v.cote])),
      angles: {
        tronc: +i.angles.tronc.flexion.toFixed(1),
        cou: +i.angles.cou.flexion.toFixed(1),
        genou: i.jambes !== "mesurees" ? null : +i.angles.jambes.flexionGenou.toFixed(1),
        bras: +i.angles.bras.flexionBras.toFixed(1),
        coude: +i.angles.bras.flexionCoude.toFixed(1),
        poignet: +i.angles.bras.flexionPoignet.toFixed(1)
      }
    }))
  };
  const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `evaluation-${etat.methode}-${dateDuJour()}.json`;
  document.body.append(a);
  a.click();
  a.remove();
  conserver();
  /* Libérée tout de suite, l'adresse peut disparaître avant le début de l'enregistrement. */
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
});

/* Repères du levage : marquage depuis l'image courante, puis recalcul immédiat. */
for (const [bouton, cle] of [["#marquerOrigine", "origine"], ["#marquerDestination", "destination"]]) {
  $(bouton).addEventListener("click", () => {
    if (etat.mode === "image") return;
    const r = relever(etat.t);
    if (!r) return;
    etat.niosh[cle] = r;
    for (const m of "HVA") etat.saisies.delete(cle[0] + m);
    ecrireReperes();
    majPanneauNiosh();
    majSynoptique(imageALInstant(etat.analyse, etat.t));
    etat.contexteVerifie = false;
    majInterface();
  });
}
for (const id of ["oH", "oV", "oA", "dH", "dV", "dA", "poidsCharge", "frequence",
                  "dureeTache", "priseNiosh", "controleDestination"]) {
  $("#" + id).addEventListener("input", () => {
    if (/^[od][HVA]$/.test(id)) etat.saisies.add(id);
    if (id === "poidsCharge") synchroniserPoids("niosh");
    majSorties();
    /* Le poids sert aux trois méthodes : on recote, pas seulement NIOSH. */
    if (id === "poidsCharge" && etat.analyse) {
      etat.analyse = recoter(etat.analyse, lireParams());
      majSynthese();
    }
    if (etat.methode === "niosh") majPanneauNiosh();
    if (etat.analyse) majSynoptique(imageALInstant(etat.analyse, etat.t));
  });
}
/* La taille étalonne les distances : il faut refaire les mesures, pas seulement
   la cotation. */
$("#taille").addEventListener("change", () => {
  majSorties();
  if (!etat.analyse) return;
  etat.analyse = recoter(etat.analyse, lireParams());
  if (etat.niosh.origine) etat.niosh.origine = relever(etat.niosh.origine.t);
  if (etat.niosh.destination) etat.niosh.destination = relever(etat.niosh.destination.t);
  ecrireReperes();
  dessinerInstant(etat.t);
  majPriorite();
});

/* ---------- Rapport ----------
   Le navigateur sait produire un PDF ; inutile d'embarquer une bibliothèque
   pour refaire ça moins bien. On remplit un document caché, puis on imprime. */

/** Positionne la vidéo sur un instant et attend l'image. */
function allerA(video, t) {
  return new Promise(resolve => {
    let repondu = false;
    const fini = () => { if (repondu) return; repondu = true;
      video.removeEventListener("seeked", fini); clearTimeout(m); resolve(); };
    video.addEventListener("seeked", fini);
    const m = setTimeout(fini, 3000);
    try { video.currentTime = t; } catch (e) { fini(); }
  });
}

/** L'image du pire instant, squelette compris, en JPEG encodé. */
async function imageDuPire() {
  const s = etat.analyse?.synthese;
  if (!s) return null;
  const img = imageALInstant(etat.analyse, s.pire.t);
  const src = etat.mode === "image" ? el.photo : el.video;
  const l = src?.videoWidth || src?.naturalWidth || 960;
  const h = src?.videoHeight || src?.naturalHeight || 540;
  const c = document.createElement("canvas");
  c.width = l; c.height = h;
  const ctx = c.getContext("2d");
  if (etat.mode === "video") await allerA(el.video, s.pire.t);
  ctx.fillStyle = "#0a0e17"; ctx.fillRect(0, 0, l, h);
  if (etat.mode !== "demo" && src) { try { ctx.drawImage(src, 0, 0, l, h); } catch (e) {} }
  dessinerSquelette(ctx, img, { largeur: l, hauteur: h });
  try { return c.toDataURL("image/jpeg", 0.85); } catch (e) { return null; }
}

const texteHTML = valeur => String(valeur ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));

async function preparerRapport() {
  const a = etat.analyse, s = a?.synthese;
  if (!a || !s) return false;
  const M = METHODES[etat.methode];
  const niveaux = M.levage ? METHODES.reba.niveaux : M.niveaux;
  const pire = imageALInstant(a, s.pire.t);
  const niosh = resultatNiosh();
  const photo = etat.mode === "image";
  const demo = etat.mode === "demo";

  const nomMethode = M.levage ? "REBA" : M.nom;
  const pireA = nombre(s.pire.t, 1);
  const { titre: visibilite, avertissements } = decrireQualite(pire, { demo });

  $("#rapTitre").textContent = T(demo ? "rap.titreDemo" : "rap.titre");
  $("#rapSousTitre").textContent = [
    photo ? T("rap.photo") : `${T(demo ? "rap.demo" : "rap.video")} · ${T("rap.images", { n: a.images.length })}`,
    s.ignorees ? T("rap.ecartees", { n: s.ignorees }) : "",
    !photo && !demo ? T("rap.echantillon", { n: a.params.echantillonnage || 6 }) : "",
    M.nom,
    T(etat.contexteVerifie ? "rap.contexteVerifie" : "rap.contexteAVerifier")
  ].filter(Boolean).join(" · ") + (a.arret ? `. ${T("msg.incomplete", jusquA(a.arret))}` : "")
    + (a.sauts?.length ? `. ${T("rap.saut", { t: secondes(a.sauts[0]) })}.` : "");

  const priorite = prioriteHTML();
  $("#rapPriorite").innerHTML = priorite ? `<h2>${T("prio.titre")}</h2>${priorite}` : "";
  $("#rapPriorite").hidden = !priorite;

  const id = [
    ["poste", $("#idPoste").value], ["travailleur", $("#idTravailleur").value],
    ["observateur", $("#idObservateur").value], ["observation", dateLongue($("#idDate").value)],
    ["rapport", dateLongue(dateDuJour())]
  ];
  $("#rapId").innerHTML = id.map(([k, v]) =>
    `<div><dt>${T("rap." + k)}</dt><dd>${texteHTML(v || T("rap.nonPrecise"))}</dd></div>`).join("");

  const img = await imageDuPire();
  $("#rapImage").src = img || "";
  $("#rapImage").style.display = img ? "" : "none";
  $("#rapLegende").textContent =
    (photo ? T("rap.legendePhoto") : T("rap.legende", { m: nomMethode, t: pireA })) + " " + T("rap.legendeSquelette");

  /* Les trois lectures, chacune sur son échelle, jamais additionnées. */
  const lignes = [
    { n: "REBA", s: T("m.reba.sous"), v: pire.resultats.reba.reba, r: pire.resultats.reba.risque, e: T("rap.sur", { max: 15 }) },
    { n: "RULA", s: T("m.rula.sous"), v: pire.resultats.rula.rula, r: pire.resultats.rula.risque, e: T("rap.sur", { max: 7 }) },
    niosh ? { n: "NIOSH", s: T("rap.indice"), r: niosh.risque, e: T("rap.admissibles", { v: nombre(niosh.plr, 1) }),
              v: Number.isFinite(niosh.il) ? nombre(niosh.il, 1) : "∞" } : null
  ].filter(Boolean);
  $("#rapLectures").innerHTML = lignes.map(l =>
    `<div class="rap-lec" style="border-left-color:${COULEURS_NIVEAU[l.r.couleur]}">
       <b>${l.v}</b> <span style="display:inline;font-size:8.5pt">${l.e}</span>
       <span><b style="font-size:9.5pt">${l.n}</b> · ${l.s}${ponctuation(":")}${l.r.libelle.toLowerCase()}</span>
       <span>${l.r.action}</span>
     </div>`).join("");

  const parNiveau = s.parNiveau.filter(n => n.part > 0.001);
  $("#rapSynthese").innerHTML = photo
    ? `<h2>${T("rap.posture", { m: nomMethode })}</h2><p>${T("rap.posturePhoto")}</p>`
    : `
    <h2>${T("rap.synthese", { m: nomMethode })}</h2>
    <div class="rap-stats">
      <div><b>${s.median}</b><span>${T("r.median")}</span></div>
      <div><b>${s.max}</b><span>${T("r.pire", { t: pireA })}</span></div>
      <div><b>${s.p90}</b><span>${T("rap.decile")}</span></div>
      <div><b>${a.images.length}</b><span>${T("r.images")}</span></div>
    </div>
    <div class="rap-barres">${parNiveau.map(n =>
      `<i style="width:${(n.part * 100).toFixed(1)}%;background:${COULEURS_NIVEAU[n.couleur]}"></i>`).join("")}</div>
    <p class="rap-legende">${parNiveau.map(n => `${n.libelle} ${pourcent(n.part)}`).join(" · ")}</p>
    <p class="rap-legende">${conclusionDe(s, niveaux)}</p>`;

  const r = pire.resultat;
  const lignesSeg = (M.levage ? METHODES.reba : M).lignes;
  const entetes = cles => `<thead><tr>${cles.map(c => `<th>${T(c)}</th>`).join("")}</tr></thead>`;
  $("#rapDetail").innerHTML = `
    <h2>${T(photo ? "rap.detailPhoto" : "rap.detail")}</h2>
    <table>${entetes(["p.segment", "rap.angleMesure", "p.score", "p.etat"])}
    <tbody>${lignesSeg.map(l => {
      const seg = r.segments[l.cle]; if (!seg) return "";
      const v = l.cle === "jambes" && pire.jambes !== "mesurees" ? null : l.angle(pire.angles);
      return `<tr><td>${T("seg." + l.cle)}</td>
        <td>${Number.isFinite(v) ? `${direAngle(l, v).valeur} ° ${direAngle(l, v).nom}` : T(l.cle === "jambes" && pire.jambes === "supposees" ? "r.suppose" : "r.declare")}</td>
        <td>${seg.cote} / ${seg.max}</td>
        <td>${ETIQUETTES_SEVERITE[severite(seg.cote, seg.max)]}</td></tr>`;
    }).join("")}</tbody></table>
    ${niosh ? `<h2>${T("rap.levage")}</h2>
      <table>${entetes(["p.multiplicateur", "p.mesure", "p.valeur"])}<tbody>
      ${Object.entries(niosh.multiplicateurs).map(([k, m]) =>
        `<tr><td>${ETIQ_MULT[k]}</td><td>${mesureDuMultiplicateur(k, niosh)}</td>
        <td>${nombre(m.valeur, 2)}</td></tr>`).join("")}
      </tbody></table>
      <p class="rap-legende">${T("rap.plr", { plr: nombre(niosh.plr, 1), poids: nombre(niosh.poids) })}</p>` : ""}`;

  const ligne = (titre, l, fin = "") => `<b>${T(titre)}</b> ${l.join(" · ")}.${fin}<br>`;
  $("#rapPied").innerHTML = `
    <b>${T("rap.visibilite")}</b> ${texteHTML(visibilite)}. ${texteHTML(avertissements.join(" "))}<br>
    ${ligne("rap.parametres", declarationsPosture(a.params, pire.jambes === "supposees"), " " + T("rap.nonNomme"))}
    ${niosh ? ligne("rap.levageDeclare", declarationsLevage({ ...entreesNiosh(), tailleCm: a.params.tailleCm })) : ""}
    ${demo ? "" : ligne("rap.reglages", reglagesAnalyse(a.params, { photo }))}
    <b>${T("rap.portee")}</b> ${T("rap.porteeTexte")}<br>
    <b>${T("rap.methodes")}</b> REBA${ponctuation(":")}Hignett &amp; McAtamney, Applied Ergonomics 31 (2000).
    RULA${ponctuation(":")}McAtamney &amp; Corlett, Applied Ergonomics 24 (1993).
    NIOSH${ponctuation(":")}Waters, Putz-Anderson, Garg &amp; Fine, Ergonomics 36 (1993).`;
  return true;
}

el.imprimer.addEventListener("click", async () => {
  if (!etat.analyse) return;
  const tAvant = etat.t;
  etat.rapportEnCours = true;
  etat.lecture = false;
  el.video.pause();
  cancelAnimationFrame(etat.horlogeDemo);
  majInterface();
  try {
    if (await preparerRapport()) { window.print(); conserver(); }
  } finally {
    etat.rapportEnCours = false;
    etat.t = tAvant;
    /* Remettre la vidéo là où l'utilisateur l'avait laissée. */
    if (etat.mode === "video") { el.video.currentTime = etat.t; dessinerInstant(etat.t); }
    majInterface();
  }
});
window.addEventListener("resize", () => {
  if (!etat.analyse) return;
  /* Au téléphone, la barre d'adresse se replie pendant qu'on lit la fiche, et c'est aussi un « resize » :
     la fiche ouverte sous l'image reste là, seul le squelette se redessine. */
  const d = $("#detailSegment");
  if (!d.hidden && d.classList.contains("dessous") && ficheDessous()) redessinerSquelette();
  else dessinerInstant(etat.t);
});

/* Passer d'une langue à l'autre sans perdre la vidéo ni l'analyse. Un clic avec Ctrl ou Cmd
   ouvre l'autre page, comme n'importe quel lien. */
document.querySelectorAll(".langues a").forEach(a => a.addEventListener("click", e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  try { localStorage.setItem("tms_lang", a.lang); } catch (_) { /* navigation privée : le lien suffit */ }
  changerLangue(a.lang);
  history.replaceState(history.state, "", a.href);   // l'état dit qu'une fiche est ouverte (retour.js)
}));
/* Bouton Retour après un changement de langue : l'adresse suit la langue affichée. */
window.addEventListener("popstate", () => {
  const a = document.querySelector(".langues a.on");
  if (a && a.href !== location.href) history.replaceState(history.state, "", a.href);
});

initialiserParcours();
majSorties();
choisirMethode("reba");
majQualite();
majInterface();
direFichierPerdu();
