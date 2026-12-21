// Worker : dossier employé disparu d'Airtable et corps de requête abîmés.
// Airtable est simulé : aucune requête ne sort.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/worker.js';

const ENV = { AIRTABLE_TOKEN: 'patTEST' };
const PERIME = 'recSUPPRIME000001', ACTUEL = 'recEMPLOYE0000001';

function fauxAirtable(parNom) {
  const lignes = [];
  const rep = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  return { lignes, fetch: async (url, opts = {}) => {
    const u = new URL(url);
    if (u.pathname.endsWith('tbllKuNePDWZMr1cz')) return rep({ records: parNom ? [{ id: parNom, fields: { Name: 'Jean Tremblay' } }] : [] });
    if (!opts.method || opts.method === 'GET') return rep({ records: [] });
    const champs = JSON.parse(opts.body).fields;
    if ((champs['Employé'] || []).includes(PERIME)) return rep({ error: { type: 'ROW_DOES_NOT_EXIST' } }, 422);
    lignes.push(champs);
    return rep({ id: 'recLIGNE000000001', fields: champs });
  } };
}
async function poster(chemin, corps, parNom) {
  const at = fauxAirtable(parNom), avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    const r = await worker.fetch(new Request('https://w.example' + chemin, { method: 'POST', body: JSON.stringify(corps) }), ENV);
    return { status: r.status, d: await r.json(), lignes: at.lignes };
  } finally { globalThis.fetch = avant; }
}
const PLAN = { ref: 'pa-abcdef-123', name: 'Jean Tremblay', employeeId: PERIME, date: '2026-12-01', mesures: [{ t: 'Pauses', contrainte: 'Pauses' }] };
const ATTEST = { name: 'Jean Tremblay', employeeId: PERIME, date: '2026-12-01', score: '5/5 modules', timeTotal: '10 min' };

for (const [nom, chemin, corps] of [['plan', '/plan', PLAN], ['attestation', '/', ATTEST]]) {
  test(`${nom} : dossier recréé → relié par le nom au dossier actuel`, async () => {
    const { status, d, lignes } = await poster(chemin, corps, ACTUEL);
    assert.equal(status, 200); assert.equal(d.linked, true);
    assert.deepEqual(lignes[0]['Employé'], [ACTUEL]); assert.equal(lignes[0]['Statut'], 'Reçu');
  });
  test(`${nom} : dossier supprimé → enregistré « À relier », jamais perdu`, async () => {
    const { status, d, lignes } = await poster(chemin, corps, '');
    assert.equal(status, 200); assert.equal(d.linked, false); assert.equal(lignes.length, 1);
    assert.equal(lignes[0]['Statut'], 'À relier'); assert.equal((lignes[0]['Employé'] || []).length, 0);
  });
}

test('corps « null » ou mesure vide : réponse propre, pas de plantage du Worker', async () => {
  for (const c of ['/', '/plan', '/feedback']) assert.equal((await poster(c, null)).status, 400);
  const { status, lignes } = await poster('/plan', { ...PLAN, employeeId: '', mesures: [null, ...PLAN.mesures] });
  assert.equal(status, 200); assert.equal(lignes[0]['Nombre de mesures'], 1);
});
