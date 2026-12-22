// Worker : réception des plans d'action de l'app « Autoévaluation TMS » (POST /plan).
// Airtable est simulé : on vérifie les appels envoyés, sans réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/worker.js';

const ENV = { AIRTABLE_TOKEN: 'patTEST' };
const PDF = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.3 test').toString('base64');

/* Faux Airtable : une table de plans en mémoire + journal des appels */
function fauxAirtable() {
  const lignes = new Map(); const appels = []; let n = 0;
  const fetch = async (url, opts = {}) => {
    const u = new URL(url); const methode = opts.method || 'GET';
    appels.push({ methode, chemin: u.pathname, corps: opts.body ? JSON.parse(opts.body) : null, recherche: u.searchParams.get('filterByFormula') });
    const ok = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (u.hostname === 'content.airtable.com') return ok({ id: 'att' });
    if (u.pathname.endsWith('tbllKuNePDWZMr1cz')) {           // liste des employés
      const f = u.searchParams.get('filterByFormula') || '';
      return ok({ records: f.includes('"jean tremblay"') ? [{ id: 'recEMPLOYE000001', fields: { Name: 'Jean Tremblay' } }] : [] });
    }
    if (methode === 'GET') {                                    // recherche par Réf
      const m = /\{Réf\}="([^"]+)"/.exec(u.searchParams.get('filterByFormula') || '');
      const id = m && [...lignes].find(([, v]) => v['Réf'] === m[1])?.[0];
      return ok({ records: id ? [{ id, fields: {} }] : [] });
    }
    const corps = JSON.parse(opts.body);
    if (methode === 'POST') { const id = 'recPLAN' + String(++n).padStart(9, '0'); lignes.set(id, corps.fields); return ok({ id, fields: corps.fields }); }
    if (methode === 'PATCH') { const id = u.pathname.split('/').pop(); lignes.set(id, { ...lignes.get(id), ...corps.fields }); return ok({ id }); }
    return new Response('?', { status: 400 });
  };
  return { fetch, lignes, appels };
}

function requete(chemin, corps, methode = 'POST') {
  return new Request('https://attestations-tms.example.workers.dev' + chemin, {
    method: methode, headers: { 'Content-Type': 'application/json', Origin: 'https://frankyray21.github.io' },
    body: methode === 'POST' ? JSON.stringify(corps) : undefined,
  });
}

const PLAN = {
  ref: 'pa-k3x9-2b7f-1a', name: 'Jean Tremblay', lang: 'FR', date: '2026-11-30', score: 42, niveau: 'modere',
  contraintes: ['Charges lourdes', 'Pauses écourtées'],
  mesures: [
    { t: 'Fractionner les charges', qui: 'Moi', quand: 'Cette semaine', contrainte: 'Charges lourdes', perso: false },
    { t: 'Demander un chariot', contrainte: 'Charges lourdes', perso: true },
  ],
  pdf: PDF, filename: 'plan-action-tms-2026-11-30.pdf',
};

test('GET /plan annonce que le Worker sait recevoir les plans', async () => {
  const r = await worker.fetch(requete('/plan', null, 'GET'), ENV);
  assert.deepEqual(await r.json(), { ok: true, plans: true });
});

test('un nouveau plan crée une ligne reliée à l\'employé, avec son PDF', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    const r = await worker.fetch(requete('/plan', PLAN), ENV);
    const d = await r.json();
    assert.equal(r.status, 200); assert.equal(d.ok, true); assert.equal(d.updated, false); assert.equal(d.linked, true); assert.equal(d.pdf, true);
    const ligne = at.lignes.get(d.id);
    assert.equal(ligne['Nom'], 'Jean Tremblay');
    assert.deepEqual(ligne['Employé'], ['recEMPLOYE000001']);
    assert.equal(ligne['Statut'], 'Reçu');
    assert.equal(ligne['Niveau de risque'], 'Modéré');
    assert.equal(ligne['Nombre de mesures'], 2);
    assert.match(ligne['Mesures'], /Fractionner les charges — Moi, Cette semaine \(Charges lourdes\)/);
    /* l'app n'envoie plus « qui » ni « quand » : la ligne reste propre */
    assert.match(ligne['Mesures'], /• Demander un chariot \(Charges lourdes\)/);
    assert.match(ligne['Mesures ajoutées par le travailleur'], /Demander un chariot/);
    assert.doesNotMatch(ligne['Mesures ajoutées par le travailleur'], /Fractionner/);
    const envoi = at.appels.find((a) => a.chemin.endsWith('/uploadAttachment'));
    assert.ok(envoi.chemin.includes('fldSfwC2DfyP9dsTo'));
    assert.equal(envoi.corps.contentType, 'application/pdf');
    assert.equal(envoi.corps.filename, 'plan-action-tms-2026-11-30.pdf');
  } finally { globalThis.fetch = avant; }
});

test('le même plan renvoyé met la ligne à jour : pas de doublon, statut du superviseur conservé', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    const d1 = await (await worker.fetch(requete('/plan', PLAN), ENV)).json();
    at.lignes.get(d1.id)['Statut'] = 'Suivi fait';
    const d2 = await (await worker.fetch(requete('/plan', { ...PLAN, score: 30, mesures: PLAN.mesures.slice(0, 1) }), ENV)).json();
    assert.equal(d2.ok, true); assert.equal(d2.updated, true); assert.equal(d2.id, d1.id);
    assert.equal(at.lignes.size, 1);
    const ligne = at.lignes.get(d1.id);
    assert.equal(ligne['Statut'], 'Suivi fait');
    assert.equal(ligne['Score de risque'], 30);
    assert.equal(ligne['Nombre de mesures'], 1);
    const patch = at.appels.find((a) => a.methode === 'PATCH');
    assert.equal('Plan (PDF)' in patch.corps.fields, false);   // l'ancien PDF reste tant que le nouveau n'est pas déposé
  } finally { globalThis.fetch = avant; }
});

