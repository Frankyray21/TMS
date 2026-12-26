/* Formation finie sous terre : l'attestation signée attend sur l'appareil, puis part toute
   seule, au bon nom, une seule fois. Rangement, réseau et heure sont simulés. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { file } = require('../formation-attestation.js');

const ALICE = { name: 'Alice Fictive Test', employeeId: 'employee-test-a' };
const BOB = { name: 'Bob Fictif Test', employeeId: 'employee-test-b' };
const SIGNATURE = 'data:image/png;base64,c2lnbmF0dXJlLXRlc3Q=';
const COPIE = 'data:image/png;base64,Y29waWUtdGVzdA==';
const attestation = (qui, autres) => ({ ...qui, lang: 'FR', date: '2026-09-04', score: '5/5 modules', timeTotal: '24 min 30 s', signature: SIGNATURE, image: COPIE, ...autres });

/* Même contrat que le rangement IndexedDB du site. */
function rangement() {
  const dossiers = new Map(), copie = v => JSON.parse(JSON.stringify(v));
  return {
    dossiers,
    tous: async () => [...dossiers.values()].map(copie),
    mettre: async d => { dossiers.set(d.ref, copie(d)); },
    maj: async (ref, modif) => { const d = dossiers.get(ref); if (!d) return undefined; modif(d); return copie(d); },
    retirer: async ref => { dossiers.delete(ref); }
  };
}
/* Le Worker, réduit à ce qui compte ici : même nom, même date, même score = même ligne. */
function service() {
  const lignes = [], recus = [];
  let mode = 'ok';
  return {
    lignes, recus, regler: m => { mode = m; },
    async fetch(url, options) {
      const corps = JSON.parse(options.body);
      if (mode === 'coupe') throw new TypeError('Failed to fetch');
      recus.push(corps);
      if (mode === 'panne') return { ok: false, json: async () => ({ ok: false }) };
      let ligne = lignes.find(l => l.name === corps.name && l.date === corps.date && l.score === corps.score);
      if (!ligne) lignes.push(ligne = { id: 'ligne-' + (lignes.length + 1), name: corps.name, date: corps.date, score: corps.score });
      if (mode !== 'sans-signature') { ligne.signature = corps.signature; ligne.image = corps.image; }
      if (mode === 'reponse-perdue') throw new TypeError('Failed to fetch');
      return { ok: true, json: async () => ({ ok: true, id: ligne.id, signature: !!ligne.signature, image: !!ligne.image }) };
    }
  };
}
function banc() {
  const store = rangement(), valeurs = new Map(), srv = service(), annonces = [];
  const etat = { enLigne: true, heure: 1_000_000_000_000, qui: ALICE };
  const storage = { getItem: k => valeurs.get(k) ?? null, setItem: (k, v) => { valeurs.set(k, String(v)); }, removeItem: k => { valeurs.delete(k); } };
  const ouvrir = () => file({ store, storage, endpoint: 'https://mock.invalid/', fetch: srv.fetch, online: () => etat.enLigne, maintenant: () => etat.heure,
    isCurrent: p => !!etat.qui && etat.qui.name === p.name && etat.qui.employeeId === p.employeeId, annoncer: d => annonces.push(d) });
  return { store, valeurs, srv, etat, annonces, ouvrir, passer: secondes => { etat.heure += secondes * 1000; } };
}

