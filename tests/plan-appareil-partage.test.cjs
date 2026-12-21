// Plan d'action : reconnaître une correction de nom d'un changement de travailleur.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'evaluation', 'plan.js'), 'utf8');
const corps = /function memePersonne\(p, q\) \{[\s\S]*?\n  \}/.exec(source)[0];
const meme = new Function(corps + '; return memePersonne;')();
const n = (name, employeeId = '') => ({ name, employeeId });

test('nom corrigé ou complété : le même plan est mis à jour', () => {
  for (const [a, b] of [['Jean Trembley', 'jean tremblay'], ['J Tremblay', 'Jean Tremblay'], ['Tremblay, Jean', 'Jean Tremblay'], ['Hélène Côté', 'Helene Cote'], ['', 'Jean Tremblay'], ['Jean Tremblay', '']])
    assert.equal(meme(n(a), n(b)), true, a + ' / ' + b);
  assert.equal(meme(n('Jean Tremblay'), n('Jean Tremblay', 'rec1')), true);
});

test('autre travailleur : un nouveau plan, celui du précédent est conservé', () => {
  for (const [a, b] of [['Alice Gagnon', 'Bruno Roy'], ['Jean Tremblay', 'Marc Tremblay'], ['Luc Roy', 'Marie Roy']])
    assert.equal(meme(n(a), n(b)), false, a + ' / ' + b);
  assert.equal(meme(n('Jean Tremblay', 'rec1'), n('Jean Tremblay', 'rec2')), false);
});
