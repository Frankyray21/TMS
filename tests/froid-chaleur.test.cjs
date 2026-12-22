/* Le froid et la chaleur ont chacun leur case : qui travaille au chaud lit des conseils pour la chaleur.
   Le résultat (score) reste celui d'avant. Vrais app.js, app.en.js et evaluation/plan.js. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { page, app, lignesPDF, RACINE } = require('./page-simulee.cjs');

/* Le vrai calcul et le vrai bilan de la page, avec ses vraies cases */
function evaluation(lang) {
  const p = page({ lang }), d = p.document, creer = d.createElement;
  d.createElement = t => {
    const e = creer(t);
    if (t === 'label') Object.defineProperty(e, 'innerHTML', { set(h) { for (const m of h.matchAll(/<(\w+) (?:type|class)='(\w+)'>/g)) { const f = creer(m[1]); if (m[1] === 'span') f.className = m[2]; e.appendChild(f); } } });
    return e;
  };
  ['form-sim', 'arc-niveau', 'aiguille', 'score-valeur', 'score-niveau', 'sim-combo', 'sim-zones', 'sim-bilan', 'sim-voir-bilan'].forEach(id => { const e = creer('div'); e.id = id; d.body.appendChild(e); });
  const src = fs.readFileSync(path.join(RACINE, lang === 'en' ? 'app.en.js' : 'app.js'), 'utf8');
  const entre = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
  const lire = code => vm.runInContext(code, p.window);
  lire('var RM = true, voileSim = null; const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);' +
    entre('const DETAILS', '/* ====') .replace(/$/, '\n') + entre('function elem(', '\n}\n') + '\n}\n');
  lire(entre('const formSim = ', 'formSim.addEventListener("change"'));
  return {
    items: lire('SIM_ITEMS'),
    cocher(...cles) {
      d.querySelectorAll('input').forEach(i => { i.checked = cles.includes(i.dataset.cle); });
      lire('calculerSim()');
      return { score: Number(d.getElementById('score-valeur').textContent), bilan: d.getElementById('sim-bilan').textContent, eval: p.window.TMS_EVAL };
    }
  };
}

