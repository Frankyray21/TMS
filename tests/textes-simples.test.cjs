/* Textes que lit une personne peu à l'aise en lecture : exacts d'abord, puis courts et en mots courants. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const lire = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

/* Inconfort, douleur, lésion : les signes disent où on en est. Une durée (« 0 à 6 semaines ») faisait croire
   à une personne qui a mal au repos depuis deux semaines qu'elle en était au premier stade. */
for (const f of ["index.html", "index.en.html", "formation.html", "formation.en.html", "formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : les trois étapes montrent un signe, jamais une durée", () => {
    const etapes = [...lire(f).matchAll(/class="eb-phase">([^<]+)</g)].map(m => m[1]);
    assert.equal(etapes.length, 3);
    for (const e of etapes) assert.doesNotMatch(e, /\d|semaine|week|phase/i, e);
  });
  /* « Même hors effort » puis « Même au repos » : deux fois la même chose. Stades du CCHST : après le travail, puis même au repos. */
  test(f + " : l'étape 2 dure après le travail, l'étape 3 ne lâche plus", () => {
    const [, deux, trois] = [...lire(f).matchAll(/class="eb-phase">([^<]+)</g)].map(m => m[1]);
    assert.match(deux, /^(Au travail, et encore après|At work, and still afterwards)$/);
    assert.match(trois, /^(Tout le temps, même au repos|All the time, even at rest)$/);
    assert.match(lire(f), /<b>(après le travail|after work)<\/b>[\s\S]*<b>(tout le temps, même au repos|all the time, even at rest)<\/b>/, "les colonnes disent la même chose que la frise");
  });
}

/* Le quiz de la formation guidée est lu dans son vrai code. */
function quiz(fichier) {
  const s = lire(fichier), i = s.indexOf("var MODULES = ["), j = s.indexOf("\n  ];", i);
  return new Function("return " + s.slice(i + 14, j + 4))().flatMap(m => m.quiz.map((q, n) => ({ ou: m.id + " " + (n + 1), ...q })));
}
const mots = t => t.split(/\s+/).filter(x => /[\p{L}\d]/u.test(x)).length;

for (const f of ["formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : aucune phrase d'explication du quiz ne dépasse 20 mots", () => {
    for (const q of quiz(f)) for (const phrase of q.explain.split(/(?<=[.!?…])\s+/)) {
      assert.ok(mots(phrase) <= 20, `${q.ou} : ${mots(phrase)} mots : ${phrase}`);
    }
  });
}

test("titres du bilan, familles de contraintes et leçons : des mots courants", () => {
  const savants = /chronicisation|chronicité|chronicity|biomécanique des mouvements|movement biomechanics|biomechanics of your movements|\((?:biomécanique|individuel|environnement|biomechanical|individual|environmental)\)/i;
  for (const f of ["evaluation/bilan.js", "index.html", "index.en.html", "partie-2.html", "partie-2.en.html", "formation.html", "formation.en.html",
    "formation-2.html", "formation-2.en.html", "formation-guidee.js", "formation-guidee.en.js", "app.js", "app.en.js"]) {
    assert.doesNotMatch(lire(f), savants, f);
  }
});

/* Le site tutoie partout : « Continuez » accueillait encore la première fiche ouverte. */
test("le site tutoie : ni « vous », ni « votre », ni verbe en -ez dans les textes français", () => {
  const dossiers = ["", "evaluation/"], racine = path.join(__dirname, "..");
  const fichiers = dossiers.flatMap(d => fs.readdirSync(path.join(racine, d)).filter(n => /\.(html|js)$/.test(n) && !/\.en\.|\.min\./.test(n)).map(n => d + n));
  assert.ok(fichiers.includes("app.js") && fichiers.includes("index.html") && fichiers.includes("evaluation/bilan.js"));
  for (const f of fichiers) {
    const trouves = (lire(f).match(/(?<!\p{L})(?:vous|votre|vos|vôtres?|\p{L}+ez)(?!\p{L})/giu) || []).filter(m => !/^(?:chez|assez|nez)$/i.test(m));
    assert.deepEqual(trouves, [], f);
  }
});

