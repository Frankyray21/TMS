/* L'écran, sans navigateur : ce que les feuilles de style et les pages promettent à la personne qui lit.
   Textes de 12 px et plus, gros boutons au téléphone, pas de grosse bordure gauche, même date partout. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..');
const lire = nom => fs.readFileSync(path.join(racine, nom), 'utf8');
const FEUILLES = ['styles.css', 'formation-parcours.css', 'evaluation/evaluation.css'];
/* Chaque règle « sélecteur { déclarations } », sans les commentaires. */
const regles = css => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim().replace(/\s+/g, ' '), corps: m[2] }));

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

test('aucune carte n\'a de grosse bordure gauche colorée (DESIGN.md)', () => {
  for (const f of FEUILLES) for (const r of regles(lire(f))) {
    assert.doesNotMatch(r.corps, /border-left(-width)?:\s*([2-9]|\d\d)px(?! solid transparent)/, f + ' : ' + r.sel);
  }
});

test('aucun texte sous 12 px à l\'écran (12 px = .706rem, la racine fait 17 px)', () => {
  /* Exceptions : des signes, pas des mots (coche, icône). */
  const signes = /::(before|after)$|^\.vx-ic$/;
  for (const f of FEUILLES) for (const r of regles(lire(f))) {
    if (signes.test(r.sel)) continue;
    for (const m of r.corps.matchAll(/font-size:\s*(\d*\.?\d+)(rem|px)/g)) {
      const px = m[1] * (m[2] === 'rem' ? 17 : 1);
      assert.ok(px === 0 || px >= 12, `${f} : ${r.sel} à ${px.toFixed(1)} px`);
    }
  }
});

/* Le contenu d'un bloc @media, accolades suivies une à une. */
const blocs = (css, motif) => { const l = []; for (const m of css.matchAll(motif)) { let i = css.indexOf('{', m.index), n = 0; const debut = i + 1; do { n += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0; i++; } while (n && i < css.length); l.push({ de: m.index, a: i, corps: css.slice(debut, i - 1) }); } return l; };
/* À l'écran seulement : le rapport imprimé se mesure en points. */
const aLecran = nom => { let css = lire(nom).replace(/\/\*[\s\S]*?\*\//g, ''); for (const b of blocs(css, /@media print/g).reverse()) css = css.slice(0, b.de) + css.slice(b.a); return css; };

test('cotation vidéo : sur une colonne, la fiche d\'un segment s\'ouvre sous l\'image, sans cadre à faire défiler', () => {
  const fiche = regles(aLecran('cotation-video/css/parcours.css')).find(r => r.sel === '.detail.dessous');
  assert.match(fiche.corps, /max-height:none/);
  assert.match(fiche.corps, /overflow:visible/);
  const js = lire('cotation-video/js/app.js');
  assert.match(js, /const UNE_COLONNE = matchMedia\("\(max-width:1079px\), \(max-height:500px\)"\);/);
  assert.match(js, /dessous \? el\.scene\.after\(d\) : el\.scene\.append\(d\)/);
});

test('la carte du corps existe aussi en gros boutons au téléphone, dans les deux langues', () => {
  for (const [f, nom] of [['app.js', 'Zones du corps'], ['app.en.js', 'Body areas']]) {
    const js = lire(f);
    assert.ok(js.includes('liste.setAttribute("aria-label", "' + nom + '")'), f);
    assert.match(js, /b\.children\[1\]\.textContent = ZONES\[z\]\.nom;\s*b\.addEventListener\("click", \(\) => ouvrirZone\(z, b\)\);/, f);
  }
  const bouton = regles(lire('styles.css')).find(r => r.sel === '.cp-liste button');
  assert.ok(+bouton.corps.match(/min-height:\s*(\d+)px/)[1] >= 44);
});
