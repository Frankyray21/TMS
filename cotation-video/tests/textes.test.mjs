/* Le français et l'anglais vont ensemble : mêmes clés, mêmes valeurs à remplir, mêmes pages,
   et un seul calcul. */
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { TEXTES, choisirLangue, t, tn, nombre, pourcent, secondes, ponctuation } from "../js/textes.js";
import { ecrirePage } from "../outils/pages.mjs";
import { NIVEAUX as REBA, ETIQUETTES_SEVERITE, calculerREBA, synthetiser } from "../js/reba.js";
import { NIVEAUX as RULA } from "../js/rula.js";
import { NIVEAUX as NIOSH, ETIQUETTES, DUREES, PRISES, calculerNIOSH } from "../js/niosh.js";
import { ErreurClaire } from "../js/config.js";

const racine = new URL("../", import.meta.url);
const lire = f => readFile(new URL(f, racine), "utf8");
const enAnglais = f => { choisirLangue("en"); try { return f(); } finally { choisirLangue("fr"); } };
const variables = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
const balises = s => [...s.matchAll(/<\/?(\w+)/g)].map(m => m[0]);

/* Les mots qui s'écrivent pareil dans les deux langues. Tout autre texte identique est un oubli. */
const PAREILS = new Set(["bt.pause", "m.reba.ref", "m.rula.ref", "maj.abduction", "u.flexion", "etape.cotation",
  "p.segment", "p.angle", "p.score", "q.etat.visible", "rula.n1", "niosh.n1", "point.destination", "suivi.reste", "fiche.base"]);

test("chaque texte existe en français et en anglais, avec les mêmes valeurs à remplir", () => {
  for (const [cle, textes] of Object.entries(TEXTES)) {
    assert.equal(textes.length, 2, `${cle} : il faut deux langues`);
    const [fr, en] = textes;
    assert.ok(fr.trim() && en.trim(), `${cle} : une langue est vide`);
    assert.deepEqual(variables(en), variables(fr), `${cle} : valeurs différentes`);
    assert.deepEqual(balises(en), balises(fr), `${cle} : mise en forme différente`);
    if (fr === en) assert.ok(PAREILS.has(cle), `${cle} : pas traduit`);
    assert.doesNotMatch(fr + en, /[—–]/, `${cle} : tiret long`);
    assert.doesNotMatch(en, /[éèàçêôûî«»]|\u00a0/i, `${cle} : reste de français dans l'anglais`);
  }
});

test("chaque accord a son singulier et son pluriel", () => {
  for (const cle of Object.keys(TEXTES)) {
    if (cle.endsWith(".un")) assert.ok(cle.replace(/un$/, "plusieurs") in TEXTES, cle);
    if (cle.endsWith(".plusieurs")) assert.ok(cle.replace(/plusieurs$/, "un") in TEXTES, cle);
  }
  assert.equal(tn("suivi.evaluees", 0), "0 image évaluée");
  assert.equal(tn("suivi.evaluees", 2), "2 images évaluées");
  assert.equal(enAnglais(() => tn("suivi.evaluees", 0)), "0 images scored");
  assert.equal(enAnglais(() => tn("suivi.evaluees", 1)), "1 image scored");
});

