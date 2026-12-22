/* Téléphone et tablette : le sommaire se range derrière « Menu ».
   Déplié en permanence, il remplissait le premier écran (396 px sur 740, tout l'écran couché). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RACINE = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(RACINE, f), "utf8");

/* Joue le vrai bloc « Menu » d'app.js sur un en-tête simulé. */
function entete(fichier) {
  const source = lire(fichier), debut = source.indexOf("(function(){", source.indexOf("le sommaire se range derrière « Menu »"));
  const ecoute = () => { const l = {}; return { l, addEventListener: (t, f) => { (l[t] ||= []).push(f); } }; };
  const joue = (o, type, e = {}) => (o.l[type] || []).forEach(f => f(e));
  const classes = new Set(["toc"]), dedans = {};
  const nav = ecoute(), loupe = {}, doc = ecoute(), win = ecoute();
  const b = Object.assign(ecoute(), { attributs: {}, focalise: 0, setAttribute: (n, v) => { b.attributs[n] = v; }, focus: () => { b.focalise++; } });
  let place = null;
  const toc = {
    classList: { contains: c => classes.has(c), toggle: (c, o) => (o ? classes.add(c) : classes.delete(c)) },
    insertBefore: (n, avant) => { place = [n, avant]; }, contains: e => e === dedans
  };
  vm.runInNewContext(source.slice(debut, source.indexOf("\n})();", debut) + 6), {
    document: Object.assign(doc, {
      querySelector: s => (s === ".toc" ? toc : null), createElement: () => b,
      getElementById: id => ({ tocNav: nav, searchOpen: loupe }[id])
    }),
    window: win
  });
  assert.deepEqual(place, [b, loupe], "le bouton est juste avant la loupe");
  return {
    b, classes, ouvert: () => classes.has("menu-ouvert"), toucher: () => joue(b, "click"),
    lien: oui => joue(nav, "click", { target: { closest: () => (oui ? {} : null) } }),
    dehors: () => joue(doc, "click", { target: {} }), dedans: () => joue(doc, "click", { target: dedans }),
    touche: key => joue(doc, "keydown", { key }), defiler: () => joue(win, "scroll")
  };
}

for (const fichier of ["app.js", "app.en.js"]) {
  test(fichier + " : le menu part fermé, s'ouvre au doigt et se referme au doigt", () => {
    const e = entete(fichier);
    assert.equal(e.ouvert(), false);
    assert.equal(e.b.attributs["aria-expanded"], "false");
    assert.equal(e.b.attributs["aria-controls"], "tocNav");
    e.toucher(); e.dedans();
    assert.equal(e.ouvert(), true);
    assert.equal(e.b.attributs["aria-expanded"], "true");
    e.lien(false); assert.equal(e.ouvert(), true, "toucher entre deux liens ne ferme rien");
    e.toucher(); assert.equal(e.ouvert(), false);
  });

  test(fichier + " : suivre un lien, toucher la page ou défiler referme le menu", () => {
    const e = entete(fichier);
    e.toucher(); e.lien(true); assert.equal(e.ouvert(), false);
    e.toucher(); e.dehors(); assert.equal(e.ouvert(), false);
    e.toucher(); e.defiler(); assert.equal(e.ouvert(), true, "l'en-tête est encore là");
    e.classes.add("toc-hidden"); e.defiler(); assert.equal(e.ouvert(), false);
  });

  test(fichier + " : Échap referme et rend le focus au bouton, sans jamais le prendre menu fermé", () => {
    const e = entete(fichier);
    e.touche("Escape"); assert.equal(e.b.focalise, 0);
    e.toucher(); e.touche("Escape");
    assert.equal(e.ouvert(), false);
    assert.equal(e.b.focalise, 1);
  });
}

test("sans JavaScript, le sommaire reste affiché : seule la règle qui exige le script le cache", () => {
  const css = lire("styles.css");
  assert.match(css, /html:not\(\.no-js\) \.toc:not\(\.menu-ouvert\) \.toc-nav\{display:none\}/);
  for (const page of ["index", "partie-2", "formation"].flatMap(p => [p + ".html", p + ".en.html"])) {
    assert.match(lire(page), /<html[^>]*class="[^"]*no-js/, page);
  }
});

/* La visite guidée montrait « Installer l'app » dans le menu : replié, il n'y a plus rien à encadrer là. */
function etapes({ entree, menu }) {
  const s = lire("session.js"), debut = s.indexOf("    function visible(el)");
  const el = o => o && { style: { display: o.masque ? "none" : "" }, getClientRects: () => (o.visible ? [1] : []) };
  const elements = { "[data-pwa-install]": el(entree), ".toc-menu": el(menu), ".sess-chip": el({ visible: true }) };
  const ctx = vm.createContext({ document: { querySelector: q => elements[q] || null }, seq: [],
    T: { tour_steps: { install_menu_b: "Touche « Menu »" } },
    STEPS: [{ key: "session", sel: ".sess-chip", b: "nom" }, { key: "install", sel: "[data-pwa-install]", b: "app" }] });
  vm.runInContext(s.slice(debut, s.indexOf("    function build() {", debut)) + "\nresolve();", ctx);
  return ctx.seq.map(e => [e.key, e._el === elements[".toc-menu"] ? "menu" : "lui-même", e._b || e.b]);
}
test("visite guidée : au téléphone elle montre « Menu », à l'ordinateur l'entrée elle-même", () => {
  assert.deepEqual(etapes({ entree: { visible: true }, menu: { visible: false } })[1], ["install", "lui-même", "app"]);
  assert.deepEqual(etapes({ entree: { visible: false }, menu: { visible: true } })[1], ["install", "menu", "Touche « Menu »"]);
  assert.equal(etapes({ entree: { visible: false, masque: true }, menu: { visible: true } }).length, 1, "app déjà installée : étape sautée");
  const textes = lire("session.js").match(/install_menu_b: '[^']+'/g);
  assert.equal(textes.length, 2, "un texte par langue");
});
