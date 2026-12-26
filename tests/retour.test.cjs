/* Bouton « Retour » du téléphone : il ferme d'abord la fenêtre ouverte, puis revient à l'étape d'avant,
   puis au sommaire, puis quitte la page. Le vrai retour.js tourne ici avec un historique simulé, qui répond
   après coup comme dans un navigateur, et avec la vraie formation guidée, en français et en anglais. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { page, RACINE } = require('./page-simulee.cjs');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');

/* L'historique d'un onglet : la page d'avant, puis la nôtre. « depart » : la personne a quitté notre page. */
function historique(prevenir) {
  const entrees = ['page d\'avant', { state: null, r: 'auto' }], file = [], h = { depart: false };
  let ici = 1;
  const objet = {
    get scrollRestoration() { return entrees[ici].r; }, set scrollRestoration(v) { entrees[ici].r = v; },   // réglage propre à chaque entrée ; une nouvelle le copie
    get state() { return entrees[ici] && entrees[ici].state !== undefined ? entrees[ici].state : null; },
    get length() { return entrees.length; },
    pushState(s) { entrees.splice(ici + 1); entrees.push({ state: structuredClone(s), r: entrees[ici].r }); ici++; },
    replaceState(s) { entrees[ici] = { state: structuredClone(s), r: entrees[ici].r }; },
    go(n) { file.push(n); }, back() { file.push(-1); }, forward() { file.push(1); }
  };
  return Object.assign(h, {
    objet, entrees: () => entrees.slice(1).map(e => e.state && e.state.tms && [e.state.tms.e.join('.'), e.state.tms.f].join('|')),
    lien(s, remplace) { const r = entrees[ici].r; entrees.splice(remplace ? ici : ici + 1); entrees.push({ state: s === undefined ? null : s, r }); ici = entrees.length - 1; prevenir(); },   // « #section »
    /* fait les déplacements demandés, un par un ; ceux que la page demande en réponse aussi */
    passer() {
      for (let i = 0; file.length && i < 50; i++) {
        const n = file.shift();
        if (!entrees[ici + n]) continue;   // hors de l'historique : le navigateur ne fait rien
        ici += n;
        if (ici === 0) { h.depart = true; return; }
        prevenir();
      }
    }
  });
}
/* Branche retour.js dans un contexte de page. « remarquer » : le navigateur signale que la page a changé. */
function brancher(contexte, window, executer) {
  const ecoutes = window.__ecoutes = [], minuteries = [];
  let observateur = () => {};
  const h = historique(() => window.dispatchEvent({ type: 'popstate' }));
  Object.assign(contexte, { history: h.objet, MutationObserver: class { constructor(f) { observateur = f; } observe() {} }, setTimeout: (f, ms) => { minuteries.push({ f, ms: ms || 0 }); return minuteries.length; }, clearTimeout: i => { if (minuteries[i - 1]) minuteries[i - 1].f = null; } });
  Object.assign(window, { history: h.objet, MutationObserver: contexte.MutationObserver, pageYOffset: 0, setTimeout: contexte.setTimeout, clearTimeout: contexte.clearTimeout });
  executer('retour.js');
  const calme = (jusque = 1000) => { for (let i = 0; i < 6; i++) { h.passer(); minuteries.filter(m => m.f && m.ms < jusque).forEach(m => { const f = m.f; m.f = null; f(); }); } h.passer(); };
  const minuterie = () => minuteries.filter(m => m.f && m.ms < 1000).forEach(m => { const f = m.f; m.f = null; f(); });   // le temps passe, aucun déplacement n'arrive
  return Object.assign(h, { ecoutes, remarquer: () => observateur(), calme, minuterie, retour(n = 1) { for (let i = 0; i < n; i++) h.objet.back(); calme(); }, avancer() { h.objet.forward(); calme(); } });
}

