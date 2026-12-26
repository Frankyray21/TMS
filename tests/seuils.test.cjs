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
      assert.equal(g[n].nom, a[n].nom, "niveau " + n + " : le nom appris dans la formation");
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

/* Les mots du site sont décalés de la CR-10 qu'emploie l'INSPQ (guide 2796 : 3 modéré, 5 élevé, 7 très élevé ; ici
   4 modéré, 5 moyen, 7 dur). Sous le seul nom « échelle de Borg », on comparait son chiffre à une grille faite pour l'autre. */
test("échelle de l'effort : « adaptée de Borg » là où elle est présentée", () => {
  const fenetre = f => (lire(f).match(/class="borg-modal-titre">[^<]+<span>· ([^<]+)<\/span>/) || [])[1];
  for (const f of FR) assert.equal(fenetre(f), "(adaptée de Borg)", f);
  for (const f of EN) assert.equal(fenetre(f), "(adapted from Borg)", f);
  assert.match(lire("formation-guidee.js"), /Échelle de l\\'effort perçu <span[^>]*>\(adaptée de Borg\)</);
  assert.match(lire("formation-guidee.en.js"), /Perceived exertion scale <span[^>]*>\(adapted from Borg\)</);
  for (const f of PUBLIES) assert.doesNotMatch(lire(f), /aussi appelée échelle de Borg|also called the Borg scale/, f);
});

/* Choix 12 : deux facteurs forts (14 sur 100), vibrations et froid (7) ou une douleur seule (7) donnaient « Risque faible ».
   Le vrai calcul et le vrai bilan sont rejoués pour chaque couple de cases. */
const { evaluation } = require("./evaluation-simulee.cjs");
const { app, lignesPDF } = require("./page-simulee.cjs");
const RANG = { "faible": 0, "modere": 1, "eleve": 2, "tres-eleve": 3 };
/* « pris tôt, il se corrige plus facilement » : seulement pour un risque faible */
const FACILE = /se corrige plus facilement|easier to fix/;

for (const lang of ["fr", "en"]) {
  const e = evaluation(lang), cles = e.items.map(i => i.cle), poids = Object.fromEntries(e.items.map(i => [i.cle, i.poids]));
  const grave = (...c) => c.includes("s-douleur") || c.filter(k => poids[k] >= 3).length >= 2 || e.combos.some(x => x.tous.every(g => g.some(k => c.includes(k))));

  test(lang + " : une douleur seule, deux facteurs forts ou une combinaison nommée : au moins « Risque modéré »", () => {
    assert.deepEqual([...cles].filter(k => poids[k] === 3), ["s-efforts", "s-repetition", "s-charges", "s-douleur"]);
    assert.equal(e.combos.length, 3);
    const paires = cles.flatMap((a, i) => cles.slice(i + 1).map(b => [a, b])), choix = [...cles.map(k => [k]), ...paires];
    assert.equal(paires.length, 153);
    const seule = {}; let releves = 0;
    for (const c of choix) {
      const r = e.cocher(...c), ou = c.join(" + ");
      if (c.length === 1) seule[c[0]] = r.score; else assert.ok(r.score >= Math.max(...c.map(k => seule[k])), ou + " : la note baisse");
      if (grave(...c)) {
        releves++;
        assert.ok(r.score >= 25 && RANG[r.eval.niveau] >= 1, ou + " : " + r.score);
        assert.match(r.niveau, lang === "en" ? /^Moderate risk/ : /^Risque modéré/, ou);
        assert.match(r.raison, lang === "en" ? /at least moderate\.$/ : /au moins modéré\.$/, ou);
        assert.doesNotMatch(r.bilan, FACILE, ou);
        assert.equal(r.eval.niveauTexte, r.niveau);
      } else {
        assert.equal(r.eval.niveau, "faible", ou + " : " + r.score);
        assert.doesNotMatch(r.raison, /au moins modéré|at least moderate/, ou);
      }
    }
    assert.ok(releves >= 24, releves);
  });

  test(lang + " : cocher une case de plus ne fait jamais baisser la note", () => {
    let graine = 12; const hasard = n => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine % n; };
    for (let tour = 0; tour < 10; tour++) {
      const reste = [...cles], coches = []; let avant = 0, texte = "";
      while (reste.length) {
        coches.push(reste.splice(hasard(reste.length), 1)[0]);
        const r = e.cocher(...coches);
        assert.ok(r.score >= avant, coches.join(" + ") + " : " + avant + " puis " + r.score + " " + texte);
        avant = r.score; texte = r.niveau;
      }
      assert.equal(avant, 100);
    }
  });

  test(lang + " : le plan, son PDF et la ligne transmise disent « modéré » comme la page", async () => {
    for (const c of [["s-douleur"], ["s-efforts", "s-repetition"], ["s-vibrations", "s-froid"]]) {
      const recus = [], vrai = e.cocher(...c).eval;
      const a = app({ lang, cases: Object.fromEntries(e.items.map(i => [i.cle, i.libelle])), vraiPDF: true, repondre: async (url, q) => {
        if (q.method === "POST") { recus.push(JSON.parse(q.body)); return { ok: true, id: "rec1", pdf: true }; }
        return url.endsWith("/employes") ? { ok: true, employes: [] } : { plans: true };
      } });
      await a.calme(); a.cocher(...c);
      a.window.TMS_EVAL = vrai; a.document.dispatchEvent(new a.window.CustomEvent("tms:evaluation", { detail: vrai }));
      a.ecrireNom("Alice Tremblay"); a.ajouterMesure("Demander un palan"); await a.enregistrer();
      assert.equal(recus.length, 1, a.envoi());
      assert.deepEqual([recus[0].score, recus[0].niveau], [25, "modere"], c.join(" + "));
      assert.match(lignesPDF(recus[0].pdf).join(" "), lang === "en" ? /25\/100 · Moderate risk/ : /25\/100 · Risque modéré/, c.join(" + "));
    }
  });
}