test('signée sans réseau, page fermée, appareil passé à Bob : une seule ligne, au nom d’Alice, signature et copie comprises', async () => {
  const b = banc();
  b.etat.enLigne = false;
  await b.ouvrir().ajouter(attestation(ALICE));
  assert.equal(b.srv.recus.length, 0, 'rien ne part sans réseau');
  assert.deepEqual(b.ouvrir().de(ALICE), { ...ALICE, date: '2026-09-04' }, 'la page rouverte sait qu’elle attend');
  assert.doesNotMatch([...b.valeurs.values()].join(''), /base64/, 'ni signature ni copie dans localStorage');
  assert.deepEqual(await b.ouvrir().envoyer('retour'), []);

  b.etat.qui = BOB; b.etat.enLigne = true; b.passer(3600);
  const faits = await b.ouvrir().envoyer('retour');
  assert.deepEqual(faits.map(f => f.status), ['sent']);
  assert.equal(b.srv.lignes.length, 1);
  assert.deepEqual(b.srv.lignes[0], { id: 'ligne-1', name: ALICE.name, date: '2026-09-04', score: '5/5 modules', signature: SIGNATURE, image: COPIE });
  assert.equal(b.valeurs.has('tms_fg_receipt'), false, 'Bob ne voit pas le reçu d’Alice');
  assert.equal(b.store.dossiers.size, 0, 'signature effacée de l’appareil une fois reçue');
  assert.equal(b.valeurs.has('tms_fg_file'), false);
  b.passer(3600);
  await b.ouvrir().envoyer('retour');
  assert.equal(b.srv.recus.length, 1, 'rien ne repart ensuite');
});

test('toujours la même personne : le reçu remplace l’attente', async () => {
  const b = banc();
  b.etat.enLigne = false; b.valeurs.set('tms_fg_pending', '{"version":1}');
  await b.ouvrir().ajouter(attestation(ALICE));
  b.etat.enLigne = true;
  await b.ouvrir().envoyer('retour');
  const recu = JSON.parse(b.valeurs.get('tms_fg_receipt'));
  assert.equal(recu.status, 'sent'); assert.equal(recu.recordId, 'ligne-1'); assert.equal(recu.date, '2026-09-04');
  assert.equal(b.valeurs.has('tms_fg_pending'), false);
  assert.equal(b.annonces.at(-1).receipt.recordId, 'ligne-1');
});

test('réponse perdue après l’écriture : le nouvel essai garde la date et rend la même ligne', async () => {
  const b = banc(), f = b.ouvrir();
  b.srv.regler('reponse-perdue');
  await f.ajouter(attestation(ALICE)); b.passer(60);
  assert.deepEqual((await f.envoyer('minute')).map(r => r.status), ['reseau']);
  assert.equal(b.store.dossiers.size, 1, 'gardée tant que rien n’est confirmé');
  b.srv.regler('ok');
  assert.deepEqual(await f.envoyer('minute'), [], 'pas d’essai dans la minute : le service écrit peut-être encore');
  /* le lendemain, elle signe de nouveau : même dossier, date du premier essai */
  b.passer(86400);
  await f.ajouter(attestation(ALICE, { date: '2026-09-05' }));
  b.passer(60);
  await f.envoyer('minute');
  assert.equal(b.srv.lignes.length, 1);
  assert.equal(b.srv.recus.at(-1).date, '2026-09-04');
  assert.equal(b.store.dossiers.size, 0);
});

test('signature non confirmée : la ligne est complétée au nouvel essai, pas doublée', async () => {
  const b = banc(), f = b.ouvrir();
  b.srv.regler('sans-signature');
  await f.ajouter(attestation(ALICE)); b.passer(60);
  assert.deepEqual((await f.envoyer('minute')).map(r => r.status), ['refus']);
  assert.equal(b.store.dossiers.size, 1);
  b.srv.regler('ok'); b.passer(60);
  assert.deepEqual((await f.envoyer('minute')).map(r => r.status), ['sent']);
  assert.equal(b.srv.lignes.length, 1);
  assert.equal(b.srv.lignes[0].signature, SIGNATURE);
});

test('service en panne : cinq essais réguliers, puis seulement à l’ouverture ou au bouton', async () => {
  const b = banc(), f = b.ouvrir();
  b.srv.regler('panne');
  await f.ajouter(attestation(ALICE));
  for (let i = 0; i < 8; i++) { b.passer(60); await f.envoyer('minute'); }
  assert.equal(b.srv.recus.length, 5);
  b.passer(60); await f.envoyer('retour');
  assert.equal(b.srv.recus.length, 6);
  await f.envoyer('bouton');
  assert.equal(b.srv.recus.length, 7, 'le bouton n’attend pas');
  assert.equal(b.store.dossiers.size, 1, 'jamais effacée sans confirmation');
});

