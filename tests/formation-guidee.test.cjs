/* Formation guidée : le quiz vérifie ce que la personne a compris, rien d'autre.
   Le vrai code des deux langues est exécuté, sans navigateur. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function formation(langue, diapos = true) {
  const nom = langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js';
  const cible = { focus: 0, sel: '' };
  let source = fs.readFileSync(path.join(__dirname, '..', nom), 'utf8');
  source = source.replace(/  if \(document\.readyState !== 'loading'\) init\(\);/, `
    app = globalThis.appEssai;
    globalThis.f = { state, MODULES, steps, go, next, pickSingle, toggleMulti, validateMulti, retryQuiz, moduleScore, allModulesDone,
      renderCustom, renderGeneric };
  if (document.readyState !== 'loading') init();`);
  const app = { innerHTML: '', querySelectorAll: () => [] };
  const minuteries = [];
  const ctx = vm.createContext({
    appEssai: app, console,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: {
      readyState: 'loading', addEventListener() {}, getElementById: () => null, querySelectorAll: () => [],
      querySelector: sel => { cible.sel = sel; return { focus() { cible.focus++; } }; }, documentElement: { scrollTop: 0 }
    },
    window: { confirm: () => true, scrollTo() {} },
    setInterval: () => 1, clearInterval() {}, setTimeout: (f, ms) => { minuteries.push(ms); return 1; }, clearTimeout() {},
    fetch: () => { throw new Error('aucun envoi pendant un essai'); }
  });
  if (diapos) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'diapos.js'), 'utf8'), ctx, { filename: 'diapos.js' });
  vm.runInContext(source, ctx, { filename: nom });
  return { f: ctx.f, app, cible, minuteries };
}
const quizDe = (f, i) => f.steps().findIndex(s => s.kind === 'quiz' && s.mi === i);
/* L'ordre des choix tel que la personne le voit : { question: [index d'origine, …] } */
function ordreAffiche(html) {
  const ordre = {};
  for (const [, q, o] of html.matchAll(/data-q="(\d+)" data-opt="(\d+)"/g)) (ordre[q] = ordre[q] || []).push(+o);
  return ordre;
}
const texte = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/* La longueur ne trahit pas la réponse : la plus longue était la bonne 18 fois sur 25, et la prendre à chaque
   question réussissait les modules 01 et 04 sans rien lire. À égalité de longueur, on compte la réponse juste ;
   une question à plusieurs réponses compte juste aussi : c'est le pire cas. */
for (const langue of ['fr', 'en']) {
  for (const [laquelle, extreme] of [['longue', Math.max], ['courte', Math.min]]) {
    test(`${langue} : choisir toujours la réponse la plus ${laquelle} ne réussit jamais un quiz`, () => {
      const { f } = formation(langue);
      let total = 0, simples = 0;
      f.MODULES.forEach(m => {
        const trouvees = m.quiz.filter(q => !q.multi && q.options[q.answer].length === extreme(...q.options.map(o => o.length))).length;
        const multiples = m.quiz.filter(q => q.multi).length;
        assert.ok(trouvees + multiples < f.moduleScore(m).need, `module ${m.num} : ${trouvees} bonnes réponses sur ${m.quiz.length - multiples} sont les plus ${laquelle}s`);
        total += trouvees; simples += m.quiz.length - multiples;
      });
      assert.equal(simples, 25);
      assert.ok(total <= 9, `${total} sur ${simples} : au hasard, ce serait une fois sur trois`);
    });
  }
}

/* Un vrai titre prend jusqu'à quatre lignes au téléphone : aucun guillemet, deux-points ou « p. » seul au bord d'une ligne,
   et le texte prend la place qui reste sans écraser l'icône (elle tombait à 5 pixels). */
for (const langue of ['fr', 'en']) {
  test(`${langue} : la référence de chaque question se lit bien sur plusieurs lignes`, () => {
    const { f, app } = formation(langue);
    f.MODULES.forEach((m, i) => {
      f.go('viewer', quizDe(f, i));
      m.quiz.forEach((q, qi) => {
        if (!q.multi) return f.pickSingle(m.id, qi, q.answer);
        q.answers.forEach(o => f.toggleMulti(m.id, qi, o)); f.validateMulti(m.id, qi);
      });
      const refs = [...app.innerHTML.matchAll(/<span style="flex:1 1 0;min-width:0">(?:Référence : |Reference: )(.*?)<\/span>/g)].map(r => r[1]);
      assert.equal(refs.length, m.quiz.length, 'module ' + m.num);
      refs.forEach(r => assert.doesNotMatch(r, /« | [»:;!?]|\bp\. /, r));
    });
  });
}