/* Un même conseil partout : à qui parler d'une douleur, et à quelle hauteur travailler. */
test("douleur : le superviseur d'abord, jamais « un collègue » ; bras levés : entre les hanches et les épaules", () => {
  for (const f of ["app.js", "app.en.js", "evaluation/plan.js"]) {
    /* plan.js garde les anciens libellés à gauche des deux-points, pour retrouver les mesures déjà enregistrées */
    const textes = lire(f).split("\n").map(l => l.replace(/^\s*"[^"]+": /, "")).join("\n");
    assert.doesNotMatch(textes, /à un collègue, un supérieur|to a coworker, a supervisor|travailler à hauteur d'épaule|work at shoulder height/, f);
    assert.match(textes, /superviseur immédiat, puis au conseiller|immediate supervisor, then to the health and safety advisor/, f);
  }
});

test("plan déjà enregistré : l'ancienne mesure « douleur » mène à la nouvelle, sans doublon", () => {
  const s = lire("evaluation/plan.js"), i = s.indexOf("var ANCIENNES = "), table = new Function("return " + s.slice(i + 16, s.indexOf("\n};", i) + 2))();
  for (const [vieux, neuf] of Object.entries(table["s-douleur"])) assert.ok(!(neuf in table["s-douleur"]), vieux);
  assert.match(table["s-douleur"]["Signale ta douleur tôt à un collègue, un supérieur ou le comité de santé-sécurité."], /superviseur immédiat/);
  assert.match(table["s-douleur"]["Report your pain early to a coworker, a supervisor or the health and safety committee."], /immediate supervisor/);
});

/* La fenêtre « Les bons réflexes » renvoie à une partie qui existe, dans la bonne langue. */
test("« Les bons réflexes » : le bas de la fenêtre mène à la partie qui les détaille", () => {
  const pages = ["index", "partie-2", "partie-3", "partie-4", "partie-5", "formation", "formation-2", "formation-3", "formation-4", "formation-5", "evaluation/index"];
  for (const nom of pages) for (const ext of [".html", ".en.html"]) {
    const page = nom + ext, pied = lire(page).match(/<p class="refl-foot">.*?<\/p>/);
    assert.ok(pied, page);
    assert.doesNotMatch(pied[0], /plus bas dans la page|further down the page/, page);
    const href = pied[0].match(/href="([^"#]*)#reflexes"/);
    assert.ok(href, page + " : lien vers la partie");
    const cible = href[1] || page;
    assert.equal(/\.en\.html$/.test(cible), ext === ".en.html", page + " -> " + cible);
    assert.match(lire(cible), /id="reflexes"/, page + " -> " + cible);
  }
});

for (const f of ["formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : le quiz, sa correction et sa source s'écrivent sans tiret long", () => {
    for (const q of quiz(f)) assert.doesNotMatch(JSON.stringify(q), /[—–]/, q.ou);
  });
}

/* Durée de l'autoévaluation : l'affiche promettait 2 minutes, le premier écran en annonçait 10, sans dire pourquoi. */
test("durée annoncée : cocher prend 2 minutes, avec le plan environ 10, partout pareil", () => {
  for (const f of ["evaluation/index.html", "evaluation/index.en.html"]) {
    const s = lire(f), choix = s.match(/ev-choix-eval[\s\S]*?class="ev-choix-m">([^<]+)</)[1];
    assert.match(choix, /(Cocher|Checking)\s?: 2 min · (avec le plan|with the plan)\s?: (environ|about) 10 min/, f);
    assert.match(s, /(Cocher prend 2 minutes ; avec le plan, environ 10|Checking takes 2 minutes; with the plan, about 10)\./, f);
  }
  /* 10 minutes ne s'annonce jamais sans le plan */
  for (const f of ["evaluation/index.html", "evaluation/index.en.html", "evaluation/manifest.webmanifest", "evaluation/manifest.en.webmanifest", "evaluation/evaluation.js", "evaluation/affiche.html", "index.html", "index.en.html", "formation.html", "formation.en.html"]) {
    for (const m of lire(f).matchAll(/(?:environ|about) 10\b/gi)) assert.match(lire(f).slice(Math.max(0, m.index - 40), m.index + 30), /plan/, f);
  }
});

/* Conclusion : on agit d'abord à la source (aide mécanique, collègue, hauteur), les gestes viennent en dernier. */
test("« Ce qu'il faut retenir » : l'aide d'abord, puis la rotation et les pauses, puis les gestes", () => {
  for (const [f, ordre] of [
    ["partie-5.html", ["aide mécanique", "collègue", "bonne hauteur", "change de tâche", "micro-pauses", "échauffement", "bons gestes"]],
    ["partie-5.en.html", ["mechanical aid", "coworker", "right height", "switch tasks", "micro-breaks", "warm-up", "handling techniques"]]]) {
    for (const page of [f, f.replace("partie", "formation")]) {
      const pilier = lire(page).match(/class="pilier p1[^>]*>(.*?)<\/div>/)[1], places = ordre.map(m => pilier.indexOf(m));
      assert.ok(places.every((p, i) => p > (i ? places[i - 1] : 0)), page + " : " + places.join(" "));
    }
  }
});

/* La vidéo « Préserver son corps » parle français : la page anglaise le dit avant qu'on la lance, et en donne le message. */
test("vidéo en français : chaque page anglaise l'annonce au menu et près de la vidéo, avec son message", () => {
  const pages = fs.readdirSync(path.join(__dirname, "..")).filter(f => f.endsWith(".en.html") && /id="lecteur-video"/.test(lire(f)));
  assert.equal(pages.length, 10);
  for (const f of pages) {
    const s = lire(f), fenetre = s.slice(s.indexOf('id="voile-video"'), s.indexOf('id="lecteur-video"'));
    assert.match(s, /data-ouvrir-video>[^<]*\(in French\)</, f);
    assert.match(fenetre, /The video is in French\.<\/strong> Its message: [^<]{100,}/, f);
    assert.match(s, /class="video-titre">[^<]*in French</, f);
    assert.doesNotMatch(lire(f.replace(".en.html", ".html")), /in French/, f);
  }
});

/* Les fichiers de la racine et de l'app « Autoévaluation » : elle a sa propre copie des fenêtres du site. */
const pagesEtScripts = () => ["", "evaluation/"].flatMap(d => fs.readdirSync(path.join(__dirname, "..", d)).map(n => d + n));

/* Agir tôt aide, sans garantie : le CCHST dit que l'atteinte peut devenir chronique et parfois irréversible.
   Le site promettait « pris tôt, tout se corrige facilement ». */
const PROMESSES = /se règle vite|se soigne vite|(?:tout )?se corrige facilement|reste réversible|récupération rapide|retrouver sa capacité|évite que (?:le problème|ça|les microlésions)|sorted out fast|heals fast|easily fixed|still reversible|fast recovery|get your capacity back|keeps (?:the problem|it|the micro-injuries) from/i;
test("agir tôt : le site dit « plus facilement », jamais « vite guéri »", () => {
  const fichiers = pagesEtScripts().filter(n => /\.(html|js)$/.test(n) && !/\.min\.|-design\./.test(n));
  assert.ok(["partie-5.en.html", "app.js", "evaluation/index.en.html", "evaluation/bilan.js"].every(f => fichiers.includes(f)));
  for (const f of fichiers) {
    const promesse = PROMESSES.exec(lire(f));
    assert.equal(promesse && promesse[0], null, f);
  }
});

/* Le disque L4-L5 n'est pas « tout en bas de la colonne » : L5-S1, le sacrum et le coccyx sont plus bas. */
test("disque L4-L5 : dans le bas du dos, jamais tout en bas de la colonne", () => {
  const pages = pagesEtScripts().filter(f => f.endsWith(".html") && /assis_basdudos/.test(lire(f)));
  assert.equal(pages.length, 22);
  for (const f of pages) {
    assert.match(lire(f), /<figcaption>(?:La zone L4-L5, dans le bas du dos,|The L4-L5 area, in the lower back,)/, f);
    assert.doesNotMatch(lire(f), /tout en bas de la colonne|right at the bottom of the spine/, f);
  }
});
