/* App d'autoévaluation : une personne à qui aucune contrainte ne s'applique peut finir.
   Le vrai evaluation/parcours.js est joué sur une page simulée. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SOURCE = fs.readFileSync(path.join(__dirname, "..", "evaluation", "parcours.js"), "utf8");

class Element {
  constructor(tag) {
    this.tag = tag; this.enfants = []; this.ecoutes = {}; this.attributs = {}; this.hidden = false; this.textContent = ""; this.focalise = 0;
    const c = new Set();
    this.classList = { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x), toggle: (x, o) => (o ? c.add(x) : c.delete(x)) };
  }
  set className(v) { v.split(" ").forEach(x => this.classList.add(x)); }
  appendChild(e) { e.parentNode = this; this.enfants.push(e); return e; }
  insertBefore(e, avant) { e.parentNode = this; this.enfants.splice(this.enfants.indexOf(avant), 0, e); return e; }
  setAttribute(n, v) { this.attributs[n] = v; }
  removeAttribute(n) { delete this.attributs[n]; }
  addEventListener(t, f) { (this.ecoutes[t] ||= []).push(f); }
  click() { if (!this.disabled) (this.ecoutes.click || []).forEach(f => f({ target: this })); }
  focus() { this.focalise++; }
  scrollIntoView() {}
  getBoundingClientRect() { return { top: this.haut || 0, bottom: 2000 }; }
  querySelector() { return null; }
  get texte() { return [this.textContent, ...this.enfants.map(e => e.texte)].filter(Boolean).join(" | "); }
  trouver(classe) { for (const e of this.enfants) { if (e.classList.contains(classe)) return e; const x = e.trouver(classe); if (x) return x; } return null; }
}

function app(lang) {
  const barre = new Element("header"), coquille = new Element("div"), section = coquille.appendChild(new Element("section"));
  const form = section.appendChild(new Element("form")), bilan = section.appendChild(new Element("div")), plan = section.appendChild(new Element("div"));
  bilan.hidden = true; plan.haut = 5000;
  const accueil = new Element("a"), ecoutes = {}, window = { innerHeight: 740, TMS_EVAL: { coches: [] }, addEventListener() {} };
  const ids = { evaluation: section, "sim-bilan": bilan, plan, "form-sim": form };
  const document = {
    documentElement: { lang }, body: new Element("body"), createElement: t => new Element(t), getElementById: id => ids[id] || null,
    querySelector: s => ({ ".ev-bar": barre, ".layout.ev-app": coquille, "[data-mode-aller='accueil']": accueil }[s] || null),
    addEventListener: (t, f) => { (ecoutes[t] ||= []).push(f); }
  };
  vm.runInNewContext(SOURCE, { window, document, setTimeout: f => f(), clearTimeout() {}, setInterval() {}, requestAnimationFrame: f => f() });
  let retours = 0; accueil.addEventListener("click", () => retours++);
  return {
    choix: form.trouver("ev-rien"), bilanCourt: section.trouver("ev-rien-c"), bas: coquille.trouver("ev-suite-b"), plan,
    pas: barre.trouver("ev-pas").enfants[0].enfants.map(li => li.enfants[0]), retours: () => retours,
    cocher(cles) { window.TMS_EVAL = { coches: cles }; (ecoutes["tms:evaluation"] || []).forEach(f => f({})); }
  };
}

for (const [lang, choix, titre, fini, coche] of [
  ["fr", "Rien ne s'applique à mon poste", "Mon bilan : rien à signaler", "✓ J'ai fini", "Coche ce qui s'applique à ton poste"],
  ["en", "Nothing applies to my workstation", "My report: nothing to flag", "✓ I'm done", "Check what applies to your workstation"]
]) {
  test(`${lang} : aucune case, « ${choix} » mène à un bilan court, puis à l'accueil`, () => {
    const a = app(lang);
    assert.equal(a.choix.textContent, choix);
    assert.equal(a.choix.hidden, false);
    assert.equal(a.bilanCourt.hidden, true);
    assert.equal(a.bas.textContent, coche);
    a.choix.click();
    assert.equal(a.bilanCourt.hidden, false);
    assert.ok(a.bilanCourt.texte.startsWith(titre), a.bilanCourt.texte);
    assert.equal(a.bilanCourt.focalise, 1, "le lecteur d'écran arrive sur le bilan");
    assert.equal(a.choix.hidden, true);
    assert.equal(a.plan.hidden, true, "pas de plan vide à remplir");
    assert.equal(a.pas[1].disabled, false);
    assert.equal(a.pas[1].attributs["aria-current"], "step");
    assert.equal(a.pas[2].disabled, true);
    assert.equal(a.bas.textContent, fini);
    a.bas.click();
    assert.equal(a.retours(), 1);
    assert.equal(a.choix.hidden, false, "la personne suivante retrouve le choix");
    assert.equal(a.plan.hidden, false);
  });

  test(`${lang} : cocher une case remplace le bilan court par le vrai`, () => {
    const a = app(lang);
    a.choix.click();
    a.cocher([{ cle: "s-froid" }]);
    assert.equal(a.bilanCourt.hidden, true);
    assert.equal(a.choix.hidden, true);
    assert.equal(a.plan.hidden, false);
    a.cocher([]);
    assert.equal(a.choix.hidden, false);
    assert.equal(a.bilanCourt.hidden, true);
  });
}
