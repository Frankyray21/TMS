/* Mise à jour du site pendant qu'une personne l'utilise.
   La page se recharge toute seule seulement si personne n'y a encore touché :
   les signatures ne sont gardées qu'en mémoire, un rechargement les effacerait. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function ouvrirPage(fichier, { dejaInstalle = true } = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", fichier), "utf8");
  const debut = source.indexOf('if ("serviceWorker" in navigator) {');
  const bloc = source.slice(debut, source.indexOf("\n}\n", debut) + 3);
  const sw = new EventTarget();
  sw.controller = dejaInstalle ? {} : null;
  sw.register = () => Promise.resolve();
  const page = new EventTarget();
  const fenetre = new EventTarget();
  let rechargements = 0;
  fenetre.location = { reload: () => { rechargements++; } };
  vm.runInNewContext(bloc, { navigator: { serviceWorker: sw }, document: page, window: fenetre });
  return {
    toucher: type => page.dispatchEvent(new Event(type)),
    nouvelleVersion: () => sw.dispatchEvent(new Event("controllerchange")),
    rechargements: () => rechargements,
  };
}

for (const fichier of ["app.js", "app.en.js"]) {
  test(fichier + " : page encore intacte, la nouvelle version s'applique tout de suite, une seule fois", () => {
    const p = ouvrirPage(fichier);
    p.nouvelleVersion();
    p.nouvelleVersion();
    assert.equal(p.rechargements(), 1);
  });

  for (const geste of ["pointerdown", "touchstart", "keydown"]) {
    test(fichier + " : après « " + geste + " », la page ne se recharge plus toute seule", () => {
      const p = ouvrirPage(fichier);
      p.toucher(geste);
      p.nouvelleVersion();
      assert.equal(p.rechargements(), 0);
    });
  }

  test(fichier + " : toute première visite, aucun rechargement", () => {
    const p = ouvrirPage(fichier, { dejaInstalle: false });
    p.nouvelleVersion();
    assert.equal(p.rechargements(), 0);
  });
}
