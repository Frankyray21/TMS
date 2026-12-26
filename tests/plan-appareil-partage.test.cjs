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
  const code = /    function envoyerUn\(x\) \{[\s\S]*?\n    \}/.exec(fs.readFileSync(path.join(__dirname, '..', 'evaluation', 'plan-envoi.js'), 'utf8'))[0];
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

/* ---- Tablette partagée : l'app suit la personne identifiée sur le site (vrai plan.js, page simulée) ---- */
const { app } = require('./page-simulee.cjs');
const ALICE = { name: 'Alice Gagnon', empId: 'recALICE' }, BRUNO = { name: 'Bruno Roy', empId: 'recBRUNO' };
const TEXTES = {
  fr: { relie: /Relié à la liste des employés/, pasToi: /Ce n'est pas toi/, cestToi: /^Es-tu Alice Gagnon \? Ton plan sera enregistré à ce nom\.$/, inactif: /30 minutes sans activité/, session: /Quelqu'un vient de s'identifier/ },
  en: { relie: /Linked to the employee list/, pasToi: /Not you/, cestToi: /^Are you Alice Gagnon\? Your plan will be saved under this name\.$/, inactif: /30 minutes without activity/, session: /Someone has just signed in/ }
};
function tablette(lang) {
  const o = { lang, stockage: new Map(), horloge: { t: Date.parse('2026-12-22T14:00:00Z') }, onglets: [], reseau: { ok: true } }, lignes = new Map();
  o.repondre = async (url, q) => {
    if (q.method === 'POST') { const c = JSON.parse(q.body); lignes.set(c.ref, c); return { ok: true, id: 'rec' + c.ref, pdf: true }; }
    return url.endsWith('/employes') ? { ok: true, employes: [ALICE, BRUNO].map(e => ({ id: e.empId, name: e.name })) } : { plans: true };
  };
  return {
    ...o, lignes: () => [...lignes.values()].map(l => [l.name, l.employeeId, l.contraintes.length]),
    async ouvrir() { const a = app(o); await a.calme(); return a; },
    attendre: minutes => { o.horloge.t += minutes * 60000; },
    identifier(qui) { o.horloge.t += 1000; const v = JSON.stringify({ ...qui, since: new Date(o.horloge.t).toISOString() }); o.stockage.set('tms_session', v); o.onglets.filter(p => p.ouvert).forEach(p => p.evenement('storage', { key: 'tms_session', newValue: v })); o.horloge.t += 1000; }
  };
}

for (const lang of ['fr', 'en']) {
  const T = TEXTES[lang];

  test(lang + ' : Alice enregistre sans session, Bruno s\'identifie sur le site : app vide, à son nom, sa propre ligne', async () => {
    const t = tablette(lang);
    let a = await t.ouvrir();
    a.cocher('s-efforts', 's-postures', 's-douleur'); a.mesures(); a.ecrireNom('Alice Gagnon'); await a.enregistrer();
    assert.deepEqual(t.lignes(), [['Alice Gagnon', 'recALICE', 3]]);
    a.fermer(); t.identifier(BRUNO);
    a = await t.ouvrir(); a.window.confirm = q => { throw new Error('question inutile : ' + q); };
    assert.deepEqual(a.coches(), [], 'les réponses d\'Alice, douleur comprise, ne sont plus là');
    assert.equal(a.nom(), 'Bruno Roy'); assert.match(a.aide(), T.relie); assert.match(a.bandeau(), T.session);
    assert.equal([...t.stockage].filter(([k]) => /^tms-(eval|plan)/.test(k) && k !== 'tms-plan-envois').some(([, v]) => /Alice|douleur/.test(v)), false);
    a.cocher('s-efforts'); assert.equal(a.bandeau(), '', 'le message s\'en va dès que Bruno commence');
    a.mesures(); await a.enregistrer();
    assert.deepEqual(t.lignes(), [['Alice Gagnon', 'recALICE', 3], ['Bruno Roy', 'recBRUNO', 1]]);
  });

  test(lang + ' : réponses laissées sans nom, puis quelqu\'un s\'identifie sur le site : elles ne sont pas à lui', async () => {
    const t = tablette(lang);
    let a = await t.ouvrir(); a.cocher('s-douleur'); a.fermer(); t.identifier(BRUNO);
    a = await t.ouvrir();
    assert.deepEqual(a.coches(), []); assert.equal(a.nom(), 'Bruno Roy'); assert.match(a.bandeau(), T.session);
  });

  test(lang + ' : personne identifiée sur le site, première ouverture, app de la veille ou app bloquée : son nom, sans message', async () => {
    for (const garde of [{}, { 'tms-eval-activite': String(Date.parse('2026-12-21T14:00:00Z')) }, { 'tms-eval-identite': '{"name":"","empId":"","manual":false}' }]) {
      const t = tablette(lang); Object.keys(garde).forEach(k => t.stockage.set(k, garde[k])); t.identifier(ALICE);
      const a = await t.ouvrir();
      assert.equal(a.nom(), 'Alice Gagnon', JSON.stringify(garde)); assert.match(a.aide(), T.relie); assert.match(a.aide(), T.pasToi);
      assert.equal(a.avis() + a.bandeau(), '', 'rien n\'a été effacé, rien ne le dit');
      a.minutes(40); assert.equal(a.nom(), 'Alice Gagnon'); assert.equal(a.avis(), '', 'aucune réponse à protéger');
      a.cocher('s-efforts'); a.mesures(); await a.enregistrer();
      assert.deepEqual(t.lignes(), [['Alice Gagnon', 'recALICE', 1]], 'le plan arrive à son nom, relié à son dossier');
    }
  });

  test(lang + ' : « J\'ai fini » vide l\'écran ; à la prochaine ouverture, le nom de la session revient', async () => {
    const t = tablette(lang); t.identifier(ALICE);
    let a = await t.ouvrir(); a.cocher('s-efforts'); a.mesures(); await a.enregistrer(); a.fini();
    assert.deepEqual([a.nom(), a.coches()], ['', []], 'rien pour la personne suivante');
    a.cocher('s-postures'); a.fermer();
    a = await t.ouvrir(); assert.deepEqual([a.nom(), a.coches()], ['', ['s-postures']], 'évaluation commencée par la personne suivante : pas au nom d\'Alice');
    a.mesures(); await a.enregistrer(); a.fini(); a.fermer();
    a = await t.ouvrir(); assert.equal(a.nom(), 'Alice Gagnon');
  });

  test(lang + ' : nom de la session revenu dans une app vidée : « es-tu … ? » avant d\'enregistrer ; un non n\'enregistre rien à ce nom', async () => {
    for (const session of [ALICE, { name: 'Alice Gagnon', empId: '' }]) {   /* nom choisi dans la liste du site, ou tapé puis relié ici */
      const t = tablette(lang), questions = []; let oui = false; t.identifier(session);
      const ouvrir = async () => { const p = await t.ouvrir(); p.window.confirm = q => { questions.push(q); return oui; }; return p; };
      let a = await ouvrir(); a.cocher('s-efforts'); a.mesures(); await a.enregistrer();
      assert.deepEqual([questions, t.lignes().length], [[], 1], 'Alice vient de s\'identifier : pas de question');
      a.fini(); a.fermer();
      a = await ouvrir(); a.evenement('online'); await a.calme(); assert.match(a.aide(), T.relie);   /* liste relue : le nom tapé est relié, la question reste due */
      a.cocher('s-douleur'); a.mesures(); await a.enregistrer();   /* la personne suivante n'a pas vu le nom */
      assert.equal(questions.length, 1); assert.match(questions[0], T.cestToi);
      assert.deepEqual(t.lignes(), [['Alice Gagnon', 'recALICE', 1]], 'rien au dossier d\'Alice');
      assert.deepEqual([a.nom(), a.coches()], ['', ['s-douleur']], 'ses réponses restent, son nom est à écrire');
      a.ecrireNom('Bruno Roy'); await a.enregistrer(); a.fini(); a.fermer();
      assert.deepEqual([questions.length, t.lignes()], [1, [['Alice Gagnon', 'recALICE', 1], ['Bruno Roy', 'recBRUNO', 1]]]);
      a = await ouvrir(); a.cocher('s-efforts', 's-postures'); a.mesures(); oui = true; await a.enregistrer(); await a.enregistrer();
      assert.deepEqual([questions.length, t.lignes()[2][0], t.lignes()[2][2]], [2, 'Alice Gagnon', 2], 'Alice elle-même : un oui suffit');
    }
  });

  test(lang + ' : 30 minutes sans activité effacent encore les réponses, page ouverte ou rouverte', async () => {
    const t = tablette(lang);
    let a = await t.ouvrir(); a.cocher('s-douleur'); a.ecrireNom('Alice Gagnon'); a.minutes(31);
    assert.deepEqual([a.nom(), a.coches()], ['', []]); assert.match(a.avis(), T.inactif);
    a.cocher('s-douleur'); a.ecrireNom('Alice Gagnon'); a.fermer(); t.attendre(31);
    a = await t.ouvrir(); assert.deepEqual([a.nom(), a.coches()], ['', []]); assert.match(a.avis(), T.inactif);
  });

  test(lang + ' : nom tapé dans l\'app, ou retiré exprès : la session plus ancienne du site ne le remplace pas', async () => {
    const t = tablette(lang); t.identifier(ALICE);
    let a = await t.ouvrir(); a.cocher('s-efforts'); a.ecrireNom('Bruno Roy'); a.fermer();
    a = await t.ouvrir(); assert.deepEqual([a.nom(), a.coches()], ['Bruno Roy', ['s-efforts']]); assert.doesNotMatch(a.aide(), T.pasToi);
    a.ecrireNom(''); a.fermer();
    a = await t.ouvrir(); assert.deepEqual([a.nom(), a.coches()], ['', ['s-efforts']]);
  });

  test(lang + ' : la même personne s\'identifie ensuite sur le site : elle garde ses réponses', async () => {
    const t = tablette(lang); t.reseau.ok = false;
    let a = await t.ouvrir(); a.cocher('s-efforts'); a.ecrireNom('alice gagnon'); a.fermer(); t.identifier(ALICE);
    a = await t.ouvrir(); assert.deepEqual([a.nom(), a.coches()], ['Alice Gagnon', ['s-efforts']]); assert.match(a.aide(), T.relie);
  });

  test(lang + ' : Bruno s\'identifie dans un autre onglet, app encore ouverte ou retrouvée par le bouton Retour', async () => {
    const t = tablette(lang), a = await t.ouvrir(); a.cocher('s-douleur'); a.ecrireNom('Alice Gagnon'); t.identifier(BRUNO);
    assert.deepEqual([a.nom(), a.coches()], ['Bruno Roy', []]); assert.match(a.bandeau(), T.session); assert.equal(a.rechargements, 0);
    a.evenement('pageshow', { persisted: true }); assert.equal(a.rechargements, 0, 'déjà prévenue');
    a.ouvert = false; t.identifier(ALICE); a.evenement('pageshow', { persisted: true });
    assert.equal(a.rechargements, 1, 'page gelée pendant l\'identification : elle repart de ce que l\'appareil garde');
  });
}

/* ---- Mémoire pleine : un seul message, le vrai ---- */
for (const [lang, garde, rester] of [['fr', /gardé sur cet appareil/, 'Reste sur cette page jusqu\'à « Transmis », ou télécharge le PDF.'], ['en', /kept on this device/, 'Stay on this page until you see “Sent”, or download the PDF.']]) {
  test(lang + ' : mémoire pleine, sans réseau ou service pas prêt : l\'app ne dit plus que le plan est gardé, elle dit de rester sur la page', async () => {
    class Pleine extends Map { set() { throw new Error('mémoire pleine'); } }
    for (const [ok, reponse] of [[false], [true, { ok: true }]]) {
      const reseau = { ok }, a = app({ lang, stockage: new Pleine(), reseau, repondre: async () => reponse }); await a.calme();
      a.cocher('s-efforts'); a.mesures(); await a.enregistrer();
      assert.doesNotMatch(a.envoi(), garde); assert.equal(a.envoi().split(rester).length, 2, 'une fois : ' + a.envoi());
    }
    const b = app({ lang, reseau: { ok: false } }); await b.calme(); b.cocher('s-efforts'); b.mesures(); await b.enregistrer();
    assert.match(b.envoi(), garde, 'mémoire suffisante : le message d\'attente reste'); assert.ok(!b.envoi().includes(rester));
  });
}

/* ---- Retour après « passer l'appareil » ---- */
/* Le navigateur remet de lui-même les cases d'un formulaire quand on revient en arrière : celles d'Alice, douleur
   comprise, sous le nom de Bruno. Seul ce que l'appareil garde (vidé au changement de personne) doit compter. */
test('les cases de l\'autoévaluation ne sont jamais remises par le navigateur, sur les 22 pages', () => {
  const racine = path.join(__dirname, '..'), pages = ['', 'evaluation/'].flatMap(d => fs.readdirSync(path.join(racine, d)).filter(f => f.endsWith('.html')).map(f => d + f));
  const formulaires = pages.flatMap(f => (fs.readFileSync(path.join(racine, f), 'utf8').match(/<form[^>]*id="form-sim"[^>]*>/g) || []).map(b => [f, b]));
  assert.equal(formulaires.length, 22);
  for (const [f, balise] of formulaires) assert.match(balise, / autocomplete="off"/, f);
});

/* Cotation vidéo : même chose pour le nom de l'observateur et la personne observée. Rien ne les garde sur l'appareil. */
test('cotation vidéo : le navigateur ne remet jamais les noms écrits par la personne d\'avant', () => {
  for (const f of ['index.html', 'index.en.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', 'cotation-video', f), 'utf8');
    for (const id of ['idTravailleur', 'idObservateur']) assert.match(new RegExp('<input[^>]*id="' + id + '"[^>]*>').exec(html)[0], / autocomplete="off"/, f + ' : ' + id);
  }
});
