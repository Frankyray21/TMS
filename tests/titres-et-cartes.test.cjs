/* Premier écran et titres : la carte se pose à sa place après son entrée, et un titre sur deux lignes reste un seul titre. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const lire = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

/* hero-anim.js joué avec un faux GSAP qui note ce qu'on lui demande. */
function entree(mouvementReduit) {
  const element = nom => ({ nom, style: { transition: "" }, classList: { add() {} } });
  const page = { ".reveal": [element("titre")], ".paths > *": [element("carte 1"), element("carte 2")], ".scroll-cue": [element("défiler")] };
  page[".paths > *, .scroll-cue"] = [...page[".paths > *"], ...page[".scroll-cue"]];
  const notes = [], rendus = [];
  let fin = null;
  const gsap = {
    timeline: o => { fin = o.onComplete; return { from: (els, vars) => notes.push(...els.map(e => ({ nom: e.nom, vars, transition: e.style.transition }))) }; },
    set: (els, vars) => rendus.push(...els.map(e => ({ nom: e.nom, vars, transition: e.style.transition })))
  };
  vm.runInNewContext(lire("hero-anim.js"), {
    document: { querySelector: s => s === ".hero" ? { querySelectorAll: sel => page[sel] || [] } : null },
    window: { gsap, matchMedia: () => ({ matches: mouvementReduit }) }
  });
  return { page, notes, rendus, finir: () => fin() };
}

/* Avec une transition CSS sur « transform », GSAP retenait 34 px comme arrivée : la carte de l'accueil restait
   trop bas, sans son effet au survol, et « Défile » ne s'affichait jamais. */
test("accueil : pas de transition CSS pendant l'entrée, puis les cartes sont rendues au CSS", () => {
  const { page, notes, rendus, finir } = entree(false);
  const animes = notes.filter(n => /carte|défiler/.test(n.nom));
  assert.deepEqual(animes.map(n => [n.nom, n.transition]), [["carte 1", "none"], ["carte 2", "none"], ["défiler", "none"]]);
  finir();
  assert.deepEqual(rendus.map(n => n.nom), ["carte 1", "carte 2", "défiler"]);
  for (const r of rendus) {
    assert.equal(r.transition, "none", r.nom + " : la transition revient après, sinon l'élément repart en glissant");
    for (const p of ["transform", "opacity", "visibility"]) assert.ok(r.vars.clearProps.split(",").includes(p), p);
  }
  assert.deepEqual(page[".paths > *, .scroll-cue"].map(e => e.style.transition), ["", "", ""]);
});

test("accueil, mouvement réduit : rien n'est animé, la transition des cartes reste", () => {
  const { page, notes } = entree(true);
  assert.equal(notes.length, 0);
  assert.deepEqual(page[".paths > *"].map(e => e.style.transition), ["", ""]);
});
