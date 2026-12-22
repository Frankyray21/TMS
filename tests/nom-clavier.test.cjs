/* Attestation : choisir son nom dans la liste au clavier seulement (flèches, Entrée, Échap).
   Le vrai code du champ est exécuté avec un petit DOM simulé, dans la formation guidée (FR, EN) et l'ancien parcours. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LISTE = [{ id: 'rec1', name: 'Alice Gagnon' }, { id: 'rec2', name: 'Bruno Gagnon' }];

class Element {
  constructor() { this.attrs = {}; this.enfants = []; this.ecoute = {}; this.dataset = {}; this.style = {}; this.hidden = false; this.value = ''; this.textContent = ''; this.classes = new Set(); }
  get classList() { const c = this.classes; return { toggle: (n, oui) => (oui ? c.add(n) : c.delete(n)), add: n => c.add(n), remove: n => c.delete(n) }; }
  get children() { return this.enfants; }
  set innerHTML(h) { this.html = h; if (!h) this.enfants = []; }
  get innerHTML() { return this.html || ''; }
  setAttribute(n, v) { this.attrs[n] = String(v); }
  removeAttribute(n) { delete this.attrs[n]; }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  addEventListener(t, f) { (this.ecoute[t] = this.ecoute[t] || []).push(f); }
  appendChild(e) { this.enfants.push(e); return e; }
  scrollIntoView() { this.vu = true; }
  touche(key) { const e = { key, empeche: false, preventDefault() { this.empeche = true; } }; (this.ecoute.keydown || []).forEach(f => f(e)); return e; }
}

/* Monte le champ « nom » du fichier : renvoie le champ, la liste, l'aide et la session gardée.
   deja = la session ouverte avant d'arriver à l'attestation, dont le nom est déjà écrit dans le champ. */
function monter(nom, deja) {
  const src = fs.readFileSync(path.join(__dirname, '..', nom), 'utf8'), guidee = nom.startsWith('formation-guidee');
  const input = new Element(), sugg = new Element(), hint = new Element(), cn = new Element(); sugg.hidden = true;
  if (deja) input.value = deja.champ || deja.name;
  const parId = { attName: input, empSugg: sugg, empHint: hint };
  const document = { getElementById: id => parId[id] || null, createElement: () => new Element(), activeElement: input };
  const session = [], minuteries = [];
  const fetchSimule = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ results: LISTE }) });
  const debut = guidee ? src.indexOf('  function initCert() {') : src.indexOf("    var input = g.querySelector('#attName')");
  const fin = guidee ? src.indexOf('  /* ---------------- LIAISON', debut) : src.indexOf("    upd(); setHint(T.empHint, false);\n  }\n", debut);
  assert.ok(debut > 0 && fin > debut, nom);
  const code = guidee ? src.slice(debut, fin) + '\ninitCert();' : src.slice(debut, fin);
  const g = { querySelector: s => ({ '#attName': input, '#certName': cn, '#empSugg': sugg, '#empHint': hint })[s] };
  new Function('document', 'window', 'fetch', 'setTimeout', 'clearTimeout', 'ATTEST_ENDPOINT', 'esc', 'setCertName', 'syncSaveBtn', 'attText', 'g', 'T', 'localStorage', 'NKEY', code)(
    document, { TMSSession: { get: () => deja || null, set: s => session.push(s) } }, fetchSimule, f => { minuteries.push(f); return 1; }, () => {}, 'https://exemple.test/', s => String(s), () => {}, () => {}, a => a,
    g, { empHint: 'aide', empLinked: 'Relié à ton dossier employé ✓', empNone: 'aucun' }, { setItem() {} }, 'nom');
  const taper = async v => { input.value = v; input.ecoute.input.forEach(f => f()); minuteries.splice(0).forEach(f => f()); await new Promise(r => setImmediate(r)); };
  return { input, sugg, hint, session, taper };
}