/* « Les oreilles » ou « être payé plus » ne trompaient personne : la bonne réponse se devinait sans lire. */
for (const [langue, zones, evident] of [
  ['fr', { 'épaules': 'Épaules', 'cou': 'Cou / nuque', 'dos': 'Bas du dos', 'genoux': 'Genoux' }, /contagieu|oreilles|bout des doigts|paie/i],
  ['en', { shoulders: 'Shoulders', neck: 'Neck', back: 'Lower back', knees: 'Knees' }, /contagious|\bears\b|tips of the fingers|paycheque/i]]) {
  test(`${langue} : module 01, chaque choix faux est une erreur crédible`, () => {
    const { f } = formation(langue), quiz = f.MODULES[0].quiz;
    assert.doesNotMatch(quiz.flatMap(q => [...q.options]).join(' | '), evident);
    const lecon = texte(f.renderCustom({ custom: 'cZones' })), choix = quiz[1].options.join(' | ');
    for (const [mot, zone] of Object.entries(zones)) {
      assert.ok(choix.includes(mot), mot);
      assert.ok(lecon.includes(zone), `la leçon montre la zone « ${zone} »`);
    }
  });
}

for (const langue of ['fr', 'en']) {
  test(`${langue} : toujours cocher la même place ne réussit jamais un quiz`, () => {
    for (let essai = 0; essai < 25; essai++) {
      const { f, app } = formation(langue);
      f.MODULES.forEach((m, mi) => {
        f.go('viewer', quizDe(f, mi));
        const ordre = ordreAffiche(app.innerHTML);
        for (let place = 0; place < 5; place++) {
          const bons = m.quiz.filter((q, qi) => !q.multi && ordre[qi][place] === q.answer).length;
          assert.ok(bons < f.moduleScore(m).need, `module ${m.num}, place ${place + 1} : ${bons} bonnes réponses`);
        }
      });
    }
  });

  test(`${langue} : tous les choix restent là, et l'ordre ne bouge pas pendant qu'on répond`, () => {
    const { f, app } = formation(langue);
    f.MODULES.forEach((m, mi) => {
      f.go('viewer', quizDe(f, mi));
      const avant = ordreAffiche(app.innerHTML);
      m.quiz.forEach((q, qi) => assert.equal([...avant[qi]].sort((a, b) => a - b).join(), [...q.options.keys()].join()));
      const simple = m.quiz.findIndex(q => !q.multi);
      f.pickSingle(m.id, simple, m.quiz[simple].answer);
      assert.deepEqual(ordreAffiche(app.innerHTML), avant);
      assert.equal(f.moduleScore(m).score, 1, 'la réponse gardée est celle du choix lu');
    });
  });

  test(`${langue} : reprendre un quiz mélange de nouveau les choix`, () => {
    const { f, app } = formation(langue), m = f.MODULES[1];
    f.go('viewer', quizDe(f, 1));
    const vus = new Set();
    for (let i = 0; i < 12; i++) { vus.add(JSON.stringify(ordreAffiche(app.innerHTML))); f.retryQuiz(m.id); }
    assert.ok(vus.size > 6, `${vus.size} ordres différents sur 12`);
  });

  test(`${langue} : la dernière explication reste à l'écran jusqu'à ce que la personne continue`, () => {
    const { f, app, minuteries } = formation(langue);
    f.MODULES.forEach((m, mi) => {
      f.go('viewer', quizDe(f, mi));
      m.quiz.forEach((q, qi) => {
        if (q.multi) { q.answers.forEach(oi => f.toggleMulti(m.id, qi, oi)); f.validateMulti(m.id, qi); }
        else f.pickSingle(m.id, qi, q.answer);
      });
    });
    assert.equal(f.allModulesDone(), true);
    assert.deepEqual(minuteries, [], 'aucune minuterie ne change l\'écran');
    assert.equal(f.state.view, 'viewer');
    assert.ok(app.innerHTML.includes(langue === 'fr' ? 'Continuer vers mon attestation' : 'Continue to my certificate'));
    f.next();
    assert.equal(f.state.view, 'sommaire');
    assert.equal(f.state.certVisible, true);
  });

  test(`${langue} : après chaque étape, le focus va à ce qu'il faut lire`, () => {
    const { f, app, cible } = formation(langue), m = f.MODULES[0];
    f.go('viewer', 0);
    assert.equal(cible.sel, '#fgTitre'); assert.match(app.innerHTML, /<h1 id="fgTitre" tabindex="-1"/);
    f.go('viewer', quizDe(f, 0));
    f.pickSingle(m.id, 2, 0);
    assert.equal(cible.sel, '#fgRetour2'); assert.match(app.innerHTML, /id="fgRetour2" tabindex="-1"/);
    f.go('sommaire');
    assert.equal(cible.sel, '#fgTitre'); assert.match(app.innerHTML, /id="fgTitre" tabindex="-1"/);
  });

  test(`${langue} : le signalement et le choix de pousser sont enseignés avant d'être demandés`, () => {
    const { f, app } = formation(langue);
    const lecons = f.steps().map((s, i) => {
      if (s.kind !== 'notion' || s.module.id !== 'reflexes') return '';
      f.go('viewer', i);
      return texte(app.innerHTML);
    }).join(' ');
    for (const mot of langue === 'fr' ? [/superviseur immédiat/, /inconfort qui revient/, /poids de ton corps/]
                                       : [/immediate supervisor/, /discomfort that keeps coming back/, /body weight/]) assert.match(lecons, mot);
  });
}

