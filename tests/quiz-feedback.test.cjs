// Retours de quiz : rien de perdu pendant un envoi, rien de mélangé entre deux travailleurs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'quiz-feedback.js'), 'utf8');

function banc(data, { refuse = false } = {}) {
  const ecoute = {}, envois = [];
  const note = { textContent: '' }, champ = { value: '', classList: { contains: c => c === 'qfb-comment' } };
  const attrs = { 'data-qfb-key': 'fg:m1:0', 'data-qfb-q': 'Question ?' };
  const noeud = {
    getAttribute: k => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, innerHTML: '',
    querySelector: s => s === '.qfb-comment' ? champ : note, querySelectorAll: () => []
  };
  champ.closest = () => noeud;
  const bouton = v => ({ closest: s => s === '.qfb' ? noeud : bouton(v), getAttribute: () => v });
  const window = { addEventListener() {} };
  const ctx = vm.createContext({
    window, console, AbortController, setTimeout: () => 0, clearTimeout() {},
    localStorage: { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => { if (refuse) throw new Error('mémoire pleine'); data.set(k, String(v)); } },
    MutationObserver: class { observe() {} },
    fetch: (url, o) => new Promise(ok => envois.push({ corps: JSON.parse(o.body), repondre: (x = true) => ok({ ok: x }) })),
    document: {
      documentElement: { getAttribute: () => 'fr' }, readyState: 'complete', body: {},
      querySelectorAll: s => s.includes(':not(') && !attrs['data-qfb-ready'] ? [noeud] : [],
      addEventListener: (t, f) => { ecoute[t] = f; }
    }
  });
  vm.runInContext(source, ctx);
  return { envois, noeud, note,
    voter: v => ecoute.click({ target: bouton(v), preventDefault() {} }),
    commenter: t => { champ.value = t; ecoute.blur({ target: champ }); } };
}
const tours = async () => { for (let i = 0; i < 12; i++) await null; await new Promise(r => setImmediate(r)); };
const session = nom => JSON.stringify({ name: nom, empId: '' });

test('un commentaire écrit pendant l\'envoi du pouce est envoyé lui aussi', async () => {
  const b = banc(new Map());
  b.voter('down'); b.commenter('Réponse ambiguë');
  assert.equal(b.envois.length, 1);
  b.envois[0].repondre(); await tours();
  assert.equal(b.envois.length, 2);
  assert.equal(b.envois[1].corps.comment, 'Réponse ambiguë');
  assert.equal(b.envois[1].corps.voteId, b.envois[0].corps.voteId);
});

test('un retour en attente part sous le nom de son auteur, pas du travailleur suivant', async () => {
  const data = new Map([['tms_session', session('Alice Test')]]);
  const a = banc(data); a.voter('up'); a.commenter('Note d\'Alice');
  a.envois[0].repondre(false); await tours();
  data.set('tms_session', session('Bruno Test')); data.set('tms_session_epoch', 'suivant');
  const b = banc(data);
  assert.doesNotMatch(b.noeud.innerHTML, /Alice/);
  assert.equal(b.envois[0].corps.authorName, 'Alice Test');
  b.voter('down');
  b.envois[0].repondre(); await tours();
  const dernier = b.envois.at(-1).corps;
  assert.equal(dernier.authorName, 'Bruno Test'); assert.equal(dernier.rating, 'down');
  assert.notEqual(dernier.voteId, b.envois[0].corps.voteId);
  assert.equal(dernier.comment, '');
});

test('hors ligne, un envoi raté ne repart pas en boucle', async () => {
  const b = banc(new Map());
  b.voter('up'); b.envois[0].repondre(false); await tours();
  assert.equal(b.envois.length, 1);
});

test('un retour donné le soir au Québec garde la date du jour, pas celle du lendemain', async () => {
  const fuseau = process.env.TZ;
  process.env.TZ = 'America/Toronto';
  try {
    /* 22 décembre à 02 h 30 UTC : il est encore 21 h 30, le 21, au Québec */
    const b = banc(new Map([['tms_qfb', JSON.stringify({ q: { key: 'q', rating: 'up', ts: '2026-12-22T02:30:00.000Z', vid: 'v1' } })]]));
    assert.equal(b.envois[0].corps.date, '2026-12-21');
  } finally { if (fuseau === undefined) delete process.env.TZ; else process.env.TZ = fuseau; }
});

test('mémoire pleine : le retour part quand même, et la page ne dit pas « enregistré » avant', async () => {
  const b = banc(new Map(), { refuse: true });
  b.voter('down');
  assert.equal(b.envois.length, 1, 'le retour est envoyé depuis la page');
  assert.match(b.note.textContent, /Pas encore envoyé/);
  b.commenter('Réponse ambiguë');
  assert.match(b.note.textContent, /Pas encore envoyé/);
  b.envois[0].repondre(); await tours();
  assert.equal(b.envois[1].corps.comment, 'Réponse ambiguë', 'la version modifiée pendant l\'envoi part aussi');
  assert.equal(b.envois[1].corps.voteId, b.envois[0].corps.voteId);
  b.envois[1].repondre(); await tours();
  assert.equal(b.envois.length, 2);
});

test('commentaire sans pouce : la page le dit au lieu d\'annoncer un envoi', async () => {
  const b = banc(new Map());
  b.commenter('Question mal écrite');
  assert.equal(b.envois.length, 0);
  assert.match(b.note.textContent, /Choisis aussi/);
  b.voter('down');
  assert.equal(b.envois[0].corps.comment, 'Question mal écrite');
});