for (const [nom, relie] of [['formation-guidee.js', 'Relié à ton dossier employé ✓'], ['formation-guidee.en.js', 'Linked to your employee record ✓'], ['formation.js', 'Relié à ton dossier employé ✓']]) {
  test(`${nom} : flèche du bas puis Entrée choisit le nom, sans quitter le champ`, async () => {
    const { input, sugg, hint, session, taper } = monter(nom);
    await taper('gagn');
    assert.equal(sugg.hidden, false); assert.equal(input.attrs['aria-expanded'], 'true');
    assert.deepEqual(sugg.children.map(o => [o.attrs.role, o.id, o.tabIndex]), [['option', 'empOpt0', -1], ['option', 'empOpt1', -1]]);
    assert.equal(input.touche('Enter').empeche, false, 'rien de surligné : Entrée ne choisit pas au hasard');
    input.touche('ArrowDown'); assert.equal(input.attrs['aria-activedescendant'], 'empOpt0');
    input.touche('ArrowDown'); input.touche('ArrowDown');
    assert.equal(input.attrs['aria-activedescendant'], 'empOpt1', 'reste sur le dernier');
    assert.deepEqual(sugg.children.map(o => o.attrs['aria-selected']), ['false', 'true']);
    assert.ok(sugg.children[1].classes.has('active') && sugg.children[1].vu);
    input.touche('ArrowUp'); assert.equal(input.attrs['aria-activedescendant'], 'empOpt0');
    assert.equal(input.touche('Enter').empeche, true);
    assert.deepEqual([input.value, input.dataset.empId, hint.textContent, sugg.hidden, input.attrs['aria-expanded'], input.attrs['aria-activedescendant']],
      ['Alice Gagnon', 'rec1', relie, true, 'false', undefined]);
    if (nom !== 'formation.js') assert.deepEqual(session, [{ name: 'Alice Gagnon', empId: 'rec1' }]);
  });

  test(`${nom} : Échap ferme la liste, le toucher et le lecteur d'écran choisissent aussi`, async () => {
    for (const geste of ['mousedown', 'click']) {
      const { input, sugg, taper } = monter(nom);
      await taper('gagn'); input.touche('ArrowDown'); input.touche('Escape');
      assert.equal(sugg.hidden, true); assert.equal(input.value, 'gagn');
      await taper('gagno'); sugg.children[1].ecoute[geste].forEach(f => f({ preventDefault() {} }));
      assert.deepEqual([input.value, input.dataset.empId, sugg.hidden], ['Bruno Gagnon', 'rec2', true], geste);
    }
  });

  test(`${nom} : le champ et l'aide s'annoncent au lecteur d'écran`, () => {
    const src = fs.readFileSync(path.join(__dirname, '..', nom), 'utf8');
    assert.match(src, /id="attName"[^>]*role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="empSugg" aria-describedby="empHint"/);
    assert.match(src, /id="empSugg" class="emp-sugg" role="listbox"/);
    assert.match(src, /id="empHint" role="status"/);
  });
}

/* La personne identifiée voyait son nom et « Commence à taper ton nom » : elle le retapait pour rien. */
for (const [nom, relie, telQuel, taperNom] of [
  ['formation-guidee.js', 'Relié à ton dossier employé ✓', /pas relié à un dossier : il sera enregistré tel quel/, /^Commence à taper/],
  ['formation-guidee.en.js', 'Linked to your employee record ✓', /not linked to a record: it will be saved as entered/, /^Start typing/]]) {
  test(`${nom} : nom déjà choisi dans la session, l'aide le dit dès l'arrivée`, async () => {
    const { input, hint, taper } = monter(nom, { name: 'Alice Gagnon', empId: 'rec1' });
    assert.deepEqual([hint.textContent, input.dataset.empId], [relie, 'rec1']);
    await taper('Alice Gagno');
    assert.match(hint.textContent, taperNom, 'nom changé : il faut de nouveau choisir'); assert.equal(input.dataset.empId, '');
    await taper('Alice Gagnon');
    assert.deepEqual([hint.textContent, input.dataset.empId], [relie, 'rec1'], 'le même nom retapé est le même dossier');
  });

  test(`${nom} : nom hors liste, l'aide dit qu'il part tel quel`, async () => {
    const { input, hint, sugg, taper } = monter(nom, { name: 'Zoé Hors-Liste', empId: '', manual: true });
    assert.match(hint.textContent, telQuel); assert.equal(input.dataset.empId, '');
    await taper('gagn');
    assert.match(hint.textContent, taperNom); assert.equal(sugg.children.length, 2);
  });

  test(`${nom} : autre nom que celui de la session, ou session sans dossier : l'aide ne promet rien`, () => {
    for (const s of [{ name: 'Alice Gagnon', empId: 'rec1', champ: 'Bruno Gagnon' }, { name: 'Alice Gagnon', empId: '' }]) {
      const { input, hint } = monter(nom, s);
      assert.equal(hint.textContent, '', 'le texte de la page reste'); assert.equal(input.dataset.empId, undefined);
    }
  });
}
