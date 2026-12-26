/* Fenêtres du site au clavier : on y entre, on y reste, et la recherche ouvre la fiche. Vrai code des deux langues, faux écran. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function element() {
  const e = { ecoute: {}, attr: {}, value: "", innerHTML: "", children: [], classes: new Set(), focus() {} };
  e.addEventListener = (t, f) => { e.ecoute[t] = f; };
  e.setAttribute = (a, v) => { e.attr[a] = v; };
  e.classList = { add: c => e.classes.add(c), remove: c => e.classes.delete(c), contains: c => e.classes.has(c) };
  return e;
}
function recherche(nom, liens = [], sujets = []) {
  const src = fs.readFileSync(path.join(__dirname, "..", nom), "utf8");
  const debut = src.indexOf("  var cmdk=document.getElementById('cmdk')"), fin = src.indexOf("\n})();", debut);
  assert.ok(debut > 0 && fin > debut, nom);
  const els = { cmdk: element(), cmdkInput: element(), cmdkList: element(), searchOpen: element() }, journal = [], location = {};
  vm.runInNewContext(`(function(){ var lastFocus=null;\n${src.slice(debut, fin)}\n})();`, {
    document: { getElementById: k => els[k], querySelectorAll: sel => ({ ".toc-link": liens, "h3.sub-h": sujets })[sel] || [], querySelector: () => null, activeElement: els.searchOpen, addEventListener() {} },
    MODAL_DATA: { lombalgie: { title: "Lombalgie", tag: "TMS", desc: "", risk: [], prev: [] }, genoux: { title: "Genoux", tag: "Zone", desc: "", risk: [], prev: [] } },
    openModal: k => journal.push("fiche " + k), lockScroll() {}, unlockScroll() {}, bgInert() {}, setTimeout: f => f(), window: { location }, RM: true
  });
  const taper = mot => { els.cmdkInput.value = mot; els.cmdkInput.ecoute.input(); };
  els.searchOpen.ecoute.click();
  return { els, journal, location, taper, touche: key => els.cmdkInput.ecoute.keydown({ key, preventDefault: () => journal.push("retenue") }) };
}

for (const nom of ["app.js", "app.en.js"]) {
  /* Touche non retenue : elle appuyait aussi sur « Fermer », qui venait de prendre le foyer, et la fiche se refermait aussitôt. */
  test(`${nom} : Entrée ouvre la fiche, qui reste ouverte`, () => {
    const r = recherche(nom);
    r.taper("lomb"); r.touche("Enter");
    assert.deepEqual(r.journal, ["retenue", "fiche lombalgie"]);
    assert.equal(r.els.cmdk.classes.has("open"), false, "la fenêtre de recherche se ferme");
  });

  test(`${nom} : le lecteur d'écran suit le résultat choisi avec les flèches`, () => {
    const r = recherche(nom), champ = r.els.cmdkInput.attr;
    r.taper("");
    assert.equal(champ.role, "combobox");
    assert.equal(champ["aria-controls"], "cmdkList");
    assert.match(r.els.cmdkList.innerHTML, /id="cmdk-0" data-i="0" role="option"/);
    assert.equal(champ["aria-activedescendant"], "cmdk-0");
    r.touche("ArrowDown");
    assert.equal(champ["aria-activedescendant"], "cmdk-1");
    r.taper("zzz");
    assert.equal(champ["aria-activedescendant"], "", "aucun résultat");
  });
}

const lire = nom => fs.readFileSync(path.join(__dirname, "..", nom), "utf8");
const titresTrouves = r => [...r.els.cmdkList.innerHTML.matchAll(/data-i="\d+"[^>]*><span class="ci-k">[^<]*<\/span><span>([^<]*)<\/span>/g)].map(m => m[1]);

/* « Quiz prévention TMS » cherchait #quiz dans la page : hors de la partie 5, la fenêtre se fermait et rien ne bougeait. */
for (const x of ["", ".en"]) {
  for (const page of ["index", "partie-2", "partie-3", "partie-4", "partie-5", "formation", "formation-2", "formation-3", "formation-4", "formation-5"]) {
    test(`${page}${x}.html : chaque résultat de la recherche « quiz » mène à une vraie page`, () => {
      const liens = [...lire(page + x + ".html").matchAll(/<a class="toc-link[^"]*" href="([^"#]*)(#[^"]*)?"[^>]*>(?:<span class="tnum">([^<]*)<\/span>|<span class="dot"><\/span>)?([^<]*)<\/a>/g)].map(([, adresse, ancre, numero = "", titre]) => ({
        hash: ancre && ancre !== "#" ? ancre : "", textContent: numero + titre,
        querySelector: () => numero ? { textContent: numero } : null, getAttribute: () => adresse + (ancre || "")
      }));
      const r = recherche(`app${x}.js`, liens), choix = () => titresTrouves(r);
      assert.deepEqual(choix().filter(t => /^[?\d✓&]/.test(t)), [], "le numéro du menu n'est pas collé au titre");
      r.taper("quiz");
      const titres = choix(), adresses = titres.map((t, i) => {
        r.els.searchOpen.ecoute.click(); r.taper("quiz");
        for (let n = 0; n < i; n++) r.touche("ArrowDown");
        delete r.location.href; r.touche("Enter");
        return r.location.href;
      });
      assert.deepEqual(titres, x ? ["MSD prevention quiz", "My training: quiz and certificate"] : ["Quiz prévention TMS", "Ma formation : quiz et attestation"]);
      assert.deepEqual(adresses, [`${page.startsWith("formation") ? "formation" : "partie"}-5${x}.html#quiz`, `formation-guidee${x}.html`]);
      assert.match(lire(adresses[0].split("#")[0]), /id="quiz"/);
    });
  }
}

