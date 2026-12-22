/* Schéma des facteurs de risque au clavier.
   Chaque mot du schéma ouvre SA fiche ; le titre d'une famille ouvre la fiche de la famille. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const RACINE = path.join(__dirname, "..");
const lire = f => fs.readFileSync(path.join(RACINE, f), "utf8");
const PAGES = ["index", "formation", "evaluation/index"].flatMap(p => [p + ".html", p + ".en.html"]);

/* Joue le vrai gestionnaire « keydown » du schéma sur un élément simulé. */
function appuyer(fichier, touche, cible) {
  const source = lire(fichier);
  const debut = source.indexOf('document.addEventListener("keydown"', source.indexOf("Clavier pour le titre de chaque cercle"));
  const bloc = source.slice(debut, source.indexOf("\n});", debut) + 4);
  const ouvertes = [];
  let gestionnaire;
  vm.runInNewContext(bloc, {
    document: { addEventListener: (type, f) => { gestionnaire = f; } },
    DETAILS: { biomecanique: {}, efforts: {} },
    ouvrirDetails: cle => ouvertes.push(cle),
  });
  let annulee = false;
  gestionnaire({ key: touche, target: cible, preventDefault: () => { annulee = true; } });
  return { ouvertes, annulee };
}

/* Élément minimal : attributs, parent, closest() pour les deux sélecteurs utiles. */
function element(attributs, parent) {
  const e = {
    dataset: { cle: attributs["data-cle"] },
    getAttribute: n => (n in attributs ? attributs[n] : null),
    closest(selecteur) {
      const voulu = selecteur.includes("role") ? ["role", "data-cle"] : ["data-cle"];
      if (voulu.every(n => n in attributs)) return e;
      return parent ? parent.closest(selecteur) : null;
    },
  };
  return e;
}

for (const fichier of ["app.js", "app.en.js"]) {
  test(fichier + " : Entrée ou Espace sur « Effort » laisse le bouton ouvrir sa propre fiche", () => {
    const cercle = element({ "data-cle": "biomecanique", role: "button" });
    const effort = element({ "data-cle": "efforts" }, cercle);
    for (const touche of ["Enter", " "]) {
      assert.deepEqual(appuyer(fichier, touche, effort), { ouvertes: [], annulee: false });
    }
  });

  test(fichier + " : Entrée ou Espace sur le titre d'une famille ouvre la fiche de la famille", () => {
    const titre = element({ "data-cle": "biomecanique", role: "button" });
    for (const touche of ["Enter", " "]) {
      assert.deepEqual(appuyer(fichier, touche, titre), { ouvertes: ["biomecanique"], annulee: true });
    }
    assert.deepEqual(appuyer(fichier, "Tab", titre), { ouvertes: [], annulee: false });
  });
}

for (const page of PAGES) {
  test(page + " : les trois familles sont des boutons nommés, sans bouton dans un bouton", () => {
    const html = lire(page);
    const cercles = html.match(/<div class="cercle (?:bio|ind|env)"[^>]*>/g) || [];
    assert.equal(cercles.length, 3);
    for (const c of cercles) assert.doesNotMatch(c, /role=|tabindex=/, "le cercle contient des boutons : il ne peut pas en être un");
    const titres = html.match(/<span class="nom"[^>]*>/g) || [];
    assert.equal(titres.length, 3);
    for (const t of titres) {
      assert.match(t, /role="button"/);
      assert.match(t, /tabindex="0"/);
      assert.match(t, /data-cle="(?:biomecanique|individuel|environnement)"/);
      assert.match(t, /aria-label="[^"]+"/);
    }
  });
}
