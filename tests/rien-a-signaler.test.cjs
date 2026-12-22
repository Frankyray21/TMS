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

function app(lang, case1) {
  const barre = new Element("header"), coquille = new Element("div"), section = coquille.appendChild(new Element("section"));
  const form = section.appendChild(new Element("form")), bilan = section.appendChild(new Element("div")), plan = section.appendChild(new Element("div"));
  bilan.hidden = true; plan.haut = 5000;
  if (case1) form.querySelector = () => case1;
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

/* Au téléphone, la première case est deux écrans sous le titre : le bouton du bas doit y mener, pas rester inerte. */
for (const [lang, coche] of [["fr", "Coche ce qui s'applique à ton poste"], ["en", "Check what applies to your workstation"]]) {
  test(`${lang} : cases hors de l'écran, le bouton du bas y mène ; cases en vue, il redevient une consigne`, () => {
    const case1 = new Element("input"); case1.haut = 1360;
    const a = app(lang, case1);
    assert.equal(a.bas.textContent, coche + " ↓");
    assert.equal(a.bas.attributs["aria-disabled"], "false");
    assert.equal(a.bas.classList.contains("inactif"), false);
    a.bas.click();
    assert.equal(case1.focalise, 1, "le clavier arrive sur la première case");
    case1.haut = 200; a.cocher([]);
    assert.equal(a.bas.textContent, coche);
    assert.equal(a.bas.attributs["aria-disabled"], "true");
    a.bas.click();
    assert.equal(case1.focalise, 1);
  });
}

test("les cases restent dans la page pour le clavier et le lecteur d'écran", () => {
  const css = fs.readFileSync(path.join(__dirname, "..", "styles.css"), "utf8"), regle = /\.case input \{([^}]*)\}/.exec(css)[1];
  assert.doesNotMatch(regle, /display:\s*none|visibility:\s*hidden/);
  assert.match(regle, /width: 100%; height: 100%/, "le lecteur d'écran tactile trouve la case sur toute la ligne");
});

/* Le résumé, au-dessus des cases, grandit de 258 px au téléphone à la première case cochée. */
for (const nom of ["app.js", "app.en.js"]) {
  test(`${nom} : cocher ne déplace pas la ligne touchée`, () => {
    const src = fs.readFileSync(path.join(__dirname, "..", nom), "utf8"), i = src.indexOf('formSim.addEventListener("change"');
    let ecoute, haut = 182, defile = 0, calculs = 0;
    const ligne = { getBoundingClientRect: () => ({ top: haut - defile }) };
    vm.runInNewContext(src.slice(i, src.indexOf("\n});", i) + 4), {
      formSim: { addEventListener: (t, f) => { ecoute = f; } }, calculerSim: () => { haut += 258; calculs++; },
      window: { scrollBy: o => { defile += o.top; assert.equal(o.behavior, "instant"); } }
    });
    ecoute({ target: { closest: s => s === ".case" ? ligne : null } });
    assert.equal(ligne.getBoundingClientRect().top, 182);
    /* evaluation/plan.js remet les cases gardées d'un coup : l'événement part du formulaire, pas d'une ligne */
    ecoute({ target: { closest: () => null } });
    assert.equal(calculs, 2, "le bilan est recalculé quand même");
  });
}
