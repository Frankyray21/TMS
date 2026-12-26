/* Diapos écrites dans la page (diapos.js) : du vrai texte dans les deux langues, un dessin sans aucun mot.
   Avant, la formation en anglais montrait 9 diapos en français. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../diapos.js');

const racine = path.join(__dirname, '..');
const lire = nom => fs.readFileSync(path.join(racine, nom), 'utf8');
const IDS = Object.keys(D.TEXTES.fr);
const texte = html => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const images = html => [...html.matchAll(/<img class="[^"]*" src="([^"]+)" width="(\d+)" height="(\d+)" alt="([^"]*)"/g)].map(m => ({ src: m[1], l: +m[2], h: +m[3], alt: m[4] }));
const ANCIENNES = ['posture_intro.jpg', 'posture_p1.webp', 'posture_p2.webp', 'posture_p3.webp', 'posture_p4.webp', 'posture_positions-angles.jpg',
  'pression_disque.jpg', 'travail_statique.jpg', 'moyens_controle.webp'];

/* Largeur et hauteur écrites dans un WebP (VP8, VP8L ou VP8X). */
function taille(nom) {
  const b = fs.readFileSync(path.join(racine, nom)), type = b.toString('latin1', 12, 16);
  if (type === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (type === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
  return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
}

test('les deux langues ont les mêmes 9 diapos, les mêmes dessins, et autant d\'éléments', () => {
  assert.equal(IDS.length, 9);
  assert.deepEqual(Object.keys(D.TEXTES.en), IDS);
  const forme = html => html.replace(/>[^<]+</g, '><').replace(/ alt="[^"]*"/g, '');
  for (const id of IDS) assert.equal(forme(D.html(id, 'en')), forme(D.html(id, 'fr')), id);
});

test('fr : au « tu » ; en : aucun mot français ; jamais de tiret long', () => {
  for (const id of IDS) {
    const fr = D.html(id, 'fr'), en = D.html(id, 'en');
    assert.doesNotMatch(texte(fr), /\b(vous|votre|vos)\b/i, id);
    for (const h of [fr, en]) assert.doesNotMatch(h, /[—–]|undefined/, id);
    assert.doesNotMatch(texte(en) + ' ' + images(en).map(i => i.alt).join(' '), /[éèêàçùœ]|\b(le|la|les|des|une|dos|du|et|avec|pieds|corps|zone de)\b/i, id);
  }
});

test('chaque dessin existe, garde ses proportions, a un texte de remplacement et marche sous terre', () => {
  const sw = lire('sw.js'), core = sw.slice(0, sw.indexOf('const PAGES')), pages = sw.slice(sw.indexOf('const PAGES'), sw.indexOf('Télécharger hors ligne'));
  for (const id of IDS) for (const l of ['fr', 'en']) for (const i of images(D.html(id, l))) {
    assert.deepEqual(taille(i.src), [i.l, i.h], i.src);
    assert.ok(core.includes(`"${i.src}"`), `${i.src} absent de CORE`);
    if (id !== 'principes') assert.ok(i.alt.length > 20, `${id} (${l}) : ${i.src}`); // principes : le mot est juste sous le dessin
  }
  assert.ok(core.includes('"diapos.js"') && pages.includes('"diapos.js"'));
  for (const nom of ['formation-guidee.html', 'formation-guidee.en.html'])
    assert.match(lire(nom), /<script src="diapos\.js" defer><\/script>\n<script src="formation-guidee(\.en)?\.js" defer>/, nom);
});

test('les pages de la base et du parcours portent exactement le même HTML que la formation', () => {
  const attendu = { 'partie-2': ['disque', 'controle'], 'formation-2': ['disque', 'controle'],
    'partie-5': ['contraignantes', 'principe1', 'principe2', 'principe3', 'principe4'], 'formation-5': ['contraignantes', 'principe1', 'principe2', 'principe3', 'principe4'] };
  for (const [page, ids] of Object.entries(attendu)) for (const l of ['fr', 'en']) {
    const nom = page + (l === 'en' ? '.en' : '') + '.html', blocs = [...lire(nom).matchAll(/<div class="reveal">(<div class="dp dp-(\w+)">.*)<\/div>$/gm)];
    assert.deepEqual(blocs.map(b => b[2]), ids, nom);
    for (const [, html, id] of blocs) assert.ok([D.html(id, l, 'h4'), D.html(id, l, 'h4', true)].includes(html), `${nom} : ${id} n'est plus à jour avec diapos.js`);
  }
});

test('plus aucune page servie ne montre une ancienne diapo en français', () => {
  const servis = fs.readdirSync(racine).filter(f => /\.(html|js|css)$/.test(f) && f !== 'formation-guidee-design.html');
  for (const nom of servis) for (const vieille of ANCIENNES) assert.ok(!lire(nom).includes('images/' + vieille), `${nom} : ${vieille}`);
  /* Celle-ci écrivait l'ancienne règle des micro-pauses (« 15 à 30 secondes, 3 à 4 fois par heure ») : elle ne part plus en ligne du tout. */
  assert.ok(!fs.existsSync(path.join(racine, 'images', 'moyens_controle.webp')), 'image à l\'ancienne règle encore publiée');
});

/* Images où des mots français sont dessinés. Les pages anglaises prennent leur jumelle « _en ». */
const MOTS_DESSINES = ['info_micro_ab.jpg', 'sd_compression.jpg', 'sd_tubes_statique.jpg', 'sd_tubes_dynamique.jpg', 'sd_circulation.jpg', 'zones_corps.webp'];
const tailleJpeg = nom => { const b = fs.readFileSync(path.join(racine, nom)); for (let i = 2; i < b.length;) { if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } };

test('en : aucune page ni aucun script ne sert une image à mots français ; la jumelle anglaise a le même format et marche sous terre', () => {
  const anglais = ['', 'evaluation/'].flatMap(d => fs.readdirSync(path.join(racine, d)).filter(f => /\.en\.(html|js)$/.test(f)).map(f => d + f)), core = lire('sw.js');
  assert.ok(anglais.length > 12);
  for (const nom of anglais) for (const i of MOTS_DESSINES) assert.ok(!lire(nom).replace(/\/\*[\s\S]*?\*\//g, '').includes('images/' + i), `${nom} : ${i}`);
  for (const i of MOTS_DESSINES) {
    const en = i.replace('.', '_en.');
    assert.ok(core.includes(`"images/${en}"`), en + ' absent de la liste hors ligne');
    if (/jpg$/.test(i)) assert.deepEqual(tailleJpeg('images/' + en), tailleJpeg('images/' + i), en);
  }
});

test('bilan de l\'app : la diapo des positions est en vrai texte, avec les équivalents de charge dans les deux langues', () => {
  const bilan = lire('evaluation/bilan.js');
  assert.ok(!bilan.includes('images/'), 'plus de diapo en image');
  for (const l of ['fr', 'en']) assert.equal(D.html('contraignantes', l, 'h4').split('dp-note')[0].split('<h4').length, 2, 'la première note est celle de « Bras trop loin » : la charge se lit juste avant');
  assert.match(bilan, /TMSDiapos\.html\("contraignantes", EN \? "en" : "fr", "h4"\)/);
  const charges = [...bilan.matchAll(/charge: (\{.*\}),/g)].map(m => new Function('return ' + m[1])());
  assert.equal(charges.length, 2);
  for (const c of charges) assert.deepEqual([c.t, ...c.l.flat(), c.n].join(' ').match(/\d+/g), ['10', '8', '10', '16', '20', '24', '30']);
  assert.doesNotMatch(JSON.stringify(charges[0]), /[éèêàç]| po\b/); assert.match(charges[1].l[0][0], / po de l'épaule$/);
  for (const p of ['evaluation/index.html', 'evaluation/index.en.html']) assert.match(lire(p), /<script src="diapos\.js" defer><\/script>\n<script src="evaluation\/bilan\.js" defer>/, p);
});

test('bilan de l\'app : les trois étapes de la douleur n\'ont pas d\'échelle en semaines, et la troisième dit la même chose que la fiche « Agir tôt »', () => {
  const bilan = lire('evaluation/bilan.js').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(bilan, /semaine|week|bl-chrono-axe/i);
  const etapes = [...bilan.matchAll(/etapes: (\[\[.*\]\]),/g)].map(m => JSON.parse(m[1]));
  assert.deepEqual(etapes.map(e => e.length), [3, 3]);
  for (const [app, e, stade] of [['app.en.js', etapes[0], 'Stage 3'], ['app.js', etapes[1], 'Stade 3']]) {
    const fiche = lire(app).match(new RegExp('"' + stade + ' ?: (.*)\\."'))[1];
    assert.ok(fiche.endsWith(', ' + e[2][1]), `${app} : « ${fiche} » et « ${e[2][1]} »`);
  }
});
