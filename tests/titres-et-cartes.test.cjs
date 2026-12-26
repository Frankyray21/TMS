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

/* Les titres héritaient de l'interligne du texte (1,7) : « Commencer la / formation guidée » se lisait comme deux titres. */
test("titres : jamais plus de 1,2 d'interligne", () => {
  const css = lire("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const base = /:where\(([^)]*)\)\{line-height:([\d.]+)\}/.exec(css);
  assert.ok(base && Number(base[2]) <= 1.2);
  for (const t of ["h1", "h2", "h3", "h4", "h5", ".eyebrow", ".vxc-t", ".ev-comment-t"]) assert.ok(base[1].split(",").includes(t), t);
  /* une règle plus précise ne doit pas remonter l'interligne d'un titre en capitales */
  for (const [, sel, regle] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/\b(?:h[1-5]|eyebrow|quiz-q)\b/.test(sel) || !/text-transform:\s*uppercase/.test(regle)) continue;
    const lh = /line-height:\s*([\d.]+)/.exec(regle);
    if (lh) assert.ok(Number(lh[1]) <= 1.2, sel.trim() + " : " + lh[1]);
  }
});

/* Dans la formation guidée, un titre porte son style sur lui : même plafond, jusqu'à l'écran de l'attestation. */
for (const f of ["formation-guidee.js", "formation-guidee.en.js"]) {
  test(f + " : chaque titre en capitales a son interligne, 1,2 au plus", () => {
    let vus = 0;
    for (const [, balise, style, texte] of lire(f).matchAll(/<(\w+)[^>]*?style="([^"]*text-transform:uppercase[^"]*)"[^>]*>([^<]{0,60})/g)) {
      const taille = /font-size:([\d.]+)rem/.exec(style), interligne = /line-height:([\d.]+)/.exec(style);
      if (/^(?:button|h\d)$/.test(balise) || !taille || Number(taille[1]) < 1) continue;   /* bouton : le sien ; h1 à h5 : la règle de styles.css */
      vus++;
      assert.ok(interligne && Number(interligne[1]) <= 1.2, texte || style);
    }
    assert.ok(vus >= 8, String(vus));
    /* Le titre de l'attestation est écrit en capitales dans le texte même : à 360 px, il passe sur deux lignes. */
    const attestation = /<div style="([^"]*)">(?:ATTESTATION DE FORMATION|TRAINING CERTIFICATE)</.exec(lire(f))[1];
    assert.ok(Number(/line-height:([\d.]+)/.exec(attestation)[1]) <= 1.2, attestation);
  });
}

/* Dans l'app, ces lignes ne sont ni h1 à h5, ni des boutons : elles héritaient de 1,7. */
test("app : le titre d'un volet et le gros lien rouge restent serrés sur deux lignes", () => {
  const css = lire("evaluation/evaluation.css");
  for (const sel of [".bl-plus>summary", ".pl-cta"]) {
    const regle = css.split("\n").find(l => l.startsWith(sel + "{"));
    assert.ok(Number(/line-height:([\d.]+)/.exec(regle)[1]) <= 1.2, sel);
  }
});

/* evaluation/bilan.js sort « Quoi faire maintenant », « Combinaisons » et « Pour aller plus loin » du bilan (.sim-bilan)
   et les pose sous le plan (.bl-suite). Écrites pour .sim-bilan seul, leurs règles ne s'appliquaient plus : les puces
   tombaient sur le cadre. */
test("app : les blocs du bilan déplacés sous le plan gardent leur mise en forme", () => {
  const css = lire("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
  let vues = 0;
  for (const [, sel] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const liste = sel.split(",").map(x => x.trim());
    for (const x of liste) {
      if (!/^\.sim-bilan \.(?:sb-(?!titre|intro|groupe)|puces)/.test(x)) continue;   /* titre et phrase du haut : restés dans le bilan */
      vues++;
      assert.ok(liste.includes(x.replace(".sim-bilan ", ".bl-suite ")), x);
    }
  }
  assert.ok(vues >= 20, String(vues));
  for (const f of ["evaluation/index.html", "evaluation/index.en.html"]) assert.match(lire(f), /class="bl-suite" id="bilan-suite"/, f);
  assert.match(lire("evaluation/evaluation.css"), /\.bl-suite \.bl-chrono-t\{/);
});