test('en : aucune notion ne se réduit à une image en français', () => {
  const { f } = formation('en');
  for (const s of f.steps().filter(x => x.kind === 'notion' && x.notion.custom !== 'cZones')) {
    const corps = texte(s.notion.custom ? f.renderCustom(s.notion) : f.renderGeneric(s.notion));
    assert.ok(corps.length > 60, `${s.notion.id} : ${corps.length} caractères`);
  }
});

/* Réduire l'effort vient avant les pauses et les gestes, avec un exemple de forage. */
for (const [langue, mots, page] of [['fr', ['aide mécanique', 'tiges ou des boyaux'], 'evaluation/'], ['en', ['mechanical aid', 'rods or hoses'], 'evaluation/index.en.html']]) {
  test(`${langue} : la formation apprend à réduire l'effort à la source, puis mène à l'autoévaluation du poste`, () => {
    const { f } = formation(langue);
    const notions = f.MODULES[1].notions.map(n => n.id);
    assert.equal(notions.indexOf('source'), notions.indexOf('controle') - 1);
    const lecon = texte(f.renderCustom(f.MODULES[1].notions.find(n => n.id === 'source')));
    for (const m of mots) assert.ok(lecon.includes(m), m);
    const source = fs.readFileSync(path.join(__dirname, '..', langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js'), 'utf8');
    assert.ok(source.includes(`<a href="${page}"`) && source.includes('recorded ? evalBlock()'));
  });
}

/* Au téléphone, l'anneau n'a de place que pour le pourcentage : « QUIZ VALIDÉS » débordait sur le trait rouge. */
for (const [langue, libelle] of [['fr', 'quiz validés'], ['en', 'quizzes passed']]) {
  test(`${langue} : l'anneau de progression ne contient que le pourcentage, son libellé est dessous`, () => {
    const { f, app } = formation(langue);
    f.go('sommaire');
    const debut = app.innerHTML.indexOf('<div class="fg-ring"'), avant = app.innerHTML.slice(debut, app.innerHTML.indexOf('>' + libelle + '<', debut) + 1);
    assert.ok(debut > 0 && avant.length > 100);
    assert.equal(texte(avant), '0%');
    assert.equal(avant.split('<div').length - avant.split('</div>').length, 1, 'l\'anneau est refermé avant le libellé');
  });
}

/* Quiz terminé : chaque question manquée mène à la leçon qui y répond. */
for (const langue of ['fr', 'en']) {
  test(`${langue} : après un quiz manqué, « À revoir » ouvre les bonnes leçons`, () => {
    const { f, app } = formation(langue);
    const etapes = f.steps();
    f.MODULES.forEach((m, mi) => {
      f.go('viewer', quizDe(f, mi));
      assert.doesNotMatch(app.innerHTML, /data-open="/, 'rien à revoir avant la fin');
      f.state.answers[m.id] = m.quiz.map(q => q.multi ? { sel: [], done: true } : (q.answer + 1) % q.options.length);
      f.go('viewer', quizDe(f, mi));
      const cibles = [...app.innerHTML.matchAll(/data-open="(-?\d+)"/g)].map(x => +x[1]);
      assert.ok(cibles.length >= 2, m.id + ' : ' + cibles.length);
      assert.equal(new Set(cibles).size, cibles.length);
      for (const c of cibles) assert.ok(etapes[c] && etapes[c].kind === 'notion' && etapes[c].mi === mi, m.id + ' étape ' + c);
      f.state.answers[m.id] = m.quiz.map(q => q.multi ? { sel: q.answers.slice(), done: true } : q.answer);
      f.go('viewer', quizDe(f, mi));
      assert.doesNotMatch(app.innerHTML, /data-open="/, 'tout juste : rien à revoir');
    });
  });
}

/* Sur téléphone, le texte d'une diapo en image mesurait 4 à 6 px : chaque leçon l'écrit dans la page (diapos.js). */
const DIAPOS = ['assis', 'disque', 'controle', 'contraignantes', 'principes', 'principe1', 'principe2', 'principe3', 'principe4'];
for (const langue of ['fr', 'en']) {
  test(`${langue} : chaque diapo de leçon est du vrai texte, plus une image à agrandir`, () => {
    const { f } = formation(langue), notions = f.MODULES.flatMap(m => m.notions);
    assert.deepEqual([...notions.filter(n => n.extra === 'diapo').map(n => n.id)], DIAPOS);
    for (const id of DIAPOS) {
      const html = f.renderGeneric(notions.find(n => n.id === id));
      assert.ok(html.startsWith(`<div class="dp dp-${id}">`), id);
      assert.ok(texte(html).length > 200, `${id} : ${texte(html).length} caractères visibles`);
      assert.doesNotMatch(html, /fg-lu|data-zoom/, id);
    }
  });

  test(`${langue} : sans diapos.js (page gardée d'une ancienne version), la leçon dit quand même son message`, () => {
    const { f } = formation(langue, false), notions = f.MODULES.flatMap(m => m.notions);
    for (const id of DIAPOS) {
      const n = notions.find(x => x.id === id), html = f.renderGeneric(n);
      assert.ok(texte(html).length > 60 && !/undefined|<img/.test(html), id);
      for (const p of n.points || n.cards || []) assert.ok(html.includes(p.title), `${id} : ${p.title}`);
    }
  });
}

/* Corps 3D : un message pendant le chargement et en cas d'échec, jamais un cadre vide avec des pastilles empilées. */
for (const [langue, attend, echec] of [['fr', 'Chargement du modèle 3D', 'ne s\'affiche pas'], ['en', 'Loading the 3D model', 'is not showing']]) {
  test(`${langue} : le corps 3D dit s'il charge ou s'il ne s'affiche pas`, () => {
    const { f } = formation(langue);
    assert.match(f.renderCustom({ custom: 'cZones' }), new RegExp('id="corps3dEtat" role="status">' + attend));
    const source = fs.readFileSync(path.join(__dirname, '..', langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js'), 'utf8');
    const code = /  function etatModele\(pret\) \{[\s\S]*?\n  \}/.exec(source)[0];
    const msg = { hidden: false, textContent: attend }, classes = {};
    const etat = new Function('document', code + '; return etatModele;')({
      querySelector: () => ({ classList: { toggle: (c, oui) => { classes[c] = oui; } } }), getElementById: () => msg
    });
    etat(true); assert.deepEqual([classes['mv-ready'], msg.hidden], [true, true]);
    etat(false); assert.deepEqual([classes['mv-ready'], msg.hidden], [false, false]); assert.ok(msg.textContent.includes(echec));
  });
}

for (const [langue, debut] of [['fr', 'À la fin, tu sauras'], ['en', 'By the end, you will know']]) {
  test(`${langue} : chaque module s'ouvre sur ce que la personne saura faire`, () => {
    const { f, app } = formation(langue);
    f.steps().forEach((s, i) => {
      f.go('viewer', i);
      assert.equal(texte(app.innerHTML).includes(debut), s.kind === 'notion' && s.ni === 0, 'étape ' + i);
    });
  });
}

/* Au téléphone, la liste des 11 niveaux dépasse l'écran : le détail s'ouvre sous le niveau choisi. */
for (const langue of ['fr', 'en']) {
  test(`${langue} : échelle de l'effort, le détail suit le niveau choisi`, () => {
    const { f } = formation(langue), borg = { id: 'borg', extra: 'borg' };
    for (const n of [0, 7, 10]) {
      f.state.borgSel = n;
      const html = f.renderGeneric(borg), ici = html.indexOf('id="borgDetail"');
      assert.equal(html.split('id="borgDetail"').length, 2, 'un seul détail');
      assert.ok(html.indexOf(`data-borg="${n}"`) < ici && (n === 10 || ici < html.indexOf(`data-borg="${n + 1}"`)), 'niveau ' + n);
      assert.match(html, new RegExp(`data-borg="${n}" aria-expanded="true"`));
      assert.equal((html.match(/aria-expanded="true"/g) || []).length, 1);
    }
  });

  test(`${langue} : échelle de l'effort, le détail est annoncé au lecteur d'écran`, () => {
    const { f } = formation(langue), src = fs.readFileSync(path.join(__dirname, '..', langue === 'fr' ? 'formation-guidee.js' : 'formation-guidee.en.js'), 'utf8');
    for (const n of [null, 4]) { f.state.borgSel = n; assert.match(f.renderGeneric({ id: 'borg', extra: 'borg' }), /<div id="borgDetail" aria-live="polite">/); }
    const code = src.slice(src.indexOf('  function pickBorg(n) {')), place = code.indexOf('ligne.after(det)'), ecrit = code.indexOf('det.innerHTML = borgDetail()');
    assert.ok(place > 0 && place < ecrit, 'le texte arrive une fois la zone en place, sinon rien n\'est dit');
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'formation-parcours.css'), 'utf8'), /#borgDetail:empty\{display:none/);
  });

  test(`${langue} : le quiz dit combien de bonnes réponses il faut, sans pourcentage`, () => {
    const { f, app } = formation(langue);
    f.MODULES.forEach((m, mi) => {
      f.go('viewer', quizDe(f, mi));
      const s = f.moduleScore(m), debut = texte(app.innerHTML);
      assert.ok(debut.includes(langue === 'fr' ? `${s.need} bonnes réponses sur ${s.total}` : `${s.need} correct answers out of ${s.total}`), m.id);
      assert.doesNotMatch(debut, /80 %/, m.id);
    });
  });

  test(`${langue} : la diapo d'ouverture des principes nomme les 4 règles qui suivent`, () => {
    const { f } = formation(langue), notions = f.MODULES.flatMap(m => m.notions);
    const html = f.renderGeneric(notions.find(n => n.id === 'principes'));
    const regles = [...html.matchAll(/<li><img [^>]*><span>([^<]+)<\/span><\/li>/g)].map(m => m[1]);
    assert.deepEqual(regles, ['principe1', 'principe2', 'principe3', 'principe4'].map(id => notions.find(n => n.id === id).title));
  });
}

test('un corps 3D qui ne vient pas ne laisse pas de cadre vide au-dessus de la liste', () => {
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'formation-parcours.css'), 'utf8'), /\.corps-3d\.mv-absent\{display:none!important\}/);
  for (const nom of ['formation-guidee.js', 'formation-guidee.en.js']) assert.match(fs.readFileSync(path.join(__dirname, '..', nom), 'utf8'), /classList\.toggle\('mv-absent', !pret\)/, nom);
});

/* En-tête du site mesuré : 123 px jusqu'à 640 px de large, 103 px jusqu'à 980, 77 px au-delà. */
test('la barre du module se colle sous l\'en-tête, jamais dessous à moitié', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'formation-parcours.css'), 'utf8');
  assert.match(css, /\.fg-barre-fixe\{position:sticky;top:77px\}/);
  assert.match(css, /max-width:980px\)\{\.fg-barre-fixe\{top:103px\}/);
  assert.match(css, /max-width:640px\),\(max-height:520px\)\{\.fg-barre-fixe\{position:static\}/);
  assert.match(css, /max-height:520px\)\{\.fg-header\{position:relative\}/, 'téléphone couché : l\'en-tête (103 px sur 360) défile avec la page');
  for (const nom of ['formation-guidee.js', 'formation-guidee.en.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', nom), 'utf8');
    assert.equal(src.split('class="fg-barre-fixe"').length, 2, nom); assert.doesNotMatch(src, /position:sticky;top:59px/, nom);
  }
});

/* Caché mais encore en place, le reste de la page donnait trois feuilles blanches avant l'attestation. */
test('imprimer l\'attestation : le reste de la page sort de la feuille, FR et EN', () => {
  for (const nom of ['formation-guidee.html', 'formation-guidee.en.html']) {
    const css = /@media print \{([\s\S]*?)\n  \}/.exec(fs.readFileSync(path.join(__dirname, '..', nom), 'utf8'))[1];
    assert.match(css, /body:has\(#certDoc\) \*:not\(:has\(#certDoc\)\):not\(#certDoc\):not\(#certDoc \*\) \{ display: none !important; \}/, nom);
    assert.doesNotMatch(css, /visibility|position: absolute/, nom);
  }
});