/* ---- Formation guidée ---- */
function formation(langue, { reussie = false } = {}) {
  const ecouteurs = {}, questions = [], etat = { ok: false, session: { name: 'Nom Fictif', empId: 'essai' } };
  const window = {
    addEventListener: (t, f) => (ecouteurs[t] ||= []).push(f), dispatchEvent: e => { (ecouteurs[e.type] || []).forEach(f => f(e)); return true; },
    scrollTo() {}, confirm: q => { questions.push(q); return etat.ok; }, TMSSession: { get: () => etat.session, set() {} }
  };
  const identifie = () => !!etat.session;
  window.TMSRequireIdentity = cb => { if (identifie()) cb(); }; window.TMSRequireIdentity.ok = identifie;
  const docEcoute = {};
  const document = { readyState: 'loading', addEventListener: (t, f) => (docEcoute[t] ||= []).push(f), getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, documentElement: { scrollTop: 0 }, createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }), head: { appendChild() {} }, body: { appendChild() {} } };
  const contexte = vm.createContext({ window, document, console, navigator: { onLine: true }, location: { origin: 'https://exemple.test', replace() {} }, CustomEvent: class {}, structuredClone,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, fetch: () => { throw new Error('aucun envoi'); }, setInterval: () => 1, clearInterval() {}, testApp: { innerHTML: '', querySelectorAll: () => [], querySelector: () => null } });
  const h = brancher(contexte, window, f => vm.runInContext(lire(f), contexte, { filename: f }));
  const nom = langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js';
  vm.runInContext(lire(nom).replace(/  if \(document\.readyState !== 'loading'\) init\(\);/, `
    app = globalThis.testApp;
    globalThis.cours = { state, MODULES, steps, go, start, next, prev, getCert, finishToAttestation, revenir, garderSignature, chemin: () => chemin.join('.') };
    if (document.readyState !== 'loading') init();`), contexte, { filename: nom });
  const c = contexte.cours;
  if (reussie) { c.state.completed = Array.from(c.MODULES, m => m.id); }
  window.TMSRetour.suivre(c.revenir); c.garderSignature();
  const ou = () => (c.state.view === 'viewer' ? 'étape ' + c.state.idx : c.state.certVisible ? 'attestation' : 'sommaire');
  return { c, h, ou, questions, etat, ecouteurs, docEcoute };
}