test('réseau qui tombe : les autres attestations attendent sans être perdues', async () => {
  const b = banc(), f = b.ouvrir();
  b.etat.enLigne = false;
  await f.ajouter(attestation(ALICE)); b.passer(5); await f.ajouter(attestation(BOB));
  b.etat.enLigne = true; b.srv.regler('coupe');
  assert.equal((await f.envoyer('retour')).length, 1);
  b.srv.regler('ok'); b.passer(60);
  assert.deepEqual((await f.envoyer('retour')).map(r => r.receipt.name), [ALICE.name, BOB.name], 'la plus ancienne d’abord');
  assert.equal(b.srv.lignes.length, 2);
});

test('nom corrigé avant l’envoi : autre nom, il faut signer de nouveau ; même nom relié à la liste, la signature reste', async () => {
  const b = banc(), f = b.ouvrir(), tapee = { name: ALICE.name, employeeId: '' };
  b.etat.enLigne = false;
  await f.ajouter(attestation(tapee, { manualName: true }));
  await f.corriger(tapee, ALICE);
  assert.ok(f.de(ALICE)); assert.equal(f.de(tapee), null);
  assert.equal([...b.store.dossiers.values()][0].payload.manualName, undefined);
  await f.corriger(ALICE, BOB);
  assert.equal(f.attente().length, 0, 'le tracé d’Alice ne part pas au nom de Bob');
  b.etat.enLigne = true; await f.envoyer('retour');
  assert.equal(b.srv.recus.length, 0);
});

test('deux ajouts en même temps (avant et après la copie en image) ne font qu’un dossier ; un dossier incomplet est refusé', async () => {
  const b = banc(), f = b.ouvrir();
  b.etat.enLigne = false;
  await Promise.all([f.ajouter(attestation(ALICE, { image: '' })), f.ajouter(attestation(ALICE))]);
  assert.equal(b.store.dossiers.size, 1);
  assert.equal([...b.store.dossiers.values()][0].payload.image, COPIE);
  for (const manque of [{ signature: '' }, { score: '4/5 modules' }, { name: ' ' }]) assert.equal(await f.ajouter(attestation(BOB, manque)), null);
  assert.equal(b.store.dossiers.size, 1);
});

