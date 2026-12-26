/* Quiz « prévention TMS » (partie 5) : le vrai code joué sur une page simulée.
   Les choix changent de place, le bon index est noté, et le focus suit le texte affiché. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function ouvrirQuiz(fichier, page5 = 'partie-5.html') {
  const source = fs.readFileSync(path.join(__dirname, "..", fichier), "utf8");
  const debut = source.indexOf("(function(){\n  var stage=document.getElementById(\"qStage\")");
  const bloc = source.slice(debut, source.indexOf("\n})();", debut) + 6);
  const page = { focus: null };
  const zones = {};

  function zone(id) {
    let html = "", boutons = [], question = null;
    const z = {
      id, hidden: false, textContent: "", className: "", style: {}, tabIndex: 0, clic: null,
      addEventListener: (type, f) => { z.clic = f; },
      focus: () => { page.focus = id; },
      scrollIntoView() {},
      get innerHTML() { return html; },
      set innerHTML(v) {
        html = v;
        question = { focus: () => { page.focus = "question"; } };
        boutons = [...v.matchAll(/data-i='(\d+)'><span class='qo-mark'>(.)<\/span><span>(.*?)<\/span><\/button>/g)].map(m => {
          const classes = new Set(), marque = { textContent: m[2] };
          const b = {
            dataset: { i: m[1] }, texte: m[3], marque, disabled: false, classes,
            classList: { add: c => classes.add(c) },
            querySelector: () => marque,
            addEventListener: (type, f) => { b.clic = f; },
          };
          return b;
        });
      },
      querySelectorAll: () => boutons,
      querySelector: () => question,
    };
    return z;
  }
  vm.runInNewContext(bloc, { window: { location: { pathname: '/TMS/' + page5 } }, document: { getElementById: id => (zones[id] = zones[id] || zone(id)) } });
  return { page, zones, boutons: () => zones.qStage.querySelectorAll() };
}

for (const fichier of ["app.js", "app.en.js"]) {
  test(fichier + " : cocher toujours la même place ne donne pas toujours le même résultat", () => {
    const vus = new Set();
    for (let essai = 0; essai < 60; essai++) {
      const q = ouvrirQuiz(fichier);
      vus.add(q.boutons().map(b => b.dataset.i).join(""));
    }
    assert.ok(vus.size > 5, "ordres différents vus : " + vus.size);
  });

  test(fichier + " : lettres dans l'ordre affiché, bon choix marqué ✓ et mauvais choix marqué ✕", () => {
    const q = ouvrirQuiz(fichier);
    const b = q.boutons();
    assert.deepEqual(b.map(x => x.marque.textContent), ["A", "B", "C", "D"]);
    const faux = b.find(x => x.dataset.i === "0"), bon = b.find(x => x.dataset.i === "1");   /* question 1 : la réponse est l'option d'index 1 */
    faux.clic();
    assert.equal(bon.marque.textContent, "✓");
    assert.equal(faux.marque.textContent, "✕");
    assert.ok(bon.classes.has("ok") && faux.classes.has("bad"));
    assert.equal(q.page.focus, "qFb");
  });

  test(fichier + " : tout juste donne 10 / 10, et le focus va à la question puis au résultat", () => {
    const q = ouvrirQuiz(fichier);
    assert.equal(q.page.focus, null, "à l'ouverture de la page, le focus ne bouge pas");
    const bonnes = [1, 2, 0, 1, 1, 1, 2, 1, 1, 2];
    bonnes.forEach((bonne, n) => {
      q.boutons().find(b => b.dataset.i === String(bonne)).clic();
      assert.equal(q.page.focus, "qFb");
      q.zones.qNext.clic();
      assert.equal(q.page.focus, n < bonnes.length - 1 ? "question" : "qResult");
    });
    assert.match(q.zones.qResult.innerHTML, /10 \/ 10/);
    q.zones.qRestart.clic();
    assert.equal(q.page.focus, "question");
  });
}