/* L'arc du cadran restait vert à 25, sous un « Risque modéré » jaune. Sur sa largeur, 25, 50 et 75 tombent à 15, 50 et 85 %. */
test("cadrans : l'arc prend la couleur du niveau dès 25, 50 et 75 (pages, bilan et PDF)", () => {
  const teintes = ["#6fc24a", "#e3c54a", "#f08a2e", "#e8404a"], places = [0, 15, 50, 85];
  for (const f of [...FR, ...EN, "evaluation/bilan.js"]) {
    const t = [...lire(f).matchAll(/<stop offset="(\d+)%" stop-color="(#6fc24a|#e3c54a|#f08a2e|#e8404a)"/g)];
    assert.ok(t.length >= 4 && t.length % 4 === 0, f + " : " + t.length);
    t.forEach((m, i) => assert.deepEqual([Number(m[1]), m[2]], [places[i % 4], teintes[i % 4]], f));
  }
  teintes.forEach((c, i) => assert.ok(lire("evaluation/plan.js").includes(`gr.addColorStop(${places[i] / 100}, "${c}")`), c));
  for (const f of ["app.js", "app.en.js"]) assert.deepEqual([...lire(f).matchAll(/coul = "(#[0-9a-f]{6})"/g)].map(m => m[1]), teintes, f);
});

/* Choix 13 : devant un outil qui vibre, le plan proposait la durée puis les gants, jamais l'outil ; la fiche « Outils »
   n'avait aucune piste, et rien ne disait que les gants ne suffisent pas. */
