/* Chiffres de l'accueil et de l'app : « ~26 600 » et « 23,3% » en français, « ~26,600 » et « 23.3% » en anglais.
   Le vrai compteur animé (animStat) est joué sur le vrai texte des pages, avec une horloge simulée : c'est lui qui
   écrit le dernier chiffre, et il lisait « 26,600 » comme 26,6. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
/* Tous les textes affichés, du premier au dernier. « calme » : la personne a demandé moins d'animations. */
function jouer(script, texte, calme) {
  const s = lire(script), i = s.indexOf('function animStat(el){'), images = [], attributs = {};
  const el = { textContent: texte, getAttribute: k => attributs[k] ?? null, setAttribute: (k, v) => { attributs[k] = v; } };
  new Function('RM', 'requestAnimationFrame', s.slice(i, s.indexOf('\n}\n', i) + 2) + 'return animStat;')(calme, f => images.push(f))(el);
  const vus = [el.textContent];
  for (let t = 1; images.length; t += 90) { images.shift()(t); vus.push(el.textContent); }
  return vus;
}

for (const [ext, script, attendus, etranger] of [
  ['.html', 'app.js', ['1 / 4', '~26 600', '23,3%', 'Top 3'], /\d\.\d|\d,\d{3}/],
  ['.en.html', 'app.en.js', ['1 / 4', '~26,600', '23.3%', 'Top 3'], /\d,\d(?!\d\d)|\d \d{3}/]]) {
  test(`${script} : l'animation finit sur le chiffre écrit dans la page, sans jamais passer par l'écriture de l'autre langue`, () => {
    for (const page of ['index', 'evaluation/index', 'formation']) {
      const chiffres = [...lire(page + ext).matchAll(/<div class="v" data-count>([^<]+)</g)].map(m => m[1]);
      assert.deepEqual(chiffres, attendus, page + ext);
      for (const c of chiffres) {
        const vus = jouer(script, c, false);
        if (!c.includes('/')) assert.ok(vus.length > 10, 'le compteur bouge');
        assert.equal(vus.at(-1), c, page + ext);
        for (const v of vus) assert.doesNotMatch(v, etranger, page + ext);
        assert.deepEqual(jouer(script, c, true), [c], 'sans animation');
      }
    }
  });
}
