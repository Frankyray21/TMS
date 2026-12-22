// Plan d'action : reconnaître une correction de nom d'un changement de travailleur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'evaluation', 'plan.js'), 'utf8');
const corps = /function memePersonne\(p, q\) \{[\s\S]*?\n  \}/.exec(source)[0];
const meme = new Function(corps + '; return memePersonne;')();
const n = (name, employeeId = '') => ({ name, employeeId });

test('nom corrigé ou complété : le même plan est mis à jour', () => {
  for (const [a, b] of [['Jean Trembley', 'jean tremblay'], ['J Tremblay', 'Jean Tremblay'], ['Tremblay, Jean', 'Jean Tremblay'], ['Hélène Côté', 'Helene Cote'], ['', 'Jean Tremblay'], ['Jean Tremblay', '']])
    assert.equal(meme(n(a), n(b)), true, a + ' / ' + b);
  assert.equal(meme(n('Jean Tremblay'), n('Jean Tremblay', 'rec1')), true);
});

test('autre travailleur : un nouveau plan, celui du précédent est conservé', () => {
  for (const [a, b] of [['Alice Gagnon', 'Bruno Roy'], ['Jean Tremblay', 'Marc Tremblay'], ['Luc Roy', 'Marie Roy']])
    assert.equal(meme(n(a), n(b)), false, a + ' / ' + b);
  assert.equal(meme(n('Jean Tremblay', 'rec1'), n('Jean Tremblay', 'rec2')), false);
});

// Mémoire pleine ou bloquée : le plan reste dans la page, assez longtemps pour partir.
const stockage = /  var memoire = \{\}, fileVolatile = false;[\s\S]*?\n  var averti = false;/.exec(source)[0];
function appareil(place) {
  const data = new Map();
  const localStorage = {
    getItem: k => data.has(k) ? data.get(k) : null, removeItem: k => data.delete(k),
    setItem: (k, v) => { if (String(v).length > place) throw new Error('mémoire pleine'); data.set(k, String(v)); }
  };
  const api = new Function('localStorage', 'avertirMemoire', "var CLE_ENVOI = 'envois';" + stockage +
    '; return { lire, ecrire, oublier, lireFile, ecrireFile, volatile: function () { return fileVolatile; } };');
  let avertis = 0;
  return { data, ...api(localStorage, () => { avertis++; }), avertis: () => avertis };
}
const PDF = 'data:application/pdf;base64,' + 'A'.repeat(500);
const file = () => ({ a: { ref: 'a', maj: 1, etat: 'attente', payload: { name: 'Ancien', pdf: PDF } }, b: { ref: 'b', maj: 2, etat: 'attente', payload: { name: 'Nouveau', pdf: PDF } } });

test('mémoire suffisante : tout est gardé sur l\'appareil', () => {
  const t = appareil(1e6); t.ecrireFile(file());
  assert.equal(t.volatile(), false); assert.deepEqual(JSON.parse(t.data.get('envois')), file());
});

test('mémoire presque pleine : le PDF part quand même avec le plan, l\'appareil garde le reste', () => {
  const t = appareil(900); t.ecrireFile(file());
  assert.equal(t.volatile(), false);
  assert.equal(t.lireFile().b.payload.pdf, PDF, 'la page envoie la version complète');
  const garde = JSON.parse(t.data.get('envois'));
  assert.equal(garde.a.payload.pdf, PDF, 'le PDF du plan plus ancien n\'est pas sacrifié');
  assert.equal(garde.b.payload.pdf, ''); assert.equal(garde.b.payload.name, 'Nouveau');
});

test('mémoire refusée : le plan reste à envoyer dans la page et le travailleur est averti', () => {
  const t = appareil(0);
  t.ecrire('tms-plan-ref', 'pa-abcdef');
  assert.equal(t.lire('tms-plan-ref', ''), 'pa-abcdef', 'une seule référence : pas de doublon au renvoi');
  assert.ok(t.avertis() >= 1);
  t.ecrireFile(file());
  assert.equal(t.volatile(), true); assert.equal(t.lireFile().b.payload.pdf, PDF);
  t.oublier('tms-plan-ref');
  assert.equal(t.lire('tms-plan-ref', ''), '', 'rien du plan ne reste pour le travailleur suivant');
});

// Le plan n'est « Transmis » que si son PDF signé est aussi arrivé.
async function envoyerPlan(reponse) {
  const code = /  function envoyerUn\(x\) \{[\s\S]*?\n  \}/.exec(source)[0];
  const entree = { ref: 'pa-essai', maj: 1, etat: 'attente', payload: { name: 'Test', pdf: PDF } };
  const api = new Function('fetch', 'avecDelai', 'majEntree', 'enLigne', 'ENDPOINT', code + '; return envoyerUn;');
  const envoyerUn = api(async () => ({ ok: true, json: async () => reponse }), p => p, (ref, modif) => modif(entree), () => true, 'https://exemple.test');
  await envoyerUn(entree);
  return entree;
}

test('PDF signé non déposé : le plan reste à envoyer, avec son PDF', async () => {
  const e = await envoyerPlan({ ok: true, id: 'recPLAN', pdf: false });
  assert.equal(e.etat, 'erreur'); assert.equal(e.payload.pdf, PDF); assert.equal(e.essaisPdf, 1);
});

test('plan et PDF reçus : « Transmis », la copie du PDF est libérée', async () => {
  const e = await envoyerPlan({ ok: true, id: 'recPLAN', pdf: true });
  assert.equal(e.etat, 'envoye'); assert.equal(e.payload.pdf, ''); assert.equal(e.id, 'recPLAN');
});