/* La bonne réponse était la plus longue 7 fois sur 10 : la forme donnait la réponse. */
for (const fichier of ["app.js", "app.en.js"]) {
  test(fichier + " : la bonne réponse n'est la plus longue que 3 fois sur 10 au plus", () => {
    const q = ouvrirQuiz(fichier);
    let longues = 0;
    [1, 2, 0, 1, 1, 1, 2, 1, 1, 2].forEach(bonne => {
      const b = q.boutons(), taille = x => x.texte.replace(/&\w+;/g, "&").length, bon = b.find(x => x.dataset.i === String(bonne));
      if (taille(bon) === Math.max(...b.map(taille))) longues++;
      bon.clic(); q.zones.qNext.clic();
    });
    assert.match(q.zones.qResult.innerHTML, /10 \/ 10/);
    assert.ok(longues <= 3, longues + " fois sur 10");
  });
}

/* « Une usure des muscles, tendons ou articulations » oubliait les nerfs, et « une maladie contagieuse » ne trompait personne. */
for (const [fichier, accueil, tissus, evident] of [
  ["app.js", "index.html", ["muscles", "tendons", "nerfs", "articulations"], /contagieu|psychologique/i],
  ["app.en.js", "index.en.html", ["muscles", "tendons", "nerves", "joints"], /contagious|psychological/i]]) {
  test(fichier + " : question 1, la bonne réponse décrit un TMS comme l'accueil, sans choix que personne ne prendrait", () => {
    const choix = ouvrirQuiz(fichier).boutons(), bon = choix.find(b => b.dataset.i === "1").texte;
    const definition = fs.readFileSync(path.join(__dirname, "..", accueil), "utf8").split('<section id="comprendre"')[1].split("</p>")[0];
    for (const t of tissus) {
      assert.ok(bon.includes(t), t);
      assert.ok(definition.includes("<strong>" + t + "</strong>"), "accueil : " + t);
    }
    assert.doesNotMatch(choix.map(b => b.texte).join(" | "), evident);
  });
}

/* À la fin, chaque question manquée mène à la section qui y répond. */
for (const [fichier, x] of [["app.js", ""], ["app.en.js", ".en"]]) {
  for (const parcours of ["partie", "formation"]) {
    test(fichier + " : « À revoir » mène à de vraies sections (" + parcours + ")", () => {
      const q = ouvrirQuiz(fichier, parcours + "-5" + x + ".html");
      const bonnes = [1, 2, 0, 1, 1, 1, 2, 1, 1, 2];
      bonnes.forEach(bonne => {
        q.boutons().find(b => b.dataset.i !== String(bonne)).clic();
        q.zones.qNext.clic();
      });
      const html = q.zones.qResult.innerHTML;
      const revoir = html.slice(html.indexOf("qr-revoir"), html.indexOf("qRestart"));
      const liens = [...revoir.matchAll(/href='([^'#]+)#([^']+)'/g)].map(m => [m[1], m[2]]);
      assert.equal(liens.length, 8, "une seule fois par section");
      for (const [page, ancre] of [...liens, [...html.matchAll(/class='btn ghost' href='([^'#]+)#([^']+)'/g)][0].slice(1)]) {
        assert.match(page, new RegExp("^(" + (parcours === "partie" ? "index|partie-\\d" : "formation(-\\d)?") + ")" + x.replace(".", "\\.") + "\\.html$"));
        assert.ok(fs.readFileSync(path.join(__dirname, "..", page), "utf8").includes('id="' + ancre + '"'), page + "#" + ancre);
      }
    });
  }
  test(fichier + " : tout juste, rien à revoir", () => {
    const q = ouvrirQuiz(fichier);
    [1, 2, 0, 1, 1, 1, 2, 1, 1, 2].forEach(bonne => { q.boutons().find(b => b.dataset.i === String(bonne)).clic(); q.zones.qNext.clic(); });
    assert.doesNotMatch(q.zones.qResult.innerHTML, /qr-revoir/);
  });
}