for (const langue of ['fr', 'en']) {
  test(`${langue} : de la 3e notion, Retour revient à la 2e, à la 1re, au sommaire, puis quitte`, () => {
    const { c, h, ou } = formation(langue);
    c.go('viewer', 0); c.next(); c.next(); h.calme(); assert.equal(ou(), 'étape 2');
    const vues = []; while (!h.depart && vues.length < 9) { h.retour(); vues.push(h.depart ? 'quitte' : ou()); }
    assert.deepEqual(vues, ['étape 1', 'étape 0', 'sommaire', 'quitte']);
  });

  test(`${langue} : deux Retour rapides, puis Avancer`, () => {
    const { c, h, ou } = formation(langue);
    c.go('viewer', 0); c.next(); c.next(); c.next(); h.retour(2); assert.equal(ou(), 'étape 1');
    h.avancer(); assert.equal(ou(), 'étape 2'); h.avancer(); assert.equal(ou(), 'étape 3'); h.avancer(); assert.equal(ou(), 'étape 3');
    h.retour(4); assert.equal(ou(), 'sommaire'); assert.equal(h.depart, false); h.avancer(); assert.equal(ou(), 'étape 0');
  });

  test(`${langue} : « Précédent » et « Sommaire » n'ajoutent pas de détour`, () => {
    const { c, h, ou } = formation(langue);
    c.go('viewer', 0); c.next(); c.next(); c.prev(); h.calme(); assert.equal(ou(), 'étape 1'); assert.equal(c.chemin(), '0.1');
    h.retour(); assert.equal(ou(), 'étape 0');
    c.next(); c.next(); c.go('sommaire'); h.calme(); assert.equal(ou(), 'sommaire'); h.retour(); assert.equal(h.depart, true, 'du sommaire, Retour quitte');
    const b = formation(langue);   // « Reprendre » à la 6e étape, puis « Précédent »
    b.c.go('viewer', 5); b.c.prev(); b.h.calme(); assert.equal(b.ou(), 'étape 4'); b.h.retour(); assert.equal(b.ou(), 'sommaire');
  });

  test(`${langue} : du dernier quiz à l'attestation, Retour ferme l'attestation, puis quitte`, () => {
    const { c, h, ou, questions } = formation(langue, { reussie: true });
    c.go('viewer', 0); for (let i = 0; i < 28; i++) c.next();
    assert.equal(c.state.idx, c.steps().length - 1); c.finishToAttestation(); h.calme(); assert.equal(ou(), 'attestation');
    h.retour(); assert.equal(ou(), 'sommaire'); assert.equal(questions.length, 0, 'rien n\'est signé : pas de question');
    h.retour(); assert.equal(h.depart, true);
  });

  test(`${langue} : signature tracée, pas transmise : jamais perdue sans question`, () => {
    const { c, h, ou, questions, etat, ecouteurs, docEcoute } = formation(langue, { reussie: true });
    c.getCert(); c.state.sigData = 'data:image/png;base64,c2ln';
    h.retour(); assert.equal(ou(), 'attestation'); assert.equal(c.state.sigData.length > 0, true); assert.equal(questions.length, 1);
    assert.match(questions[0], langue === 'fr' ? /signature n’est pas encore transmise/ : /signature has not been sent yet/);
    h.retour(); assert.equal(questions.length, 2, 'la question revient au Retour suivant'); assert.equal(ou(), 'attestation');
    /* une leçon ouverte par-dessus, puis « Sommaire » : l'attestation revient avec la signature */
    c.go('viewer', 3); h.calme(); assert.equal(ou(), 'étape 3'); c.go('sommaire'); h.calme(); assert.equal(ou(), 'attestation'); assert.ok(c.state.sigData);
    /* fermer l'onglet ou suivre un lien */
    const fermeture = { type: 'beforeunload', preventDefault() { this.retenu = true; } }; ecouteurs.beforeunload.forEach(f => f(fermeture)); assert.equal(fermeture.retenu, true);
    const lien = { target: { closest: () => ({ target: '', getAttribute: () => 'index.html' }) }, preventDefault() { this.retenu = true; }, stopPropagation() {} };
    docEcoute.click.forEach(f => f(lien)); assert.equal(lien.retenu, true); assert.equal(questions.length, 3);
    etat.ok = true; h.retour(); assert.equal(ou(), 'sommaire'); assert.equal(c.state.sigData, '', 'effacée, comme annoncé'); assert.equal(questions.length, 4);
    const libre = { type: 'beforeunload', preventDefault() { this.retenu = true; } }; ecouteurs.beforeunload.forEach(f => f(libre)); assert.equal(libre.retenu, undefined);
    h.retour(); assert.equal(h.depart, true); assert.equal(questions.length, 4);
  });

  test(`${langue} : « Avancer » vers une leçon est refusé quand plus personne n'est identifié`, () => {
    const { c, h, ou, etat } = formation(langue);
    c.go('viewer', 0); h.retour(); etat.session = null; h.avancer(); assert.equal(ou(), 'sommaire');
    etat.session = { name: 'Nom Fictif', empId: 'essai' }; h.avancer(); assert.equal(ou(), 'étape 0');
  });
}

