// Service worker : chaque fichier de la liste hors ligne existe, et une mise à jour ne perd rien.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const racine = path.join(__dirname, '..');
const BASE = 'https://exemple.test/TMS/';

function banc(reseau) {
  const caches = new Map(), ecoute = {};
  const cle = (r) => new URL(typeof r === 'string' ? r : r.url, BASE).href.split('?')[0];
  const ouvrir = (nom) => {
    if (!caches.has(nom)) caches.set(nom, new Map());
    const m = caches.get(nom);
    return { match: async r => m.get(cle(r))?.clone(), put: async (r, v) => { m.set(cle(r), v); }, keys: async () => [...m.keys()].map(url => ({ url })) };
  };
  const api = { open: async n => ouvrir(n), keys: async () => [...caches.keys()], delete: async n => caches.delete(n),
    match: async r => { for (const n of caches.keys()) { const x = await ouvrir(n).match(r); if (x) return x; } } };
  const ctx = vm.createContext({ caches: api, fetch: reseau, URL, Response, console, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 20)),
    self: { location: { href: BASE + 'sw.js', origin: 'https://exemple.test' }, clients: { claim: async () => {} }, skipWaiting() {}, addEventListener: (t, f) => { ecoute[t] = f; } } });
  vm.runInContext(fs.readFileSync(path.join(racine, 'sw.js'), 'utf8') + ';this.LISTE = OFFLINE_ALL; this.V = VERSION;', ctx);
  return { ctx, caches, ouvrir, activer: async () => { let p; ecoute.activate({ waitUntil: x => { p = x; } }); await p; },
    demander: async (u, mode) => { let p; ecoute.fetch({ request: { url: BASE + u, method: 'GET', mode }, waitUntil() {}, respondWith: x => { p = x; } }); return p; } };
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
