/* Quiz de la formation guidée : ce qu'il compte juste ou faux tient devant une source reconnue. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const bloc = (f, debut, fin) => { const s = lire(f), i = s.indexOf(debut); assert.ok(i >= 0, f + ' : ' + debut); return s.slice(i, s.indexOf(fin, i) + fin.length); };
const modules = f => new Function(bloc(f, 'var MODULES = [', '\n  ];') + 'return MODULES;')();
const GUIDEE = { fr: 'formation-guidee.js', en: 'formation-guidee.en.js' };

/* « 2 à 3 heures » était compté faux avant un quart de nuit, alors que le NIOSH décrit cette longue sieste de
   l'après-midi comme utile (formation « Work hours », module 7, page « Before Nights »). À la pause, 20 à 30 minutes :
   au bout d'une heure environ, on se réveille en plein sommeil profond (même module, « Nap Duration » et « Sleep Inertia »).
   SFMT 2012 : moins de 30 minutes, avant le poste ou aux pauses. */
const SIESTE = {
  fr: { app: 'app.js', pause: /à la pause/i, courte: /20 à 30 min/, longue: /L'après-midi d'avant une nuit, une sieste plus longue aide aussi, si tu as le temps de bien te réveiller\./, conseillee: /[23] h|deux|trois|90|1 h 30/i },
  en: { app: 'app.en.js', pause: /at break time/i, courte: /20 to 30 min/, longue: /In the afternoon before a night shift, a longer nap helps too, if you have time to wake up fully\./, conseillee: /[23] h|two|three|90|1\.5/i }
};
for (const langue of ['fr', 'en']) {
  const s = SIESTE[langue], q = modules(GUIDEE[langue]).find(m => m.id === 'sommeil').quiz[4];

  test(langue + ' : sieste, la question porte sur la pause, et aucun choix faux n\'est une durée conseillée ailleurs', () => {
    assert.match(q.q, s.pause);
    assert.match(q.options[q.answer], s.courte);
    q.options.forEach((o, i) => { if (i !== q.answer) assert.doesNotMatch(o, s.conseillee, o); });
  });

  test(langue + ' : sieste, le quiz, la leçon et la base disent la même chose, pour la pause et pour l\'après-midi', () => {
    const fiche = new Function(bloc(GUIDEE[langue], 'var NUIT = [', '\n  ];') + 'return NUIT;')().find(c => s.courte.test(c.text));
    const base = (bloc(s.app, '    quarts:{t:"', '</ul>"}').match(/<li>[^•]*?<\/li>/g) || []).find(l => s.courte.test(l));
    for (const [ou, texte] of [['quiz', q.explain], ['leçon', fiche && fiche.text], ['base', base]]) {
      assert.ok(texte, ou);
      assert.match(texte, s.courte, ou);
      assert.match(texte, s.longue, ou);
    }
    for (const texte of [fiche.text, base]) assert.match(texte, s.pause);
  });
}
