// Worker : une réponse perdue après l'écriture ne crée pas de deuxième attestation.
// Airtable est simulé et garde ses lignes : aucune requête ne sort.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/worker.js';

const ENV = { AIRTABLE_TOKEN: 'patTEST' };
const JEAN = 'recEMPLOYE0000001', HOMONYME = 'recEMPLOYE0000002';
const IMAGE = 'data:image/png;base64,aW1hZ2U=', SIGNATURE = 'data:image/png;base64,c2lnbmF0dXJl';
const ATTEST = { name: 'Jean Tremblay', employeeId: JEAN, date: '2026-12-21', score: '5/5 modules', timeTotal: '24 min 30 s', image: IMAGE, signature: SIGNATURE };

/* Une table d'attestations minimale : filtre sur le nom, le score et la source. */
function table({ rechercheEnPanne = false } = {}) {
  const lignes = [], televerses = [];
  const rep = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  const valeur = (formule, champ) => {
    const m = formule.match(new RegExp('\\{' + champ + '\\}="((?:[^"\\\\]|\\\\.)*)"'));
    return m ? m[1].replace(/\\(.)/g, '$1') : null;
  };
  const etat = { rechercheEnPanne, pieceRefusee: false };
  return { lignes, televerses, etat, fetch: async (url, opts = {}) => {
    const u = new URL(url), methode = opts.method || 'GET';
    if (u.pathname.endsWith('/uploadAttachment')) {
      const [, , , id, champ] = u.pathname.split('/');
      if (etat.pieceRefusee) return rep({ error: 'panne' }, 500);
      televerses.push(champ);
      lignes.find(l => l.id === id).fields[champ === 'fldODv89ymncPkB9G' ? 'Signature' : 'Attestation'] = [{ id: 'att' }];
      return rep({ id });
    }
    if (u.pathname.endsWith('tbllKuNePDWZMr1cz')) return rep({ records: [] });
    if (methode === 'GET') {
      if (etat.rechercheEnPanne) return rep({ error: 'panne' }, 503);
      const f = u.searchParams.get('filterByFormula');
      return rep({ records: lignes.filter(l => l.fields.Nom === valeur(f, 'Nom') && (l.fields['Score quiz'] || '') === valeur(f, 'Score quiz') && l.fields.Source === valeur(f, 'Source')) });
    }
    const champs = JSON.parse(opts.body).fields;
    if (methode === 'PATCH') {
      const l = lignes.find(x => u.pathname.endsWith('/' + x.id)); Object.assign(l.fields, champs); return rep(l);
    }
    const l = { id: 'recLIGNE' + String(lignes.length + 1).padStart(9, '0'), fields: { ...champs } };
    lignes.push(l);
    return rep(l);
  } };
}
async function poster(at, corps) {
  const avant = globalThis.fetch; globalThis.fetch = at.fetch;
  try {
    const r = await worker.fetch(new Request('https://w.example/', { method: 'POST', body: JSON.stringify(corps) }), ENV);
    return { status: r.status, ...(await r.json()) };
  } finally { globalThis.fetch = avant; }
}

test('réponse perdue, puis renvoi : une seule ligne, le même numéro de reçu', async () => {
  const at = table();
  const premier = await poster(at, ATTEST);              // la réponse n'arrive jamais au téléphone
  const second = await poster(at, ATTEST);
  assert.equal(at.lignes.length, 1);
  assert.equal(second.id, premier.id); assert.equal(second.duplicate, true);
  assert.equal(second.signature, true); assert.equal(second.image, true); assert.equal(second.linked, true);
  assert.equal(at.televerses.length, 2, 'les pièces déjà reçues ne sont pas téléversées deux fois');
});

test('la signature qui manquait est ajoutée au renvoi, sans nouvelle ligne', async () => {
  const at = table();
  at.etat.pieceRefusee = true;
  assert.equal((await poster(at, ATTEST)).signature, false);
  at.etat.pieceRefusee = false;
  const second = await poster(at, ATTEST);
  assert.equal(at.lignes.length, 1); assert.equal(second.signature, true);
});

test('renvoi avec le nom enfin choisi dans la liste : la ligne est reliée', async () => {
  const at = table();
  await poster(at, { ...ATTEST, employeeId: '' });
  assert.equal(at.lignes[0].fields.Statut, 'À relier');
  const second = await poster(at, ATTEST);
  assert.equal(at.lignes.length, 1); assert.equal(second.linked, true);
  assert.deepEqual(at.lignes[0].fields['Employé'], [JEAN]); assert.equal(at.lignes[0].fields.Statut, 'Reçu');
});

test('autre jour, autre résultat ou homonyme : une vraie nouvelle attestation', async () => {
  for (const autre of [{ date: '2026-12-22' }, { score: '8/10' }, { employeeId: HOMONYME }, { name: 'Jean "Ti-Jean" Tremblay' }]) {
    const at = table();
    await poster(at, ATTEST); await poster(at, { ...ATTEST, ...autre });
    assert.equal(at.lignes.length, 2, JSON.stringify(autre));
    await poster(at, { ...ATTEST, ...autre });
    assert.equal(at.lignes.length, 2, 'renvoi de la deuxième : ' + JSON.stringify(autre));
  }
});

test('deux homonymes sans dossier relié, le même jour : aucune attestation perdue', async () => {
  const at = table(), seul = { ...ATTEST, employeeId: '' };
  await poster(at, seul); await poster(at, { ...seul, timeTotal: '31 min 02 s' });
  assert.equal(at.lignes.length, 2);
  await poster(at, seul);
  assert.equal(at.lignes.length, 2, 'le renvoi du premier retrouve sa ligne');
});

test('recherche impossible : l\'attestation est enregistrée quand même', async () => {
  const at = table({ rechercheEnPanne: true });
  const r = await poster(at, ATTEST);
  assert.equal(r.ok, true); assert.equal(at.lignes.length, 1);
});

test('date absente ou illisible : le jour au Québec, pas celui du temps universel', async () => {
  const jour = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Toronto' });
  for (const date of [undefined, 'hier']) {
    const at = table(); await poster(at, { ...ATTEST, date });
    assert.equal(at.lignes[0].fields.Date, jour);
  }
});