test('plan modifié : la ligne garde le dernier PDF, et ne reste jamais sans PDF si le dépôt échoue', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch;
  let depotOK = true, n = 0;
  globalThis.fetch = async (url, opts = {}) => {
    const u = new URL(url);
    if (u.hostname === 'content.airtable.com') {
      const [, , , id, fld] = u.pathname.split('/');
      if (!depotOK) return new Response('indisponible', { status: 503 });
      const ligne = at.lignes.get(id);
      ligne['Plan (PDF)'] = [...(ligne['Plan (PDF)'] || []), { id: 'att' + (++n) }];
      return new Response(JSON.stringify({ id, fields: { [fld]: ligne['Plan (PDF)'] } }), { status: 200 });
    }
    const r = await at.fetch(url, opts);
    if ((opts.method || 'GET') !== 'PATCH') return r;
    const id = u.pathname.split('/').pop();
    return new Response(JSON.stringify({ id, fields: at.lignes.get(id) }), { status: 200 });   // Airtable rend la ligne entière
  };
  const envoyer = async () => (await worker.fetch(requete('/plan', PLAN), ENV)).json();
  try {
    const d1 = await envoyer(); assert.equal(d1.pdf, true);
    const pdfs = () => at.lignes.get(d1.id)['Plan (PDF)'].map((p) => p.id);
    assert.deepEqual(pdfs(), ['att1']);
    assert.equal((await envoyer()).pdf, true); assert.deepEqual(pdfs(), ['att2'], 'seulement la dernière version');
    depotOK = false;
    assert.equal((await envoyer()).pdf, false); assert.deepEqual(pdfs(), ['att2'], 'dépôt raté : le PDF précédent reste');
    depotOK = true;
    assert.equal((await envoyer()).pdf, true); assert.deepEqual(pdfs(), ['att3']);
    assert.equal(at.lignes.size, 1);
  } finally { globalThis.fetch = avant; }
});

test('nom absent de la liste : « À relier » et « Nom saisi manuellement »', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    const d = await (await worker.fetch(requete('/plan', { ...PLAN, ref: 'pa-zzzz-0000-1b', name: 'Inconnu Untel', manualName: true }), ENV)).json();
    const ligne = at.lignes.get(d.id);
    assert.equal(d.linked, false); assert.equal(ligne['Statut'], 'À relier'); assert.equal(ligne['Nom saisi manuellement'], true);
    assert.deepEqual(ligne['Employé'], []);
  } finally { globalThis.fetch = avant; }
});

test('requêtes refusées : référence invalide, aucune mesure', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    for (const corps of [{ ...PLAN, ref: 'x"), 1=1' }, { ...PLAN, mesures: [] }]) {
      const r = await worker.fetch(requete('/plan', corps), ENV);
      assert.equal(r.status, 400);
    }
    assert.equal(at.appels.length, 0);
  } finally { globalThis.fetch = avant; }
});

test('plan sans nom : accepté, gardé sous « Anonyme », sans lien à un employé', async () => {
  const at = fauxAirtable(); const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    for (const [ref, corps] of [['pa-anon-0000-1a', { name: ' ', employeeId: '' }], ['pa-anon-0000-2b', { name: 'Jean Tremblay', anonymous: true }]]) {
      const r = await worker.fetch(requete('/plan', { ...PLAN, ...corps, ref, manualName: true }), ENV);
      const d = await r.json();
      assert.equal(r.status, 200); assert.equal(d.ok, true); assert.equal(d.linked, false);
      const ligne = at.lignes.get(d.id);
      assert.equal(ligne['Nom'], 'Anonyme'); assert.equal(ligne['Statut'], 'Anonyme');
      assert.equal(ligne['Nom saisi manuellement'], false);
      assert.deepEqual(ligne['Employé'], []);
    }
  } finally { globalThis.fetch = avant; }
});

test('GET /employes renvoie toute la liste (toutes les pages Airtable), noms seulement', async () => {
  const avant = globalThis.fetch; const pages = [];
  globalThis.fetch = async (url) => {
    const u = new URL(url); pages.push(u.searchParams.get('offset') || '');
    assert.ok(u.pathname.endsWith('tbllKuNePDWZMr1cz'));
    assert.deepEqual(u.searchParams.getAll('fields[]'), ['Name']);
    const corps = u.searchParams.get('offset') === 'p2'
      ? { records: [{ id: 'recEMPLOYE0000002', fields: { Name: ' Émile  Gagnon ' } }] }
      : { records: [{ id: 'recEMPLOYE0000001', fields: { Name: 'Jean Tremblay' } }, { id: 'recVIDE000000003', fields: {} }], offset: 'p2' };
    return new Response(JSON.stringify(corps), { status: 200 });
  };
  try {
    const r = await worker.fetch(requete('/employes', null, 'GET'), ENV);
    const d = await r.json();
    assert.equal(d.ok, true);
    assert.deepEqual(pages, ['', 'p2']);
    assert.deepEqual(d.employes, [{ id: 'recEMPLOYE0000002', name: 'Émile Gagnon' }, { id: 'recEMPLOYE0000001', name: 'Jean Tremblay' }]);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'https://frankyray21.github.io');
  } finally { globalThis.fetch = avant; }
});
