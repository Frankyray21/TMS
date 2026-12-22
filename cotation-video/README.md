# Cotation ergonomique vidéo

Coter une posture de travail en **REBA**, en **RULA** ou selon l'**équation
révisée du NIOSH**, à partir d'une vidéo, automatiquement, sans que la vidéo
quitte le poste.

Une vidéo entre, une cote par image en sort, plus la synthèse de la séquence :
posture habituelle, pire instant, temps passé dans chaque niveau de risque,
segment qui pèse le plus lourd.

| Méthode | Portée | Échelle | Pour quoi |
|---|---|---|---|
| **REBA** | corps entier | 1–15, 5 niveaux | Manutention, efforts, postures debout |
| **RULA** | membre supérieur | 1–7, 4 niveaux | Postes assis, travail de précision, gestes répétés |
| **NIOSH** | levage | poids admissible et indice | Soulever une charge : quel poids la tâche autorise |

Les deux sont calculées à chaque image : basculer de l'une à l'autre ne relance
rien. RULA plafonne sa cote de force à 10 kg — un avis le signale quand la
charge déclarée dépasse ce seuil.

**Outil distinct du site de formation TMS.** Il est publié avec le site
(`.github/workflows/deploy-pages.yml` ne l'exclut pas) et lié au bas
de l'accueil, en français et en anglais, avec la mention « bêta ». Il n'entre pas
dans le cache hors ligne du site : il demande du réseau.

### En français et en anglais

`index.html` et `index.en.html` sont jumelles. Tous les textes sont dans
`js/textes.js`, une ligne par texte avec ses deux langues ; le calcul, lui,
n'existe qu'une fois. Changer de langue (FR / EN en haut) réécrit les mots sur
place : la vidéo, l'analyse et le contexte saisi restent.

Pour changer un texte ou la page : modifier `js/textes.js` ou `index.html`, puis

```bash
node outils/pages.mjs             # remplit index.html et refait index.en.html
node --test tests/textes.test.mjs # mêmes clés, mêmes pages, rien d'oublié
```

---

## Faire tourner

Il faut un serveur HTTP : le navigateur refuse de charger des modules et du
WebAssembly depuis `file://`.

```bash
npx http-server -p 8080        # ou : python3 -m http.server 8080
```

Puis ouvrir `http://localhost:8080/`. L'outil s'ouvre sur une **démonstration**
— un cycle de levage fabriqué — pour montrer ce qu'il produit avant même de
charger un fichier. Les postures y sont simulées, l'interface le dit.

### Le squelette est cliquable

Cliquer un segment ouvre sa fiche : l'angle mesuré, la cote et sa décomposition
(base, puis chaque majoration avec sa cause chiffrée — « torsion 28° (+1) »), et
la règle publiée qui s'applique. L'os cliqué reçoit un halo, pour que la fiche
se rattache à quelque chose plutôt que de flotter. Sur un téléphone ou une tablette,
l'image est trop petite pour la contenir : la fiche s'ouvre dessous, en pleine largeur.

La fiche porte aussi une **échelle des bandes d'angle** : chaque plage colorée
avec sa cote, les seuils chiffrés, et un repère sur la valeur mesurée. Une règle
écrite dit « au-delà de 20° » ; l'échelle montre où tombe le 28° relevé. Les
bandes sont celles que les fonctions de cotation appliquent réellement, pas une
paraphrase — et chaque bande porte son chiffre, la couleur ne voyageant jamais
seule.

Un membre du côté non coté le dit explicitement : REBA et RULA s'appliquent à un
côté à la fois, et afficher une valeur pour l'autre reviendrait à inventer une
mesure.

C'est là que l'outil cesse d'être une boîte noire : chaque chiffre affiché se
remonte jusqu'à sa règle.

### Le rapport

Le bouton **Rapport PDF** remplit un document et lance l'impression : le
navigateur sait produire un PDF, inutile d'embarquer une bibliothèque pour
refaire ça moins bien. Le document contient l'identification du poste, l'image
du pire instant avec son squelette, les trois lectures, la synthèse de la
séquence, la décomposition segment par segment, le bloc NIOSH quand un levage
est repéré, et un pied qui rappelle **tous** les renseignements déclarés, les réglages
d'analyse, les limites de la méthode et les trois références.

L'image est reconstruite en pleine résolution : on se replace sur le pire
instant, on dessine la vidéo puis le squelette sur un canevas hors écran, et la
lecture reprend là où elle était.

### Combien de temps dure une analyse

L'outil relève une image tous les `1/échantillonnage` de seconde de vidéo, et
chaque relevé coûte un déplacement plus une inférence :

    images = durée de la vidéo × échantillonnage (6/s par défaut)
    temps  = images × coût par image

Le coût par image dépend entièrement de la machine. Mesuré sur un rendu
**logiciel, sans GPU** — le pire cas : **720 ms par image**. Sur une machine
avec accélération graphique, comptez plutôt 60 à 150 ms.

| Vidéo | Images à 6/s | Machine ordinaire (estimation) | Sans GPU (mesuré) |
|---|---|---|---|
| 15 s | 90 | ~10 s | ~1 min |
| 30 s | 180 | ~20 s | ~2 min |
| 60 s | 360 | ~40 s | ~4 min |

Ajouter, à la première utilisation seulement, le téléchargement du modèle (9 Mo)
et une à trois secondes d'initialisation.

**Le levier, c'est l'échantillonnage** (réglages d'analyse, 2 à 15 images/s).
Le diviser par deux divise le temps par deux. Six images par seconde conviennent
à un cycle de levage ; deux suffisent pour une tâche statique.

### Ce que montre l'analyse pendant qu'elle tourne

Quatre étapes affichées en permanence — moteur, modèle, analyse, cotation — avec
la barre d'avancement de l'étape en cours. Quand l'avancement n'est pas mesurable
(chargement du moteur, préparation du détecteur), la barre défile au lieu de
rester à zéro : une barre figée donne l'impression d'un blocage.

Le **téléchargement du modèle** est le plus long à la première utilisation,
9 Mo. MediaPipe sait le charger depuis une URL mais sans rien rapporter ; on lit
donc le flux nous-mêmes pour afficher les octets reçus, et on passe le résultat
en `modelAssetBuffer`. Le fichier est ensuite **conservé dans le cache du
navigateur** : les analyses suivantes affichent « Modèle chargé depuis le
cache » et démarrent aussitôt.

Pendant le parcours de la vidéo : position dans la vidéo, images cotées, images
sans détection, et temps restant estimé.

### Mode hors ligne

Par défaut le moteur de pose est chargé depuis un CDN public. Pour un site sans
réseau — ce qui est le cas courant sous terre :

```bash
bash outils/telecharger-modeles.sh        # ~18 Mo dans vendor/
```

L'outil détecte `vendor/` au chargement et bascule tout seul. Plus aucune
requête ne sort. Le dossier n'est pas versionné : chaque poste le régénère.

---

## Ce que fait la chaîne

```
                          ┌ angles articulaires → REBA / RULA → synthèse
vidéo → estimation de pose ┤   (angles.js)          (reba, rula)
        (pose.js)          └ distances du levage  → NIOSH
                               (mesures.js)          (niosh.js)
```

| Fichier | Rôle |
|---|---|
| `js/reba.js` | **Le modèle REBA.** Tables A, B, C de la méthode publiée, cotation par segment, niveaux de risque, synthèse de séquence. Aucune dépendance, aucun DOM. |
| `js/rula.js` | **Le modèle RULA.** Même contrat, tables et majorations propres à la méthode. |
| `js/niosh.js` | **L'équation révisée du NIOSH.** Les six multiplicateurs, la table des fréquences, le poids limite recommandé et l'indice de levage. |
| `js/mesures.js` | Les distances du levage — hauteur des mains, éloignement de la charge, angle d'asymétrie — en centimètres, étalonnées sur la taille du travailleur. |
| `js/angles.js` | Géométrie : des 33 repères 3D aux angles du tronc, du cou, des genoux, du bras, du coude et du poignet. |
| `js/priorite.js` | « À corriger en premier » : refait le calcul en remettant au repos un seul élément à la fois, et classe ceux qui font le plus baisser le score. Aucune règle ajoutée aux méthodes. |
| `js/declare.js` | Tout ce que l'observateur a déclaré, en mots, pour le pied du rapport. |
| `js/pose.js` | La seule dépendance à MediaPipe. Changer de détecteur ne toucherait que ce fichier. |
| `js/analyse.js` | Parcours de la vidéo, lissage, cotation, recotation. |
| `js/rendu.js` | Squelette coloré, jauge, chronologie. |
| `js/demo.js` | Le cycle de levage simulé de l'écran d'accueil. |
| `js/app.js` | Interface. Ne contient aucune règle de cotation. |
| `js/textes.js` | Tous les textes, en français et en anglais, et l'écriture des nombres. |
| `outils/pages.mjs` | Remplit `index.html` et refait `index.en.html`. |

### Les trois lectures ensemble — mais pas de score composite

Le panneau ouvre sur les trois verdicts côte à côte, chacun sur **son** échelle,
avec une mention de pertinence. Cliquer une ligne ouvre le détail de la méthode.

Il n'y a délibérément **aucun indice combiné**, pour trois raisons :

- Les échelles ne sont pas commensurables. REBA va de 1 à 15, RULA de 1 à 7, et
  l'indice NIOSH est un *ratio* sans borne supérieure — un 2,4 signifie « 2,4 fois
  la charge admissible », pas « 2,4 sur 10 ».
- REBA et RULA se recouvrent : les deux notent la posture à partir des **mêmes
  angles**. Les additionner compterait le tronc et le bras deux fois.
- Chaque méthode est validée séparément, avec ses propres seuils d'action. Un
  score maison perdrait ce qui fait leur valeur : la traçabilité jusqu'à une
  publication.

Le désaccord entre les trois est l'information utile. RULA qui sature dit « ce
n'est pas ma question » ; NIOSH qui pointe la distance horizontale dit *quoi
corriger*, ce que REBA ne dit pas.

Le poids de la charge est un fait physique unique : les curseurs de REBA et de
NIOSH sont liés, il ne se saisit pas deux fois.

### REBA et RULA sont calculées à chaque image

Ce ne sont que des lectures de tables : basculer de l'une à l'autre ne relance ni
la détection ni le calcul des angles. L'export JSON contient les deux cotes, pour
que le fichier reste exploitable si l'on change d'avis sur la méthode après coup.

Un avis prévient quand la méthode choisie ne convient pas à la tâche : RULA
plafonne sa cote de force au-delà de 10 kg, elle sature donc sur une manutention
de charge et cesse d'y discriminer.

### NIOSH ne cote pas une image, mais un levage

REBA et RULA notent une posture instantanée. NIOSH répond à une autre question :
quel poids cette tâche autorise-t-elle ? Il porte donc sur un levage entier,
entre une saisie et une dépose, et il a besoin de distances en centimètres — à
quelle distance du corps la charge est prise, à quelle hauteur, de combien elle
monte, sous quel angle de torsion.

C'est précisément ce qui se mesure au galon, accroupi à côté du poste, en
interrompant le travail. Le squelette 3D les donne sans rien interrompre :
l'outil propose les deux instants (mains au plus bas, mains au plus haut),
préremplit H, V et A, et laisse tout corriger à la main. La chronologie bascule
alors sur la hauteur des mains, avec le repère des 75 cm — la hauteur où le
multiplicateur vertical vaut 1.

**Étalonnage.** Les repères « monde » de MediaPipe sont métriques mais
approximatifs. Déclarer la taille du travailleur donne un facteur d'échelle,
calculé sur la **somme des segments** (pied, jambe, cuisse, tronc) et non sur une
hauteur mesurée verticalement : cette dernière s'effondre dès que le sujet se
penche, et le facteur se mettrait à varier d'une image à l'autre sur la même
personne.

### Le lissage porte sur les angles, jamais sur les cotes

Les tables REBA ne sont pas linéaires : moyenner des cotes produirait un
chiffre qui ne correspond à aucune posture réelle. La médiane glissante
s'applique donc aux angles, avant cotation, et les seuils booléens (torsion,
inclinaison) sont réévalués ensuite.

---

## Les tests

```bash
node --test tests/*.test.mjs   # tout, depuis le dossier de l'outil
```

`tables-publiees.test.mjs` compare **case par case** les tables REBA, RULA et NIOSH
aux feuilles publiées, recopiées à part du code, puis refait deux cas à la main et
les deux premiers exemples du guide NIOSH 94-110.

`niosh.test.mjs` vérifie chaque multiplicateur **aux bornes de son domaine**, là
où la méthode bascule à zéro, plus un levage complet calculé à la main.

`reba.test.mjs` et `rula.test.mjs` vérifient chaque cotation élémentaire, des cas
complets cotés à la main (pour RULA : un poste assis prolongé, un travail au-dessus
de la tête, une manutention), et la **monotonie de toutes les tables** — c'est ce
dernier contrôle qui attrape une coquille de recopie qu'aucun cas isolé ne
révélerait.

`analyse.test.mjs` parcourt des vidéos simulées : une vidéo illisible, ou lue en
partie, ne doit jamais passer pour une analyse complète.

`jambes.test.mjs` vérifie qu'une personne accroupie n'est jamais prise pour une
personne assise, et que la position déclarée par l'observateur l'emporte.

`angles.test.mjs` fabrique des squelettes dont les angles sont connus d'avance
et vérifie que le calcul les retrouve, y compris que **tourner le sujet devant
la caméra ne change pas ses angles**.

---

## Ce que la cote couvre, et ce qu'elle ne couvre pas

**Mesuré depuis l'image** — angles du tronc, du cou, des genoux ; élévation et
abduction du bras, flexion du coude ; torsion et inclinaison, par seuil.

**Saisi par l'opérateur** — la charge, la qualité de la prise, la position des
jambes quand l'image la lit mal, le dos appuyé d'une personne assise (RULA),
l'épaule haussée, le bras soutenu, la
pronosupination de l'avant-bras (RULA), le caractère statique / répété /
instable de l'activité, la fréquence et la durée de la tâche (NIOSH). Les méthodes en ont besoin, aucune image ne les
contient. L'interface les demande explicitement plutôt que de les supposer :
elles peuvent à elles seules faire passer une cote de 7 à 13.

**Hors de portée de la méthode** — vibrations, froid, état du sol, fatigue,
sommeil, douleur déjà présente, expérience au poste, organisation du travail.
Une cotation posturale ne remplace pas une analyse de poste.

### Mesuré sur cinq photos réelles

Le raccordement à MediaPipe a été exercé sur cinq images de postes réels
(cadrages serrés, issus d'une vidéo publicitaire). Résultats, à paramètres
neutres — sans charge, bonne prise, activité non majorée :

| Scène | REBA | Ce que ça apprend |
|---|---|---|
| Traction d'un transpalette | **aucune détection** | Sujet coupé au bord du cadre : rien n'est détecté du tout |
| Saisie d'une caisse sur palette | 7 | Le cas le plus contraignant des quatre détectés |
| Port de la caisse contre le corps | 3 | Correctement identifié comme le plus faible |
| Vissage à l'établi | 5 | |
| Chargement d'un coffre à bagages | 5 | Surcoté : le tronc est lu en extension 30°, le poignet à −50° |

Le classement se tient — le port contre le corps ressort le plus bas, la saisie
le plus haut — mais deux choses ont dû être corrigées pour y arriver, et une
troisième reste ouverte (voir ci-dessous).

**Le cadrage décide de tout.** Sur quatre des cinq images, la visibilité des
jambes tombait sous 0,3 : le détecteur extrapolait des genoux fléchis à 74–87°
pour des gens debout, ce qui gonflait chaque cote d'un ou deux points sans que
rien ne le signale. C'est corrigé — les jambes hors cadre ne sont plus cotées
mais laissées à l'opérateur — et ça reste la première cause d'erreur.

### Limites connues

- **Le poignet est la cote la moins fiable.** Trois repères de main ne suffisent
  pas à mesurer une flexion au degré près. À corriger à l'œil quand elle compte.
  Les −50° et −30° relevés plus haut sur des mains à peu près droites venaient
  surtout du calcul, corrigé depuis : flexion et déviation y étaient échangées, et
  la longueur de l'avant-bras gonflait l'angle (10° se lisait 35°).
- **Le cou, tête droite.** L'oreille est devant l'épaule même quand la tête est droite.
  Relevé avec le moteur de l'outil sur 16 personnes, tête jugée droite à l'œil : 13° en
  moyenne, de −1 à 21° (15 photos d'essai publiques d'outils de vision, et la photo du
  principe 1). L'outil retire donc 10°. Il ne compte une extension que si le visage se lève
  aussi : la ligne de la bouche aux yeux, 13° en moyenne sur les mêmes personnes.
  Ces 16 têtes droites reçoivent le score 1 de RULA 15 fois, contre 4 sans la correction.
  Renversées de 20° par calcul, elles comptent toutes en extension, contre 5. Entre 10 et 15°
  vers l'arrière, près d'une sur deux passe encore pour droite : à corriger à l'œil quand le cou compte.
  Les tables de REBA et de RULA ne changent pas.
- **Le tronc peut être lu en extension à tort** quand le visage est de trois
  quarts ou partiellement masqué : le sens « avant » est déduit du nez et des
  oreilles, et devient fragile si la tête est tournée.
- **Inclinaison de côté.** Elle se mesure à mi-chemin entre la ligne des épaules et celle
  des hanches. Les épaules tournent avec le dos : seules, elles faisaient voir une
  inclinaison dès qu'une personne penchée se tordait. Les hanches seules tremblent trop de
  profil. Dos penché de plus de 60°, une inclinaison de 20° peut encore passer inaperçue.
  Vérifié sur des squelettes calculés : aucune vidéo d'une personne à la fois penchée et
  tordue n'a encore servi d'essai.
- **Jambes hors cadre ou mal vues.** Elles ne sont plus cotées depuis des repères
  extrapolés : l'outil les compte debout, le dit, et demande leur position. De profil, une
  jambe cache l'autre : celle qu'on voit en entier suffit pour mesurer le genou, et l'appui
  sur un seul pied ne se juge que si on voit les deux. Filmer le corps entier reste
  préférable de loin.
- **Assis ou accroupi ?** Dans les deux cas, les hanches sont à la hauteur des genoux,
  et l'image ne montre pas toujours le siège. L'outil regarde où tombe le poids du
  corps (parts du poids par segment : Winter, *Biomechanics and Motor Control of Human
  Movement*, table 4.1). Loin derrière les pieds, un siège le porte : assis. Sinon :
  accroupi, qui cote plus haut. Il pose ensuite la question, et la réponse l'emporte.
  La position choisie dans « Contexte de la tâche » l'emporte aussi, jambes visibles ou
  non. Pieds avancés sur des pédales, le genou ne plie que de 30 à 60° : la question se pose
  aussi. Vérifié sur des squelettes calculés, sur l'image du site qui montre une personne
  accroupie (`images/posture_p2.webp`), et sur six vues de personnes assises (photos d'essai
  publiques) : cinq lues assises, une manquée, vue de face, genoux vers la caméra. Aucune photo
  de conducteur, pieds sur les pédales, n'a encore servi d'essai.
- **RULA, dos appuyé.** Le tronc à 1 suppose une personne assise et bien soutenue. L'image
  ne montre pas l'appui : une case le déclare, sinon le tronc est coté selon son angle.
- **Un seul sujet à la fois.** S'il y a deux personnes dans le cadre, une seule est
  suivie. L'outil prévient quand le squelette saute d'une personne à l'autre
  (`sautsDePersonne`, `js/analyse.js`), ou quand il en trouve deux sur une photo.
  Il ne voit pas tout : deux personnes côte à côte peuvent passer sans avis.
- **Le parcours se fait par déplacements, pas en lecture.** La lecture semblait
  naturelle, mais `requestVideoFrameCallback` ne se déclenche que lorsqu'une
  image est *présentée à l'écran* : il se tait dans un onglet en arrière-plan ou
  quand rien ne compose la vidéo, et l'analyse reste bloquée sans fin. Le
  déplacement est déterministe, fonctionne en arrière-plan, et sa durée ne
  dépend que de la vitesse d'inférence.
- **Une seule caméra.** Les angles hors du plan de la caméra sont les moins
  précis. Filmer de trois quarts plutôt que de face ou de dos.

### Protocole de tournage

C'est la variable qui pèse le plus sur la justesse, avant tout réglage :

1. **Le corps entier dans le cadre**, pieds compris, pendant tout le geste.
2. **De trois quarts**, ni de face ni de profil strict : une flexion du tronc
   est invisible de face, une abduction l'est de profil.
3. **Une seule personne** dans le champ, ou la plus proche nettement détachée.
4. **Caméra fixe**, à hauteur de hanche, à 3–5 m.
5. **Le cycle complet**, du départ au retour : c'est le pic qui compte, et il
   dure souvent moins d'une seconde.
- **Le tronc, la tête et le poignet « droits » ont une tolérance de 5°.** REBA et RULA donnent 1
  au tronc droit sans chiffrer l'écart, et comptent le cou en extension dès qu'il part en arrière.
  RULA donne 1 au poignet droit, là aussi sans chiffre. Sur une image, l'angle ne tombe jamais à 0° pile.
  Les deux méthodes appliquent donc la même limite ; c'est un choix de l'outil,
  pas un seuil publié.
- **L'épaule haussée (+1) et le bras soutenu (−1)** ne sont pas détectés. REBA et RULA
  les comptent toutes les deux : deux cases du contexte les déclarent, le score suit.
- Les images où le tronc ou le bras évalué sont masqués sont **écartées et comptées**, jamais
  silencieusement ignorées : le nombre s'affiche sous la chronologie.

### Sur le code couleur

L'échelle vert–jaune–orange–rouge est le code le moins accessible qui soit :
l'écart mesuré entre l'orange et le jaune tombe à ΔE 0,6 en vision deutéranope,
et le rouge et l'orange ne sont séparés que de 6,1 en vision normale. Chaque
élément coloré de l'interface porte donc aussi son chiffre ou son nom. À
conserver si l'interface évolue.

---

## Confidentialité

Rien n'est téléversé. La vidéo est lue par le navigateur depuis le disque, le
modèle tourne en local, aucune image ne sort du poste. En mode hors ligne il
n'y a même plus de requête réseau du tout. C'est ce qui rend l'outil utilisable
sur des enregistrements de travailleurs identifiables.

Filmer un travailleur reste un traitement de renseignements personnels :
consentement, finalité et durée de conservation se règlent en amont de l'outil.

---

## Référence

Waters, T. R., Putz-Anderson, V., Garg, A. et Fine, L. J. (1993). *Revised NIOSH
equation for the design and evaluation of manual lifting tasks*. Ergonomics,
36(7), 749–776.

Hignett, S. et McAtamney, L. (2000). *Rapid Entire Body Assessment (REBA)*.
Applied Ergonomics, 31(2), 201–205.

McAtamney, L. et Corlett, E. N. (1993). *RULA: a survey method for the
investigation of work-related upper limb disorders*. Applied Ergonomics,
24(2), 91–99.

Estimation de pose : MediaPipe Pose Landmarker (Google), 33 repères 3D.