/* ---- Fenêtres des autres pages ---- */
function avecFenetres() {
  const p = page({ adresse: '/TMS/index.html' }), d = p.document, w = p.window;
  w.CustomEvent = class { constructor(type, o) { this.type = type; this.cancelable = o && o.cancelable; this.defaultPrevented = false; } preventDefault() { this.defaultPrevented = true; } };
  const vrai = Object.getPrototypeOf(d.body).dispatchEvent;
  const creer = (id, classe, bouton) => {
    const f = d.body.appendChild(Object.assign(d.createElement('div'), { id })), b = f.appendChild(Object.assign(d.createElement('button'), { id: bouton }));
    b.addEventListener('click', () => { f.classList.remove(classe); f.fermetures = (f.fermetures || 0) + 1; });
    f.dispatchEvent = ev => { vrai.call(f, ev); return !ev.defaultPrevented; };
    return { f, ouvrir() { f.classList.add(classe); h.remarquer(); }, croix() { b.click(); h.remarquer(); }, ouverte: () => f.classList.contains(classe) };
  };
  const h = brancher(w, w, f => p.executer(f));
  /* Le serveur met du temps à répondre : le changement de page demandé reste « en attente », et reculer l'annule, comme dans un vrai navigateur. */
  const vraiGo = h.objet.go; let attente = '';
  w.location = { origin: 'https://exemple.test', get href() { return 'https://exemple.test/TMS/index.html'; }, set href(u) { attente = u; }, replace(u) { attente = u; } };
  h.objet.go = n => { attente = ''; vraiGo(n); }; h.vers = () => attente;
  return { p, w, h, fiche: creer('modal', 'open', 'mclose'), image: creer('lb', 'open', 'lbclose') };
}

test('fenêtre ouverte : Retour la ferme avec son bouton, la page reste ; Retour suivant quitte', () => {
  const { h, fiche } = avecFenetres();
  fiche.ouvrir(); h.retour(); assert.equal(fiche.ouverte(), false); assert.equal(fiche.f.fermetures, 1); assert.equal(h.depart, false);
  h.avancer(); assert.equal(fiche.ouverte(), false, 'Avancer ne rouvre rien'); h.retour(); assert.equal(h.depart, true, 'et n\'ajoute pas de Retour à vide');
});

test('fermée par sa croix : son entrée s\'efface, un seul Retour quitte', () => {
  const { h, fiche } = avecFenetres();
  for (let i = 0; i < 3; i++) { fiche.ouvrir(); fiche.croix(); h.calme(); }
  assert.deepEqual(h.entrees(), ['|0', '|1']); h.retour(); assert.equal(h.depart, true);
});

test('deux fenêtres : celle du dessus d\'abord ; une fenêtre qui en ouvre une autre ne compte qu\'une fois', () => {
  const { h, fiche, image } = avecFenetres();
  fiche.ouvrir(); image.ouvrir(); h.retour(); assert.deepEqual([fiche.ouverte(), image.ouverte()], [true, false]);
  h.retour(); assert.deepEqual([fiche.ouverte(), h.depart], [false, false]);
  fiche.ouvrir(); fiche.f.classList.remove('open'); image.f.classList.add('open'); h.remarquer(); h.calme();
  assert.deepEqual(h.entrees(), ['|0', '|1']); h.retour(); assert.equal(image.ouverte(), false); h.retour(); assert.equal(h.depart, true);
});

test('la page peut refuser de fermer (signature tracée) : la fenêtre et son entrée restent', () => {
  const { h, fiche } = avecFenetres(); let refuse = true;
  fiche.f.addEventListener('tms:retour', e => { if (refuse) e.preventDefault(); });
  fiche.ouvrir(); h.retour(); assert.equal(fiche.ouverte(), true); h.retour(); assert.equal(fiche.ouverte(), true); assert.equal(h.depart, false);
  refuse = false; h.retour(); assert.equal(fiche.ouverte(), false); assert.equal(h.depart, false); h.retour(); assert.equal(h.depart, true);
});