const MOTS = {
  fr: { froid: /froid|réchauff|échauffe-toi|poignets/i, chaud: /chaleur|chaud|hydrate/i, chaleur: ['La chaleur t\'épuise', 'Hydrate-toi souvent', '7 à 14 jours'], blancs: /doigts blancs/i, ancien: /courants d'air ou chaleur/i },
  en: { froid: /\bcold\b|warm|wrists/i, chaud: /\bheat\b|drink water/i, chaleur: ['Heat wears you out', 'Drink water often', '7 to 14 days'], blancs: /white finger/i, ancien: /drafts or excessive heat/i }
};

for (const lang of ['fr', 'en']) {
  const mots = MOTS[lang];

  test(`${lang} : la chaleur a ses conseils, le froid a les siens, sans mélange`, () => {
    const e = evaluation(lang), chaleur = e.cocher('s-chaleur'), froid = e.cocher('s-froid');
    mots.chaleur.forEach(t => assert.ok(chaleur.bilan.includes(t), t + '\n' + chaleur.bilan));
    assert.doesNotMatch(chaleur.bilan, mots.froid);
    assert.doesNotMatch(froid.bilan, mots.chaud);
    assert.match(froid.bilan, mots.froid);
    assert.deepEqual([...froid.eval.zones], ['poignets-mains']);
    assert.deepEqual([...chaleur.eval.zones], [], 'la chaleur ne vise pas les mains');
  });

  test(`${lang} : les doigts blancs (vibrations et froid) ne sortent plus pour la chaleur`, () => {
    const e = evaluation(lang);
    assert.match(e.cocher('s-vibrations', 's-froid').bilan, mots.blancs);
    const chaleur = e.cocher('s-vibrations', 's-chaleur');
    assert.equal(chaleur.eval.coches.length, 2);
    assert.doesNotMatch(chaleur.bilan, mots.blancs);
  });

  test(`${lang} : le résultat ne bouge pas, la température compte une fois`, () => {
    const e = evaluation(lang), score = (...c) => e.cocher(...c).score;
    assert.equal(score('s-froid'), 2); assert.equal(score('s-chaleur'), 2); assert.equal(score('s-froid', 's-chaleur'), 2);
    for (const temperature of [['s-froid'], ['s-chaleur'], ['s-froid', 's-chaleur']]) assert.equal(score('s-efforts', ...temperature), 11);
    assert.equal(score(...e.items.map(i => i.cle)), 100);
    /* 33 points au total, comme quand le froid et la chaleur partageaient une case */
    e.items.forEach(i => assert.equal(score(i.cle), Math.round(i.poids / (33 * 1.3) * 100), i.cle));
  });

  test(`${lang} : le plan et son PDF proposent les mesures de la bonne case`, async () => {
    const libelles = Object.fromEntries(evaluation(lang).items.map(i => [i.cle, i.libelle])), recus = [];
    const a = app({ lang, cases: libelles, vraiPDF: true, repondre: async (url, q) => { if (q.method === 'POST') recus.push(JSON.parse(q.body)); return q.method === 'POST' ? { ok: true, id: 'rec1', pdf: true } : url.endsWith('/employes') ? { ok: true, employes: [] } : { plans: true }; } });
    await a.calme(); a.cocher('s-chaleur');
    const plan = a.document.getElementById('planApp').textContent;
    assert.ok(plan.includes(mots.chaleur[1]) && plan.includes(mots.chaleur[2]), plan);
    assert.doesNotMatch(plan, mots.froid);
    a.mesures(); a.ecrireNom('Alice Tremblay'); await a.enregistrer();
    const pdf = lignesPDF(recus[0].pdf).join(' ');
    assert.ok(pdf.includes(libelles['s-chaleur']) && pdf.includes(mots.chaleur[1]), pdf);
    assert.doesNotMatch(pdf, mots.froid);
  });

  test(`${lang} : un plan déjà enregistré garde ses mesures, rangées sous la bonne case`, async () => {
    const froid = lang === 'en' ? 'Warm up before effort.' : 'Échauffe-toi avant l\'effort.';
    const chaud = lang === 'en' ? 'Drink water often in the heat.' : 'Hydrate-toi souvent à la chaleur.';
    const garde = [{ t: froid, qui: 0, quand: 0, perso: false }, { t: chaud, qui: 1, quand: 2, perso: false }, { t: 'Ma mesure', qui: 0, quand: 0, perso: true }];
    const stockage = new Map([['tms-plan-' + lang, JSON.stringify({ 's-froid': garde })], ['tms-eval-activite', String(Date.now())]]);
    const a = app({ lang, stockage, cases: { 's-froid': 'F', 's-chaleur': 'C' } });
    await a.calme(); a.cocher('s-chaleur', 's-froid'); a.ecrireNom('Alice Tremblay');
    assert.ok(a.window.TMS_PLAN.contient('s-froid', froid) && a.window.TMS_PLAN.contient('s-froid', 'Ma mesure'));
    assert.ok(a.window.TMS_PLAN.contient('s-chaleur', chaud));
    assert.ok(!a.window.TMS_PLAN.contient('s-froid', chaud));
  });
}

test('les deux langues ont les mêmes cases, et l\'ancien libellé n\'est plus nulle part', () => {
  const cases = lang => evaluation(lang).items.map(i => [i.cle, i.poids, i.cat, i.facteur, ...i.fiches].join(' ')).join('\n');
  assert.equal(cases('fr'), cases('en'));
  for (const f of ['app.js', 'app.en.js', ...fs.readdirSync(RACINE).filter(f => f.endsWith('.html')), 'evaluation/index.html', 'evaluation/index.en.html']) {
    const s = fs.readFileSync(path.join(RACINE, f), 'utf8');
    assert.doesNotMatch(s, MOTS.fr.ancien, f); assert.doesNotMatch(s, MOTS.en.ancien, f);
  }
});
