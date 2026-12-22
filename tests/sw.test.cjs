// Service worker : chaque fichier de la liste hors ligne existe, et une mise à jour ne perd rien.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const racine = path.join(__dirname, '..');
const BASE = 'https://exemple.test/TMS/';

/* Banc : le vrai sw.js, un stockage simulé et une horloge simulée. L'horloge n'avance que si la réponse n'est pas
   encore là : `b.duree` est l'attente exacte de la dernière demande, et `memoire` permet de redémarrer le worker. */
function banc(reseau, { version = 'tms-auto', memoire = new Map() } = {}) {
  const caches = memoire, ecoute = {}, minuteries = [], appels = [];
  let heure = 1e12;
  const cle = (r) => new URL(typeof r === 'string' ? r : r.url, BASE).href;
  const lire = (m, r, o) => { const u = cle(r); if (!o?.ignoreSearch) return m.get(u)?.clone(); for (const [k, v] of m) if (k.split('?')[0] === u.split('?')[0]) return v.clone(); };
  const b = { caches, appels, reseau, duree: 0 };
  const chercher = (r, o) => { appels.push([(o && o.method) || r.method || 'GET', cle(r).replace(BASE, ''), (o && o.cache) || r.cache || '']); return b.reseau(cle(r), o || {}); };
  const ouvrir = (nom) => {
    if (!caches.has(nom)) caches.set(nom, new Map());
    const m = caches.get(nom);
    const add = async r => { const x = await chercher(r); if (!x.ok) throw new TypeError('échec ' + cle(r)); m.set(cle(r), x); };
    return { match: async (r, o) => lire(m, r, o), put: async (r, v) => { m.set(cle(r), v); }, delete: async r => m.delete(cle(r)), keys: async () => [...m.keys()].map(url => ({ url })),
      add, addAll: async l => { const lus = await Promise.all(l.map(async r => [cle(r), await chercher(r)])); for (const [u, x] of lus) if (!x.ok) throw new TypeError('échec ' + u); lus.forEach(([u, x]) => m.set(u, x)); } };
  };
  const api = { open: async n => ouvrir(n), keys: async () => [...caches.keys()], delete: async n => caches.delete(n),
    match: async (r, o) => { for (const m of caches.values()) { const x = lire(m, r, o); if (x) return x; } } };
  const attendre = async (p) => {
    let fini = false; const debut = heure; p.then(() => { fini = true; }, () => { fini = true; });
    for (;;) {
      for (let i = 0; i < 30 && !fini; i++) await new Promise(setImmediate);
      if (fini) break;
      assert.ok(minuteries.length, 'attente sans fin');
      const m = minuteries.sort((x, y) => x.t - y.t).shift(); heure = Math.max(heure, m.t); m.f();
    }
    b.duree = heure - debut; return p;
  };
  class Requete { constructor(u, o) { this.url = cle(u); Object.assign(this, o); } }
  const ctx = vm.createContext({ caches: api, fetch: chercher, URL, Response, Request: Requete, AbortController, console, Date: { now: () => heure, parse: Date.parse },
    setTimeout: (f, ms) => { const m = { f, t: heure + ms }; minuteries.push(m); return m; }, clearTimeout: m => { const i = minuteries.indexOf(m); if (i >= 0) minuteries.splice(i, 1); },
    self: { location: { href: BASE + 'sw.js', origin: 'https://exemple.test' }, clients: { claim: async () => {} }, skipWaiting() {}, addEventListener: (t, f) => { ecoute[t] = f; } } });
  const source = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8').replace(/const VERSION = "[^"]*";/, `const VERSION = "${version}";`);
  vm.runInContext(source + ';this.LISTE = OFFLINE_ALL; this.V = VERSION; this.POLICES = FONT_CSS; this.NOYAU = PAGES;', ctx);
  const evenement = (type) => { let p; ecoute[type]({ waitUntil: x => { p = x; } }); return attendre(p); };
  return Object.assign(b, { ctx, ouvrir, passer: ms => { heure += ms; }, installer: () => evenement('install'), activer: () => evenement('activate'),
    demander: async (u, mode, client) => { let p; const page = mode === 'navigate', destination = page ? 'document' : /\.js$/.test(u) ? 'script' : '';
      ecoute.fetch({ request: { url: cle(u), method: 'GET', mode, destination }, clientId: page ? '' : client, resultingClientId: page ? client : '', waitUntil: x => { x.catch(() => {}); }, respondWith: x => { p = x; } }); return p && attendre(p); },
    texte: async (u, mode, client) => (await b.demander(u, mode, client)).text() });
}
const panne = async () => { throw new TypeError('hors ligne'); };

