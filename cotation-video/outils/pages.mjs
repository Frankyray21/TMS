/* Remplit index.html (français) et refait index.en.html (anglais) depuis js/textes.js.

   node outils/pages.mjs

   index.html est la seule page à modifier à la main. Les deux pages restent jumelles : mêmes
   identifiants, même structure, mêmes scripts. tests/textes.test.mjs refait les deux pages en
   mémoire et échoue si l'une d'elles a été oubliée. */

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { choisirLangue, langue, t } from "../js/textes.js";

const FR = new URL("../index.html", import.meta.url);
const EN = new URL("../index.en.html", import.meta.url);
const enAttribut = s => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** La page dans une langue, à partir de n'importe laquelle des deux. */
export function ecrirePage(html, l) {
  const avant = langue();
  choisirLangue(l);
  try {
    return html
      .replace(/<html lang="\w+">/, `<html lang="${l}">`)
      .replace(/var cur="\w+";/, `var cur="${l}";`)
      .replace(/<a (?:class="on" aria-current="true" )?(href="[^"]*" lang="(\w+)")/g,
        (tout, reste, lien) => `<a ${lien === l ? 'class="on" aria-current="true" ' : ""}${reste}`)
      .replace(/(<(\w+)\b[^>]*\sdata-t="([^"]+)"[^>]*>)[\s\S]*?(<\/\2>)/g,
        (tout, debut, balise, cle, fin) => debut + t(cle) + fin)
      .replace(/<\w+\b[^>]*\sdata-t-attr="([^"]+)"[^>]*>/g, (debut, paires) => paires.split(";").reduce((d, paire) => {
        const [attribut, cle] = paire.split(":");
        return d.replace(new RegExp(`(\\s${attribut}=)"[^"]*"`), (tout, nom) => `${nom}"${enAttribut(t(cle))}"`);
      }, debut));
  } finally { choisirLangue(avant); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = await readFile(FR, "utf8");
  await writeFile(FR, ecrirePage(source, "fr"));
  await writeFile(EN, ecrirePage(source, "en"));
  console.log("index.html et index.en.html à jour");
}