test('lien suivi depuis une fenêtre qui se ferme : la page s\'ouvre même si le serveur est lent, et un seul Retour ramène ; un lien ordinaire n\'est pas touché', () => {
  const { w, h, fiche } = avecFenetres(), suivi = 'https://exemple.test/TMS/partie-3.html';
  const clic = a => { const e = { type: 'click', button: 0, target: { closest: () => a }, preventDefault() { this.retenu = true; } }; w.dispatchEvent(e); return !!e.retenu; };
  const lien = o => ({ href: suivi, origin: 'https://exemple.test', target: '', hasAttribute: () => false, ...o });
  assert.equal(clic(lien()), false); fiche.ouvrir(); assert.equal(clic(lien()), false, 'la fenêtre reste ouverte');
  fiche.f.classList.remove('open'); assert.equal(clic(lien({ target: '_blank' })), false); assert.equal(clic(lien({ origin: 'https://ailleurs.test' })), false); h.calme();
  /* menu ☰ : la fenêtre se ferme, le navigateur le signale, puis le lien part */
  fiche.ouvrir(); fiche.f.classList.remove('open'); h.remarquer(); assert.equal(clic(lien()), true); h.calme();
  assert.equal(h.vers(), suivi, 'aucun recul après le départ : il annulerait le changement de page'); assert.equal(h.objet.state.tms.f, 0, 'l\'entrée de la fenêtre est derrière nous');
  /* recherche, fin de la visite guidée */
  fiche.ouvrir(); fiche.f.classList.remove('open'); h.remarquer(); w.TMSRetour.aller('partie-4.html'); h.calme(); assert.equal(h.vers(), 'partie-4.html'); assert.equal(h.objet.state.tms.f, 0);
  /* le recul est déjà parti quand le lien est touché : on attend son arrivée */
  fiche.ouvrir(); fiche.croix(); h.minuterie(); assert.equal(clic(lien()), true); assert.equal(h.vers(), '', 'pas encore'); h.calme(); assert.equal(h.vers(), suivi);
  /* « #section » du menu : dans la page, donc tout de suite */
  fiche.ouvrir(); fiche.f.classList.remove('open'); h.remarquer(); assert.equal(clic(lien({ href: 'https://exemple.test/TMS/index.html#s2' })), true); assert.equal(h.vers(), 'https://exemple.test/TMS/index.html#s2');
  /* rien n'est ouvert : tout de suite */
  h.objet.go(0); h.calme(); w.TMSRetour.aller('partie-5.html'); assert.equal(h.vers(), 'partie-5.html');
  h.calme(); assert.equal(h.vers(), 'partie-5.html');
});

test('le serveur met du temps à répondre : une fenêtre ouverte puis fermée en attendant n\'annule pas le changement de page', () => {
  const suivi = 'https://exemple.test/TMS/partie-3.html', autre = 'https://exemple.test/TMS/partie-4.html';
  /* touche un lien ; si la page ne s'en occupe pas, le navigateur le suit lui-même */
  const toucher = (w, href) => { const e = { type: 'click', button: 0, target: { closest: () => ({ href, origin: 'https://exemple.test', target: '', hasAttribute: () => false }) }, preventDefault() { this.retenu = true; } }; w.dispatchEvent(e); if (!e.retenu) w.location.href = href; };
  const departs = {
    'lien de la page (iPhone : pas de « beforeunload »)': ({ w }) => toucher(w, suivi),
    'lien du menu': ({ w, h, fiche }) => { fiche.ouvrir(); fiche.f.classList.remove('open'); h.remarquer(); toucher(w, suivi); h.calme(); },
    'recherche, visite guidée': ({ w }) => w.TMSRetour.aller(suivi),
    'page rechargée, ou changée par un autre script': ({ w }) => { w.dispatchEvent({ type: 'beforeunload' }); w.location.href = suivi; }
  };
  for (const [nom, partir] of Object.entries(departs)) {
    const o = avecFenetres(), { w, h, p, fiche } = o;
    partir(o); assert.equal(h.vers(), suivi, nom);
    for (let i = 0; i < 2; i++) { fiche.ouvrir(); fiche.croix(); h.calme(); assert.equal(h.vers(), suivi, nom + ' : la page demandée arrive toujours'); }
    assert.deepEqual(h.entrees(), ['|0', '|1'], nom + ' : une seule entrée en trop');
    toucher(w, autre); h.calme(); assert.equal(h.vers(), autre, nom + ' : un autre lien prend la place du premier'); assert.equal(h.objet.state.tms.f, 0);
    /* la page est gardée telle quelle par le navigateur : au retour, l'entrée en trop s'efface */
    fiche.ouvrir(); fiche.croix(); h.calme(); assert.equal(h.vers(), autre);
    w.dispatchEvent({ type: 'pageshow', persisted: true }); h.calme(); assert.equal(h.objet.state.tms.f, 0); h.retour(); assert.equal(h.depart, true, nom + ' : un seul Retour quitte');
    /* rien n'est venu (« Rester sur la page », fichier enregistré) : l'entrée s'efface plus tard, sans rien toucher */
    const b = avecFenetres(); partir(b); b.fiche.ouvrir(); b.fiche.croix(); b.p.horloge.t += 40000; b.h.calme(1001); assert.equal(b.h.objet.state.tms.f, 1, 'réseau très lent : on attend encore');
    b.p.horloge.t += 21000; b.h.calme(1001); assert.equal(b.h.objet.state.tms.f, 0, nom); b.h.retour(); assert.equal(b.h.depart, true);
  }
});

