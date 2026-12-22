/* Chaque page du site doit pouvoir s'ouvrir sous terre, même si c'est la première
   (et la seule) page que la personne a ouverte en surface : elle installe donc le
   service worker elle-même et porte le manifeste de l'application. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RACINE = path.join(__dirname, '..');
const lire = f => fs.readFileSync(path.join(RACINE, f), 'utf8');
/* « evaluation/ » est la page evaluation/index.html */
const pages = [...new Set([...lire('sw.js').matchAll(/"(evaluation\/|(?:evaluation\/)?[\w.-]+\.html)"/g)]
  .map(m => m[1] === 'evaluation/' ? 'evaluation/index.html' : m[1]))];
/* une page qui ne fait que renvoyer vers une autre n'a rien à installer */
const redirige = html => /http-equiv="refresh"/i.test(html);

test('la liste hors ligne contient les pages du site', () => {
  for (const p of ['index.html', 'formation-guidee.html', 'formation-guidee.en.html', 'evaluation/index.html']) assert.ok(pages.includes(p), p);
});

for (const page of pages) {
  const html = lire(page);
  if (redirige(html) || page === 'evaluation/affiche.html') continue;   /* l'affiche s'imprime, elle ne s'utilise pas sous terre */
  if (page === '404.html') continue;   /* montrée par GitHub, en ligne seulement ; ses liens mènent aux pages qui installent le site */
  test(page + ' : installe le site sur l\'appareil dès la première visite', () => {
    const scripts = [...html.matchAll(/<script[^>]* src="([^"?:]+\.js)/g)].map(m => m[1]);
    assert.ok(scripts.some(s => /serviceWorker\.register\(["']sw\.js["']\)/.test(lire(s))), 'aucun script n\'enregistre sw.js');
    assert.match(html, /<link rel="manifest" href="[^"]+\.webmanifest"/);
  });
}

/* GitHub montrait sa propre page, en anglais seulement et sans lien vers le site. */
test('adresse inconnue : une page en français et en anglais, avec des liens qui marchent depuis n\'importe quel dossier', () => {
  const html = lire('404.html'), [fr, en] = html.split('<section lang="en">');
  /* toutes les adresses partent de la racine du site, et <base> vient avant la première */
  const racineSite = new URL(lire('sitemap.xml').match(/<loc>([^<]+)<\/loc>/)[1]).pathname;
  assert.equal(html.match(/<base href="([^"]+)">/)[1], racineSite);
  assert.ok(html.indexOf('<base ') < html.search(/(?:href|src)="(?!\/TMS\/)/));
  const liens = t => [...t.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(liens(fr), ['./', 'formation-guidee.html', 'evaluation/']);
  assert.deepEqual(liens(en), ['index.en.html', 'formation-guidee.en.html', 'evaluation/index.en.html']);
  for (const l of [...liens(html), 'images/logo_roger.png', 'images/icon-192.png']) assert.ok(fs.existsSync(path.join(RACINE, l.replace(/\/$/, '/index.html'))), l);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(html, /<script|[—–]/);
});
test('404.html est dans la liste hors ligne, et ne bloque jamais « Prête hors ligne » si GitHub la sert avec le statut 404', async () => {
  assert.ok(pages.includes('404.html'));
  const ctx = vm.createContext({ URL, Response, self: { location: { href: 'https://exemple.test/TMS/sw.js', origin: 'https://exemple.test' }, addEventListener() {} } });
  vm.runInContext(lire('sw.js'), ctx);
  assert.deepEqual([...await ctx.offlineMissing({ match: async u => u !== '404.html' })], [], 'tout est là sauf elle : la copie est complète');
  assert.deepEqual([...await ctx.offlineMissing({ match: async u => u !== 'app.js' })], ['app.js'], 'un vrai fichier manquant compte toujours');
});