test('tous les fichiers de la liste hors ligne existent', () => {
  const { ctx } = banc(panne);
  for (const u of ctx.LISTE) assert.ok(fs.existsSync(path.join(racine, u)), u);
});

test('mise à jour sur réseau faible : les fichiers manquants viennent de l\'ancien cache', async () => {
  const b = banc(panne);
  await b.ouvrir('tms-ancien').put('vendor/jspdf.umd.min.js', new Response('pdf'));
  await b.ouvrir('tms-ancien').put('videos/preserver-son-corps.mp4', new Response('video'));
  await b.ouvrir('autre-site').put('x.html', new Response('x'));
  await b.activer();
  assert.deepEqual([...b.caches.keys()].sort(), ['autre-site', b.ctx.V].sort());
  assert.equal(await (await b.ouvrir(b.ctx.V).match('vendor/jspdf.umd.min.js')).text(), 'pdf');
  assert.ok(await b.ouvrir(b.ctx.V).match('videos/preserver-son-corps.mp4'));
});

test('grosse vidéo remplacée sur le site : l\'ancienne copie n\'est pas gardée', async () => {
  const b = banc(async () => new Response(null, { headers: { 'content-length': '9' } }));
  await b.ouvrir('tms-ancien').put('videos/preserver-son-corps.mp4', new Response('video', { headers: { 'content-length': '5' } }));
  await b.activer();
  assert.equal(await b.ouvrir(b.ctx.V).match('videos/preserver-son-corps.mp4'), undefined);
});

test('réseau muet : la page vient de l\'appareil au lieu d\'attendre sans fin', async () => {
  const b = banc(() => new Promise(() => {}));
  await b.ouvrir(b.ctx.V).put('evaluation/', new Response('app'));
  assert.equal(await (await b.demander('evaluation/index.html', 'navigate')).text(), 'app');
});

test('page inconnue hors ligne : renvoi à l\'accueil à sa propre adresse', async () => {
  const b = banc(panne);
  await b.ouvrir(b.ctx.V).put('./', new Response('accueil'));
  b.ctx.Response = { redirect: (u, s) => ({ redirige: u, status: s }) };
  assert.equal((await b.demander('evaluation/inconnu.html', 'navigate')).redirige, '/TMS/');
});

