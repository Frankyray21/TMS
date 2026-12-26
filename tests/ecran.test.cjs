/* L'écran, sans navigateur : ce que les feuilles de style et les pages promettent à la personne qui lit.
   Textes de 12 px et plus, gros boutons au téléphone, pas de grosse bordure gauche, même date partout. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..');
const lire = nom => fs.readFileSync(path.join(racine, nom), 'utf8');
const FEUILLES = ['styles.css', 'formation-parcours.css', 'evaluation/evaluation.css'];
/* La cotation vidéo a ses propres feuilles, et une racine de 16 px. */
const COTATION = ['cotation-video/css/app.css', 'cotation-video/css/parcours.css'];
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

test('cotation vidéo : aucun texte sous 12 px, aucune grosse bordure gauche', () => {
  let tailles = 0;
  for (const f of COTATION) for (const { sel, corps } of regles(aLecran(f))) {
    assert.doesNotMatch(corps, /border-left(-width)?:\s*([2-9]|\d\d)px/, f + ' : ' + sel);
    /* « font-size:.75rem », ou la taille dans le raccourci « font:500 .75rem … ». */
    for (const m of corps.matchAll(/font(?:-size)?:[^;]*?(\d*\.?\d+)(rem|px)/g)) {
      const px = m[1] * (m[2] === 'rem' ? 16 : 1);
      assert.ok(px >= 12, `${f} : ${sel} à ${px.toFixed(1)} px`);
      tailles++;
    }
  }
  assert.ok(tailles > 80, 'les tailles de texte ne sont plus lues : ' + tailles);
  /* Le schéma d'une fiche a 280 unités de large et en occupe 294 px sur un téléphone de 360 px. */
  for (const [, taille] of lire('cotation-video/js/picto.js').matchAll(/(?:font-size="|PETIT = )(\d*\.?\d+)/g)) assert.ok(taille * 294 / 280 >= 12, 'picto.js : ' + taille);
  for (const [, taille] of lire('cotation-video/js/rendu.js').matchAll(/ctx\.font = [^;]*?(\d+)px/g)) assert.ok(+taille >= 12, 'rendu.js : ' + taille);
});

test('cotation vidéo : au doigt, tout ce qui se touche fait 44 px', () => {
  const css = aLecran('cotation-video/css/parcours.css');
  const doigt = blocs(css, /@media \(max-width:1079px\), \(pointer:coarse\)/g);
  assert.equal(doigt.length, 1);
  const hauteur = regles(doigt[0].corps).find(r => /min-height:44px/.test(r.corps)).sel.split(/,\s*/);
  for (const s of ['.bouton', '.bouton.mince', '.segment-bouton', '.langues a', '.methode', '.onglets-panneau button', '.detail-x', 'select', '.case'])
    assert.ok(hauteur.includes(s), s + ' n\'a pas ses 44 px au doigt');
  /* Une règle plus loin dans la feuille l'emporterait. */
  for (const { sel, corps } of regles(css.slice(doigt[0].a))) assert.doesNotMatch(corps, /(min-|max-|^|[;\s])height:\s*([1-3]?\d|4[0-3])px/, sel);
});

test('cotation vidéo : sur une colonne, la fiche d\'un segment s\'ouvre sous l\'image, sans cadre à faire défiler', () => {
  const fiche = regles(aLecran('cotation-video/css/parcours.css')).find(r => r.sel === '.detail.dessous');
  assert.match(fiche.corps, /max-height:none/);
  assert.match(fiche.corps, /overflow:visible/);
  const js = lire('cotation-video/js/app.js');
  assert.match(js, /const UNE_COLONNE = matchMedia\("\(max-width:1079px\), \(max-height:500px\)"\);/);
  assert.match(js, /dessous \? el\.scene\.after\(d\) : el\.scene\.append\(d\)/);
});

test('cotation vidéo : le rapport imprimé avec ses couleurs garde des marges blanches', () => {
  /* Le fond sombre de la page (:root) remplit aussi les marges de la feuille. */
  const imprime = blocs(lire('cotation-video/css/parcours.css'), /@media print/g).map(b => b.corps).join(' ');
  assert.match(imprime, /:root\s*\{[^}]*background:#fff/);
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

test('autoévaluation : la pastille du niveau vit dans l\'en-tête, elle ne flotte jamais sur la liste', () => {
  for (const r of regles(lire('evaluation/evaluation.css'))) {
    if (/\.mini-risque(?![-\w])/.test(r.sel)) assert.doesNotMatch(r.corps, /position:\s*(fixed|absolute)/, r.sel);
  }
  const js = lire('evaluation/evaluation.js');
  assert.match(js, /titre = document\.querySelector\("\.ev-bar \.ev-nom"\)/);
  assert.match(js, /titre\.parentNode\.insertBefore\(b, titre\.nextSibling\)/);
});

test('autoévaluation au téléphone couché : une seule rangée reste collée en haut, le bouton du bas fait 44 px', () => {
  const css = lire('evaluation/evaluation.css'), debut = css.indexOf('@media (max-height:500px) and (min-width:560px){');
  assert.ok(debut > 0, 'pas de mise en page pour le téléphone couché');
  const couche = regles(css.slice(debut + '@media (max-height:500px) and (min-width:560px){'.length));
  const de = sel => couche.find(r => r.sel === sel).corps;
  assert.match(de('.ev-bar'), /top:calc\(env\(safe-area-inset-top,0px\) - var\(--ev-rangee,0px\)\)/);
  assert.match(lire('evaluation/parcours.js'), /setProperty\("--ev-rangee", nav\.offsetTop \+ "px"\)/);
  assert.match(de('.ev-suite-b'), /min-height:44px/);
});
