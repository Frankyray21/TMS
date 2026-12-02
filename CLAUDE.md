# Consignes pour Claude — site Prévention des TMS

## Publication : automatique sur `main`

Le propriétaire du dépôt autorise **la publication automatique sur `main`**, sans
redemander à chaque fois. Après chaque changement terminé et vérifié :

1. Lancer les tests depuis la racine ; ils doivent tous passer :
   `node --test tests/*.test.cjs tests/*.test.mjs cotation-video/tests/*.test.mjs`
2. Committer sur la branche de travail de la session, puis la pousser.
3. Fusionner dans `main` avec `git merge --no-ff`, message **« Publier : … »**
   (convention du dépôt), puis pousser `main`.
4. Suivre les déploiements déclenchés par `main` jusqu'au bout et en donner le
   résultat :
   - **GitHub Pages** : workflow « Déployer sur GitHub Pages ». Une erreur
     passagère de GitHub à l'étape « Déployer » (« Fetching artifact metadata
     failed… re-run ») se relance avec `rerun-failed-jobs`.
   - **Worker Cloudflare `attestations-tms`** (check « Workers Builds ») : se
     redéploie tout seul depuis `worker/worker.js` à chaque push sur `main`.

Ne jamais publier un changement dont un test échoue, et le dire. Ne jamais
réécrire l'historique de `main` ni forcer un push.

## Hors ligne : exigence permanente

Le site et l'app « Autoévaluation TMS » (`evaluation/`) sont utilisés sous terre,
sans réseau. Tout nouveau fichier servi (page, script, style, image, bibliothèque
dans `vendor/`) doit être ajouté aux listes `PAGES` ou `CORE` de `sw.js`, puis
vérifié hors ligne dans le navigateur : une visite en ligne, puis réseau coupé,
aucune requête en échec. Le cache est versionné automatiquement au déploiement
(hash du commit).

## Autres repères

- **Parité FR / EN** : chaque page et chaque texte existe dans les deux langues
  (`*.html` / `*.en.html`, `app.js` / `app.en.js`).
- **App autonome `evaluation/`** : pages avec `<base href="../">` (toutes les
  adresses se résolvent depuis la racine du site). La logique de l'évaluation
  reste dans `app.js` / `app.en.js` ; l'app lit l'évaluation en cours via
  `window.TMS_EVAL` et l'événement `tms:evaluation`.
- **Airtable** : base « Formations », jamais appelée directement depuis le
  navigateur ; tout passe par le Worker (`worker/worker.js`, voir
  `worker/README.md`). Ne pas écrire de données de test dans la vraie base :
  tester avec un Worker ou un Airtable simulés.
- **Design** : voir `DESIGN.md` et `PRODUCT.md`. Mise en page vérifiée sur
  téléphone, tablette (le schéma des facteurs garde ses cercles dès 660 px) et
  ordinateur.
