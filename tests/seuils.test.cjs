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

/* Choix 11 : l'autoévaluation avait trois zones (4 à 6 jaune, dès 7 rouge), la formation guidée quatre, et la
   question 2 du module 02 disait encore autre chose. Un même effort de 6 était jaune ici, orange là. */
const extrait = (f, debut, fin) => { const s = lire(f), i = s.indexOf(debut); assert.ok(i >= 0, f + " : " + debut); return s.slice(i, s.indexOf(fin, i) + fin.length); };
const echelleApp = f => new Function(extrait(f, "var BORG=[", "\n  ];") + extrait(f, "var BORG_COUL=", ";") + extrait(f, "function borgZone(", "\n  }")
  + "return BORG.map((b, n) => ({ nom: b[0], zone: borgZone(n)[0], couleur: BORG_COUL[n] }));")();
const echelleGuidee = f => new Function(extrait(f, "var BORG_LEVELS = [", "\n  ];") + extrait(f, "var BORG_ZONES = {", "\n  };") + extrait(f, "function borgZone(", "\n")
  + "return BORG_LEVELS.map(l => ({ nom: l.name, zone: borgZone(l.num).label, couleur: l.badge }));")();
const ZONES = [[3, /^(Zone verte|Green zone) · /], [5, /^(Zone jaune|Yellow zone) · /], [7, /^(Zone orange|Orange zone) · /], [10, /^(Zone rouge|Red zone) · /]];

for (const [app, guidee] of [["app.js", "formation-guidee.js"], ["app.en.js", "formation-guidee.en.js"]]) {
  test("échelle de l'effort : la même table dans " + app + " et " + guidee, () => {
    const a = echelleApp(app), g = echelleGuidee(guidee);
    assert.equal(a.length, 11); assert.equal(g.length, 11);
    for (let n = 0; n <= 10; n++) {
      assert.match(a[n].zone, ZONES.find(([max]) => n <= max)[1], app + " niveau " + n);
      assert.equal(g[n].zone, a[n].zone, "niveau " + n);
      assert.equal(g[n].couleur, a[n].couleur, "niveau " + n);
    }
  });
  test(guidee + " : la question 2 du module 02 dit la même table que l'échelle", () => {
    const q = modules(guidee).find(m => m.id === "charge").quiz[1], six = echelleGuidee(guidee)[6].nom.toLowerCase();
    assert.match(q.explain, /(De 0 à 3, zone verte|From 0 to 3, green zone)/);
    assert.match(q.explain, /(À 4 et 5, zone jaune|At 4 and 5, yellow zone)/);
    assert.match(q.explain, new RegExp("(Dès 6|From 6), [«“]\\s?" + six + "\\s?[»”], (c'est la zone orange|it is the orange zone)"));
    assert.match(q.explain, /(À 8 et plus, zone rouge|At 8 and above, red zone)/);
    assert.ok(q.options[q.answer].includes(six), "la bonne réponse nomme le niveau 6 : " + q.options[q.answer]);
    const l = q.options.map(o => o.length);
    assert.ok(l[q.answer] < Math.max(...l) && l[q.answer] > Math.min(...l), l.join("/"));
  });
}

test("échelle de l'effort : plus aucune trace des trois anciennes zones", () => {
  const vieux = /Zone soutenable longtemps|Surveille la durée et prévois des pauses|Risque élevé : réduis l'effort|zones verte\/jaune|zones orange\/rouge|sustain for a long time"|Level you can keep up for a long time|Watch the duration and plan breaks|High risk: ease off the effort|green\/yellow zones|orange\/red zones/;
  for (const f of PUBLIES) assert.doesNotMatch(lire(f), vieux, f);
  for (const f of FR) assert.match(lire(f), /id="bdZone">Zone verte · effort durable</, f);
  for (const f of EN) assert.match(lire(f), /id="bdZone">Green zone · sustainable effort</, f);
});
