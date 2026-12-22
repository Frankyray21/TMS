/* L'écran, sans navigateur : ce que les feuilles de style et les pages promettent à la personne qui lit.
   Textes de 12 px et plus, gros boutons au téléphone, pas de grosse bordure gauche, même date partout. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..');
const lire = nom => fs.readFileSync(path.join(racine, nom), 'utf8');

test('les pieds de page donnent la même date de mise à jour partout, en français et en anglais', () => {
  const MOIS = { janvier: 'January', février: 'February', mars: 'March', avril: 'April', mai: 'May', juin: 'June', juillet: 'July', août: 'August', septembre: 'September', octobre: 'October', novembre: 'November', décembre: 'December' };
  const pages = [...['index', 'formation', ...[2, 3, 4, 5].flatMap(n => ['partie-' + n, 'formation-' + n])], 'evaluation/index'];
  const date = (nom, motif) => { const m = lire(nom).match(motif); assert.ok(m, nom + ' : pas de date dans le pied de page'); return [m[1], m[2]]; };
  const attendu = date('index.html', /Mise à jour : (\p{L}+) (\d{4})/u);
  for (const p of pages) {
    assert.deepEqual(date(p + '.html', /Mise à jour : (\p{L}+) (\d{4})/u), attendu, p + '.html');
    assert.deepEqual(date(p + '.en.html', /Updated: (\p{L}+) (\d{4})/u), [MOIS[attendu[0]], attendu[1]], p + '.en.html');
  }
});