/* En anglais, « : click a card » restait collé au titre trouvé (le tri ne connaissait que « clique »). */
for (const x of ["", ".en"]) {
  test(`index${x}.html : la recherche montre le titre sans sa consigne`, () => {
    const sujets = [...lire(`index${x}.html`).matchAll(/<h3[^>]* class="sub-h[^>]*>([\s\S]*?)<\/h3>/g)].map((m, i) => ({ id: "s" + i, textContent: m[1].replace(/<[^>]+>/g, "") }));
    assert.ok(sujets.some(s => /: cli(?:que|ck) /.test(s.textContent)));
    const titres = titresTrouves(recherche(`app${x}.js`, [], sujets));
    assert.ok(titres.includes(x ? "Types of MSDs" : "Les types de TMS"), titres.join(" | "));
    assert.deepEqual(titres.filter(t => /cli(?:que|ck)/i.test(t)), []);
  });
}

/* Une visibilité qui s'anime (la sienne, ou celle dont hérite un bouton en « transition: all ») laisse la fenêtre
   « cachée » au moment du focus() : le clavier et le lecteur d'écran restaient dehors. */
test("chaque fenêtre est visible dès l'ouverture, et ses boutons aussi", () => {
  const css = lire("styles.css");
  for (const f of [".modal-ov.open", ".lb.open", ".cmdk.open", ".sess-ov.open", ".tour-root.open"]) {
    const regle = css.split("\n").find(l => l.startsWith(f + "{"));
    assert.match(regle, /visibility:visible;transition:opacity [.\ds]+( ease)?,visibility 0s\}/, f);
  }
  for (const f of [".mclose", ".lbclose", ".sess-x"]) assert.doesNotMatch(css.split("\n").find(l => l.startsWith(f + "{")), /transition:all/, f);
});

for (const nom of ["app.js", "app.en.js"]) {
  test(`${nom} : Tab reste dans la fenêtre du dessus`, () => {
    const src = lire(nom), i = src.indexOf('  document.addEventListener("keydown",function(e){\n    if(e.key!=="Tab"');
    const bouton = tagName => ({ tagName, getClientRects: () => [1], focus() { doc.activeElement = this; } });
    const boutons = [bouton("BUTTON"), bouton("BUTTON"), bouton("BUTTON")], dehors = bouton("A");
    const fenetre = { querySelectorAll: () => boutons, contains: x => boutons.includes(x) };
    let ecoute, fiche = null, ouverte = fenetre;
    const doc = { activeElement: boutons[2], addEventListener: (t, f) => { ecoute = f; }, querySelector: s => s === ".voile.ouvert" ? fiche : ouverte };
    vm.runInNewContext(src.slice(i, src.indexOf("\n  });", i) + 6), { document: doc });
    const tab = shiftKey => { let retenue = false; ecoute({ key: "Tab", shiftKey, preventDefault() { retenue = true; } }); return retenue; };
    assert.equal(tab(false), true); assert.equal(doc.activeElement, boutons[0], "après le dernier, le premier");
    assert.equal(tab(true), true); assert.equal(doc.activeElement, boutons[2], "avant le premier, le dernier");
    doc.activeElement = boutons[1]; assert.equal(tab(false), false, "au milieu, le navigateur fait son travail");
    doc.activeElement = dehors; assert.equal(tab(false), true); assert.equal(doc.activeElement, boutons[0], "sorti, on revient");
    boutons[2].tagName = "VIDEO"; doc.activeElement = boutons[2]; assert.equal(tab(false), false, "les boutons de la vidéo restent atteignables");
    fiche = {}; doc.activeElement = dehors; assert.equal(tab(false), false, "la fiche du dessus a sa propre règle");
    fiche = null; ouverte = null; assert.equal(tab(false), false, "aucune fenêtre ouverte : rien ne change");
  });
}

test("visite guidée : « Entrée » sur « Passer » ou « Précédent » ne fait pas « Suivant »", () => {
  const src = lire("session.js"), i = src.indexOf("    function onKey(e) {\n      if (e.key === 'Escape') { e.preventDefault(); finish(); }"), faits = [];
  const onKey = vm.runInNewContext(`(${src.slice(i, src.indexOf("\n    }", i) + 6).trim()})`, { finish: () => faits.push("fin"), go: n => faits.push(n), finishToFormation() {}, trapFocus() {}, idx: 1, seq: [1, 2, 3], pop: {} });
  const entree = classe => onKey({ key: "Enter", preventDefault() {}, target: { closest: s => s.split(",").includes(classe) ? {} : null } });
  entree(".tour-skip"); entree(".tour-prev"); assert.deepEqual(faits, []);
  entree(".tour-next"); assert.deepEqual(faits, [2]);
});
