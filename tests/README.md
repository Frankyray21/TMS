# Tests des parcours TMS

Depuis la racine du dépôt, avec Node.js 22 ou supérieur :

```sh
node --test tests/*.test.cjs tests/*.test.mjs cotation-video/tests/*.test.mjs
```

Les tests des attestations et des sessions utilisent uniquement un stockage et
un transport simulés. Aucun nom, commentaire ou tracé de signature n’est envoyé
au service réel. Les hooks de test des scripts autonomes sont injectés en
mémoire par les tests, jamais exposés par le site.

Couverture : navigation FR/EN et liens historiques, reprise notion/quiz,
seuil de réussite, transmission explicite, absence de signature, incertitude
réseau, reçus, annulation, identité, stockage indisponible et poste partagé.
Les tests existants de calcul et de géométrie restent inchangés.

## Contrôles navigateur avant publication

- FR et EN à 360, 390, 768 et 1440 px, avec un nom long.
- Déplacement au clavier, langue et panneau de session accessibles.
- Notion puis rechargement, reprise exacte et changement de langue.
- Formulaire d’attestation : signature vide refusée ; un changement de nom
  exige un nouveau tracé ; statut reçu conservé après rechargement.
- Réseau simulé : hors ligne sans POST, puis une seule ligne au retour du réseau,
  au nom de la personne qui a signé, même après un changement de travailleur ;
  réponse perdue ; signature non confirmée distincte d’un succès complet ; double
  clic et changement de travailleur pendant un envoi.
- Tous les POST sont interceptés par le banc d’essai ; ne jamais tester en
  soumettant des données réelles sur le site de production.

## Limites explicites

Une attestation signée puis transmise par la personne est gardée sur l'appareil
jusqu'à la confirmation du service (`file()` dans `formation-attestation.js`,
rangement IndexedDB `tms-attestations`). Elle contient la signature et la copie
en image. Elle part toute seule quand une page du site est ouverte avec du
réseau, même si l'appareil a changé de mains, puis elle est effacée. Une
signature tracée mais pas transmise reste seulement dans l'onglet. localStorage
ne contient jamais le tracé (`tests/attestation-file.test.cjs`). Sans IndexedDB
(certaines navigations privées), il faut garder la page ouverte pour transmettre.

Une réponse perdue peut correspondre à un enregistrement déjà fait. Le renvoi
est sans danger : le Worker reconnaît le même nom, la même date, le même score
et la même personne, et rend la ligne existante (`tests/worker-doublon.test.mjs`).
Le navigateur garde donc la date du premier essai. Limite : si le premier envoi
est encore en cours d’écriture au moment du renvoi, deux lignes restent possibles.
Annuler un appel ne retire pas une attestation déjà reçue par le service.

L'ancien parcours (`formation.html`, `formation-2` à `-5`) reste accessible, hors du
plan du site. Il ne délivre plus d'attestation et renvoie vers la formation guidée.
Ses validations restent sur l'appareil ; elles ne sont pas transférées vers les quiz
de la formation guidée (`tests/formation-classique.test.cjs`).

Le bouton Retour du téléphone passe par `retour.js`, chargé par les pages qui ont une
fenêtre : il ferme la fenêtre du dessus, puis revient à la notion d'avant, puis au
sommaire, puis quitte. Une nouvelle fenêtre s'ajoute à sa liste `FENETRES`
(`tests/retour.test.cjs`, avec un historique simulé). À essayer aussi dans un vrai
navigateur : deux Retour rapides, puis Avancer. Puis avec un serveur lent (3 s par
fichier) : toucher un lien, ouvrir le menu et le fermer en attendant. La page demandée
doit arriver. Reculer dans l'historique annule un changement de page en attente, et
Playwright attend la fin d'un changement de page avant de toucher : passer par
`page.touchscreen`.
