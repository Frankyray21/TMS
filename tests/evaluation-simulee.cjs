/* L'autoévaluation pour les essais : le vrai calcul et le vrai bilan de app.js (ou app.en.js), avec ses vraies cases.
   Pas un essai lui-même (son nom ne finit pas par .test.cjs). */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { page, RACINE } = require('./page-simulee.cjs');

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
    combos: lire('SIM_COMBOS'),
    details: lire('DETAILS'),
    cocher(...cles) {
      d.querySelectorAll('input').forEach(i => { i.checked = cles.includes(i.dataset.cle); });
      lire('calculerSim()');
      const texte = id => d.getElementById(id).textContent;
      return { score: Number(texte('score-valeur')), niveau: texte('score-niveau'), raison: texte('sim-combo'), bilan: texte('sim-bilan'), eval: p.window.TMS_EVAL };
    }
  };
}

module.exports = { evaluation };
