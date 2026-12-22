/* Attestation signée sous terre : quand le réseau revient, puis quand l'envoi part, la page se redessine toute seule.
   La personne qui lisait le reçu (clavier, lecteur d'écran) doit y rester. Vrai code des deux langues, sans navigateur. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function page(langue) {
  const nom = langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js';
  const ecoute = {}, corps = { closest: () => null }, garde = { name: 'Identité fictive', employeeId: 'essai', date: '2026-12-22' };
  const etat = { actif: corps, dessins: 0, html: '' };
  const recu = { closest: sel => sel === '.fg-receipt' ? recu : null, scrollIntoView() {}, focus() { etat.actif = recu; } };
  /* Comme un navigateur : redessiner détruit l'élément actif, et le focus retombe sur la page. */
  const app = {
    get innerHTML() { return etat.html; }, set innerHTML(h) { etat.html = h; etat.dessins++; etat.actif = corps; },
    querySelectorAll: () => [], querySelector: sel => sel === '.fg-receipt' && /class="fg-receipt"/.test(etat.html) ? recu : null
  };
  const navigateur = { onLine: false };
  const ctx = vm.createContext({
    appEssai: app, console, navigator: navigateur,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { readyState: 'loading', addEventListener() {}, getElementById: () => null, querySelectorAll: () => [], querySelector: () => null,
      documentElement: { scrollTop: 0 }, get activeElement() { return etat.actif; } },
    window: { confirm: () => true, scrollTo() {}, addEventListener: (type, f) => (ecoute[type] ||= []).push(f),
      TMSSession: { get: () => ({ name: garde.name, empId: garde.employeeId }) }, TMSAttestation: { create: () => ({ status: () => ({ status: 'unsigned' }), cancel() {} }), duSite: () => ({ de: () => garde }) } },
    setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {},
    fetch: () => { throw new Error('aucun envoi pendant un essai'); }
  });
  const source = fs.readFileSync(path.join(__dirname, '..', nom), 'utf8').replace(/  if \(document\.readyState !== 'loading'\) init\(\);/, `
    app = globalThis.appEssai;
    globalThis.f = { state, MODULES, render, initAttestationEvents };
  if (document.readyState !== 'loading') init();`);
  vm.runInContext(source, ctx, { filename: nom });
  const { f } = ctx;
  f.state.completed = f.MODULES.map(m => m.id); f.state.certName = garde.name; f.state.view = 'sommaire'; f.state.certVisible = true;
  f.initAttestationEvents(); f.render(true);
  return { etat, recu, garde, reseau(la) { navigateur.onLine = la; }, evenement: (type, detail) => (ecoute[type] || []).forEach(g => g({ detail })) };
}

for (const langue of ['fr', 'en']) test(`${langue} : le réseau revient, l'envoi part, et le focus reste sur le reçu`, () => {
  const p = page(langue);
  assert.match(p.etat.html, /class="fg-receipt"/);
  p.recu.focus();
  let avant = p.etat.dessins;
  p.reseau(true); p.evenement('online');
  assert.ok(p.etat.dessins > avant, 'le reçu doit suivre le réseau'); assert.equal(p.etat.actif, p.recu, 'réseau revenu');
  avant = p.etat.dessins;
  p.evenement('tms:attestations', { name: p.garde.name, employeeId: p.garde.employeeId });
  assert.ok(p.etat.dessins > avant); assert.equal(p.etat.actif, p.recu, 'envoi parti');
});

for (const langue of ['fr', 'en']) test(`${langue} : la personne est ailleurs dans la page, le reçu ne lui prend pas le focus`, () => {
  const p = page(langue);
  p.reseau(true); p.evenement('online');
  assert.notEqual(p.etat.actif, p.recu);
});