test("le code ne demande que des textes qui existent", async () => {
  const cles = new Set(Object.keys(TEXTES)), demandees = new Set(), debuts = new Set();
  for (const f of await readdir(new URL("js/", racine))) {
    if (f === "textes.js") continue;
    const source = await lire("js/" + f);
    /* Une clé entière, ou un début de clé que le code complète : `seg.${cle}`, "rap.prise" + n. */
    for (const m of source.matchAll(/["'`]((?:[a-z]+\.)+(?:\w+(?:\.\w+)*)?)(\$\{|["'`]\s*\+|["'`])/gi)) {
      if (m[2].length > 1 || m[1].endsWith(".")) debuts.add(m[1]); else demandees.add(m[1]);
    }
    /* Une phrase française écrite dans le code ne serait jamais traduite. */
    for (const m of source.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").matchAll(/["'`]([^"'`\n]*[éèàçêôû][^"'`\n]*)["'`]/g)) {
      assert.ok(!m[1].trim().includes(" "), `${f} : texte à mettre dans textes.js : ${m[1]}`);
    }
  }
  const famille = [...new Set([...cles].map(c => c.split(".")[0]))];
  for (const c of demandees) if (famille.includes(c.split(".")[0])) assert.ok(cles.has(c) || cles.has(c + ".un"), `clé inconnue : ${c}`);
  for (const d of debuts) if (famille.includes(d.split(".")[0])) assert.ok([...cles].some(c => c.startsWith(d)), `aucune clé ne commence par ${d}`);
});

test("les deux pages sont à jour et jumelles", async () => {
  const [fr, en] = [await lire("index.html"), await lire("index.en.html")];
  assert.equal(ecrirePage(fr, "fr"), fr, "index.html : lancer node outils/pages.mjs");
  assert.equal(ecrirePage(fr, "en"), en, "index.en.html : lancer node outils/pages.mjs");
  assert.equal(ecrirePage(en, "fr"), fr, "la page anglaise redonne la page française");
  for (const html of [fr, en]) {
    for (const m of html.matchAll(/data-t="([^"]+)"/g)) assert.ok(m[1] in TEXTES, `clé inconnue dans la page : ${m[1]}`);
    const sansBalises = html.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(sansBalises, /[—–]/, "tiret long dans la page");
  }
  assert.doesNotMatch(en.replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>/g, ""), /[éèàçêôûî]/i, "reste de français dans la page anglaise");
});

test("un seul calcul : la langue change les mots, jamais le résultat", () => {
  const posture = { tronc: { flexion: 45 }, cou: { flexion: 25 }, bras: { flexion: 60 }, charge: { chargeKg: 12 } };
  const levage = { origine: { H: 40, V: 30, A: 30 }, destination: { V: 100 }, poids: 15, frequence: 3, duree: "longue", prise: "mauvaise" };
  const fr = calculerREBA(posture), en = enAnglais(() => calculerREBA(posture));
  assert.equal(en.reba, fr.reba);
  assert.equal(enAnglais(() => calculerNIOSH(levage).il), calculerNIOSH(levage).il);
  assert.equal(fr.risque.libelle, "Moyen");
  assert.equal(enAnglais(() => fr.risque.libelle), "Medium", "un résultat déjà calculé se relit dans l'autre langue");
  const images = [{ t: 0, resultat: fr }, { t: 1, resultat: fr }];
  assert.equal(enAnglais(() => synthetiser(images).parNiveau[2].libelle), "Medium");
  assert.equal(enAnglais(() => new ErreurClaire("msg.photoIllisible").message), TEXTES["msg.photoIllisible"][1]);
});

test("les termes anglais sont ceux des méthodes publiées", () => enAnglais(() => {
  assert.deepEqual(REBA.map(n => n.libelle), ["Negligible", "Low", "Medium", "High", "Very high"]);
  assert.equal(RULA.length, 4);
  assert.equal(NIOSH.length, 4);
  assert.deepEqual(["tronc", "cou", "jambes", "bras", "avantBras", "poignet"].map(s => t("seg." + s)),
    ["Trunk", "Neck", "Legs", "Upper arm", "Lower arm", "Wrist"]);
  assert.equal(t("p.plr"), "Recommended weight limit");
  assert.equal(t("i.scoreNiosh"), "NIOSH lifting index");
  assert.equal([...ETIQUETTES_SEVERITE].length + Object.keys(ETIQUETTES).length + DUREES.length + PRISES.length, 4 + 6 + 3 + 3);
}));

test("nombres, pourcentages et durées s'écrivent comme dans la langue", () => {
  assert.equal(nombre(2.5, 1), "2,5");
  assert.equal(pourcent(0.456), "46\u00a0%");
  assert.equal(ponctuation(":"), "\u00a0: ");
  assert.equal(secondes(9.96), "10 s");
  assert.equal(secondes(119.7), "2 min 00 s", "jamais 60 secondes dans une minute");
  assert.equal(secondes(65), "1 min 05 s");
  enAnglais(() => { assert.equal(nombre(2.5, 1), "2.5"); assert.equal(pourcent(0.456), "46%"); assert.equal(ponctuation(";"), "; "); });
});
