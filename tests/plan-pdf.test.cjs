/* PDF du plan remis au superviseur : chaque nom et chaque mesure tapée s'y lit. Vrai plan.js et vrai jsPDF. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, lignesPDF } = require('./page-simulee.cjs');

async function pdf(lang, nom, mesures) {
  const lignes = [], a = app({ lang, vraiPDF: true, repondre: async (url, q) => { if (q.method === 'POST') { lignes.push(JSON.parse(q.body)); return { ok: true, id: 'rec1', pdf: true }; } return url.endsWith('/employes') ? { ok: true, employes: [] } : { plans: true }; } });
  await a.calme(); a.cocher('s-efforts'); a.ecrireNom(nom); mesures.forEach(a.ajouterMesure); await a.enregistrer();
  assert.equal(lignes.length, 1, a.envoi());
  return { envoye: lignes[0], lignes: lignesPDF(lignes[0].pdf) };
}

for (const lang of ['fr', 'en']) {
  test(lang + ' : lettres et signes hors de l\'alphabet occidental : un équivalent simple, jamais des signes illisibles', async () => {
    const { envoye, lignes } = await pdf(lang, 'Nguyễn Văn Đạt', ['Rallonge de clé → 60 cm', 'Charge ≤ 23 kg', 'Demander un banc 👍🏽 vite', 'Voir Łukasz Żak, Ömer Yıldız']);
    const texte = lignes.join('\n');
    for (const attendu of ['Nguyen Van Dat', 'Rallonge de clé -> 60 cm', 'Charge <= 23 kg', 'Demander un banc vite', 'Voir Lukasz Zak, Ömer Yildiz']) assert.ok(texte.includes(attendu), attendu + '\n' + texte);
    assert.doesNotMatch(texte, /[ÅØÜ]|"d/);
    assert.equal(envoye.name, 'Nguyễn Văn Đạt', 'le nom complet reste dans la ligne transmise');
    assert.equal(envoye.mesures[0].t, 'Rallonge de clé → 60 cm');
  });

  test(lang + ' : le français, ses guillemets et ses ligatures ne changent pas', async () => {
    const phrase = 'Hélène Côté-Lœuvre dit « ça va », 20 €… l’œil, ½ tour';
    const { lignes } = await pdf(lang, 'Hélène Côté-Lœuvre', [phrase]);
    assert.ok(lignes.some(l => l.includes('Hélène Côté-Lœuvre'))); assert.ok(lignes.join(' ').includes(phrase), lignes.join('\n'));
  });
}

/* Le PDF anglais écrivait « Priority 1 : », avec l'espace du français. */
for (const [lang, attendu] of [['fr', 'Priorité 1 : Efforts importants'], ['en', 'Priority 1: Efforts importants']]) {
  test(lang + ' : les deux-points du PDF suivent la règle de la langue', async () => {
    const { lignes } = await pdf(lang, 'Alice Tremblay', ['Palan']);
    assert.ok(lignes.some(l => l.startsWith(attendu)), lignes.join('\n'));
    if (lang === 'en') for (const l of lignes) assert.doesNotMatch(l, / :/, l);
  });
}

test('un nom dans un autre alphabet ne casse pas le PDF', async () => {
  const { envoye, lignes } = await pdf('fr', 'Иван Петров', ['Chariot']);
  assert.ok(lignes.some(l => l.includes('???? ??????'))); assert.equal(envoye.name, 'Иван Петров');
});
