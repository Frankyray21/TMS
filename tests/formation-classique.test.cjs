// Ancien parcours (5 parties) : il ne délivre plus d'attestation, il mène à la formation guidée.
// Ce qui est déjà fait reste sur l'appareil. Réseau, stockage et page simulés.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, RACINE } = require('./page-simulee.cjs');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');

/* La vraie page 5, réduite à deux étapes, avec le vrai formation.js. */
function ouvrir(nom, { stockage = new Map(), refuse = false } = {}) {
  const p = page({ lang: nom.includes('.en.') ? 'en' : 'fr', stockage, adresse: '/TMS/' + nom }), d = p.document;
  const ajouter = (parent, tag, o) => parent.appendChild(Object.assign(d.createElement(tag), o));
  ajouter(ajouter(d.body, 'div', { className: 'toc' }), 'div', { className: 'toc-brand' });
  const main = ajouter(d.body, 'main', { className: 'main' });
  ajouter(main, 'aside', { className: 'legacy-training-notice' });
  for (const id of ['reflexes', 'retenir']) ajouter(ajouter(main, 'section', { id }), 'p', {});
  if (refuse) p.window.localStorage.setItem = () => { throw new Error('stockage refusé'); };
  /* Le DOM simulé ne lit pas le HTML : on pose les seuls éléments que le script va chercher. */
  const creer = d.createElement;
  d.createElement = t => {
    const e = creer(t);
    let html = '';
    Object.defineProperty(e, 'innerHTML', { get: () => html, set: v => {
      html = String(v); e.childNodes = []; e.texte = '';
      if (e.id === 'formProg') ['fp-frac', 'fp-track'].forEach(c => ajouter(e, 'span', { className: c }));
      if (e.id === 'formProg') ajouter(e.querySelector('.fp-track'), 'i', {});
      if (e.id === 'fnav') ['fn-prev', 'fn-pos', 'fn-next'].forEach(c => ajouter(e, 'button', { className: c }));
      if (e.id === 'formSuite') ajouter(ajouter(e, 'div', { className: 'wrap' }), 'div', { id: 'formGarde' });
    } });
    return e;
  };
  const evenements = []; p.window.addEventListener('tms:stockage-refuse', () => evenements.push('refus'));
  p.executer('formation.js');
  const clic = c => d.querySelector('.fnav .' + c).click();
  return { p, d, evenements, suivant: () => clic('fn-next'), bouton: () => d.querySelector('.fn-next').innerHTML.replace(/<svg[\s\S]*/, '').trim(), garde: () => d.getElementById('formGarde').children.map(x => x.textContent) };
}

for (const [nom, guidee, bouton, compte, envoyee] of [
  ['formation-5.html', 'formation-guidee.html', 'Formation guidée', 'Parties faites ici : 5 sur 5. C’est gardé sur cet appareil, mais ça ne compte pas pour l’attestation.', 'L’attestation de Nom Fictif, envoyée le 4 mars 2026, reste enregistrée.'],
  ['formation-5.en.html', 'formation-guidee.en.html', 'Guided training', 'Parts done here: 5 of 5. This stays saved on this device, but it does not count toward the certificate.', 'The certificate for Nom Fictif, sent on March 4, 2026, is still on record.']]) {
  test(`${nom} : jusqu'au bout sans répondre au quiz, aucune attestation, la page mène à la formation guidée`, () => {
    const stockage = new Map([['tms_form_done', '[1,2,3,4]'], ['tms_form_quiz', '{"score":8,"total":10}'], ['tms_form_name', 'Nom Fictif'], ['tms_form_sent', 'Nom Fictif|2026-03-04']]);
    const b = ouvrir(nom, { stockage });
    const avis = b.d.querySelector('.legacy-training-notice');
    b.suivant(); assert.equal(avis.hidden, false);
    b.suivant(); assert.equal(avis.hidden, true, 'pas deux fois le même bouton');
    const fin = b.d.getElementById('formSuite');
    assert.equal(fin.style.display, '');
    assert.match(fin.innerHTML, new RegExp(`<a class="btn" href="${guidee.replace(/\./g, '\\.')}">`));
    assert.doesNotMatch(fin.innerHTML, /<input|certDoc|attName/, 'ni nom à écrire ni certificat');
    assert.equal(b.bouton(), bouton);
    assert.deepEqual(b.garde(), [compte, envoyee], 'ce qui est déjà fait est dit');
    b.suivant();
    assert.equal(b.p.window.location.href, guidee, 'le dernier bouton y mène aussi');
    assert.deepEqual(b.p.appels, [], 'rien n\'est envoyé');
    assert.deepEqual([...stockage.keys()].sort(), ['tms_form_done', 'tms_form_name', 'tms_form_quiz', 'tms_form_sent'], 'rien n\'est effacé');
    assert.equal(stockage.get('tms_form_done'), '[1,2,3,4,5]');
  });
}

