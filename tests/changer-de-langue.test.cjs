/* Changer de langue garde la personne sur la même page. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RACINE = path.join(__dirname, '..');
const pages = fs.readdirSync(RACINE).filter(f => /\.html$/.test(f) && !/-design\.html$/.test(f));

for (const page of pages) {
  const html = fs.readFileSync(path.join(RACINE, page), 'utf8');
  const nav = /<nav class="langswitch"[\s\S]*?<\/nav>/.exec(html);
  if (!nav) continue;
  test(page + ' : FR et EN ouvrent la page jumelle', () => {
    const fr = page.replace(/\.en\.html$/, '.html'), en = fr.replace(/\.html$/, '.en.html');
    const liens = Object.fromEntries([...nav[0].matchAll(/<a[^>]*href="([^"]+)" lang="(fr|en)"/g)].map(m => [m[2], m[1]]));
    assert.deepEqual(liens, { fr, en });
    assert.ok(fs.existsSync(path.join(RACINE, fr)) && fs.existsSync(path.join(RACINE, en)));
  });
}