test('lien « #section » : rien ne se ferme, Retour y revient ; l\'état posé par la page est gardé', () => {
  const { h, fiche } = avecFenetres();
  h.lien(); h.calme(); h.lien({ mode: 'eval' }); h.calme(); fiche.ouvrir(); assert.equal(h.objet.state.mode, 'eval');
  h.retour(); assert.equal(fiche.ouverte(), false); assert.equal(h.objet.state.mode, 'eval'); h.retour(); h.retour(); assert.equal(h.depart, false); h.retour(); assert.equal(h.depart, true);
});

test('menu, « #section », puis Retour : la page revient où elle était, même si la fenêtre la figeait', () => {
  const { w, h, p, fiche } = avecFenetres(), vus = []; w.scrollTo = o => vus.push(o.top);
  fiche.ouvrir(); h.retour(); h.avancer(); assert.deepEqual(vus, [], 'une fenêtre fermée ne fait pas bouger la page, Avancer non plus');
  for (const [haut, fige] of [[640, ''], [0, '-640px']]) {
    w.pageYOffset = haut; p.document.body.style.top = fige; fiche.ouvrir();
    p.document.body.style.top = ''; fiche.f.classList.remove('open'); h.lien(undefined, true); w.pageYOffset = 2059; h.calme();
    assert.deepEqual(h.entrees(), ['|0', '|0']); h.retour(); assert.deepEqual(vus.splice(0), [640]); assert.equal(h.objet.scrollRestoration, 'auto');
  }
});

test('plan de l\'app : une signature tracée, pas encore enregistrée, demande avant de quitter la page', () => {
  const source = lire('evaluation/plan.js'), bloc = /  var signaturesEnregistrees = null;[\s\S]*?\n  \}, true\);\n/.exec(source)[0];
  const page = { ecoute: {}, questions: [], reponse: false }, ecouter = (t, f) => (page.ecoute[t] ||= []).push(f);
  const p = new Function('window', 'document', 'location', 'T', 'signatures', bloc + 'return { enregistrer: () => { signaturesEnregistrees = signatures.slice(); } };')(
    { addEventListener: ecouter, confirm: q => { page.questions.push(q); return page.reponse; } }, { addEventListener: ecouter }, { href: 'https://exemple.test/TMS/evaluation/#plan' }, { sigQuitter: 'Quitter ?' }, page.signatures = [null, null]);
  const evenement = (type, plus) => { const e = { type, preventDefault() { this.retenu = true; }, stopPropagation() {}, ...plus }; page.ecoute[type].forEach(f => f(e)); return !!e.retenu; };
  const lien = (href, plus) => evenement('click', { target: { closest: () => ({ href, target: '', hasAttribute: () => false, ...plus }) } }), site = 'https://exemple.test/TMS/index.html';
  assert.equal(lien(site) || evenement('beforeunload'), false, 'rien de signé'); page.signatures[0] = 'tracé';
  assert.equal(lien('https://exemple.test/TMS/evaluation/#aide'), false, 'même page'); assert.equal(lien(site, { target: '_blank' }), false); assert.deepEqual(page.questions, []);
  assert.equal(evenement('beforeunload'), true); assert.equal(lien(site), true, 'Annuler : on reste'); assert.deepEqual(page.questions, ['Quitter ?']);
  page.reponse = true; assert.equal(lien(site), false); assert.equal(evenement('beforeunload'), false, 'une seule question'); evenement('pageshow'); assert.equal(evenement('beforeunload'), true, 'page retrouvée : encore protégée');
  p.enregistrer(); assert.equal(lien(site) || evenement('beforeunload'), false, 'plan enregistré : plus de question'); assert.equal(page.questions.length, 2);
  assert.match(source, /sigQuitter: "Ta signature n'est pas encore enregistrée\. Quitter quand même \?"/); assert.match(source, /sigQuitter: "Your signature is not saved yet\. Leave anyway\?"/);
});

