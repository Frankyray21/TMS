/* Plan d'action enregistré sous terre : il part dès qu'une page du site est ouverte avec du réseau, même si
   personne ne rouvre l'autoévaluation. Vrais evaluation/plan.js, evaluation/plan-envoi.js et session.js sur une page simulée. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, page } = require('./page-simulee.cjs');

function appareil(lang) {
  const reseau = { ok: true }, lignes = [], attente = [];
  let occupe = false;
  const suivant = () => { if (occupe || !attente.length) return; occupe = true; const { action, ok, ko } = attente.shift(); Promise.resolve().then(action).then(ok, ko).then(() => { occupe = false; suivant(); }); };
  const o = {
    lang, reseau, stockage: new Map([['tms_tour_done', '1']]), horloge: { t: Date.parse('2026-12-22T14:00:00Z') }, onglets: [],
    verrous: { request: (nom, action) => new Promise((ok, ko) => { attente.push({ action, ok, ko }); suivant(); }) },
    repondre: async (url, q) => {
      if (q.method !== 'POST') return url.endsWith('/employes') ? { ok: true, employes: [] } : { plans: o.connu !== false };
      if (o.panne) return { ok: false, http: 502 };
      lignes.push(JSON.parse(q.body)); return { ok: true, id: 'rec' + lignes.length, pdf: true };
    }
  };
  return Object.assign(o, {
    lignes, file: () => Object.values(JSON.parse(o.stockage.get('tms-plan-envois') || '{}')).map(x => x.etat),
    async site(adresse) {
      const p = page({ ...o, adresse }), corps = p.document.body, poser = corps.appendChild, annonces = [];
      corps.appendChild = e => { poser.call(corps, e); if (e.classList.contains('sess-toast')) annonces.push(e.textContent); return e; };   /* un message s'efface après 3 secondes */
      p.annonce = () => annonces.join(' | '); p.executer('session.js'); await p.calme(); return p;
    },
    async planSousTerre() {
      const a = app(o); await a.calme(); reseau.ok = false;
      a.cocher('s-efforts'); a.mesures(); a.ecrireNom('Alice Gagnon'); await a.enregistrer();
      return a;
    }
  });
}

for (const [lang, accueil, guidee, garde, reste, parti] of [
  ['fr', '/TMS/index.html', '/TMS/formation-guidee.html', /gardé sur cet appareil\. Il partira tout seul quand l'app ou le site sera ouvert avec du réseau/, /pas encore parti/, /Un plan d’action gardé sur cet appareil vient d’être transmis/],
  ['en', '/TMS/index.en.html', '/TMS/formation-guidee.en.html', /kept on this device\. It will be sent on its own when the app or the site is open with a network/, /not been sent yet/, /An action plan kept on this device has just been sent/]
]) {
  test(lang + ' : plan enregistré sans réseau, app fermée : il part de n\'importe quelle page du site', async () => {
    for (const adresse of [accueil, guidee]) {
      const t = appareil(lang), a = await t.planSousTerre();
      assert.match(a.envoi(), garde, 'le message dit quand il partira');
      a.fini(); assert.match(a.avis(), garde); assert.match(a.avis(), reste); a.fermer();
      assert.deepEqual(t.lignes, []);
      t.reseau.ok = true;
      const p = await t.site(adresse);
      assert.deepEqual(t.lignes.map(l => l.name), ['Alice Gagnon'], adresse); assert.match(t.lignes[0].pdf, /^data:application\/pdf/);
      assert.deepEqual(t.file(), ['envoye']); assert.match(p.annonce(), parti);
      p.minutes(5); await p.calme(); await t.site(adresse);
      assert.equal(t.lignes.length, 1, 'une seule fois');
    }
  });

  test(lang + ' : page du site déjà ouverte sous terre : le plan part au retour du réseau, ou à la minute suivante après une panne', async () => {
    const t = appareil(lang); t.reseau.ok = false;
    const p = await t.site(accueil), a = await t.planSousTerre(); a.fini(); a.fermer();
    t.reseau.ok = true; t.panne = true; p.evenement('online'); await p.calme();
    assert.deepEqual(t.file(), ['erreur']); assert.equal(p.annonce(), '');
    t.panne = false; p.minutes(1); await p.calme();
    assert.equal(t.lignes.length, 1); assert.deepEqual(t.file(), ['envoye']); assert.match(p.annonce(), parti);
  });

  test(lang + ' : plan déjà parti : « J\'ai fini » ne parle plus d\'attente', async () => {
    const t = appareil(lang), a = app(t); await a.calme();
    a.cocher('s-efforts'); a.mesures(); await a.enregistrer(); a.fini();
    assert.equal(t.lignes.length, 1); assert.doesNotMatch(a.avis(), reste);
  });
}

test('app et page du site ouvertes en même temps : une seule ligne, et l\'app affiche « Transmis »', async () => {
  const t = appareil('fr'), a = await t.planSousTerre(), p = await t.site('/TMS/index.html');
  t.reseau.ok = true; p.evenement('online'); a.evenement('online');
  await Promise.all([p.calme(20), a.calme(20)]);
  assert.equal(t.lignes.length, 1); assert.match(a.envoi(), /Transmis à Machines Roger/);
});

test('ancien service en ligne : le plan reste gardé, rien ne part en double ni de travers', async () => {
  const t = appareil('fr'), a = await t.planSousTerre(); a.fermer();
  t.reseau.ok = true; t.connu = false;
  await t.site('/TMS/index.html');
  assert.deepEqual([t.lignes.length, t.file()], [0, ['service']]);
});

test('rien en attente : les pages du site ne chargent pas la file', async () => {
  const p = await appareil('fr').site('/TMS/index.html');
  assert.deepEqual(p.charges.filter(s => /plan-envoi/.test(s)), []); assert.deepEqual(p.appels, []);
});
