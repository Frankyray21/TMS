/* Chaque page du site doit pouvoir s'ouvrir sous terre, même si c'est la première
   (et la seule) page que la personne a ouverte en surface : elle installe donc le
   service worker elle-même et porte le manifeste de l'application. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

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
  test(page + ' : installe le site sur l\'appareil dès la première visite', () => {
    const scripts = [...html.matchAll(/<script[^>]* src="([^"?:]+\.js)/g)].map(m => m[1]);
    assert.ok(scripts.some(s => /serviceWorker\.register\(["']sw\.js["']\)/.test(lire(s))), 'aucun script n\'enregistre sw.js');
    assert.match(html, /<link rel="manifest" href="[^"]+\.webmanifest"/);
  });
}