test('chaque page qui a une fenêtre charge retour.js, et il est gardé hors ligne', () => {
  for (const n of ['index', 'partie-2', 'partie-3', 'partie-4', 'partie-5', 'formation', 'formation-2', 'formation-3', 'formation-4', 'formation-5', 'formation-guidee', 'evaluation/index', 'cotation-video/index']) for (const l of ['', '.en']) {
    const html = lire(`${n}${l}.html`);
    assert.match(html, n.startsWith('cotation') ? /<script src="\.\.\/retour\.js" defer>/ : /<script src="retour\.js" defer>/, n + l);
    if (n === 'formation-guidee') assert.ok(html.indexOf('src="retour.js"') < html.indexOf(`src="formation-guidee${l}.js"`), 'avant la formation, qui s\'y branche');
  }
  assert.equal(lire('sw.js').match(/"retour\.js"/g).length, 2, 'dans CORE et dans PAGES');
  assert.doesNotMatch(lire('cotation-video/js/app.js'), /replaceState\(null/, 'changer de langue garde la fiche ouverte dans l\'historique');
});

/* Une fenêtre que retour.js ne connaît pas ferait quitter la page. Chaque fenêtre des pages doit être dans sa liste. */
test('toutes les fenêtres du site sont connues de retour.js', () => {
  const liste = [...lire('retour.js').matchAll(/\['([^']+)', '/g)].map(m => m[1]), connue = s => liste.some(x => x.startsWith(s) && /^($|[.:])/.test(x.slice(s.length)));
  const pages = fs.readdirSync(RACINE).filter(f => /^(index|partie-\d|formation(-\d|-guidee)?)(\.en)?\.html$/.test(f)).concat('evaluation/index.html', 'evaluation/index.en.html', 'cotation-video/index.html', 'cotation-video/index.en.html');
  let vues = 0;
  for (const f of pages) for (const [balise] of lire(f).matchAll(/<\w+[^>]*(?:role="dialog"|class="modal-ov")[^>]*>/g)) {
    const id = (balise.match(/id="([^"]+)"/) || [])[1], classes = ((balise.match(/class="([^"]+)"/) || [])[1] || '').split(' ');
    if ((!id && classes.includes('modal')) || id === 'pwaInstall') continue;   // le cadre de la fiche, dans #modal ; le bandeau « Installer », qui ne cache pas la page
    vues++; assert.ok(connue('#' + id) || classes.some(c => connue('.' + c)), f + ' : ' + balise);
  }
  assert.ok(vues > 100);
  for (const [f, classe] of [['session.js', 'sess-ov'], ['session.js', 'tour-root'], ['evaluation/plan.js', 'pl-sigplein']]) { assert.ok(lire(f).includes(classe)); assert.ok(connue('.' + classe), classe); }
});