test('cotation vidéo sans réseau : un message clair en français et en anglais, et le retour au site', async () => {
  const b = banc(panne);
  const r = await b.demander('cotation-video/', 'navigate');
  assert.ok(r, 'la page n\'est plus laissée à l\'erreur du navigateur');
  const html = await r.text();
  assert.match(html, /Cet outil a besoin d'Internet\./); assert.match(html, /This tool needs the Internet\./); assert.match(html, /href="\.\.\/"/);
  assert.equal(await b.demander('cotation-video/js/app.js', 'no-cors'), undefined, 'ses fichiers restent au réseau');
  const enLigne = banc(async () => new Response('outil'));
  assert.equal(await (await enLigne.demander('cotation-video/', 'navigate')).text(), 'outil');
});

/* ---- wifi présent mais muet, et une seule version à la fois ---- */
const FEUILLE = 'https://fonts.googleapis.com/', FICHIER = 'https://fonts.gstatic.com/s/barlow/';
const site = v => async (u) => u.startsWith(FEUILLE) ? new Response(`@font-face{src:url(${FICHIER}${u.includes('ital') ? 'italique' : 'droit'}.woff2)}`)
  : new Response(v, { headers: { etag: `"${v}"` } });
const muet = (u, o) => new Promise((_, ko) => { if (o && o.signal) o.signal.addEventListener('abort', () => ko(new Error('abandon'))); });
const installe = async (v, memoire) => { const b = banc(site(v), { version: 'tms-' + v, memoire }); await b.installer(); await b.activer(); return b; };
const ouvrirPage = async (b, u, client, fichiers = ['styles.css', 'app.js']) => {
  const t = [await b.texte(u, 'navigate', client)]; let duree = b.duree;
  for (const f of fichiers) { t.push(await b.texte(f, 'no-cors', client)); duree += b.duree; }
  return { textes: t, duree };
};

test('wifi muet : la première page en 6 s au plus, les suivantes en 2 s au plus, même si le navigateur a arrêté le service worker', async () => {
  const b = await installe('v1'); b.reseau = muet;
  const une = await ouvrirPage(b, 'evaluation/', 'A', ['styles.css', 'app.js', 'evaluation/plan.js']);
  assert.deepEqual(une.textes, ['v1', 'v1', 'v1', 'v1']); assert.ok(une.duree <= 5000, 'première page : ' + une.duree);
  const deux = await ouvrirPage(b, 'formation-guidee.html', 'B', ['styles.css', 'formation-guidee.js']);
  assert.deepEqual(deux.textes, ['v1', 'v1', 'v1']); assert.equal(deux.duree, 0);
  const reparti = banc(muet, { version: 'tms-v1', memoire: b.caches });
  const trois = await ouvrirPage(reparti, 'index.html', 'C');
  assert.deepEqual(trois.textes, ['v1', 'v1', 'v1']); assert.equal(trois.duree, 0);
});

test('le réseau revient : la page suivante le retrouve ; tant qu\'il se tait, un seul petit essai par page', async () => {
  const b = await installe('v1'); b.reseau = muet;
  await ouvrirPage(b, 'index.html', 'A'); b.appels.length = 0;
  await ouvrirPage(b, 'partie-2.html', 'B');
  assert.deepEqual(b.appels, [['HEAD', '', 'no-store']]);
  b.reseau = site('v1'); await ouvrirPage(b, 'partie-3.html', 'C'); b.appels.length = 0;
  await ouvrirPage(b, 'partie-4.html', 'D');
  assert.deepEqual(b.appels.map(x => x[1]), ['partie-4.html'], 'la page au réseau d\'abord ; même version que la copie : ses scripts sont déjà là');
});

test('page sans réseau du tout : aucune attente', async () => {
  const b = await installe('v1'); b.reseau = panne;
  assert.equal((await ouvrirPage(b, 'evaluation/index.html', 'A')).duree, 0);
});

test('une page servie par la copie garde ses scripts de la même version, même si le réseau se réveille', async () => {
  const b = await installe('v1'); b.reseau = panne;
  assert.equal(await b.texte('index.html', 'navigate', 'A'), 'v1');
  b.reseau = site('v2');
  assert.equal(await b.texte('app.js', 'no-cors', 'A'), 'v1');
  assert.deepEqual((await ouvrirPage(b, 'index.html', 'B')).textes, ['v2', 'v2', 'v2'], 'la page suivante est toute neuve');
});

test('voir la nouvelle version en ligne ne mélange pas la copie de l\'appareil ; ce qui manque y est ajouté', async () => {
  const b = await installe('v1'); await b.ouvrir('tms-v1').delete('vendor/jspdf.umd.min.js');
  b.reseau = site('v2'); await ouvrirPage(b, 'index.html', 'A'); await b.texte('evaluation/index.html', 'navigate', 'B'); await b.texte('vendor/jspdf.umd.min.js', 'no-cors', 'B');
  for (const u of ['index.html', 'evaluation/', 'styles.css', 'app.js']) assert.equal(await (await b.ouvrir('tms-v1').match(u)).text(), 'v1', u);
  assert.equal(await b.ouvrir('tms-v1').match('evaluation/index.html'), undefined, 'la même page n\'est pas gardée deux fois');
  assert.ok(await b.ouvrir('tms-v1').match('vendor/jspdf.umd.min.js'));
});

test('page plus récente que la copie, puis le réseau se tait : elle se rouvre toute seule, entière, depuis la copie', async () => {
  const b = await installe('v1'); b.reseau = site('v2');
  assert.equal(await b.texte('index.html', 'navigate', 'A'), 'v2');
  b.appels.length = 0; await b.texte('gsap.min.js', 'no-cors', 'A');
  assert.deepEqual(b.appels, [['GET', 'gsap.min.js', 'no-cache']], 'ses scripts sont redemandés au serveur');
  b.reseau = muet;
  assert.equal(await b.texte('app.js', 'no-cors', 'A'), 'location.reload()');
  const rouverte = await ouvrirPage(b, 'index.html', 'A2');
  assert.deepEqual(rouverte.textes, ['v1', 'v1', 'v1']); assert.equal(rouverte.duree, 0);
  /* plus tard, la personne a peut-être rempli la page : on ne la recharge plus sous ses doigts */
  b.reseau = site('v2'); await b.texte('index.html', 'navigate', 'B'); await b.texte('index.html', 'navigate', 'C'); b.passer(60000); b.reseau = panne;
  assert.equal(await b.texte('vendor/jspdf.umd.min.js', 'no-cors', 'C'), 'v1');
});

test('mise à jour il y a moins de 10 minutes : le cache HTTP du navigateur rend encore l\'ancienne page ou les anciens scripts, jamais de mélange', async () => {
  const date = { v1: 'Tue, 22 Dec 2026 14:00:00 GMT', v2: 'Tue, 22 Dec 2026 15:00:00 GMT' }, tient = new Set();
  const rendre = v => new Response(v, { headers: { etag: `W/"${v}"`, 'last-modified': date[v] } });
  const b = banc(async () => rendre('v2'), { version: 'tms-v2' }); await b.installer(); await b.activer();
  b.reseau = async (u, o) => rendre(tient.has(u.replace(BASE, '')) && !o.cache ? 'v1' : 'v2');
  ['index.html', 'styles.css', 'app.js'].forEach(u => tient.add(u));
  assert.deepEqual((await ouvrirPage(b, 'index.html', 'A')).textes, ['v2', 'v2', 'v2'], 'page vue avant la mise à jour');
  assert.deepEqual((await ouvrirPage(b, 'partie-2.html', 'B')).textes, ['v2', 'v2', 'v2'], 'page neuve, scripts vus avant');
  /* l'inverse : une version 3 vient de sortir, la copie est encore la 2 */
  date.v3 = 'Tue, 22 Dec 2026 16:00:00 GMT'; b.reseau = async (u, o) => rendre(tient.has(u.replace(BASE, '')) && !o.cache ? 'v2' : 'v3');
  assert.deepEqual((await ouvrirPage(b, 'partie-2.html', 'C')).textes, ['v3', 'v3', 'v3']);
});

test('après un silence, la nouvelle version s\'installe toujours, d\'un bloc, et remplace l\'ancienne', async () => {
  const b = await installe('v1'); b.reseau = muet; await ouvrirPage(b, 'index.html', 'A');
  const n = banc(site('v2'), { version: 'tms-v2', memoire: b.caches });
  await n.installer();
  for (const u of n.ctx.NOYAU) assert.ok(n.appels.some(x => x[1] === u.replace(/^\.\//, '') && x[2] === 'reload'), u + ' : pris au serveur, pas dans un cache');
  await n.activer();
  assert.deepEqual([...n.caches.keys()], ['tms-v2']);
  assert.deepEqual((await ouvrirPage(n, 'index.html', 'B')).textes, ['v2', 'v2', 'v2']);
  n.reseau = muet;
  for (const [u, f] of [['index.html', 'app.js'], ['evaluation/', 'evaluation/plan.js'], ['formation-guidee.en.html', 'formation-guidee.en.js']]) assert.deepEqual((await ouvrirPage(n, u, 'C' + u, [f])).textes, ['v2', 'v2'], u);
});

test('une image ou les polices Google qui ne répondent jamais n\'empêchent pas la nouvelle version de s\'installer', async () => {
  const b = banc((u, o) => /\.woff2|fonts\.googleapis|jspdf|\.jpg/.test(u) ? muet(u, o) : site('v2')(u), { version: 'tms-v2' });
  await b.installer();
  assert.ok(b.duree < 300000, 'le navigateur abandonne une installation de plus de 5 minutes : ' + b.duree);
  await b.activer(); b.reseau = panne;
  assert.deepEqual((await ouvrirPage(b, 'evaluation/', 'A')).textes, ['v2', 'v2', 'v2']);
});

test('serveur en panne (503) : la page vient de l\'appareil', async () => {
  const b = await installe('v1'); b.reseau = async () => new Response('panne', { status: 503 });
  assert.deepEqual((await ouvrirPage(b, 'index.html', 'A')).textes, ['v1', 'v1', 'v1']);
  assert.equal((await b.demander('inconnu.js', 'no-cors', 'B')).status, 503, 'sans copie, la réponse du serveur');
});

test('polices : chaque adresse demandée par une page est préchargée avec tous ses fichiers, et la feuille répond hors ligne', async () => {
  const b = await installe('v1');
  const adresses = new Set(b.ctx.LISTE.filter(u => /\.html$|\/$/.test(u)).flatMap(u => [...fs.readFileSync(path.join(racine, u.endsWith('/') ? u + 'index.html' : u), 'utf8').matchAll(/https:\/\/fonts\.googleapis\.com\/css2[^"']*/g)].map(m => m[0].replace(/&amp;/g, '&'))));
  assert.ok(adresses.size >= 2);
  b.reseau = panne;
  for (const u of adresses) assert.match(await b.texte(u, 'no-cors', 'A'), /@font-face/, u);
  for (const f of ['droit', 'italique']) assert.ok(await b.demander(FICHIER + f + '.woff2', 'cors', 'A'), f);
});

test('mise à jour sans Google : les polices de l\'ancienne version sont gardées', async () => {
  const b = await installe('v1');
  const n = banc(async (u) => { if (/fonts\./.test(u)) throw new TypeError('bloqué'); return site('v2')(u); }, { version: 'tms-v2', memoire: b.caches });
  await n.installer(); await n.activer();
  for (const u of n.ctx.POLICES) assert.ok(await n.ouvrir('tms-v2').match(u), u);
  assert.ok(await n.ouvrir('tms-v2').match(FICHIER + 'italique.woff2'));
});

test('polices Google muettes et sans copie : la page attend 3 s une fois, puis plus du tout', async () => {
  const b = banc(async (u, o) => /fonts\./.test(u) ? muet(u, o) : site('v1')(u), { version: 'tms-v1' });
  const faux = { error: () => ({ erreur: true }) };
  await b.installer(); await b.activer(); b.ctx.Response = Object.assign(function (...a) { return new Response(...a); }, faux);
  assert.equal((await b.demander(b.ctx.POLICES[0], 'no-cors', 'A')).erreur, true); assert.equal(b.duree, 3000);
  assert.equal((await b.demander(b.ctx.POLICES[1], 'no-cors', 'B')).erreur, true); assert.equal(b.duree, 0);
});
