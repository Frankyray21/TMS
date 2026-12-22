// Formation classique (5 parties) : envoi de l'attestation. Réseau et stockage simulés.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function banc(page, { fetch, refuse = false } = {}) {
  const data = new Map(), minuteries = [], evenements = [];
  const garde = f => (...a) => { if (refuse) throw new Error('stockage refusé'); return f(...a); };
  const contexte = vm.createContext({
    location: { pathname: '/' + page }, AbortController, Event: class { constructor(type) { this.type = type; } },
    window: { dispatchEvent: e => evenements.push(e.type), addEventListener() {} },
    localStorage: { getItem: garde(k => data.get(k) ?? null), setItem: garde((k, v) => data.set(k, String(v))), removeItem: garde(k => data.delete(k)) },
    document: { readyState: 'loading', addEventListener() {}, getElementById: () => null, querySelector: () => null },
    fetch, setTimeout: (f, ms) => { minuteries.push({ f, ms }); return minuteries.length; }, clearTimeout: n => { if (minuteries[n - 1]) minuteries[n - 1].f = () => {}; }
  });
  const source = fs.readFileSync(path.join(__dirname, '..', 'formation.js'), 'utf8')
    .replace(/  function init\(\) \{/, '  globalThis.classique = { sendAttestation, saveDone, getDone, textes: T };\n  function init() {');
  vm.runInContext(source, contexte);
  return { api: contexte.classique, data, minuteries, evenements };
}
const tours = () => new Promise(r => setImmediate(r));

for (const page of ['formation-5.html', 'formation-5.en.html']) {
  test(`${page} : le réseau ne répond plus → l'envoi s'arrête et « Réessayer » apparaît`, async () => {
    const b = banc(page, { fetch: (_u, o) => new Promise((_ok, ko) => o.signal.addEventListener('abort', () => ko(new Error('abort')))) });
    let resultat;
    b.api.sendAttestation('Nom Fictif', { score: 8, total: 10 }, '', '', ok => { resultat = ok; });
    await tours();
    assert.equal(resultat, undefined, 'encore en cours');
    const limite = b.minuteries.find(m => m.ms === 20000);
    assert.ok(limite, 'une limite de temps est posée');
    limite.f(); await tours();
    assert.equal(resultat, false);
    assert.equal(b.data.has('tms_form_sent'), false, 'rien n\'est noté comme envoyé');
    assert.match(b.api.textes.notSent, /deux fois|counted twice/);
  });
}

test('envoi confirmé : noté une seule fois, la limite de temps est levée', async () => {
  const envois = [];
  const b = banc('formation-5.html', { fetch: async (_u, o) => { envois.push(JSON.parse(o.body)); return { ok: true }; } });
  let ok = 0;
  for (let i = 0; i < 2; i++) { b.api.sendAttestation('Nom Fictif', { score: 8, total: 10 }, '', '', r => { if (r) ok++; }); await tours(); }
  assert.equal(ok, 2); assert.equal(envois.length, 1);
  assert.equal(envois[0].score, '8/10');
});

test('mémoire refusée : la partie finie n\'est pas perdue en silence, l\'avertissement est demandé', () => {
  const b = banc('formation-2.html', { refuse: true });
  b.api.saveDone([1, 2]);
  assert.deepEqual(b.evenements, ['tms:stockage-refuse']);
  const normal = banc('formation-2.html');
  normal.api.saveDone([1, 2]);
  assert.equal(normal.evenements.length, 0); assert.equal(normal.data.get('tms_form_done'), '[1,2]');
});

// Un lien vers une section (menu, « À revoir » du quiz) ouvre l'étape qui la contient.
test('adresse avec section : la bonne étape s\'ouvre au lieu de la première', () => {
  const code = /  function stepOfHash\(\) \{[\s\S]*?\n  \}\n/.exec(fs.readFileSync(path.join(__dirname, '..', 'formation.js'), 'utf8'))[0];
  const noeud = (id, enfants = []) => ({ id, contains: n => enfants.includes(n) });
  const borg = noeud('borg'), assis = noeud('assis'), image = noeud('image'), charge = noeud('charge'), hors = noeud('menu');
  const steps = [{ sec: charge, block: [borg] }, { sec: charge, block: [noeud('bloc', [assis])] }, { sec: noeud('fin'), block: [image] }];
  const tous = { borg, assis, image, charge, menu: hors };
  const etape = hash => new Function('steps', 'location', 'document', code + 'return stepOfHash();')(steps, { hash }, { getElementById: id => tous[id] || null });
  assert.deepEqual(['', '#charge', '#borg', '#assis', '#image', '#last', '#inconnu', '#menu'].map(etape), [0, 0, 0, 1, 2, 2, 0, -1]);
});