test('attestation jamais envoyée d\'ici : la page n\'en parle pas', () => {
  for (const sent of [undefined, 'old', 'Nom|']) {
    const b = ouvrir('formation-5.html', { stockage: new Map(sent ? [['tms_form_sent', sent]] : []) });
    b.suivant(); b.suivant();
    assert.deepEqual(b.garde(), ['Parties faites ici : 1 sur 5. C’est gardé sur cet appareil, mais ça ne compte pas pour l’attestation.']);
  }
});

test('l\'ancien parcours n\'appelle plus le service des attestations', () => {
  assert.doesNotMatch(lire('formation.js'), /workers\.dev|fetch\(|ATTEST_ENDPOINT|modern-screenshot/);
});

/* Une attestation signée sous terre dans la formation guidée part de n'importe quelle page, ancien parcours compris. */
test('attestation en file d\'attente : elle part encore depuis une page de l\'ancien parcours', async () => {
  for (const nom of ['formation-5.html', 'formation.en.html']) {
    assert.match(lire(nom), /<script src="session\.js" defer>/, nom);
    const p = page({ stockage: new Map([['tms_fg_file', '[{"name":"Nom Fictif","employeeId":"","date":"2026-09-04"}]'], ['tms_tour_done', '1']]), adresse: '/TMS/' + nom });
    const adresses = [];
    p.window.TMSAttestation = { duSite: u => { adresses.push(u); return {}; } };
    p.executer('session.js'); await p.calme(2);
    assert.equal(adresses.length, 1, nom + ' : la file est ouverte, donc envoyée');
  }
});

test('mémoire refusée : la partie finie n\'est pas perdue en silence, l\'avertissement est demandé', () => {
  const b = ouvrir('formation-5.html', { refuse: true });
  b.suivant(); b.suivant();
  assert.ok(b.evenements.length > 0);
  const normal = ouvrir('formation-5.html');
  normal.suivant(); normal.suivant();
  assert.equal(normal.evenements.length, 0); assert.equal(normal.p.stockage.get('tms_form_done'), '[5]');
});

/* L'ancien parcours sort du plan du site et des moteurs de recherche ; plus aucun lien ne l'annonce comme la formation guidée. */
test('plan du site et liens : l\'ancien parcours n\'est plus proposé', () => {
  const plan = lire('sitemap.xml'), adresses = [...plan.matchAll(/<loc>https:\/\/frankyray21\.github\.io\/TMS\/([^<]*)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(adresses.filter(a => /^formation(-\d)?(\.en)?\.html$/.test(a)), []);
  assert.doesNotMatch(plan, /formation(-\d)?(\.en)?\.html/);
  assert.ok(adresses.includes('formation-guidee.html') && adresses.includes('formation-guidee.en.html'));
  for (const a of adresses.filter(Boolean)) assert.ok(fs.existsSync(path.join(RACINE, a, a.endsWith('/') ? 'index.html' : '')), a);
  for (const n of ['', '-2', '-3', '-4', '-5']) for (const l of ['', '.en']) {
    const nom = `formation${n}${l}.html`, html = lire(nom);
    assert.match(html, /<meta name="robots" content="noindex">/, nom);
    const liens = [...html.matchAll(/<a\b[^>]*href="(formation(?:\.en)?\.html)"[^>]*>([\s\S]*?)<\/a>/g)].filter(m => /guid|attestation|certificate/i.test(m[2]));
    assert.deepEqual(liens.map(m => m[2]), [], nom + ' : « formation guidée » doit ouvrir la formation guidée');
    assert.match(html, new RegExp(`<a class="seg" href="formation-guidee${l.replace('.', '\\.')}\\.html">`), nom);
  }
});

// Un lien vers une section (menu, « À revoir » du quiz) ouvre l'étape qui la contient.
test('adresse avec section : la bonne étape s\'ouvre au lieu de la première', () => {
  const code = /  function stepOfHash\(\) \{[\s\S]*?\n  \}\n/.exec(lire('formation.js'))[0];
  const noeud = (id, enfants = []) => ({ id, contains: n => enfants.includes(n) });
  const borg = noeud('borg'), assis = noeud('assis'), image = noeud('image'), charge = noeud('charge'), hors = noeud('menu');
  const steps = [{ sec: charge, block: [borg] }, { sec: charge, block: [noeud('bloc', [assis])] }, { sec: noeud('fin'), block: [image] }];
  const tous = { borg, assis, image, charge, menu: hors };
  const etape = hash => new Function('steps', 'location', 'document', code + 'return stepOfHash();')(steps, { hash }, { getElementById: id => tous[id] || null });
  assert.deepEqual(['', '#charge', '#borg', '#assis', '#image', '#last', '#inconnu', '#menu'].map(etape), [0, 0, 0, 1, 2, 2, 0, -1]);
});