const L_OUTIL = /^(Fais entretenir ou changer l'outil|Get (the|a) .*tool serviced or replaced)/;
const objet = (debut, EN) => { const s = lire("evaluation/plan.js"), i = s.indexOf(debut); return new Function("EN", "return " + s.slice(i + debut.length, s.indexOf("\n};", i) + 2))(EN); };

for (const lang of ["fr", "en"]) {
  const mesures = objet("var MESURES = ", lang === "en"), anciennes = objet("var ANCIENNES = "), fiches = evaluation(lang).details, items = evaluation(lang).items;
  const gants = l => l.filter(t => /gants antivibrations|anti-vibration gloves/i.test(t));

  test(lang + " : vibrations et outils : entretenir ou changer l'outil d'abord, les gants en dernier", () => {
    for (const [ou, liste] of [["plan, vibrations", mesures["s-vibrations"]], ["plan, outils", mesures["s-outils"]],
      ["fiche Vibrations", fiches["outils-vibrants"].prevention], ["fiche Outils", fiches["outils"].prevention], ["fiche Outil à percussion", fiches["outil-percussion"].prevention]]) {
      assert.match(liste[0], L_OUTIL, ou);
    }
    for (const liste of [mesures["s-vibrations"], fiches["outils-vibrants"].prevention, fiches["outil-percussion"].prevention]) assert.equal(gants([...liste]).join(), liste[liste.length - 1]);
    for (const cle of ["s-vibrations", "s-outils"]) assert.equal(items.find(i => i.cle === cle).conseil, mesures[cle][0], cle);
    for (const [cle, f] of Object.entries(fiches)) assert.ok(f.prevention.length >= 1, cle + " : une fiche sans aucune piste");
  });

  test(lang + " : chaque conseil du bilan s'ajoute au plan sous une mesure proposée", () => {
    for (const i of items) assert.ok(mesures[i.cle].includes((anciennes[i.cle] || {})[i.conseil] || i.conseil), i.cle + " : " + i.conseil);
  });

  test(lang + " : une mesure « gants » déjà gardée devient celle qui dit que les gants ne suffisent pas", async () => {
    const vieux = lang === "en" ? ["Wear anti-vibration gloves and don't grip the tool too tight.", "Switch between tasks and wear anti-vibration gloves."]
      : ["Porte des gants antivibrations et évite de trop serrer l'outil.", "Alterne les tâches et porte des gants antivibrations."];
    for (const t of vieux) {
      const stockage = new Map([["tms-plan-" + lang, JSON.stringify({ "s-vibrations": [{ t, qui: 0, quand: 0, perso: false }] })], ["tms-eval-activite", String(Date.now())]]);
      const a = app({ lang, stockage, cases: { "s-vibrations": "V" } });
      await a.calme(); a.cocher("s-vibrations"); a.ecrireNom("Alice Tremblay");
      const ecran = a.document.getElementById("planApp").textContent, neuve = gants(mesures["s-vibrations"])[0];
      assert.ok(a.window.TMS_PLAN.contient("s-vibrations", neuve) && ecran.includes(neuve), ecran);
      assert.ok(!ecran.includes(t), t);
    }
  });
}

test("gants antivibrations : partout où ils sont nommés, la page dit qu'ils ne suffisent pas", () => {
  let vus = 0;
  for (const f of PUBLIES) {
    /* plan.js garde les anciens libellés à gauche des deux-points, pour retrouver les mesures déjà enregistrées */
    const s = f === "evaluation/plan.js" ? lire(f).replace(/^\s*"[^"]+": /gm, "") : lire(f);
    for (const [, phrase] of s.matchAll(/["'>]([^"<>]*(?:gants antivibrations|anti-vibration gloves)[^"<>]*)/gi)) { vus++; assert.match(phrase, /ne suffisent pas|are not enough/, f); }
  }
  assert.ok(vus >= 6, vus);
});

/* Choix 14 : « des muscles souples bougent sans se blesser », « 5 minutes d'échauffement valent mieux que des semaines
   d'arrêt » : une fausse assurance. L'échauffement aide, en complément ; la tâche et le poste passent en premier. */
test("échauffement et étirements : un complément, jamais la promesse de ne pas se blesser", () => {
  const promesse = /sans se blesser|sans te blesser|muscle froid se blesse|valent mieux que des semaines|soulagent le bas du dos|without getting (?:hurt|injured)|cold muscle gets hurt|beats weeks off|ease your lower back|S\\?'échauffer et s\\?'étirer avant et pendant|Warm up and stretch before and during/i;
  for (const f of PUBLIES) assert.doesNotMatch(lire(f), promesse, f);
  const priorite = /complément[^"]{0,20}(?:corriger|Corriger|<b>Corriger) la tâche et le poste reste la priorité|extra[^"]{0,20}(?:fixing|Fixing|<b>Fixing) the task and the workstation comes first/;
  for (const f of ["echauffement.js", "diapos.js", "partie-2.html", "partie-2.en.html", "formation-2.html", "formation-2.en.html", "formation-guidee.js", "formation-guidee.en.js",
    "partie-5.html", "partie-5.en.html", "formation-5.html", "formation-5.en.html"]) assert.match(lire(f), priorite, f);
  for (const f of FR) { assert.match(reflexe(f, "Étirements courts"), priorite, f); assert.match(reflexe(f, "Échauffe-toi avant le quart"), /C'est un complément : ça n'empêche pas toutes les blessures\./, f); }
  for (const f of EN) { assert.match(reflexe(f, "Short stretches"), priorite, f); assert.match(reflexe(f, "Warm up before your shift"), /It's an extra: it doesn't prevent every injury\./, f); }
});

test("listes de prévention : l'échauffement et les étirements viennent après l'outil et le poste", () => {
  for (const f of ["app.js", "app.en.js", "formation-guidee.js", "formation-guidee.en.js"]) {
    const listes = [...lire(f).matchAll(/prev: ?\[([^\]]+)\]/g)].map(m => new Function("return [" + m[1] + "]")());
    assert.ok(listes.length >= 3, f);
    for (const l of listes) {
      const outil = l.findIndex(t => /outil|tool/i.test(t)), chaud = l.findIndex(t => /échauff|étirement|warm up|stretch/i.test(t));
      if (outil >= 0 && chaud >= 0) assert.ok(outil < chaud, f + " : " + l.join(" / "));
    }
  }
});