/* ---- Dans la page de la formation, FR et EN ---- */
function page(langue) {
  const donnees = new Map([['tms_form_name', ALICE.name]]), ecouteurs = {}, b = banc();
  b.etat.enLigne = false;
  const window = {
    addEventListener: (t, f) => (ecouteurs[t] ||= []).push(f), devicePixelRatio: 1, scrollTo() {}, confirm: () => true,
    TMSSession: { get: () => ({ name: ALICE.name, empId: ALICE.employeeId }), set() {} },
    modernScreenshot: { domToPng: async () => COPIE }
  };
  const navigator = { get onLine() { return b.etat.enLigne; } };
  const noeud = { style: {}, setAttribute() {}, remove() {}, innerHTML: '' }, vu = [], actif = { closest: () => null };
  const context = vm.createContext({
    window, navigator, AbortController,
    localStorage: { getItem: k => donnees.get(k) ?? null, setItem: (k, v) => { donnees.set(k, String(v)); }, removeItem: k => { donnees.delete(k); } },
    testApp: { innerHTML: '', querySelectorAll: () => [], querySelector: sel => sel === '.fg-receipt' ? { scrollIntoView: o => vu.push('écran ' + o.block), focus: () => vu.push('clavier') } : null },
    document: { readyState: 'loading', addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], activeElement: actif,
      createElement: () => noeud, body: { appendChild() {} }, documentElement: { scrollTop: 0 } },
    fetch: b.srv.fetch, setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {}
  });
  const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  vm.runInContext(lire('formation-attestation.js'), context);
  const laFile = b.ouvrir();
  window.TMSAttestation.duSite = () => laFile;
  vm.runInContext(lire(langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js').replace(/  if \(document\.readyState !== 'loading'\) init\(\);/, `
    app = globalThis.testApp;
    globalThis.cours = { state, MODULES, load, certBlock, renderSommaire, initAttestationEvents, attStatus, attStatusLabel, saveCert };
    if (document.readyState !== 'loading') init();`), context);
  const c = context.cours;
  c.load(); c.initAttestationEvents();
  c.state.completed = Array.from(c.MODULES, m => m.id); c.state.sigData = SIGNATURE; c.state.certVisible = true;
  return { ...b, c, window, donnees, laFile, vu, actif, emettre: (t, detail) => (ecouteurs[t] || []).forEach(f => f({ detail })) };
}
const unPeu = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };

for (const langue of ['fr', 'en']) {
  test(`${langue} : « Transmettre » sans réseau garde l’attestation, le dit simplement, et la page suit l’envoi`, async () => {
    const p = page(langue);
    p.c.saveCert();
    await unPeu();
    assert.equal(p.srv.recus.length, 0);
    assert.equal(p.c.attStatus().status, 'queued');
    assert.deepEqual(p.vu.splice(0), ['écran center', 'clavier'], 'la réponse vient à l’écran');
    const dossier = [...p.store.dossiers.values()][0];
    assert.equal(dossier.payload.signature, SIGNATURE);
    assert.equal(dossier.payload.image, COPIE, 'la copie est faite sans réseau aussi');
    const html = p.c.certBlock();
    assert.match(p.c.attStatusLabel(), langue === 'fr' ? /Signée, en attente du réseau/ : /Signed, waiting for a network/);
    assert.match(html, langue === 'fr' ? /Tu n’as rien à refaire/ : /You have nothing to redo/);
    assert.doesNotMatch(html, /id="attSave"/, 'on ne redemande pas de signer');
    assert.doesNotMatch(html, /data-act="renvoyer"/, 'pas de bouton d’envoi sans réseau');

    p.etat.enLigne = true;
    assert.match(p.c.certBlock(), /data-act="renvoyer"/);
    assert.match(p.c.attStatusLabel(), langue === 'fr' ? /pas encore reçue/ : /not received yet/);
    const [fait] = await p.laFile.envoyer('retour');
    p.emettre('tms:attestations', { ...ALICE, receipt: fait.receipt });
    assert.equal(p.c.attStatus().status, 'sent');
    assert.deepEqual(p.vu, [], 'un envoi en arrière-plan ne déplace pas la page');
    p.actif.closest = sel => sel === '.fg-receipt' ? p.actif : null;
    p.emettre('tms:attestations', { ...ALICE, receipt: fait.receipt });
    assert.deepEqual(p.vu, ['écran center', 'clavier'], 'depuis « Envoyer maintenant », on voit la réponse');
    assert.match(p.c.certBlock(), /ligne-1/);
    assert.equal(p.srv.lignes.length, 1);
  });
}

/* Vieux téléphone, dessin refusé : la ligne part sans la copie en image. La personne le sait et garde la sienne. */
for (const [langue, sans, bouton] of [['fr', /mais pas la copie en image/, 'Imprimer / enregistrer une copie'], ['en', /but not the picture copy/, 'Print / save a copy']]) {
  test(`${langue} : copie en image impossible : l’attestation part quand même, et le reçu dit que la copie manque`, async () => {
    for (const [dessin, manque] of [[async () => { throw new Error('dessin refusé'); }, true], [async () => COPIE, false]]) {
      const p = page(langue); p.etat.enLigne = true; p.window.modernScreenshot.domToPng = dessin;
      p.c.saveCert(); for (let i = 0; i < 5; i++) await unPeu();
      assert.equal(p.srv.lignes.length, 1); assert.equal(!p.srv.lignes[0].image, manque); assert.equal(p.c.attStatus().status, 'sent');
      const html = p.c.certBlock();
      assert.equal(sans.test(html), manque); assert.ok(html.split(bouton).length > (manque ? 2 : 1), 'le bouton cité existe');
    }
  });
}
