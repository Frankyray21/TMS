/* Valeurs de sécurité choisies par François le 22 décembre 2026 (choix 10 à 14). Chacune est dite à plusieurs
   endroits (leçon, quiz, fiche, plan, bilan, fenêtres) : une seule valeur partout, en français et en anglais. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const RACINE = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(RACINE, f), "utf8");
/* Tout ce que le site publie et qu'une personne peut lire (la vieille maquette n'est pas publiée). */
const PUBLIES = ["", "evaluation/", "cotation-video/", "cotation-video/js/", "worker/"].flatMap(d => fs.readdirSync(path.join(RACINE, d))
  .filter(n => /\.(html|js|webmanifest)$/.test(n) && !/\.min\.js$|^(formation-guidee-design\.html|support\.js)$/.test(n)).map(n => d + n));
/* La fenêtre « Les bons réflexes » est la même sur ces 22 pages. */
const PAGES = ["index", "partie-2", "partie-3", "partie-4", "partie-5", "formation", "formation-2", "formation-3", "formation-4", "formation-5", "evaluation/index"];
const FR = PAGES.map(p => p + ".html"), EN = PAGES.map(p => p + ".en.html");
const reflexe = (f, titre) => (lire(f).match(new RegExp("<h5>" + titre + "</h5><p>([^<]+)</p>")) || [])[1];
/* Les modules de la formation guidée, lus dans son vrai code. */
const modules = f => { const s = lire(f), i = s.indexOf("var MODULES = ["); return new Function("return " + s.slice(i + 14, s.indexOf("\n  ];", i) + 4))(); };
const question = (f, module, debut) => modules(f).find(m => m.id === module).quiz.find(q => q.q.startsWith(debut));

test("la liste des fichiers publiés couvre bien le site, l'app et l'analyse vidéo", () => {
  for (const f of ["index.html", "app.en.js", "diapos.js", "formation-guidee.js", "evaluation/plan.js", "evaluation/bilan.js", "cotation-video/index.html", "worker/worker.js", ...FR, ...EN]) assert.ok(PUBLIES.includes(f), f);
});

/* Choix 10 : la leçon disait « 15 à 30 secondes, 3 à 4 fois par heure », le plan « 30 à 60 secondes, toutes
   les 20 à 30 minutes », et le module 04 « un peu chaque heure ». */
test("micro-pauses : 30 à 60 secondes, toutes les 20 à 30 minutes, partout", () => {
  for (const f of PUBLIES) {
    const s = lire(f);
    assert.doesNotMatch(s, /15 à 30 ?s|3 à 4 fois par heure|un peu chaque heure|mouvements chaque heure|15 to 30 ?s|3 to 4 times an hour|little each hour|movements each hour/i, f);
    for (const [, d] of s.matchAll(/(?:toutes les|every) (\d+ (?:à|to) \d+) minutes/g)) assert.match(d, /^20 (?:à|to) 30$/, f);
    for (const [, d] of s.matchAll(/micro-?(?:pause|break)s?\b[^.!?]{0,60}?(\d+ (?:à|to) \d+) (?:secondes|seconds)/gi)) assert.match(d, /^30 (?:à|to) 60$/, f);
  }
  for (const f of ["diapos.js", "formation-guidee.js", "app.js", "evaluation/plan.js", "partie-2.html", "formation-2.html"]) assert.match(lire(f), /30 à 60 secondes, toutes les 20 à 30 minutes/, f);
  for (const f of ["diapos.js", "formation-guidee.en.js", "app.en.js", "evaluation/plan.js", "partie-2.en.html", "formation-2.en.html"]) assert.match(lire(f), /30 to 60 seconds, every 20 to 30 minutes/, f);
  for (const f of FR) assert.match(reflexe(f, "Micro-pauses"), /30 à 60 secondes, toutes les 20 à 30 minutes\./, f);
  for (const f of EN) assert.match(reflexe(f, "Micro-breaks"), /30 to 60 seconds, every 20 to 30 minutes\./, f);
});

test("quiz : la bonne réponse donne la même fréquence que la leçon, et sa longueur ne la trahit pas", () => {
  for (const [f, module, debut, attendu] of [
    ["formation-guidee.js", "charge", "À quelle fréquence", /^30 à 60 secondes, toutes les 20 à 30 minutes$/],
    ["formation-guidee.en.js", "charge", "How often should", /^30 to 60 seconds, every 20 to 30 minutes$/],
    ["formation-guidee.js", "hygiene", "Tu travailles assis", /toutes les 20 à 30 minutes$/],
    ["formation-guidee.en.js", "hygiene", "You work sitting", /every 20 to 30 minutes$/]]) {
    const q = question(f, module, debut), l = q.options.map(o => o.length), bonne = l[q.answer];
    assert.match(q.options[q.answer], attendu, f);
    assert.match(q.explain, /toutes les 20 à 30 minutes|every 20 to 30 minutes/, f);
    assert.ok(bonne < Math.max(...l) && bonne > Math.min(...l), f + " " + module + " : " + l.join("/"));
  }
});
