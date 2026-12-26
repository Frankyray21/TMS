/* Formation guidée — SPA autonome (reproduction de la maquette de design).
   Thème sombre, 5 modules (notions + quiz 80 %), accès libre, attestation
   nominative imprimable + envoi au Worker Cloudflare (Airtable). Réutilise
   styles.css (.lead, .alert, .icards, .corps-3d, .evo3, …). */
(function () {
  'use strict';

  var ATTEST_ENDPOINT = 'https://attestations-tms.frankyray-21.workers.dev';
  var MODEL_SRC = 'models/corps-anatomie-mobile.glb';
  var K_PROG = 'tms_form_progress', K_ANS = 'tms_form_answers', K_NAME = 'tms_form_name', K_ZONES = 'tms_form_zones', K_TIMES = 'tms_form_times', K_APPR = 'tms_fg_apprec';
  // Shared FR/EN resume record: { version: 1, stepKey: 'module/notion' | 'module/quiz', visited: ['module/notion'] }.
  // A visited topic is not a passed quiz; certification still requires the existing 80% score.
  var K_RESUME = 'tms_fg_resume';
  // clés propres à la formation GUIDÉE : ne partagent plus 'tms_form_sent' avec formation.js
  // (sinon l'attestation guidée n'était jamais envoyée si la formation classique l'avait été le même jour)
  var K_SENT = 'tms_fg_sent', K_PEND = 'tms_fg_pending';

  /* ---------------- DONNÉES ---------------- */
  var MODULES = [
    { id: 'comprendre', num: '01', title: 'Comprendre les TMS',
      notions: [
        { id: 'intro', title: "Qu'est-ce qu'un TMS ?", custom: 'cIntro' },
        { id: 'zones', title: 'Les zones du corps touchées', custom: 'cZones' },
        { id: 'types', title: 'Les types de TMS', custom: 'cTypes' },
        { id: 'facteurs', title: 'Les facteurs de risque', custom: 'cFacteurs' },
        { id: 'evolution', title: "L'évolution de la douleur", custom: 'cEvolution' }
      ],
      quiz: [
        { q: "Un TMS, dans la plupart des cas, c'est…", options: ["Un accident soudain, arrivé d'un seul coup", "Une atteinte qui s'installe peu à peu", "Une courbature normale, qui passe toute seule"], answer: 1,
          explain: "Un TMS vient rarement d'un seul geste, et ce n'est pas une simple courbature. Il s'installe peu à peu, quand l'effort demandé dépasse ce que le corps peut récupérer.", ref: "CNESST, « Troubles musculosquelettiques : une démarche simple de prévention » (2019)" },
        { q: "Quelle zone du corps est la plus souvent touchée chez les travailleurs ?", options: ["Les épaules et le cou", "Le bas du dos", "Les genoux"], answer: 1,
          explain: "Le bas du dos est de loin la zone la plus touchée (lombalgie). La manutention, les postures contraignantes et les efforts répétés s'y concentrent.", ref: "INSPQ, « Les troubles musculo-squelettiques reconnus par la CNESST de 2010 à 2012 » (2021), p. 10 et 11" },
        { q: "Parmi ces atteintes, laquelle est un TMS ?", options: ["Une tendinite à l'épaule", "Une fracture après une chute", "Une coupure à la main"], answer: 0,
          explain: "Tendinite, bursite, lombalgie et syndrome du canal carpien sont des TMS. Une fracture ou une coupure est une lésion accidentelle, pas un TMS.", ref: "INSPQ, « Les troubles musculo-squelettiques liés au travail : un fardeau humain et économique évitable » (2021)" },
        { q: "Le syndrome du canal carpien correspond à…", options: ["Une inflammation du genou qui reste plié", "Une compression du nerf médian au poignet", "Une douleur au cou qui dure longtemps"], answer: 1,
          explain: "Au poignet, le nerf médian passe dans un canal étroit. Les gestes répétés et les postures forcées le compriment. La main fourmille et perd de la force.", ref: "CCHST, « Syndrome du canal carpien » (2024)" },
        { q: "Pourquoi faut-il agir dès le premier inconfort ?", options: ["Pour finir ta tâche avant que la douleur soit trop forte", "Parce que, pris tôt, il se règle plus facilement", "Pour t'en occuper sans avoir à en parler"], answer: 1,
          explain: "Plus la douleur dure, plus elle devient chronique et longue à récupérer. Agir tôt (signaler, ajuster le poste) aide à éviter la lésion durable.", ref: "CNESST, « Troubles musculosquelettiques : une démarche simple de prévention » (2019)" }
      ] },
    { id: 'charge', num: '02', title: 'Fatigue & charge',
      notions: [
        { id: 'borg', title: "L'échelle de l'effort", extra: 'borg', intro: "Pour savoir si un effort est risqué, on écoute son corps. L'échelle de Borg note l'intensité ressentie, de « aucun effort » à « effort maximal ».",
          points: [ { title: 'Repère ta zone', text: "De 0 à 3, tu tiens la durée. À 4 et 5, surveille. Dès 6, « un peu dur », allège ou fais une pause. À 8, arrête ou demande de l'aide." } ] },
        { id: 'fatigue', title: 'La fatigue musculaire', extra: 'fatigue', intro: "Un muscle fatigué protège moins l'articulation et se blesse plus facilement.",
          points: [ { title: "Ça s'accumule", text: "La fatigue monte sur le quart et sur la semaine si la récupération manque." }, { title: 'Écoute les signaux', text: "Souffle court, muscles qui brûlent, gestes moins précis : ce sont des alertes." }, { title: 'Varie les efforts', text: "Changer de tâche ou de prise répartit la charge sur le corps." }, { title: 'Alterne', text: "Des micro-pauses régulières valent mieux qu'un long effort sans relâche." }, { title: 'Récupère vraiment', text: "Pauses, eau et sommeil font partie du travail de prévention." } ] },
        { id: 'assis', title: 'Le travail statique', extra: 'diapo', intro: "Rester figé, assis ou debout, fatigue aussi : le sang circule moins et les muscles posturaux se crispent en continu.",
          points: [ { title: 'Pourquoi ça fatigue', text: "Sans mouvement, les mêmes muscles restent contractés et mal irrigués : la tension s'accumule." }, { title: 'Bouge', text: "Lève-toi ou change de position toutes les 20 à 30 minutes." }, { title: 'Varie les appuis', text: "Alterne assis/debout et change de point d'appui pour répartir la charge." } ] },
        { id: 'disque', title: 'Bouger nourrit tes disques', extra: 'diapo', intro: "Les disques de la colonne se nourrissent par le mouvement : varier la pression y fait entrer l'eau, les nutriments et l'oxygène, alors qu'une pression statique prolongée les prive et les fragilise." },
        { id: 'source', title: 'D\'abord, réduire l\'effort', custom: 'cSource' },
        { id: 'controle', title: 'Moyens de contrôle', extra: 'diapo', intro: "Des gestes simples pour limiter la fatigue musculaire et récupérer au fil de la journée.",
          cards: [ { num: 1, title: 'Micro-pauses', text: "30 à 60 secondes, toutes les 20 à 30 minutes, pour relâcher les muscles." }, { num: 2, title: 'Rotation des tâches', text: "Alterner les tâches pour varier les muscles sollicités." }, { num: 3, title: 'Étirements', text: "S'échauffer et s'étirer un peu, en complément. Corriger la tâche et le poste reste la priorité." }, { num: 4, title: 'Alterner les postures', text: "Éviter de rester trop longtemps dans la même position." } ] }
      ],
      quiz: [
        { q: "L'échelle de Borg sert à…", options: ["Mesurer le poids exact d'une charge", "Compter le nombre de pauses dans ton quart", "Estimer l'intensité de l'effort que tu ressens"], answer: 2,
          explain: "L'échelle de Borg note l'effort que tu ressens, de « aucun effort » à « effort maximal ». C'est un repère simple pendant une tâche.", ref: "INSPQ, « Contraintes du travail associées aux troubles musculosquelettiques : évaluation rapide » (2021), p. 14" },
        { q: "Sur l'échelle de l'effort, à partir de quel niveau faut-il alléger la charge ou faire une pause ?", options: ["Dès que l'effort que tu fais devient « un peu dur »", "Seulement à l'effort maximal, quand tu n'en peux plus", "Dès que ça devient un peu plus que « très facile »"], answer: 0,
          explain: "De 0 à 3, zone verte : tu tiens la durée. À 4 et 5, zone jaune : surveille et prévois des pauses. Dès 6, « un peu dur », c'est la zone orange : allège, fais une micro-pause ou change de tâche. À 8 et plus, zone rouge : arrête ou demande de l'aide.", ref: "leçon « L'échelle de l'effort »" },
        { q: "Un muscle fatigué…", options: ["Travaille comme d'habitude, la fatigue ne change rien", "Protège encore mieux l'articulation, car il est échauffé", "Protège moins l'articulation et se blesse plus facilement"], answer: 2,
          explain: "Un muscle fatigué soutient et amortit moins bien : il protège moins ce qui l'entoure et la blessure devient plus probable.", ref: "leçon « La fatigue musculaire »" },
        { q: "Quelles habitudes aident à limiter la fatigue sur un quart ?", multi: true, answers: [0, 1, 3], options: ["Prendre des micro-pauses régulières", "Varier les tâches et les postures", "Tout donner en début de quart pour finir plus tôt", "Bouger et t'hydrater entre les efforts", "Garder la même position le plus longtemps possible"],
          explain: "Micro-pauses, variation des tâches et des postures, hydratation et petits mouvements répartissent la charge et retardent la fatigue. Forcer à fond ou rester figé fait l'inverse.", ref: "leçon « Moyens de contrôle » ; leçon « Hydratation & alimentation »" },
        { q: "À quelle fréquence prendre des micro-pauses pour relâcher les muscles ?", options: ["Une seule grande pause au milieu du quart suffit", "30 à 60 secondes, toutes les 20 à 30 minutes", "Cinq minutes complètes, une fois par heure"], answer: 1,
          explain: "Une micro-pause de 30 à 60 secondes, toutes les 20 à 30 minutes, relâche les muscles. Le sang circule et tu gardes ton rythme.", ref: "leçon « Moyens de contrôle »" },
        { q: "Rester assis ou debout sans bouger longtemps…", options: ["C'est reposant pour les muscles puisque tu ne bouges pas", "C'est sans risque tant que tu ne portes pas de charge", "Ça fatigue aussi : rester figé est une charge statique"], answer: 2,
          explain: "Rester figé crispe les muscles et ralentit la circulation du sang. Changer de position toutes les 20 à 30 minutes réduit la tension.", ref: "CCHST, « Travail en position assise - Aperçu » (2022)" },
        { q: "Comment les disques de la colonne se nourrissent-ils principalement ?", options: ["En restant bien immobile pour ne pas les user", "Par le mouvement, qui y fait circuler l'eau", "Surtout en buvant beaucoup d'eau pendant le quart"], answer: 1,
          explain: "Les disques n'ont pas de vaisseaux sanguins. Ils se nourrissent par « pompage » : bouger fait entrer l'eau, les nutriments et l'oxygène. Une pression qui ne change pas les prive et les affaiblit.", ref: "leçon « Bouger nourrit tes disques » ; CCHST, « Travail en position assise - Aperçu » (2022)" }
      ] },
    { id: 'sommeil', num: '03', title: 'Sommeil & récupération',
      notions: [
        { id: 'balance', title: 'Charge de travail et récupération', extra: 'balance', intro: "Un TMS apparaît quand la charge imposée au corps dépasse, de façon répétée, sa capacité à récupérer. Tout l'enjeu : limiter ce qui pèse et soigner ce qui répare." },
        { id: 'recuperation', title: 'Récupération & sommeil', extra: 'sommeil', intro: "Le sommeil, c'est l'atelier de réparation du corps : muscles et tendons s'y régénèrent.",
          points: [ { title: 'Dormir pour réparer', text: "Une nuit écourtée, c'est un corps moins protégé le lendemain." }, { title: 'Régularité', text: "Des horaires de sommeil réguliers améliorent la récupération." }, { title: 'Qualité', text: "Pièce noire, calme et fraîche, écrans coupés avant de dormir." } ] },
        { id: 'quart', title: 'Le quart de nuit', extra: 'nuit', intro: "Travailler la nuit perturbe l'horloge biologique : il faut protéger son sommeil de jour.",
          points: [ { title: 'Sommeil de jour', text: "Obscurité totale, bruit masqué, téléphone en silencieux." }, { title: 'Sieste stratégique', text: "Une courte sieste avant le quart aide à tenir." }, { title: 'Café modéré', text: "Évite la caféine en fin de quart pour ne pas gâcher le sommeil suivant." } ] }
      ],
      quiz: [
        { q: "Tu finis un quart après être resté éveillé environ 17 h d'affilée. Ton niveau de vigilance est…", options: ["Comparable à celui du début de ton quart", "Comparable à un taux d'alcool d'environ 0,05", "Intact tant que tu restes debout et actif"], answer: 1,
          explain: "Après environ 17 h sans dormir, ta vigilance baisse comme avec un taux d'alcool d'environ 0,05. Tes réflexes et ton jugement ralentissent. Le risque de faux mouvement grimpe.", ref: "CCHST, « Fatigue » (2024)" },
        { q: "Combien d'heures de sommeil viser par tranche de 24 h pour bien récupérer ?", options: ["4 à 5 h si tu te sens en forme", "7 à 9 h", "Peu importe en semaine, on rattrape la fin de semaine"], answer: 1,
          explain: "La cible est de 7 à 9 h par 24 h. En dessous, la dette s'accumule et la réparation des tissus se fait mal.", ref: "CCHST, « Fatigue » (2024)" },
        { q: "Peux-tu rattraper la fatigue accumulée d'une semaine par une grosse grasse matinée ?", options: ["Oui, une longue matinée au lit efface la dette", "Non, la dette ne s'efface pas d'un seul coup", "Oui, à condition de prendre un café au réveil"], answer: 1,
          explain: "La fatigue ne se rattrape pas en une fois : elle se comporte comme une dette. Seul un sommeil suffisant et régulier la résorbe vraiment.", ref: "NIOSH, « Training for Nurses on Shift Work and Long Work Hours », module 2 (2020, en anglais)" },
        { q: "Après un quart de nuit, quels réflexes protègent réellement ton sommeil de jour ?", multi: true, answers: [0, 1, 3], options: ["Chambre noire, calme et fraîche", "Pas de caféine dans les 6 h avant de dormir", "Garder la télé allumée pour le bruit de fond", "Avertir l'entourage et couper les notifications", "Boire un café juste avant de te coucher"],
          explain: "Une chambre noire, calme et fraîche imite la nuit. Couper la caféine et les notifications protège ton sommeil. La télé allumée et le café juste avant le coupent en morceaux.", ref: "leçon « Le quart de nuit » ; CCHST, « Travail en rotation » (2023)" },
        { q: "Pendant un quart de nuit, à la pause, une bonne sieste dure…", options: ["Une heure", "20 à 30 minutes", "Le plus longtemps possible"], answer: 1,
          explain: "Une sieste de 20 à 30 min redonne de la vigilance. Après une heure, tu es en plein sommeil profond : le réveil est pénible et tu restes au ralenti. L'après-midi d'avant une nuit, une sieste plus longue aide aussi, si tu as le temps de bien te réveiller.", ref: "SFMT et INRS, « Surveillance médico-professionnelle des travailleurs postés et/ou de nuit » (2012)" },
        { q: "Au réveil, pour relancer rapidement ta vigilance, le mieux est de…", options: ["Rester dans le noir encore un moment", "T'exposer à une lumière vive", "Refaire une courte sieste"], answer: 1,
          explain: "La lumière vive dit à ton corps qu'il est temps d'être éveillé. Rester dans le noir garde la somnolence.", ref: "Transports Canada, « Gestion des risques liés à la fatigue pour les employés » (2026)" }
      ] },
    { id: 'hygiene', num: '04', title: 'Hygiène de vie',
      notions: [
        { id: 'hydratation', title: 'Hydratation & alimentation', extra: 'leviers12', intro: "Bien boire et bien manger renforce les tissus et la résistance à l'effort.",
          points: [ { title: 'Bois régulièrement', text: "Des muscles hydratés fatiguent moins, surtout sous terre." }, { title: 'Mange équilibré', text: "Protéines et glucides aident la récupération." }, { title: "Limite l'excès", text: "Alcool et excès de sucre nuisent au sommeil et à la récup." } ] },
        { id: 'habitudes', title: 'Habitudes & activité', extra: 'leviers34', intro: "Quelques habitudes simples gardent le corps souple et solide.",
          points: [ { title: 'Bouge hors travail', text: "Une activité physique régulière protège les articulations." }, { title: 'Échauffe-toi', text: "Quelques mouvements avant un effort intense préparent les muscles. C'est un complément." }, { title: 'Écoute les signaux', text: "N'ignore pas les premières douleurs." } ] }
      ],
      quiz: [
        { q: "Quand faut-il boire pour bien rester hydraté pendant le quart ?", options: ["Seulement quand tu commences à avoir soif", "Régulièrement, avant même d'avoir soif", "Uniquement aux pauses repas"], answer: 1,
          explain: "La soif est déjà un signe de déshydratation : à ce stade, tu as pris du retard. Boire régulièrement, avant d'avoir soif, garde les muscles performants.", ref: "CNESST, « Travailler à la chaleur... Attention ! » (2019)" },
        { q: "Pourquoi limiter les sucres rapides (boissons sucrées, friandises) pendant le quart ?", options: ["Ils hydratent moins bien que l'eau mais nourrissent le muscle", "Ils donnent un pic d'énergie, puis fringales et fatigue", "Ils remplacent un repas complet sans inconvénient"], answer: 1,
          explain: "Le sucre rapide donne un pic d'énergie suivi d'une chute : fringales, fatigue et perte de concentration. C'est l'inverse d'une énergie stable.", ref: "Transports Canada, « Gestion des risques liés à la fatigue pour les employés » (2026)" },
        { q: "Parmi ces habitudes, lesquelles nuisent à la récupération ou à la vigilance ?", multi: true, answers: [0, 2, 4], options: ["Le tabac", "L'activité physique régulière", "L'alcool avant de dormir", "Une bonne hydratation", "Le cannabis"],
          explain: "Le tabac réduit la circulation du sang. L'alcool coupe le sommeil profond. Le cannabis ralentit la vigilance et les réflexes. Bouger et boire de l'eau, au contraire, t'aident à récupérer.", ref: "leçon « Habitudes & activité »" },
        { q: "Le tabac ralentit la guérison des tissus parce qu'il…", options: ["Réduit la circulation sanguine vers les tissus", "Augmente la souplesse des muscles et tendons", "Améliore le sommeil profond"], answer: 0,
          explain: "Le tabac réduit la circulation du sang. Les tissus reçoivent moins d'oxygène et de nutriments. Les blessures et les muscles guérissent plus lentement.", ref: "Santé Canada, « Les conséquences visibles du tabagisme sur la santé » (2023)" },
        { q: "Tu travailles assis plusieurs heures d'affilée. Le mieux pour ton corps est de…", options: ["Rester immobile pour économiser ton énergie", "Bouger un peu toutes les 20 à 30 minutes", "Attendre la fin du quart pour t'étirer"], answer: 1,
          explain: "Rester assis longtemps raidit le corps. Bouger un peu toutes les 20 à 30 minutes garde la souplesse et fait circuler le sang. C'est bien mieux qu'un seul étirement en fin de quart.", ref: "leçon « Habitudes & activité »" }
      ] },
    { id: 'reflexes', num: '05', title: 'Bons réflexes au poste',
      notions: [
        { id: 'contraignantes', title: 'Positions contraignantes', extra: 'diapo', intro: "Plus une position s'éloigne du neutre, plus la contrainte sur l'épaule, le poignet et la main augmente. Repère les angles à surveiller." },
        { id: 'principes', title: "Les 4 principes d'une bonne posture", extra: 'diapo', intro: "Quatre gestes simples à adopter pour soulever et travailler en protégeant ton dos. On les voit un par un." },
        { id: 'principe1', title: '1. Charge près du corps', extra: 'diapo', intro: "Garder la charge près du corps réduit la tension sur le bas du dos." },
        { id: 'principe2', title: '2. Dos en position naturelle', extra: 'diapo', intro: "Garder le dos dans sa position naturelle pendant l'effort aide à mieux répartir la pression sur les disques et les ligaments." },
        { id: 'principe3', title: '3. Pivoter avec les pieds', extra: 'diapo', intro: "Quand tu changes de direction, tourne avec les pieds, pas avec le tronc." },
        { id: 'principe4', title: '4. Hauteur de travail adaptée', extra: 'diapo', intro: "Travailler entre la hauteur des hanches et des épaules limite les contraintes sur le dos, le cou et les épaules." },
        { id: 'pousser', title: 'Pousser plutôt que tirer', custom: 'cPousser' },
        { id: 'signaler', title: 'Signaler tôt : à qui, comment', custom: 'cSignaler' }
      ],
      quiz: [
        { q: "Pour soulever une charge au sol, il faut…", options: ["Plier le dos en gardant les jambes bien tendues", "Plier les genoux, dos en position naturelle", "Tourner le tronc en soulevant la charge"], answer: 1,
          explain: "Plie les genoux, garde le dos en position naturelle et la charge près du corps. Ce sont tes jambes, plus fortes, qui font l'effort. Pas le bas du dos.", ref: "CCHST, « Levage - Généralités » (2026)" },
        { q: "Face à un inconfort qui persiste, le bon réflexe est de…", options: ["Le signaler tôt", "Attendre que ça empire", "Ne rien dire"], answer: 0,
          explain: "Signaler tôt permet d'ajuster le poste et d'agir avant la blessure. Cela protège aussi les collègues exposés au même risque.", ref: "CCHST, « Douleur chronique au travail » (2025)" },
        { q: "Entre pousser et tirer une charge lourde, mieux vaut…", options: ["Tirer, parce que c'est toujours plus sûr", "Pousser en utilisant le poids du corps", "Peu importe, c'est pareil"], answer: 1,
          explain: "Pousser utilise le poids du corps et garde le dos en position neutre. Tirer force plus sur les épaules et le bas du dos.", ref: "CCHST, « Poussée et traction - Chariots à main » (2024)" },
        { q: "Travailler les bras au-dessus des épaules longtemps…", options: ["Repose les épaules et le haut du dos", "Augmente le risque de TMS à l'épaule", "N'a aucun effet si la charge est légère"], answer: 1,
          explain: "Les bras levés tirent sur les tendons de l'épaule et y réduisent l'arrivée de sang. C'est une cause fréquente de tendinite de l'épaule.", ref: "CCHST, « Troubles musculo-squelettiques liés au travail - Facteurs de risque » (2024)" },
        { q: "À qui signaler en premier un inconfort lié au poste ?", options: ["À personne, ça passe", "À ton superviseur", "Seulement si c'est grave"], answer: 1,
          explain: "Le superviseur peut ajuster la tâche, le poste ou l'équipement. Le signalement précoce fait partie de la prévention.", ref: "leçon « Signaler tôt : à qui, comment »" }
      ] }
  ];

  var BORG_LEVELS = [
    { num: 0, name: 'Aucun effort', desc: "Pas d'effort.", badge: '#22c55e' },
    { num: 1, name: 'Très très facile', desc: 'À peine perceptible.', badge: '#34c759' },
    { num: 2, name: 'Très facile', desc: 'Effort très léger.', badge: '#4ec13a' },
    { num: 3, name: 'Facile', desc: 'Effort léger.', badge: '#86c531' },
    { num: 4, name: 'Effort modéré', desc: 'Effort confortable mais notable.', badge: '#f9d423' },
    { num: 5, name: 'Moyen', desc: 'Effort soutenu, respiration plus marquée.', badge: '#eab308' },
    { num: 6, name: 'Un peu dur', desc: 'Effort exigeant.', badge: '#f97316' },
    { num: 7, name: 'Dur', desc: 'Effort difficile, respiration forte.', badge: '#f76b1c' },
    { num: 8, name: 'Très dur', desc: 'Effort très difficile.', badge: '#ef4444' },
    { num: 9, name: 'Très très dur', desc: 'Effort extrêmement difficile.', badge: '#e02424' },
    { num: 10, name: 'Maximal', desc: 'Effort maximal, à la limite de mes capacités.', badge: '#c81e1e' }
  ];
  var BORG_ZONES = {
    vert: { label: 'Zone verte · effort durable', color: '#34d399',
      work: "Effort que tu peux soutenir longtemps sans t'épuiser. C'est ici que tu repères ta zone confortable de travail.",
      action: "Travaille à ton rythme. C'est le bon niveau pour les tâches qui durent ; garde quand même la charge près du corps." },
    jaune: { label: 'Zone jaune · à surveiller', color: '#eab308',
      work: "Effort notable mais encore tenable. La respiration se marque : tu approches de la limite du soutenable.",
      action: "Reste vigilant : garde la charge près du corps, hydrate-toi et prévois des micro-pauses pour ne pas glisser vers l'orange." },
    orange: { label: 'Zone orange · alerte', color: '#f97316',
      work: "Effort exigeant : le risque de TMS grimpe vite si tu restes longtemps à ce niveau. Tes gestes deviennent moins précis.",
      action: "Écoute les signaux : allège la charge, fais une micro-pause ou alterne de tâche pour répartir l'effort." },
    rouge: { label: 'Zone rouge · à éviter', color: '#ef4444',
      work: "Effort trop intense pour durer. À ce niveau, le muscle fatigué protège mal l'articulation : la blessure est proche.",
      action: "Arrête ou demande de l'aide (aide mécanique, collègue). Si l'effort revient souvent à ce niveau, signale-le pour ajuster le poste." }
  };
  function borgZone(n) { return n <= 3 ? BORG_ZONES.vert : n <= 5 ? BORG_ZONES.jaune : n <= 7 ? BORG_ZONES.orange : BORG_ZONES.rouge; }

  var FATIGUE = [
    { cause: 'Tes muscles ont moins de force', color: '#fbbf24', icon: '<path d="M6.5 6.5h11M6.5 17.5h11M6.5 6.5v11M17.5 6.5v11"/><rect x="3" y="9" width="3.5" height="6" rx="1"/><rect x="17.5" y="9" width="3.5" height="6" rx="1"/>', effect: "Pour la même tâche, ton corps force ailleurs pour compenser." },
    { cause: 'Tu ne bouges plus de la même façon', color: '#f97316', icon: '<circle cx="13" cy="4.5" r="1.8"/><path d="M13 8l-2.5 4 3 2 1 5M10.5 12L6 11M16 14l3 1M10 21l1.5-4"/>', effect: "Tes gestes sont moins efficaces et chargent les mauvais endroits." },
    { cause: 'Tes articulations sont moins stables', color: '#ef5a5c', icon: '<path d="M7 4c0 2.2 1.5 3 1.5 5S7 12 7 14M17 4c0 2.2-1.5 3-1.5 5S17 12 17 14"/><circle cx="8" cy="18.5" r="1.8"/><circle cx="16" cy="18.5" r="1.8"/>', effect: "Tu les contrôles moins : plus de faux mouvements et de blessures." }
  ];
  var BALANCE = {
    load: [
      { label: 'Force, charges lourdes', icon: '<path d="M5 8h14l-1 3H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M6 11l1 8h10l1-8"/>' },
      { label: 'Gestes répétés, longues heures', icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v4h-4"/>' },
      { label: 'Postures contraignantes, vibrations', icon: '<circle cx="11" cy="4.5" r="1.6"/><path d="M11 7l-1.5 5 3.5 1 1 6M9.5 12L6 13M14 13l3 1M9 20l1.5-5"/>' },
      { label: 'Froid, stress, cadence élevée', icon: '<path d="M12 2v20M4 7l16 10M20 7L4 17"/>' }
    ],
    restore: [
      { label: 'Sommeil suffisant et de qualité', icon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/>' },
      { label: 'Hydratation et alimentation', icon: '<path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/>' },
      { label: 'Activité physique, mobilité', icon: '<circle cx="13" cy="4.5" r="1.7"/><path d="M13 7l-2.5 4.5L14 13l1.5 6M10.5 11.5L6.5 10M14 13l4 .5M10 19l2-5"/>' },
      { label: 'Pauses, gestion du stress', icon: '<circle cx="12" cy="5" r="1.7"/><path d="M7 21l2-7h6l2 7M9 14l-3-3M15 14l3-3"/>' }
    ]
  };
  var NUIT = [
    { title: 'Chambre noire et fraîche', text: "Rideaux opaques, bouchons, masque. Le noir imite la nuit.", icon: '<path d="M20 13.4A7 7 0 1 1 10.6 4a5.5 5.5 0 0 0 9.4 9.4z"/><path d="M18 3.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L16 5.5l1.5-.5z"/>' },
    { title: 'Routine fixe', text: "Fais toujours les mêmes gestes avant de dormir, même le matin.", icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v4h-4"/><path d="M3 12a9 9 0 0 0 3 6.7"/><path d="M3 20v-4h4"/>' },
    { title: 'Pas de café trop tard', text: "Pas de café dans les 6 h avant de dormir.", icon: '<path d="M18 8h1a3 3 0 0 1 0 6h-1"/><path d="M3 8h15v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><line x1="6" y1="3" x2="6" y2="5"/><line x1="10" y1="3" x2="10" y2="5"/><line x1="14" y1="3" x2="14" y2="5"/>' },
    { title: 'La bonne sieste', text: "À la pause ou juste avant le quart : 20 à 30 min. L'après-midi d'avant une nuit, une sieste plus longue aide aussi, si tu as le temps de bien te réveiller.", icon: '<path d="M2 18v-5a2 2 0 0 1 2-2h11a4 4 0 0 1 4 4v3"/><path d="M2 14h17M2 18h20"/><circle cx="7" cy="9" r="1.6"/>' },
    { title: 'Lumière au réveil', text: "Mets-toi à la lumière vive : ça te réveille.", icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
    { title: 'Protège ton sommeil', text: "Avertis ton entourage. Coupe les notifications.", icon: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>' }
  ];
  var IC = {
    drop: '<path d="M12 3c3.5 4.5 6 7.2 6 10.2A6 6 0 0 1 6 13.2C6 10.2 8.5 7.5 12 3z"/>',
    bottle: '<path d="M10 2h4M9.5 5h5l.5 3c.4 1 .5 1.5.5 3v9a2 2 0 0 1-2 2h-3a2 2 0 0 1-2-2v-9c0-1.5.1-2 .5-3z"/><path d="M9 13h6"/>',
    dropCheck: '<path d="M12 3c3.5 4.5 6 7.2 6 10.2A6 6 0 0 1 6 13.2C6 10.2 8.5 7.5 12 3z"/><path d="M9.5 13l1.8 1.8L15 11"/>',
    wheat: '<path d="M12 22V8"/><path d="M12 8c-2 0-3-1-3-3 2 0 3 1 3 3zM12 8c2 0 3-1 3-3-2 0-3 1-3 3zM12 13c-2 0-3-1-3-3 2 0 3 1 3 3zM12 13c2 0 3-1 3-3-2 0-3 1-3 3zM12 18c-2 0-3-1-3-3 2 0 3 1 3 3zM12 18c2 0 3-1 3-3-2 0-3 1-3 3z"/>',
    meat: '<path d="M14.5 4a5.5 5.5 0 0 1 0 11c-1 3-4 5-7 4.5S-.5 14 4 11s7.5-7 10.5-7z"/><circle cx="14" cy="9.5" r="1.4"/>',
    noSugar: '<rect x="4" y="9" width="7" height="6" rx="1"/><rect x="12" y="12" width="7" height="6" rx="1"/><line x1="4" y1="4" x2="20" y2="20"/>',
    torso: '<circle cx="12" cy="5" r="2.2"/><path d="M6 21c0-5 2-9 6-9s6 4 6 9"/>',
    stretch: '<circle cx="13" cy="4.5" r="1.7"/><path d="M13 7l-3 4 3 2v6M10 11L6 9M13 13l4-3"/>',
    sitting: '<circle cx="10" cy="4.5" r="1.7"/><path d="M10 7v5h5M10 12l-1 9M15 12v9M7 21h3"/>',
    noSmoke: '<rect x="3" y="13" width="14" height="4" rx="1"/><path d="M15 13c0-2-2-2-2-4s2-2 2-4"/><line x1="3" y1="5" x2="21" y2="21"/>',
    wine: '<path d="M7 3h10l-1 6a4 4 0 0 1-8 0z"/><line x1="12" y1="13" x2="12" y2="20"/><line x1="8" y1="20" x2="16" y2="20"/>',
    leaf: '<path d="M12 22V9"/><path d="M12 12c-3-1-5-4-5-8 4 0 5 3 5 5M12 12c3-1 5-4 5-8-4 0-5 3-5 5M12 16c-2-1-4-2-5-5 3 0 4 2 5 4M12 16c2-1 4-2 5-5-3 0-4 2-5 4"/>'
  };
  var LEVIERS = {
    leviers12: { kicker: 'Habitudes 1 et 2', title: 'Boire et manger pour tenir le quart', cards: [
      { title: "L'hydratation", icon: IC.drop, rows: [
        { icon: IC.drop, bold: "Bois avant d'avoir soif", text: "la soif est déjà un signe de déshydratation." },
        { icon: IC.bottle, bold: 'Garde une gourde au poste', text: "à portée de main, tu bois plus souvent." },
        { icon: IC.dropCheck, bold: 'Surveille la couleur', text: "urine claire, tout va bien ; urine foncée, bois plus." } ] },
      { title: "L'alimentation", icon: IC.leaf, rows: [
        { icon: IC.wheat, bold: 'Énergie stable', text: "prends des repas complets, avec grains entiers, légumes et protéines." },
        { icon: IC.meat, bold: 'Protéines pour réparer', text: "viande, poisson, œufs et légumineuses reconstruisent le muscle." },
        { icon: IC.noSugar, bold: 'Limite le sucre rapide', text: "son énergie ne dure pas. Ensuite, tu as faim, tu es fatigué et tu te concentres moins." } ] } ] },
    leviers34: { kicker: 'Habitudes 3 et 4', title: 'Bouger plus, saines habitudes', cards: [
      { title: 'Bouger', icon: IC.stretch, rows: [
        { icon: IC.torso, bold: 'Renforce le ventre et le dos', text: "un dos et des abdos solides protègent ta colonne quand tu portes." },
        { icon: IC.stretch, bold: 'Garde ta souplesse', text: "des muscles souples bougent plus facilement." },
        { icon: IC.sitting, bold: 'Bouge toutes les 20 à 30 minutes', text: "rester assis longtemps raidit le corps." } ] },
      { title: 'Habitudes', icon: IC.noSmoke, rows: [
        { icon: IC.noSmoke, bold: 'Tabac', text: "il réduit la circulation du sang. Tes tissus guérissent plus lentement." },
        { icon: IC.wine, bold: 'Alcool', text: "il coupe le sommeil profond. Ton corps se répare moins, tu es plus fatigué." },
        { icon: IC.leaf, bold: 'Cannabis', text: "il ralentit l'attention et les réflexes, parfois plusieurs heures après." } ] } ] }
  };

  /* ---------------- ÉTAT ---------------- */
  var state = { view: 'sommaire', idx: 0, completed: [], answers: {}, certVisible: false, certName: '', appRating: 0, appComment: '', sigData: '', finished: false, borgSel: null, zonesVues: [], times: {},
    // Os sous les muscles : sans eux, la tête du modèle n'a pas de crâne.
    layers: { Muscles: { on: true, op: 100 }, Os: { on: true, op: 100 }, Articulations: { on: false, op: 0 }, Nerfs: { on: false, op: 0 } } };
  var app, mvInterval = null, timerInterval = null;
  var resumeState = { version: 1, stepKey: null, visited: [] };

  function load() {
    try { localStorage.setItem('tms_essai', '1'); localStorage.removeItem('tms_essai'); } catch (e) { stockageRefuse = true; }
    try { var p = JSON.parse(localStorage.getItem(K_PROG) || '[]'); if (Array.isArray(p)) state.completed = p; } catch (e) {}
    try { var a = JSON.parse(localStorage.getItem(K_ANS) || '{}'); if (a && typeof a === 'object') state.answers = a; } catch (e) {}
    try { state.certName = localStorage.getItem(K_NAME) || ''; } catch (e) {}
    try { var zv = JSON.parse(localStorage.getItem(K_ZONES) || '[]'); if (Array.isArray(zv)) state.zonesVues = zv; } catch (e) {}
    try { var tt = JSON.parse(localStorage.getItem(K_TIMES) || '{}'); if (tt && typeof tt === 'object') state.times = tt; } catch (e) {}
    try { var ap = JSON.parse(localStorage.getItem(K_APPR) || '{}'); if (ap && typeof ap === 'object') { state.appRating = ap.rating || 0; state.appComment = ap.comment || ''; } } catch (e) {}
    loadResume();
  }
  /* Mémoire pleine ou bloquée : la formation continue dans la page, et session.js
     avertit le travailleur de ne pas la fermer. */
  var stockageRefuse = false;
  function garder(k, v) {
    try { localStorage.setItem(k, v); }
    catch (e) { stockageRefuse = true; try { window.dispatchEvent(new Event('tms:stockage-refuse')); } catch (e2) {} }
  }
  function saveProg() { garder(K_PROG, JSON.stringify(state.completed)); }
  function saveAns() { garder(K_ANS, JSON.stringify(state.answers)); }
  function saveZones() { garder(K_ZONES, JSON.stringify(state.zonesVues)); }
  function saveTimes() { garder(K_TIMES, JSON.stringify(state.times)); }
  function saveAppr() { garder(K_APPR, JSON.stringify({ rating: state.appRating, comment: state.appComment })); }

  function loadResume() {
    resumeState = { version: 1, stepKey: null, visited: [] };
    try {
      var record = JSON.parse(localStorage.getItem(K_RESUME) || 'null'), st = steps();
      if (!record || record.version !== 1 || Array.isArray(record)) return;
      if (st.some(function (s) { return stepKey(s) === record.stepKey; })) resumeState.stepKey = record.stepKey;
      if (Array.isArray(record.visited)) {
        resumeState.visited = record.visited.filter(function (key, i, keys) {
          return typeof key === 'string' && keys.indexOf(key) === i && st.some(function (s) { return s.kind === 'notion' && stepKey(s) === key; });
        });
      }
      var idx = st.findIndex(function (s) { return stepKey(s) === resumeState.stepKey; });
      if (idx >= 0) state.idx = idx;
    } catch (e) {}
  }
  function rememberStep(s) {
    var key = stepKey(s);
    if (!key) return;
    resumeState.stepKey = key;
    if (s.kind === 'notion' && resumeState.visited.indexOf(key) < 0) resumeState.visited.push(key);
    garder(K_RESUME, JSON.stringify(resumeState));
  }
  function resetResume() {
    resumeState = { version: 1, stepKey: null, visited: [] };
    try { localStorage.removeItem(K_RESUME); } catch (e) {}
  }
  function moduleStarted(m) {
    var prefix = m.id + '/';
    return passed(m.id) || (resumeState.stepKey || '').indexOf(prefix) === 0
      || resumeState.visited.some(function (key) { return key.indexOf(prefix) === 0; })
      || Object.keys(state.times).some(function (key) { return key.indexOf(prefix) === 0 && Number(state.times[key]) > 0; })
      || Object.keys(state.answers[m.id] || {}).length > 0;
  }
  function hasStarted() { return MODULES.some(moduleStarted); }
  function resumeIndex() {
    var st = steps(), exact = st.findIndex(function (s) { return stepKey(s) === resumeState.stepKey; });
    if (exact >= 0) return exact;
    // Legacy sessions have no exact position: keep their progress and use the first unpassed module.
    var fi = MODULES.findIndex(function (m) { return !passed(m.id); });
    var fallback = fi >= 0 ? st.findIndex(function (s) { return s.mi === fi; }) : 0;
    return fallback < 0 ? 0 : fallback;
  }

  /* ---------- suivi du temps par section ----------
     Mesure le temps réellement passé sur chaque étape (notion ou quiz). Le
     chrono se met en pause quand l'onglet est masqué et reprend au retour ; il
     est vidé (« flush ») à chaque changement d'étape, de vue, ou fermeture de
     page. Borne de sécurité de 6 h par étape (onglet « oublié »). */
  var _tKey = null, _tT0 = 0;
  function _tNow() { return Date.now(); }
  function _tFlush() {
    if (_tKey && _tT0) {
      var dt = _tNow() - _tT0;
      if (dt > 0 && dt < 21600000) { state.times[_tKey] = (state.times[_tKey] || 0) + dt; saveTimes(); }
      _tT0 = _tNow(); // ré-ancre : pagehide + beforeunload déclenchent chacun un flush, sans ça le même intervalle serait compté deux fois
    }
  }
  function timeEnter(key) { _tFlush(); _tKey = key || null; _tT0 = _tKey ? _tNow() : 0; }
  function timeLeave() { _tFlush(); _tKey = null; _tT0 = 0; }
  function timePause() { _tFlush(); _tT0 = 0; }
  function timeResume() { if (_tKey) _tT0 = _tNow(); }
  function stepKey(s) { return (s && s.module) ? (s.module.id + '/' + (s.kind === 'quiz' ? 'quiz' : (s.notion ? s.notion.id : 'n'))) : null; }
  function moduleTimeMs(m) { var t = 0, p = m.id + '/'; for (var k in state.times) { if (state.times.hasOwnProperty(k) && k.indexOf(p) === 0) t += state.times[k] || 0; } return t; }
  function totalTimeMs() { var t = 0; for (var k in state.times) { if (state.times.hasOwnProperty(k)) t += state.times[k] || 0; } return t; }
  /* Total « en direct » : temps enregistré + le segment en cours (non encore vidé).
     Se fige quand l'onglet est masqué, car _tT0 est remis à 0 par timePause(). */
  function liveTotalMs() { var t = totalTimeMs(); if (_tKey && _tT0) { var dt = _tNow() - _tT0; if (dt > 0 && dt < 21600000) t += dt; } return t; }
  /* Format horloge pour le timer affiché : MM:SS, ou H:MM:SS au-delà d'une heure. */
  function fmtClock(ms) {
    var s = Math.max(0, Math.floor((ms || 0) / 1000));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    return h > 0 ? (h + ':' + p2(m) + ':' + p2(ss)) : (m + ':' + p2(ss));
  }
  function fmtDur(ms) {
    var s = Math.round((ms || 0) / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    if (h > 0) return h + ' h ' + (m < 10 ? '0' : '') + m + ' min';
    if (m > 0) return m + ' min ' + (ss < 10 ? '0' : '') + ss + ' s';
    return ss + ' s';
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function svg(p, sw, w) { sw = sw || 2; w = w || 22; return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; }

  /* ---------------- LOGIQUE ---------------- */
  function steps() {
    var out = [];
    MODULES.forEach(function (m, mi) {
      m.notions.forEach(function (n, ni) { out.push({ kind: 'notion', mi: mi, ni: ni, notion: n, module: m }); });
      out.push({ kind: 'quiz', mi: mi, module: m });
    });
    return out;
  }
  function passed(id) { return state.completed.indexOf(id) >= 0; }
  function qAnswered(q, a) { return q && q.multi ? !!(a && a.done) : typeof a === 'number'; }
  function qCorrect(q, a) {
    if (q && q.multi) {
      if (!a || !a.done) return false;
      var sel = a.sel || [], corr = q.answers || [];
      return sel.length === corr.length && corr.every(function (i) { return sel.indexOf(i) >= 0; });
    }
    return a === q.answer;
  }
  function moduleScore(def) {
    var cur = state.answers[def.id] || {};
    var total = def.quiz.length;
    var answered = def.quiz.filter(function (q, k) { return qAnswered(q, cur[k]); }).length;
    var score = def.quiz.filter(function (q, k) { return qCorrect(q, cur[k]); }).length;
    return { total: total, answered: answered, score: score, need: Math.ceil(0.8 * total), passed: answered === total && score >= Math.ceil(0.8 * total) };
  }
  /* Les choix sont mélangés à chaque passage : dans l'ordre d'écriture, cocher toujours le 2e choix
     réussissait 3 quiz sur 5. Seul l'ordre à l'écran change : les réponses gardées sont celles des
     choix d'origine. On retire au sort tant qu'une même position suffirait à réussir le quiz. */
  var ordres = {};
  function melanger(liste) {
    for (var i = liste.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = liste[i]; liste[i] = liste[j]; liste[j] = x; }
    return liste;
  }
  function ordreDuQuiz(def) {
    if (ordres[def.id]) return ordres[def.id];
    var seuil = moduleScore(def).need, ordre, essais = 0;
    function devinable() {
      return [0, 1, 2, 3, 4].some(function (place) {
        return def.quiz.filter(function (q, qi) { return !q.multi && ordre[qi][place] === q.answer; }).length >= seuil;
      });
    }
    do { ordre = def.quiz.map(function (q) { return melanger(q.options.map(function (_, oi) { return oi; })); }); }
    while (devinable() && ++essais < 100);
    ordres[def.id] = ordre;
    return ordre;
  }
  function syncModulePass(def) {
    var s = moduleScore(def), i = state.completed.indexOf(def.id);
    if (s.passed && i < 0) { state.completed.push(def.id); saveProg(); }
    else if (!s.passed && i >= 0) { state.completed.splice(i, 1); saveProg(); }
  }

  /* ---------------- RENDU : SOMMAIRE ---------------- */
  function renderSommaire() {
    var total = MODULES.length;
    var doneCount = MODULES.filter(function (m) { return passed(m.id); }).length;
    var pct = Math.round(doneCount / total * 100);
    var C = 2 * Math.PI * 52;
    var ringDash = (pct / 100 * C).toFixed(1) + ' ' + C.toFixed(1);
    var totalNotions = MODULES.reduce(function (a, m) { return a + m.notions.length; }, 0);
    var allDone = doneCount >= total;
    var st = steps();
    var started = hasStarted(), resumeStep = st[resumeIndex()];
    var resumeLabel = 'module ' + (resumeStep.mi + 1) + (resumeStep.kind === 'quiz' ? ' · quiz' : ' · notion ' + (resumeStep.ni + 1));
    var startLabel = allDone ? 'Revoir la formation' : (started ? 'Reprendre' + (resumeState.stepKey ? ' : ' + resumeLabel : '') : 'Commencer la formation');
    var progressHint = allDone ? 'Bravo, les 5 quiz sont réussis !' : (started ? (stockageRefuse ? 'Garde cette page ouverte : ta progression n’est pas enregistrée.' : 'Ta consultation est enregistrée. Les quiz valident les modules.') : 'À commencer, à ton rythme.');
    var visitedCount = resumeState.visited.length;

    var cards = MODULES.map(function (m, mi) {
      var isDone = passed(m.id), isStarted = moduleStarted(m), isCur = started && mi === resumeStep.mi && !isDone;
      var numGlyph = isDone ? '✓' : m.num;
      var numBg = isDone ? 'linear-gradient(135deg,#047857,#065f46)' : (isCur ? 'rgba(210,35,37,.16)' : '#1a2332');
      var numBorder = isDone ? 'transparent' : (isCur ? 'rgba(210,35,37,.5)' : '#1e293b');
      var numColor = isDone ? '#fff' : (isCur ? '#ef5a5c' : '#8694ad');
      var cardBg = isDone ? 'rgba(16,185,129,.05)' : (isCur ? 'rgba(17,24,39,.8)' : 'rgba(17,24,39,.5)');
      var cardBorder = isDone ? 'rgba(16,185,129,.3)' : (isCur ? 'rgba(210,35,37,.4)' : '#1e293b');
      var statusLabel = isDone ? 'Quiz validé' : (isStarted ? 'En cours' : 'À commencer');
      var pillBg = isDone ? 'rgba(16,185,129,.16)' : (isCur ? 'rgba(210,35,37,.16)' : '#1a2332');
      var pillColor = isDone ? '#34d399' : (isCur ? '#ef5a5c' : '#8694ad');
      var items = m.notions.map(function (n, ni) {
        var gi = st.findIndex(function (s) { return s.kind === 'notion' && s.mi === mi && s.ni === ni; });
        var consulted = resumeState.visited.indexOf(stepKey(st[gi])) >= 0;
        return notionRow((mi + 1) + '.' + (ni + 1), n.title, gi, consulted, '#0d1320', '#1e293b', consulted ? 'Consultée' : '');
      }).join('');
      var giq = st.findIndex(function (s) { return s.kind === 'quiz' && s.mi === mi; });
      items += notionRow('✓', 'Quiz du module', giq, isDone, 'rgba(210,35,37,.06)', 'rgba(210,35,37,.22)', isDone ? 'Validé' : 'À valider');
      return '<div style="background:' + cardBg + ';border:1px solid ' + cardBorder + ';border-radius:16px;padding:18px 20px">'
        + '<div style="display:flex;gap:16px;align-items:center;margin-bottom:12px">'
        + '<div style="flex:0 0 auto;width:48px;height:48px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.35rem;background:' + numBg + ';border:1px solid ' + numBorder + ';color:' + numColor + '">' + numGlyph + '</div>'
        + '<div style="flex:1 1 auto;min-width:0"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
        + '<span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.28rem;line-height:1.2;color:#fff">' + esc(m.title) + '</span>'
        + '<span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;padding:3px 9px;border-radius:999px;background:' + pillBg + ';color:' + pillColor + '">' + statusLabel + '</span></div>'
        + '<div style="color:#8694ad;font-size:.86rem">' + m.notions.length + ' notions · 1 quiz</div></div></div>'
        + '<div style="display:flex;flex-direction:column;gap:7px;padding-left:4px">' + items + '</div></div>';
    }).join('');

    var attBorder = allDone ? 'rgba(16,185,129,.4)' : '#1e293b';
    var attBg = allDone ? 'linear-gradient(120deg,rgba(16,185,129,.12),rgba(13,19,32,.6))' : '#0d1320';
    var attKick = allDone ? '#34d399' : '#8694ad';
    var attTitle = allDone ? attText('Formation réussie', 'Training passed') : 'Termine les 5 modules pour débloquer';
    var attDesc = allDone ? attStatusDescription() : "Parcours les notions et réussis le quiz de chaque module pour générer ton attestation.";
    var attBtnBg = allDone ? 'linear-gradient(135deg,#047857,#065f46)' : '#1a2332';
    var attBtnColor = allDone ? '#fff' : '#9aa7bd';
    var att = '<div id="attestation" tabindex="-1" style="margin-top:18px;border-radius:18px;border:1px solid ' + attBorder + ';background:' + attBg + ';padding:28px">'
      + '<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:space-between">'
      + '<div class="fg-att-summary" style="flex:1 1 360px;min-width:260px">'
      + '<div style="display:inline-flex;align-items:center;gap:9px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.82rem;color:' + attKick + ';margin-bottom:8px"><span>' + (allDone ? '🎓' : '🔒') + '</span> Attestation de formation</div>'
      + '<h3 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;font-size:1.6rem;margin:0 0 6px;color:#fff">' + attTitle + '</h3>'
      + '<p style="color:#cbd5e1;font-size:.96rem;margin:0;max-width:520px">' + attDesc + '</p></div>'
      + '<button data-act="getCert"' + (allDone ? '' : ' disabled') + ' style="flex:0 0 auto;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1rem;color:' + attBtnColor + ';background:' + attBtnBg + ';border:none;cursor:' + (allDone ? 'pointer' : 'not-allowed') + ';padding:14px 26px;border-radius:999px">' + (allDone ? attText('Mon attestation · ', 'My certificate · ') + attStatusLabel() : attText('Verrouillé', 'Locked')) + '</button></div>'
      + (state.certVisible && allDone ? certBlock() : '') + '</div>';

    return '<div><section style="position:relative;overflow:hidden;border-bottom:1px solid #1e293b;background:radial-gradient(120% 100% at 80% -10%,#16202f 0%,#0a0e17 55%)">'
      + '<svg viewBox="0 0 520 600" aria-hidden="true" style="position:absolute;right:-40px;top:50%;transform:translateY(-50%);height:150%;opacity:.5;pointer-events:none"><g fill="none" stroke-linecap="round"><path d="M40 600 V330 A220 220 0 0 1 480 330 V600" stroke="rgba(255,255,255,.06)" stroke-width="2"></path><path d="M130 600 V350 A130 130 0 0 1 390 350 V600" stroke="rgba(210,35,37,.34)" stroke-width="3"></path><path d="M175 600 V360 A85 85 0 0 1 345 360 V600" stroke="rgba(255,255,255,.09)" stroke-width="2"></path><circle cx="260" cy="330" r="5" fill="rgba(239,90,92,.85)" stroke="none" style="animation:fgPulse 3.2s ease-in-out infinite"></circle></g></svg>'
      + '<div class="fg-hero-inner" style="position:relative;max-width:1120px;margin:0 auto;padding:52px 28px 44px;display:flex;flex-wrap:wrap;gap:44px;align-items:center;justify-content:space-between">'
      + '<div style="flex:1 1 520px;min-width:300px">'
      + '<div style="display:inline-flex;align-items:center;gap:10px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:1rem;line-height:1.2;color:#ef5a5c;margin-bottom:18px"><span style="width:7px;height:7px;border-radius:50%;background:#d22325;box-shadow:0 0 8px rgba(210,35,37,.9)"></span>Formation guidée · Nouveaux travailleurs</div>'
      + '<h1 class="fg-h1" id="fgTitre" tabindex="-1" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;line-height:1.02;font-size:clamp(2.3rem,5vw,3.5rem);margin:0 0 16px">La prévention des TMS,<br><span class="mr-plate" style="color:#ef5a5c">pas à pas.</span></h1>'
      + '<p class="fg-hero-sub" style="max-width:540px;color:#cbd5e1;font-size:1.1rem;margin:0 0 24px">Une formation découpée en <strong style="color:#fff">notions courtes</strong> : une page par notion, dans l\'ordre. À la fin de chaque module, un mini-quiz. Ton attestation t\'attend au bout.</p>'
      + '<div class="fg-hero-actions" style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">'
      + '<button class="fg-cta" data-act="start" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.02rem;color:#fff;border:none;cursor:pointer;padding:14px 26px;border-radius:999px;background:linear-gradient(135deg,#e23a3c,#a81a1c);box-shadow:0 6px 20px rgba(210,35,37,.36)">' + startLabel + ' →</button>'
      + (started ? '<button class="fg-ghost" data-act="reset" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:.88rem;color:#8694ad;background:transparent;border:1px solid #1e293b;cursor:pointer;padding:13px 20px;border-radius:999px">↺ Recommencer</button>' : '') + '</div></div>'
      + '<div class="fg-hero-visual">'
      + '<div class="fg-hero-anatomy" aria-hidden="true"><anatomy-hero-model data-src="models/male-full-body-ecorche-hero.glb" data-poster="images/hero-anatomy.webp"></anatomy-hero-model></div>'
      + '<div class="fg-hero-card" style="position:relative;z-index:2;flex:0 0 auto;width:264px;background:rgba(13,19,32,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid #1e293b;border-radius:18px;padding:22px 24px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.55)">'
      + '<div class="fg-ring" style="position:relative;width:148px;height:148px;margin:0 auto 8px"><svg viewBox="0 0 120 120" style="width:148px;height:148px;transform:rotate(-90deg)"><circle cx="60" cy="60" r="52" fill="none" stroke="#1e293b" stroke-width="11"></circle><circle cx="60" cy="60" r="52" fill="none" stroke="#d22325" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + ringDash + '" style="transition:stroke-dasharray .6s"></circle></svg>'
      + '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span class="fg-pct" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:min(2.6rem,46px);line-height:1;color:#fff">' + pct + '%</span></div></div>'
      + '<div style="font-size:.78rem;line-height:1.3;text-transform:uppercase;letter-spacing:.12em;color:#8694ad;font-weight:700;margin-bottom:10px">quiz validés</div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.05rem;line-height:1.2;color:#fff">' + doneCount + ' / ' + total + ' modules validés</div>'
      + '<div style="color:#cbd5e1;font-size:.86rem;margin-top:6px">' + visitedCount + ' / ' + totalNotions + ' notions consultées</div>'
      + '<div style="color:#8694ad;font-size:.86rem;margin-top:2px">' + progressHint + '</div></div></div></div></section>'
      + '<section style="max-width:1120px;margin:0 auto;padding:34px 28px 64px">'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.5rem;line-height:1.2;display:flex;align-items:center;gap:10px;margin-bottom:22px"><span style="width:5px;height:1.25rem;background:#d22325;border-radius:3px"></span>Le parcours · ' + totalNotions + ' notions</div>'
      + '<div style="display:flex;flex-direction:column;gap:14px">' + cards + '</div>'
      + att
      + '<p style="color:#8694ad;font-size:.82rem;margin:20px 2px 0;line-height:1.6">Formation guidée · Nouveaux travailleurs &nbsp;·&nbsp; Sources : CNESST (2023) · INSPQ. ' + (stockageRefuse ? 'Cet appareil n’enregistre pas ta progression.' : 'La progression est enregistrée sur cet appareil.') + '</p>'
      + '</section></div>';
  }

  function notionRow(tag, title, gi, isDone, bg, border, status) {
    var tagBg = isDone ? 'rgba(16,185,129,.16)' : 'rgba(210,35,37,.16)';
    var tagColor = isDone ? '#34d399' : '#ef5a5c';
    return '<button class="fg-not" data-open="' + gi + '" style="display:flex;align-items:center;gap:12px;text-align:left;cursor:pointer;background:' + bg + ';border:1px solid ' + border + ';border-radius:10px;padding:10px 14px;font-family:\'Barlow\',sans-serif">'
      + '<span style="flex:0 0 auto;width:24px;height:24px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:.74rem;font-weight:800;font-family:\'Barlow Condensed\',sans-serif;background:' + tagBg + ';color:' + tagColor + '">' + tag + '</span>'
      + '<span style="flex:1 1 auto;color:#e2e8f0;font-weight:600;font-size:.97rem">' + esc(title) + '</span>'
      + (status ? '<span class="fg-not-status" style="flex:0 1 auto;color:' + (isDone ? '#34d399' : '#8694ad') + ';font-size:.74rem;font-weight:600">' + esc(status) + '</span>' : '')
      + '<span style="flex:0 0 auto;color:#8694ad">→</span></button>';
  }

  /* ---------- sondage « appréciation de l'app » (avant l'enregistrement) ---------- */
  var STAR_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
  function starRow() {
    var r = state.appRating || 0, s = '';
    for (var i = 1; i <= 5; i++) { var on = i <= r; s += '<button type="button" class="fg-star' + (on ? ' on' : '') + '" data-star="' + i + '" aria-label="' + i + ' sur 5" aria-pressed="' + on + '">' + STAR_SVG + '</button>'; }
    return s;
  }
  function appSurveyBlock() {
    return '<div class="att-survey" style="margin:0 0 20px">'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px">Ton avis sur l\'application</label>'
      + '<p style="color:#8694ad;font-size:.84rem;margin:0 0 12px">Comment trouves-tu l\'application ? <span style="opacity:.8">(facultatif)</span></p>'
      + '<div class="fg-stars" id="appStars" role="radiogroup" aria-label="Appréciation de l\'application">' + starRow() + '</div>'
      + '<textarea id="appComment" rows="2" placeholder="Une remarque sur l\'application ? (facultatif)" style="width:100%;background:#0d1320;border:1px solid #1e293b;border-radius:10px;padding:.6rem .8rem;color:#f1f5f9;font:inherit;font-size:.95rem;resize:vertical;min-height:40px;margin-top:12px">' + esc(state.appComment || '') + '</textarea>'
      + '</div>';
  }
  function setAppRating(n) {
    state.appRating = n; saveAppr();
    if (!app) return;
    app.querySelectorAll('#appStars .fg-star').forEach(function (b) { var v = +b.getAttribute('data-star'), on = v <= n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  /* ---------- signature obligatoire (dessinée) ---------- */
  function appSignBlock() {
    return '<div class="att-sign" style="margin:0 0 20px">'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">2</span> Signe ton attestation</label>'
      + '<p style="color:#8694ad;font-size:.84rem;margin:0 0 10px">Trace ta signature dans le cadre, au doigt, au stylet ou à la souris.</p>'
      + '<div class="fg-sig-wrap" style="position:relative;background:#fff;border:1px solid #1e293b;border-radius:10px;overflow:hidden">'
      + '<canvas id="attSig" class="fg-sig" style="display:block;width:100%;height:150px;touch-action:none;cursor:crosshair"></canvas>'
      + '<span id="attSigPh" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:.95rem;font-style:italic;pointer-events:none">✍ Signe ici</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button type="button" id="attSigClear" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.03em;font-size:.78rem;color:#8694ad;background:transparent;border:1px solid #1e293b;border-radius:999px;padding:7px 16px;cursor:pointer">↺ Effacer</button></div>'
      + '</div>';
  }

  /* Une fois l'attestation reçue : passer de la formation à son propre poste. */
  function evalBlock() {
    return '<div style="margin-top:18px;background:#0d1320;border:1px solid #1e293b;border-radius:14px;padding:20px 22px"><h3 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.25rem;color:#fff;margin:0 0 6px">Et à ton poste ?</h3>'
      + '<p style="color:#cbd5e1;margin:0 0 14px">Coche ce qui ressemble à ton travail. L\'autoévaluation te montre quoi améliorer.</p>'
      + '<a href="evaluation/" style="display:inline-block;font-weight:700;color:#fff;background:#a81a1c;border-radius:10px;padding:12px 18px;text-decoration:none">Faire mon autoévaluation →</a></div>';
  }
  function certBlock() {
    var receipt = attStatus(), recorded = attRecorded();
    var certDate = /^\d{4}-\d{2}-\d{2}$/.test(receipt.date || '') ? new Date(receipt.date + 'T12:00:00') : new Date();
    var d = certDate.toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
    return '<div class="fg-att-details" style="margin-top:24px;position:relative;max-width:560px">' + attReceiptBlock()
      + '<div id="certDoc" style="background:#fff;color:#111;border-radius:14px;padding:32px 30px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4)">'
      + '<img src="images/logo_roger.png" alt="Machines Roger International" style="height:50px;background:#000;border-radius:8px;padding:4px 6px;margin-bottom:14px">'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.06em;font-size:1.4rem;line-height:1.2;color:#d22325">ATTESTATION DE FORMATION</div>'
      + '<div style="color:#555;font-size:.92rem;margin:4px 0 20px">Prévention des troubles musculosquelettiques · Mine souterraine</div>'
      + '<div style="font-size:.74rem;text-transform:uppercase;letter-spacing:.14em;color:#888">Décerné à</div>'
      + '<div id="certName" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.6rem;color:#111;border-bottom:2px solid #d22325;display:inline-block;margin:8px auto 12px;padding:2px 18px 4px">' + (esc(state.certName) || '—') + '</div>'
      + '<div id="certSigBox" style="' + (state.sigData ? '' : 'display:none;') + 'margin:0 auto 14px"><img id="certSig" src="' + (state.sigData || '') + '" alt="Signature" style="height:52px;object-fit:contain;display:block;margin:0 auto"><div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.12em;color:#999;margin-top:2px">Signature</div></div>'
      + '<div style="display:flex;gap:26px;justify-content:center;flex-wrap:wrap;color:#333;font-size:.9rem;margin-bottom:14px"><span>5 modules validés</span><span>' + d + '</span></div>'
      + (receipt.signatureConfirmed ? '<p style="font-size:.75rem;color:#555">' + attText('Signature transmise au service de formation.', 'Signature received by the training service.') + '</p>' : '')
      + '<div style="font-weight:700;color:#111;font-size:.86rem">Machines Roger International</div></div>'
      + (recorded ? evalBlock() : '<div class="att-save" style="margin-top:22px;background:#0d1320;border:1px solid #1e293b;border-radius:14px;padding:20px 22px">'
      + '<div style="display:inline-flex;align-items:center;gap:8px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:1.05rem;line-height:1.2;color:#fff;margin-bottom:8px">📋 Enregistre ta formation</div>'
      + '<p style="color:#8694ad;font-size:.88rem;margin:0 0 18px">Ta réussite doit être <strong style="color:#cbd5e1">enregistrée</strong> pour être transmise à Machines Roger International.</p>'
      + '<div class="att-emp" style="position:relative;margin:0 0 18px">'
      + '<label for="attName" style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">1</span> Choisis ton nom dans la liste</label>'
      + '<input id="attName" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="empSugg" aria-describedby="empHint" placeholder="Prénom et nom" value="' + esc(state.certName) + '" style="width:100%;background:#0d1320;border:1px solid #1e293b;border-radius:10px;padding:.7rem .9rem;color:#f1f5f9;font:inherit;font-size:1rem">'
      + '<div id="empSugg" class="emp-sugg" role="listbox" aria-label="Noms trouvés" hidden></div>'
      + '<p id="empHint" role="status" style="color:#8694ad;font-size:.82rem;margin:.5rem 0 0">Commence à taper ton nom, puis choisis-le dans la liste.</p></div>'
      + appSignBlock()
      + '<details style="margin-bottom:20px"><summary style="cursor:pointer;padding:8px 0">' + attText('Donner un avis (facultatif)', 'Leave feedback (optional)') + '</summary>' + appSurveyBlock() + '</details>'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">3</span> Enregistre ta formation</label>'
      + '<button class="fg-cta" data-act="save" id="attSave" disabled style="width:100%;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.05rem;color:#fff;background:linear-gradient(135deg,#047857,#065f46);border:none;border-radius:12px;padding:15px 24px;cursor:pointer;box-shadow:0 6px 18px rgba(16,185,129,.35);opacity:.5;transition:opacity .2s">✔ Transmettre mon attestation</button>'
      + '</div>')
      + '<div id="saveMsg" role="status" aria-live="polite" hidden style="margin-top:14px;border-radius:10px;padding:12px 14px;font-size:.92rem;font-weight:600;line-height:1.5"></div>'
      + '</div>';
  }

  /* Ce que la personne saura faire : affiché à l'ouverture de chaque module. */
  var OBJECTIFS = {
    comprendre: "À la fin, tu sauras reconnaître un TMS et agir dès le premier inconfort.",
    charge: "À la fin, tu sauras mesurer ton effort et réduire la fatigue de tes muscles.",
    sommeil: "À la fin, tu sauras protéger ton sommeil, même après un quart de nuit.",
    hygiene: "À la fin, tu sauras quelles habitudes t'aident à récupérer.",
    reflexes: "À la fin, tu sauras te placer pour soulever une charge, et à qui signaler un inconfort."
  };
  /* ---------------- RENDU : LECTEUR ---------------- */
  function renderViewer() {
    var st = steps();
    var cur = st[state.idx] || st[0];
    var m = cur.module, notionCount = m.notions.length;
    var kicker, counter, barPct, title, body = '';
    if (cur.kind === 'notion') {
      kicker = 'Notion ' + (cur.ni + 1) + ' sur ' + notionCount;
      counter = (cur.ni + 1) + ' / ' + notionCount;
      barPct = Math.round((cur.ni + 1) / (notionCount + 1) * 100);
      title = cur.notion.title;
      body = (cur.ni === 0 && OBJECTIFS[m.id] ? '<p class="fg-objectif">🎯 ' + esc(OBJECTIFS[m.id]) + '</p>' : '')
        + (cur.notion.custom ? renderCustom(cur.notion) : renderGeneric(cur.notion));
    } else {
      kicker = 'Quiz du module'; counter = 'Quiz'; barPct = 100; title = 'Quiz · ' + m.title;
      body = renderQuiz(m);
    }
    var last = state.idx >= st.length - 1;
    var nextLabel, nextBg;
    if (cur.kind === 'quiz') {
      var sc = moduleScore(m);
      nextLabel = state.vientDeFinir ? 'Continuer vers mon attestation →' : last ? 'Terminer →' : 'Module suivant →';
      nextBg = sc.passed ? 'linear-gradient(135deg,#047857,#065f46)' : 'linear-gradient(135deg,#e23a3c,#a81a1c)';
    } else { nextLabel = 'Suivant →'; nextBg = 'linear-gradient(135deg,#e23a3c,#a81a1c)'; }
    var prevDis = state.idx <= 0;

    return '<div><div class="fg-barre-fixe" style="z-index:30;background:rgba(13,19,32,.94);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid #1e293b">'
      + '<div class="fg-barre" style="max-width:880px;margin:0 auto;padding:11px 28px;display:flex;align-items:center;gap:16px;justify-content:space-between">'
      + '<button class="fg-nav" data-act="goSommaire" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.03em;font-size:.8rem;color:#8694ad;background:none;border:1px solid #1e293b;border-radius:999px;padding:7px 15px;cursor:pointer;white-space:nowrap;flex:0 0 auto">☰ Sommaire</button>'
      + '<div class="fg-barre-t" style="flex:1 1 auto;text-align:center;min-width:0"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:.74rem;color:#ef5a5c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Module ' + m.num + ' · ' + esc(m.title) + '</div></div>'
      + '<div style="flex:0 0 auto;display:flex;align-items:center;gap:12px">'
      + '<div id="fg-timer" title="Temps passé dans la formation" style="display:inline-flex;align-items:center;gap:6px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.82rem;color:#8694ad;white-space:nowrap;font-variant-numeric:tabular-nums"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:.7"><circle cx="12" cy="12" r="9"></circle><path d="M12 7.5V12l3 1.8"></path></svg><span data-timer>' + fmtClock(liveTotalMs()) + '</span></div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.82rem;color:#8694ad;white-space:nowrap">' + counter + '</div></div></div>'
      + '<div style="height:4px;background:#0a0e17"><div style="height:100%;width:' + barPct + '%;background:linear-gradient(90deg,#e23a3c,#ef5a5c);transition:width .4s"></div></div></div>'
      + '<main style="max-width:880px;margin:0 auto;padding:30px clamp(16px,5vw,28px) 40px;min-height:50vh">'
      + '<div style="display:inline-flex;align-items:center;gap:9px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:.84rem;color:#ef5a5c;margin-bottom:10px"><span style="width:7px;height:7px;border-radius:50%;background:#d22325;box-shadow:0 0 8px rgba(210,35,37,.9)"></span>' + kicker + '</div>'
      + '<h1 id="fgTitre" tabindex="-1" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;line-height:1.05;font-size:clamp(1.9rem,4vw,2.7rem);margin:0 0 22px;color:#fff">' + esc(title) + '</h1>'
      + body
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:40px;padding-top:22px;border-top:1px solid #1e293b">'
      + '<button class="fg-nav" data-act="prev"' + (prevDis ? ' disabled' : '') + ' style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.9rem;color:' + (prevDis ? '#475569' : '#8694ad') + ';background:none;border:1px solid #1e293b;border-radius:999px;padding:11px 20px;cursor:' + (prevDis ? 'not-allowed' : 'pointer') + '">← Précédent</button>'
      + '<button class="fg-cta" data-act="next" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.95rem;color:#fff;background:' + nextBg + ';border:none;border-radius:999px;padding:12px 24px;cursor:pointer">' + nextLabel + '</button></div></main></div>';
  }

  function renderGeneric(n) { return renderExtra(n); }

  /* Diapo écrite dans la page (diapos.js) : un dessin sans mots et du vrai texte, lisible au téléphone et par le lecteur d'écran.
     Si diapos.js manque (page gardée d'une ancienne version), le message de la leçon s'affiche quand même. */
  function diapo(n) {
    return (window.TMSDiapos && window.TMSDiapos.html(n.id, 'fr')) || '<div class="fg-kb"><p class="lead">' + esc(n.intro) + '</p><ul class="plainlist">'
      + (n.points || n.cards || []).map(function (p) { return '<li>' + esc(p.title) + ' : ' + esc(p.text) + '</li>'; }).join('') + '</ul></div>';
  }

  function renderExtra(n) {
    var x = n.extra;
    if (x === 'borg') return borgWidget();
    if (x === 'fatigue') return fatigueWidget();
    if (x === 'diapo') return diapo(n);
    if (x === 'balance') return balanceWidget();
    if (x === 'sommeil') return sommeilWidget();
    if (x === 'nuit') return nuitWidget();
    if (x === 'leviers12' || x === 'leviers34') return leviersWidget(x);
    return '';
  }

  /* Le détail s'ouvre juste sous le niveau touché : au bas de la liste, il était hors de l'écran d'un téléphone. */
  var BORG_DETAIL = '<div id="borgDetail" aria-live="polite">';
  function borgWidget() {
    var rows = BORG_LEVELS.map(function (l) {
      var on = state.borgSel === l.num;
      return '<button class="fg-opt" data-borg="' + l.num + '" aria-expanded="' + on + '" style="display:flex;align-items:center;gap:16px;text-align:left;cursor:pointer;background:' + (on ? 'rgba(255,255,255,.06)' : 'rgba(17,24,39,.5)') + ';border:1px solid ' + (on ? l.badge : '#1e293b') + ';border-radius:11px;padding:9px 14px;width:100%">'
        + '<span style="flex:0 0 auto;width:38px;height:38px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.35rem;color:#0a0e17;background:' + l.badge + '">' + l.num + '</span>'
        + '<span style="flex:1 1 0;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:2px 16px"><span style="flex:0 0 auto;min-width:128px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.98rem;color:#fff">' + esc(l.name) + '</span>'
        + '<span style="flex:1 1 180px;min-width:0;color:#9aa7bd;font-size:.9rem">' + esc(l.desc) + '</span></span></button>' + (on ? BORG_DETAIL + borgDetail() + '</div>' : '');
    }).join('');
    return '<div style="margin-top:26px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.35rem;line-height:1.2;color:#ef5a5c;display:flex;align-items:baseline;gap:0 10px;flex-wrap:wrap;margin-bottom:8px">Échelle de l\'effort perçu <span style="font-size:.92rem;color:#8694ad;letter-spacing:.02em">(adaptée de Borg)</span></div>'
      + '<p style="color:#9aa7bd;font-size:.96rem;margin:0 0 16px">Choisis un niveau : tu verras ce qu\'il veut dire au travail, et quoi faire.</p>'
      + '<div style="display:flex;gap:clamp(8px,2vw,14px);align-items:stretch"><div style="flex:0 0 auto;display:flex;flex-direction:column;align-items:center;width:clamp(58px,14vw,78px)"><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:.72rem;color:#34d399;text-align:center;line-height:1.2;margin-bottom:6px">Intensité<br>faible</span><span style="flex:1 1 auto;width:9px;border-radius:999px;background:linear-gradient(#22c55e,#86c531 32%,#f9d423 40%,#eab308 51%,#f97316 60%,#f76b1c 70%,#ef4444 78%,#c81e1e)"></span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:.72rem;color:#ef4444;text-align:center;line-height:1.2;margin-top:6px">Intensité<br>élevée</span></div>'
      + '<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:7px">' + rows + (state.borgSel == null ? BORG_DETAIL + '</div>' : '') + '</div></div></div>';
  }
  function borgDetail() {
    if (state.borgSel == null) return '';
    var l = BORG_LEVELS[state.borgSel], z = borgZone(state.borgSel);
    return '<div style="border-radius:14px;border:1px solid #1e293b;background:rgba(13,19,32,.6);overflow:hidden">'
      + '<div style="display:flex;align-items:center;gap:14px;padding:15px 18px;border-bottom:1px solid #1e293b"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.6rem;color:#0a0e17;background:' + l.badge + '">' + l.num + '</span>'
      + '<div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.15rem;line-height:1.2;color:#fff">' + esc(l.name) + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.78rem;color:' + z.color + '">' + z.label + '</div></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1px;background:#1e293b">'
      + '<div style="background:#0a0e17;padding:14px 18px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.78rem;color:#8694ad;margin-bottom:5px">Au travail</div><p style="color:#dbe3ee;font-size:.95rem;margin:0">' + esc(z.work) + '</p></div>'
      + '<div style="background:#0a0e17;padding:14px 18px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.78rem;color:' + z.color + ';margin-bottom:5px">Quoi faire</div><p style="color:#dbe3ee;font-size:.95rem;margin:0">' + esc(z.action) + '</p></div></div></div>';
  }

  function fatigueWidget() {
    var rows = FATIGUE.map(function (r) {
      return '<div class="fg-fat-cause" style="grid-column:1;display:flex;align-items:center;gap:14px;background:#0c111b;border:1px solid #1e293b;border-radius:12px;padding:14px 16px"><span style="flex:0 0 auto;width:46px;height:46px;display:flex;align-items:center;justify-content:center;color:' + r.color + ';background:rgba(255,255,255,.04);border:1px solid #283449;clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg(r.icon, 2.1, 20) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.02rem;color:#fff;line-height:1.2">' + esc(r.cause) + '</span></div>'
        + '<div class="fg-fat-fleche" style="grid-column:2;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg('<path d="M6 5l7 7-7 7"></path><path d="M13 5l7 7-7 7" opacity=".5"></path>', 2.6, 26) + '</div>'
        + '<div class="fg-fat-effet" style="grid-column:3;display:flex;align-items:center;background:#0c111b;border:1px solid #1e293b;border-radius:12px;padding:14px 16px"><span style="color:#cbd5e1;font-size:.94rem">' + esc(r.effect) + '</span></div>';
    }).join('');
    return '<div style="margin-top:26px"><div style="display:flex;align-items:center;gap:14px;background:#0d1320;border:1px solid rgba(210,35,37,.4);border-radius:12px;padding:14px 18px;margin-bottom:20px"><span style="flex:0 0 auto;width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:#ef5a5c;background:rgba(210,35,37,.12);border:1px solid rgba(210,35,37,.4);clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg('<line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2.3, 18) + '</span><span style="color:#dbe3ee;font-size:.98rem">La fatigue musculaire mène à une <strong style="color:#ef5a5c">augmentation du risque de blessure</strong>.</span></div>'
      + '<strong style="color:#fff;display:block;margin-bottom:12px">Trois conséquences s\'enchaînent :</strong>'
      + '<div class="fg-fat" style="display:grid;grid-template-columns:1fr 44px 1fr;gap:14px 10px;align-items:stretch">'
      + '<div class="fg-fat-tete" style="grid-column:1;display:flex"><div style="flex:1;text-align:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.92rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);padding:9px 0;clip-path:polygon(0 0,100% 0,92% 50%,100% 100%,0 100%)">Cause</div></div><div class="fg-fat-tete" style="grid-column:2"></div><div class="fg-fat-tete" style="grid-column:3;display:flex"><div style="flex:1;text-align:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.92rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);padding:9px 0;clip-path:polygon(8% 0,100% 0,100% 100%,8% 100%,0 50%)">Effet</div></div>'
      + rows + '</div>'
      + '<div style="display:flex;align-items:center;gap:14px;background:#0d1320;border:1px solid rgba(210,35,37,.4);border-radius:12px;padding:14px 18px;margin-top:20px"><span style="flex:0 0 auto;width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1h6c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"></path>', 2.2, 18) + '</span><span style="color:#dbe3ee;font-size:.98rem"><strong style="color:#fff">Agir tôt</strong> permet de préserver tes capacités, de <strong style="color:#ef5a5c">réduire le risque de blessure</strong> et de protéger ta santé à long terme.</span></div></div>';
  }

  function balanceCol(title, items, accent, headIcon, dotBg, dotBorder) {
    var rows = items.map(function (it) {
      return '<div style="display:flex;align-items:center;gap:14px;padding:11px 2px"><span style="flex:0 0 auto;width:40px;height:40px;border-radius:50%;background:' + dotBg + ';border:1px solid ' + dotBorder + ';display:flex;align-items:center;justify-content:center;color:' + accent + '">' + svg(it.icon, 2.1, 19) + '</span><span style="color:#e6edf6;font-size:1rem">' + esc(it.label) + '</span></div>';
    }).join('');
    var border = accent === '#34d399' ? 'rgba(16,185,129,.45)' : 'rgba(210,35,37,.45)';
    var bg = accent === '#34d399' ? 'linear-gradient(180deg,rgba(16,185,129,.07),rgba(13,19,32,.4))' : 'linear-gradient(180deg,rgba(210,35,37,.07),rgba(13,19,32,.4))';
    var headBg = accent === '#34d399' ? '#0e9f6e' : '#d22325';
    var hb = accent === '#34d399' ? 'rgba(16,185,129,.3)' : 'rgba(210,35,37,.3)';
    return '<div style="border:1px solid ' + border + ';border-radius:16px;background:' + bg + ';padding:20px 20px 22px"><div style="display:flex;align-items:center;gap:14px;border-bottom:1px solid ' + hb + ';padding-bottom:14px;margin-bottom:6px"><span style="flex:0 0 auto;width:48px;height:48px;border-radius:50%;background:' + headBg + ';display:flex;align-items:center;justify-content:center;color:#fff">' + headIcon + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.28rem;color:' + accent + ';line-height:1.05">' + title + '</span></div>' + rows + '</div>';
  }
  function balanceWidget() {
    var load = balanceCol('Ce qui augmente la charge', BALANCE.load, '#ef5a5c', '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3-1.5 4-1.5 6.5A4 4 0 0 0 14 12c.3-1 .2-1.8-.2-2.8 1.8.9 3.2 2.9 3.2 5.3a5 5 0 1 1-10 0c0-3.6 3.5-5 5.2-12.5z"></path></svg>', 'rgba(210,35,37,.16)', 'rgba(210,35,37,.4)');
    var rest = balanceCol('Ce qui t\'aide à récupérer', BALANCE.restore, '#34d399', svg('<path d="M3 12h3l2 5 4-10 2 5h4"></path>', 2.3, 24), 'rgba(16,185,129,.16)', 'rgba(16,185,129,.4)');
    return '<div style="margin-top:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px">' + load + rest + '</div>';
  }

  function sommeilWidget() {
    function card(ic, t, p) { return '<div style="border:1px solid #1e293b;border-radius:14px;background:rgba(13,19,32,.6);padding:20px"><div style="display:flex;align-items:center;gap:14px;border-bottom:1px solid #1e293b;padding-bottom:13px;margin-bottom:13px"><span style="flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:#d22325;display:flex;align-items:center;justify-content:center;color:#fff">' + svg(ic, 2.2, 22) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.2rem;color:#fff;line-height:1.05">' + t + '</span></div><p style="color:#cbd5e1;font-size:1rem;margin:0">' + p + '</p></div>'; }
    return '<div style="margin-top:24px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:.86rem;color:#ef5a5c;margin-bottom:6px">Le réparateur n°1</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02;margin-bottom:20px">Pendant que tu dors, ton corps se répare</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px">'
      + card('<path d="M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2 2.5-2.5z"></path>', 'Le corps se répare', 'Tes muscles et tes articulations récupèrent surtout pendant ton sommeil.')
      + card('<path d="M9 12h6"></path><path d="M10 8H7a4 4 0 0 0 0 8h3"></path><path d="M14 8h3a4 4 0 0 1 0 8h-3"></path>', 'Moins de blessures', "En manque de sommeil, le risque d'accident et de faux mouvement augmente nettement.")
      + card('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 'Vigilance', "Éveillé 17 h d'affilée, ta vigilance équivaut à un taux d'alcool de 0,05.")
      + '</div>'
      + '<div style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;gap:16px 22px;background:linear-gradient(120deg,rgba(210,35,37,.16),rgba(210,35,37,.06));border:1px solid rgba(210,35,37,.45);border-radius:14px;padding:16px 20px"><div style="display:flex;align-items:center;gap:14px;flex:1 1 360px"><span style="flex:0 0 auto;width:42px;height:42px;border-radius:50%;background:#d22325;display:flex;align-items:center;justify-content:center;color:#fff">' + svg('<rect x="2" y="7" width="16" height="10" rx="2"></rect><line x1="22" y1="11" x2="22" y2="13"></line>', 2.2, 20) + '</span><div><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.18rem;display:block;line-height:1.2;color:#fff">La fatigue ne se rattrape pas</span><span style="display:block;color:#cbd5e1;font-size:.95rem">en une grasse matinée : elle s\'accumule comme une dette.</span></div></div>'
      + '<div style="display:flex;align-items:center;gap:12px;border-left:1px solid rgba(210,35,37,.4);padding-left:20px"><span style="flex:0 0 auto;width:42px;height:42px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid #283449;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg('<rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>', 2.2, 20) + '</span><div style="color:#fff;font-size:1rem;line-height:1.2">Vise <b style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.3rem;color:#ef5a5c">7 à 9 h</b><span style="display:block;color:#cbd5e1;font-size:.92rem">par 24 h.</span></div></div></div></div>';
  }

  function nuitWidget() {
    var cards = NUIT.map(function (c) {
      return '<div style="border:1px solid #1e293b;border-radius:14px;background:rgba(13,19,32,.6);padding:18px 18px 20px"><div style="display:flex;align-items:center;gap:13px;border-bottom:1px solid #1e293b;padding-bottom:12px;margin-bottom:12px"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:50%;background:#0c0f17;border:1px solid #283449;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg(c.icon, 2.1, 21) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.12rem;color:#fff;line-height:1.05">' + esc(c.title) + '</span></div><p style="color:#cbd5e1;font-size:.97rem;margin:0">' + esc(c.text) + '</p></div>';
    }).join('');
    return '<div style="margin-top:24px"><div style="display:flex;align-items:center;gap:14px;margin-bottom:6px"><span style="flex:0 0 auto;color:#fff"><svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"></path></svg></span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02">Dormir le jour, travailler la nuit</span></div>'
      + '<p style="color:#9aa7bd;font-size:1.02rem;margin:0 0 20px;max-width:680px">Le corps n\'aime pas naturellement dormir le jour. Ces réflexes aident à mieux récupérer entre les quarts.</p>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px">' + cards + '</div></div>';
  }

  function leviersWidget(which) {
    var g = LEVIERS[which];
    var cards = g.cards.map(function (card) {
      var rows = card.rows.map(function (row) {
        return '<div style="display:flex;align-items:center;gap:15px;padding:14px 0;border-bottom:1px solid rgba(255,255,255,.05)"><span style="flex:0 0 auto;width:46px;height:46px;border-radius:50%;border:1.5px solid rgba(210,35,37,.55);display:flex;align-items:center;justify-content:center;color:#fff">' + svg(row.icon, 2, 22) + '</span><span style="flex:0 0 auto;width:2px;height:38px;background:#d22325;border-radius:2px"></span><span style="color:#9aa7bd;font-size:.97rem"><b style="color:#fff;font-weight:700">' + esc(row.bold) + '&nbsp;:</b> ' + esc(row.text) + '</span></div>';
      }).join('');
      return '<div style="border:1px solid rgba(210,35,37,.4);border-radius:16px;overflow:hidden;background:rgba(13,19,32,.5)"><div style="display:flex;align-items:center;gap:14px;background:linear-gradient(90deg,#d22325,#a81a1c);padding:14px 18px"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:50%;background:#0a0e17;display:flex;align-items:center;justify-content:center;color:#fff">' + svg(card.icon, 2, 22) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.4rem;color:#fff;line-height:1">' + esc(card.title) + '</span></div><div style="padding:8px 18px 14px">' + rows + '</div></div>';
    }).join('');
    return '<div style="margin-top:24px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:.86rem;color:#ef5a5c;margin-bottom:4px">' + esc(g.kicker) + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02;margin-bottom:20px">' + esc(g.title) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px">' + cards + '</div></div>';
  }

  /* ---------- Module 1 : notions « base de connaissances » ---------- */
  function renderCustom(n) {
    if (n.custom === 'cSource') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>Commence par réduire l\'effort.</strong> Ensuite, organise le travail. Enfin, soigne tes gestes.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>1. Réduis l\'effort</h4><ul class="plainlist"><li>Utilise une aide mécanique quand c\'est possible</li><li>Porte moins à la fois</li><li>Travaille à deux pour les objets encombrants</li><li>Place le travail entre tes hanches et tes épaules</li></ul></div>'
      + '<div class="card"><h4>2. Organise le travail</h4><ul class="plainlist"><li>Dégage l\'espace avant de commencer</li><li>Garde le matériel fréquent à portée de main</li><li>Alterne les tâches</li></ul></div>'
      + '<div class="card"><h4>3. Soigne tes gestes</h4><ul class="plainlist"><li>Garde la charge près du corps</li><li>Plie les genoux</li><li>Pivote avec tes pieds, jamais avec le tronc</li></ul></div>'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>Exemple : des tiges ou des boyaux à déplacer</h4><ul class="plainlist"><li>Une aide mécanique est là ? Utilise-la</li><li>Sinon, porte moins à la fois ou demande de l\'aide</li><li>Ensuite seulement : charge près du corps, genoux pliés</li></ul></div>' + '</div></div>';
    if (n.custom === 'cPousser') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>Une charge lourde se pousse, elle ne se tire pas.</strong> Le poids de ton corps fait le travail.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>Quand tu pousses</h4><ul class="plainlist"><li>Tu utilises le poids de ton corps</li><li>Ton dos reste en position neutre</li></ul></div>'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>Quand tu tires</h4><ul class="plainlist"><li>Tes épaules forcent davantage</li><li>Le bas de ton dos aussi</li></ul></div>' + '</div></div>';
    if (n.custom === 'cSignaler') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>Un inconfort qui revient n\'est pas une faiblesse à cacher.</strong> C\'est une information à partager vite.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>Pourquoi signaler tôt</h4><ul class="plainlist"><li>Un TMS pris tôt se soigne plus facilement</li><li>On peut ajuster le poste de travail ou la tâche</li><li>On réduit le risque que ça devienne chronique</li><li>Ton signalement protège tes collègues</li></ul></div>'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>À qui en parler</h4><ul class="plainlist"><li>Ton superviseur immédiat, en premier</li><li>Le conseiller ou comité santé-sécurité</li><li>Les secouristes du site au besoin</li><li>N\'attends pas que ça empire</li></ul></div>' + '</div></div>';
    if (n.custom === 'cIntro') return '<div class="fg-kb"><p class="lead">Un trouble musculosquelettique (TMS), c\'est une atteinte des <strong>muscles</strong>, des <strong>tendons</strong>, des <strong>nerfs</strong>, des <strong>ligaments</strong> ou des <strong>articulations</strong>. Le travail la cause ou l\'aggrave.</p><p class="lead">Elle vient rarement d\'un seul accident : elle <strong style="color:var(--accent-l)">s\'installe progressivement</strong>. Les gestes répétés, les efforts et les postures s\'accumulent. Ton corps <strong>ne récupère plus assez</strong>.</p><p class="lead">Ça commence par un simple <strong style="color:var(--accent-l)">inconfort</strong>. Ça peut finir en <strong style="color:var(--accent-l)">lésion durable</strong>.</p><div class="alert"><div class="i">' + svg('<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2, 22) + '</div><div>Un TMS n\'a pas une seule cause : effort, posture, répétition, fatigue et environnement se cumulent. Agir dès le premier inconfort aide à éviter que le problème s\'installe.</div></div></div>';
    if (n.custom === 'cTypes') return '<div class="fg-kb"><p class="lead">Les formes de TMS les plus fréquentes chez les travailleurs. <strong style="color:var(--accent-l)">Le bas du dos est de loin la zone la plus touchée.</strong></p><div class="icards tms-c">'
      + '<article class="imgcard fg-typecard" data-type="lombalgie" role="button" tabindex="0" aria-label="Voir la fiche : Lombalgie" style="cursor:pointer;border:2px solid #d22325;box-shadow:0 0 0 4px rgba(210,35,37,.16),0 14px 38px rgba(0,0,0,.45)"><div style="position:absolute;top:.65rem;left:.65rem;z-index:3;background:linear-gradient(135deg,#e23a3c,#a81a1c);color:#fff;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.72rem;padding:.28rem .6rem;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.4)">★ Le plus fréquent</div><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_lombalgie.jpeg" alt="Lombalgie" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4 style="color:#ef5a5c">Lombalgie</h4><p>Douleur du bas du dos : <strong style="color:#e2e8f0">la zone la plus atteinte</strong> chez les travailleurs.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="tendinite" role="button" tabindex="0" aria-label="Voir la fiche : Tendinite" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_tendinite.jpeg" alt="Tendinite" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Tendinite</h4><p>Inflammation d\'un tendon : épaule, coude, poignet.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="bursite" role="button" tabindex="0" aria-label="Voir la fiche : Bursite" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_bursite.jpeg" alt="Bursite" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Bursite</h4><p>Inflammation des petits coussins des articulations&nbsp;: genoux, épaules.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="carpien" role="button" tabindex="0" aria-label="Voir la fiche : Canal carpien" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_carpien.jpeg" alt="Canal carpien" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Canal carpien</h4><p>Un nerf est comprimé au poignet&nbsp;: le nerf médian.</p></div></article></div></div>';
    if (n.custom === 'cZones') return renderZones();
    if (n.custom === 'cFacteurs') return renderFacteurs();
    if (n.custom === 'cEvolution') return renderEvolution();
    return '';
  }

  var ZONE_FICHES = [
    { z: 'cou', nom: 'Cou / nuque', icone: '🧣', img: 'images/zone_cou.jpeg',
      tms: ['Douleur au cou (cervicalgie)', 'Tensions de la nuque', 'Maux de tête qui partent du cou'],
      desc: "Ton cou porte ta tête toute la journée. Chaque fois que tu la penches vers l'avant, ses muscles forcent beaucoup plus.",
      conseils: ["Travaille entre la hauteur de tes hanches et celle de tes épaules : ton cou force moins.", "Relâche ta nuque par de courts mouvements réguliers.", "Garde la tête dans l'axe plutôt que tordue sur le côté."] },
    { z: 'epaules', nom: 'Épaules', icone: '💪', img: 'images/zone_epaules.jpeg',
      tms: ["Tendinite de l'épaule (coiffe des rotateurs)", 'Bursite', 'Épaule gelée (capsulite)'],
      desc: "Ton épaule bouge dans tous les sens, mais elle est peu stable. Travailler les bras levés ou loin du corps use vite ses tendons.",
      conseils: ["Travaille les coudes près du corps.", "Garde le plan de travail sous le niveau de tes épaules.", "Alterne les tâches qui sollicitent les bras en hauteur."] },
    { z: 'haut-dos', nom: 'Haut du dos', icone: '🦴', img: 'images/zone_dos.jpeg',
      tms: ['Douleur au haut du dos (dorsalgie)', 'Tensions entre les omoplates'],
      desc: "Ton haut du dos force quand tu te penches ou que tu travailles les bras vers l'avant. Premier signal : ça tire entre les omoplates.",
      conseils: ["Règle la hauteur du plan de travail.", "Ouvre les épaules et varie ta posture régulièrement.", "Rapproche la tâche pour ne pas travailler bras tendus."] },
    { z: 'bas-dos', nom: 'Bas du dos', icone: '🦴', img: 'images/zone_dos.jpeg',
      tms: ['Douleur au bas du dos (lombalgie)', 'Hernie discale', 'Douleur du nerf sciatique (sciatalgie)'],
      desc: "Ton bas du dos est la zone la plus touchée par les TMS. Tes disques encaissent des pressions énormes dès que tu te plies ou te tords avec une charge.",
      conseils: ["Plie les genoux et garde la charge près du corps.", "Pivote avec tes pieds plutôt qu'avec le tronc.", "Utilise les aides mécaniques disponibles."] },
    { z: 'coudes', nom: 'Coudes', icone: '🦾', img: 'images/zone_coudes.jpeg',
      tms: ['Épicondylite (tennis elbow)', 'Épitrochléite (intérieur du coude)'],
      desc: "Tes coudes s'enflamment quand tu serres, visses et tournes à répétition. C'est la fameuse épicondylite.",
      conseils: ["Réduis ta force de serrage avec de meilleurs outils.", "Évite les rotations répétées du poignet sous effort.", "Fais des pauses avant la sensation de brûlure."] },
    { z: 'poignets-mains', nom: 'Poignets / mains', icone: '✋', img: 'images/zone_poignets.jpeg',
      tms: ['Syndrome du canal carpien', 'Tendinite du pouce (De Quervain)', 'Syndrome des doigts blancs'],
      desc: "Dans ton poignet, des tendons et un nerf passent par un tunnel étroit. Gestes répétés, prise en pince, vibrations et froid s'additionnent vite.",
      conseils: ["Garde ton poignet aligné avec l'avant-bras.", "Alterne les mains et les types de prise.", "Signale tôt les fourmillements et engourdissements nocturnes."] },
    { z: 'genoux', nom: 'Genoux', icone: '🦵', img: 'images/zone_genoux.jpeg',
      tms: ['Bursite du genou', 'Lésion du ménisque', 'Douleur à la rotule (syndrome fémoro-patellaire)'],
      desc: "Tes genoux ne sont pas faits pour servir d'appui. Travailler souvent à genoux ou accroupi les use.",
      conseils: ["Porte des genouillères adaptées à ton métier.", "Utilise un tapis ou un banc bas.", "Relève-toi et déplie tes jambes souvent."] },
    { z: 'chevilles-pieds', nom: 'Chevilles / pieds', icone: '🦶', img: '',
      tms: ["Tendinite d'Achille", 'Douleur sous le pied (fasciite plantaire)', 'Entorses à répétition'],
      desc: "Tes pieds et ton tendon d'Achille fatiguent quand tu restes debout sur un sol dur. Un sol inégal ou glissant ajoute les faux mouvements.",
      conseils: ["Porte des chaussures de travail amortissantes et adaptées.", "Garde les zones de circulation planes et dégagées."] }
  ];
  function zoneByKey(k) { for (var i = 0; i < ZONE_FICHES.length; i++) { if (ZONE_FICHES[i].z === k) return ZONE_FICHES[i]; } return null; }
  function clearZoneActive() { app.querySelectorAll('.fg-zone-chip.active, .hotspot3d.h3-open').forEach(function (o) { o.classList.remove('active'); o.classList.remove('h3-open'); }); }
  function updateZonesProgress() {
    var el = document.getElementById('fgZoneProg'); if (!el) return;
    var n = 0; ZONE_FICHES.forEach(function (z) { if (state.zonesVues.indexOf(z.z) >= 0) n++; });
    var all = n >= ZONE_FICHES.length;
    el.textContent = all ? ('✓ Toutes les zones consultées (' + n + '/' + ZONE_FICHES.length + ')') : (n + ' / ' + ZONE_FICHES.length + ' zones consultées');
    el.className = 'fg-zone-prog' + (all ? ' done' : '');
  }
  var _zfLast = null; // élément qui avait le focus avant l'ouverture de la fiche (restitué à la fermeture)
  function zoneEscHandler(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { closeZoneFiche(); return; }
    if (e.key !== 'Tab') return;
    // piège le focus dans la fiche (sinon Tab s'échappe vers la page restée derrière)
    var box = document.getElementById('zoneFiche');
    if (!box || box.hidden) return;
    var f = box.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function closeZoneFiche() {
    var box = document.getElementById('zoneFiche');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    clearZoneActive();
    document.removeEventListener('keydown', zoneEscHandler);
    try { document.documentElement.style.overflow = ''; } catch (e) {}
    if (_zfLast && document.contains(_zfLast)) { try { _zfLast.focus(); } catch (e) {} }
    _zfLast = null;
  }
  function openZoneFiche(k) {
    _zfLast = document.activeElement;
    var z = zoneByKey(k), box = document.getElementById('zoneFiche');
    if (!z || !box) return;
    box.innerHTML = '<div class="zfm-dialog" role="dialog" aria-modal="true" aria-label="' + esc(z.nom) + '">'
      + '<button type="button" class="zf-close" aria-label="Fermer la fiche">✕</button>'
      + (z.img ? '<img src="' + z.img + '" alt="' + esc(z.nom) + '" class="zf-img" loading="lazy" decoding="async">' : '')
      + '<div class="zf-body"><h4 class="zf-title">' + z.icone + ' ' + esc(z.nom) + '</h4>'
      + '<div class="zf-tms">' + z.tms.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>'
      + '<p class="zf-desc">' + esc(z.desc) + '</p>'
      + '<p class="zf-h">Bons réflexes</p><ul class="zf-list">' + z.conseils.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div></div>';
    box.hidden = false;
    clearZoneActive();
    app.querySelectorAll('.fg-zone-chip[data-zone="' + k + '"]').forEach(function (e) { e.classList.add('active'); });
    app.querySelectorAll('.hotspot3d[data-zone="' + k + '"]').forEach(function (e) { e.classList.add('h3-open'); });
    if (state.zonesVues.indexOf(k) < 0) { state.zonesVues.push(k); saveZones(); }
    app.querySelectorAll('.fg-zone-chip[data-zone="' + k + '"], .hotspot3d[data-zone="' + k + '"]').forEach(function (e) { e.classList.add('vu'); });
    updateZonesProgress();
    var cl = box.querySelector('.zf-close');
    if (cl) cl.addEventListener('click', closeZoneFiche);
    document.removeEventListener('keydown', zoneEscHandler);
    document.addEventListener('keydown', zoneEscHandler);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    if (cl) { try { cl.focus(); } catch (e) {} }
  }

  /* Fiches des TYPES de TMS — mêmes détails que la base de connaissances,
     réutilisent la modale des zones (#zoneFiche) pour être cliquables ici aussi. */
  var TYPE_FICHES = {
    lombalgie: { title: 'Lombalgie', img: 'images/tms_lombalgie.jpeg', desc: "Atteinte du bas du dos touchant les vertèbres lombaires, les disques et les muscles. C'est le trouble musculosquelettique le plus répandu en milieu de travail.", risk: ['Manutention de charges lourdes', 'Flexions et torsions répétées du tronc', 'Postures penchées ou assises prolongées', 'Vibrations transmises au corps entier'], prev: ['Plier les genoux, dos en position naturelle', 'Garder la charge près du corps', 'Ne pas tourner le tronc en soulevant', "Utiliser une aide mécanique ou demander de l'aide"] },
    tendinite: { title: 'Tendinite', img: 'images/tms_tendinite.jpeg', desc: "Inflammation d'un tendon, le plus souvent à l'épaule, au coude ou au poignet. Apparaît quand le tendon est trop sollicité sans récupération suffisante.", risk: ['Mouvements répétitifs', 'Efforts intenses ou prolongés', 'Prises et serrages fréquents', 'Vibrations des outils'], prev: ["Adapter l'outil et la hauteur de travail", 'Alterner les tâches et les gestes', 'Prendre des micro-pauses', "S'échauffer avant l'effort"] },
    bursite: { title: 'Bursite', img: 'images/tms_bursite.jpeg', desc: "Inflammation des bourses séreuses, ces petits coussinets qui amortissent les articulations. Fréquente aux genoux et aux épaules.", risk: ['Position à genoux prolongée', 'Appuis et frottements répétés', 'Chocs ou pressions directes', 'Travail bras levés'], prev: ['Porter des genouillères', 'Varier les postures régulièrement', 'Éviter les appuis prolongés', 'Aménager un support sous les genoux'] },
    carpien: { title: 'Canal carpien', img: 'images/tms_carpien.jpeg', desc: "Compression du nerf médian dans le poignet. Provoque engourdissements, fourmillements et perte de force dans la main.", risk: ['Mouvements répétitifs du poignet', 'Serrer fort avec la main', 'Poignet plié longtemps', 'Vibrations des outils'], prev: ['Garder le poignet droit', 'Utiliser des outils ergonomiques', 'Réduire la force de serrage', 'Faire des pauses et des étirements'] }
  };
  /* La fiche de type a son PROPRE conteneur (persistant dans le body) : les cartes
     de types sont dans la notion « types », où la modale des zones n'est pas rendue. */
  var _tfLast = null;
  function typeEscHandler(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { closeTypeFiche(); return; }
    if (e.key !== 'Tab') return;
    var box = document.getElementById('tmsTypeFiche');
    if (!box || box.hidden) return;
    var f = box.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function closeTypeFiche() {
    var box = document.getElementById('tmsTypeFiche');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.removeEventListener('keydown', typeEscHandler);
    try { document.documentElement.style.overflow = ''; } catch (e) {}
    if (_tfLast && document.contains(_tfLast)) { try { _tfLast.focus(); } catch (e) {} }
    _tfLast = null;
  }
  function openTypeFiche(k) {
    var t = TYPE_FICHES[k]; if (!t) return;
    var box = document.getElementById('tmsTypeFiche');
    if (!box) { box = document.createElement('div'); box.id = 'tmsTypeFiche'; box.className = 'zfm-overlay'; box.hidden = true; box.addEventListener('click', function (e) { if (e.target === box) closeTypeFiche(); }); document.body.appendChild(box); }
    _tfLast = document.activeElement;
    box.innerHTML = '<div class="zfm-dialog" role="dialog" aria-modal="true" aria-label="' + esc(t.title) + '">'
      + '<button type="button" class="zf-close" aria-label="Fermer la fiche">✕</button>'
      + '<img src="' + t.img + '" alt="' + esc(t.title) + '" class="zf-img" loading="lazy" decoding="async">'
      + '<div class="zf-body"><h4 class="zf-title">' + esc(t.title) + '</h4>'
      + '<div class="zf-tms"><span>Type de TMS</span></div>'
      + '<p class="zf-desc">' + esc(t.desc) + '</p>'
      + '<p class="zf-h">Facteurs de risque</p><ul class="zf-list">' + t.risk.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
      + '<p class="zf-h">Prévention</p><ul class="zf-list">' + t.prev.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
      + '</div></div>';
    box.hidden = false;
    var cl = box.querySelector('.zf-close');
    if (cl) cl.addEventListener('click', closeTypeFiche);
    document.removeEventListener('keydown', typeEscHandler);
    document.addEventListener('keydown', typeEscHandler);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    if (cl) { try { cl.focus(); } catch (e) {} }
  }

  function renderZones() {
    var hot = [
      ['h3-t', 'cou', '0 1.45 0.08', '0 0 1', 'Cou / nuque', 'Douleur au cou · Tensions de la nuque', 'cou'],
      ['h3-l', 'ep', '-0.18 1.37 0.05', '0 0 1', 'Épaules', 'Tendinite · Bursite', 'epaules'],
      ['h3-r', 'hd', '0 1.20 -0.10', '0 0 -1', 'Haut du dos', 'Douleur · Tensions entre les omoplates', 'haut-dos'],
      ['h3-r', 'bd', '0 0.97 -0.12', '0 0 -1', 'Bas du dos', 'Lombalgie · Hernie discale', 'bas-dos'],
      ['h3-l', 'co', '-0.21 1.02 0', '0 0 1', 'Coudes', 'Épicondylite · Épitrochléite', 'coudes'],
      ['h3-l', 'po', '-0.22 0.80 0.02', '0 0 1', 'Poignets / mains', 'Canal carpien · De Quervain', 'poignets-mains'],
      ['h3-r', 'ge', '0.10 0.46 0.10', '0 0 1', 'Genoux', 'Bursite du genou · Ménisque', 'genoux'],
      ['h3-r', 'ch', '0.10 0.08 0.08', '0 0 1', 'Chevilles / pieds', "Tendinite d'Achille · Fasciite plantaire", 'chevilles-pieds']
    ].map(function (h, i) {
      return '<button class="hotspot3d ' + h[0] + (state.zonesVues.indexOf(h[6]) >= 0 ? ' vu' : '') + '" slot="hotspot-' + i + '" data-position="' + h[2] + '" data-normal="' + h[3] + '" data-zone="' + h[6] + '"><span class="h3-card"><b>' + esc(h[4]) + '</b><i>' + esc(h[5]) + '</i></span></button>';
    }).join('');
    var layers = ['Muscles', 'Os', 'Articulations', 'Nerfs'].map(function (mat) {
      var l = state.layers[mat];
      return '<div class="cl-row ' + (l.on ? 'on' : '') + '" data-mat="' + mat + '"><button class="cl-tog" type="button" aria-pressed="' + (l.on ? 'true' : 'false') + '" data-layer-toggle="' + mat + '" aria-label="Afficher ou masquer : ' + mat + '"></button><span class="cl-name">' + mat + '</span><input class="cl-op" type="range" min="0" max="100" value="' + l.op + '" data-layer-op="' + mat + '" aria-label="Opacité : ' + mat + '"></div>';
    }).join('');
    var chips = ZONE_FICHES.map(function (z) {
      var vu = state.zonesVues.indexOf(z.z) >= 0;
      return '<button type="button" class="fg-zone-chip' + (vu ? ' vu' : '') + '" data-zone="' + z.z + '"><span class="zc-ico">' + z.icone + '</span>' + esc(z.nom) + '<span class="zc-check" aria-hidden="true">✓</span></button>';
    }).join('');
    return '<div class="fg-kb"><p class="lead">Sous terre, les zones les plus exposées vont de la nuque aux chevilles. <strong style="color:#e2e8f0">Tourne le modèle 3D</strong> et affiche les structures (muscles, os, articulations, nerfs) :</p>'
      + '<p class="corps-3d-etat" id="corps3dEtat" role="status">Chargement du modèle 3D…</p><div class="corps-3d"><model-viewer id="corps3d" src="' + MODEL_SRC + '" loading="eager" reveal="auto" alt="Modèle anatomique 3D : tourne-le pour explorer les zones à risque" camera-controls touch-action="pan-y" interaction-prompt="none" auto-rotate environment-image="neutral" tone-mapping="aces" shadow-intensity="0.85" shadow-softness="0.75" exposure="1.05" min-camera-orbit="auto 20deg auto" max-camera-orbit="auto 160deg auto" style="width:100%;max-width:560px;height:min(64vh,560px)">' + hot + '</model-viewer>'
      + '<div class="corps-layers" role="group" aria-label="Structures du corps à afficher"><p class="cl-title">Structures</p>' + layers + '</div>'
      + '<p class="corps-3d-note corps-3d-note-lg">Tourne le corps, affiche les structures, puis <strong>choisis une zone</strong> pour ouvrir sa fiche.</p></div>'
      + '<div class="fg-zone-pick"><p class="fg-zone-pick-t">Les zones du corps les plus touchées : choisis une zone pour voir les TMS fréquents et les bons réflexes. <span class="fg-zone-prog" id="fgZoneProg"></span></p><div class="fg-zone-chips">' + chips + '</div></div>'
      + '<div id="zoneFiche" class="zfm-overlay" hidden></div>'
      + '</div>';
  }

  function renderFacteurs() {
    function fam(num, t, li) { return '<div style="border:2px solid rgba(210,35,37,.5);border-radius:14px;padding:18px 18px 16px;background:rgba(20,28,42,.5)"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.8rem;color:#ef5a5c;text-align:center;line-height:1">' + num + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:1.05rem;line-height:1.2;color:#fff;text-align:center;margin:.35rem 0 .9rem">' + t + '</div><ul style="margin:0;padding-left:1.1rem;color:#cbd5e1;font-size:.92rem;line-height:1.7">' + li + '</ul></div>'; }
    return '<div class="fg-kb"><p class="lead">Chez les travailleurs, le risque vient surtout de la <strong style="color:#e2e8f0">tâche</strong>, du <strong style="color:#e2e8f0">corps</strong> et de l\'<strong style="color:#e2e8f0">environnement immédiat</strong>. On distingue trois familles, qui se cumulent :</p>'
      + '<div class="fg-facteurs">'
      + '<div style="border:2px solid rgba(210,35,37,.55);border-radius:14px;padding:18px 18px 16px;background:rgba(210,35,37,.06)"><div style="display:flex;align-items:center;gap:9px;margin-bottom:12px"><span style="flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#d22325;color:#fff">' + svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1h6c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"></path>', 2.2, 14) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:.92rem;color:#ef5a5c">À retenir</span></div><p style="color:#cbd5e1;font-size:.92rem;margin:0 0 .7rem">Un TMS n\'a pas une seule cause.</p><p style="color:#9aa7bd;font-size:.9rem;margin:0 0 .7rem">Souvent, c\'est un mélange d\'effort, de posture, de répétition, de fatigue et d\'environnement.</p><p style="color:#9aa7bd;font-size:.9rem;margin:0">Agir tôt aide à éviter que le problème s\'installe.</p></div>'
      + fam('1', 'La tâche', '<li>Efforts et postures</li><li>Répétition, cadence</li><li>Manutention de charges</li>')
      + fam('2', "L'individu", '<li>Condition physique</li><li>Fatigue, récupération</li><li>Hygiène de vie</li>')
      + fam('3', "L'environnement", '<li>Poste et outils</li><li>Espace de travail</li><li>Froid, vibrations</li>') + '</div>'
      + '<div style="display:flex;align-items:center;gap:12px;justify-content:center;background:linear-gradient(135deg,#e23a3c,#a81a1c);border-radius:12px;padding:14px 18px;box-shadow:0 6px 18px rgba(210,35,37,.3)">' + svg('<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2.2, 24) + '<span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;font-size:1.08rem;color:#fff;text-align:center">Ce n\'est pas un seul facteur. C\'est souvent la combinaison qui augmente le risque.</span></div></div>';
  }

  function renderEvolution() {
    return '<div class="fg-kb"><p class="lead">Un TMS s\'installe par étapes. La même atteinte passe d\'un simple <strong style="color:var(--accent-l)">inconfort</strong> à une <strong style="color:var(--accent-l)">douleur</strong> tenace, puis à une <strong style="color:var(--accent-l)">lésion</strong> durable. Plus la douleur dure, plus la récupération est longue. D\'où l\'importance d\'agir tôt.</p>'
      + '<div class="evo3"><div class="evo-banner">'
      + '<div class="eb-stage eb1"><span class="eb-num" aria-hidden="true">1</span><div><span class="eb-name">Inconfort</span><span class="eb-phase">À l\'effort, puis ça passe</span></div></div>' + '<span class="eb-arrow" aria-hidden="true" style="display:flex">' + svg('<path d="M5 12h14M13 6l6 6-6 6"></path>', 2, 24) + '</span>'
      + '<div class="eb-stage eb2"><span class="eb-num" aria-hidden="true">2</span><div><span class="eb-name">Douleur</span><span class="eb-phase">Au travail, et encore après</span></div></div>' + '<span class="eb-arrow" aria-hidden="true" style="display:flex">' + svg('<path d="M5 12h14M13 6l6 6-6 6"></path>', 2, 24) + '</span>'
      + '<div class="eb-stage eb3"><span class="eb-num" aria-hidden="true">3</span><div><span class="eb-name">Lésion</span><span class="eb-phase">Tout le temps, même au repos</span></div></div></div>'
      + '<div class="evo-cols"><div class="evo-col ev1"><h4>Le bon moment pour agir</h4><p>Ça tire ou ça brûle <b>à l\'effort</b>, puis ça passe au repos. <span class="ec-act">C\'est ici qu\'il faut agir.</span></p></div>'
      + '<div class="evo-col ev2"><h4>La douleur s\'installe</h4><p>Elle revient plus vite et reste <b>après le travail</b>. Le sommeil en souffre.</p></div>'
      + '<div class="evo-col ev3"><h4>La douleur peut rester</h4><p>La douleur est là <b>tout le temps, même au repos</b> : récupération longue et incertaine.</p></div></div></div></div>';
  }

  /* ---------- QUIZ ---------- */
  /* La leçon qui répond à chaque question, dans l'ordre du quiz (même ordre en FR et en EN). */
  var LECON_DU_QUIZ = {
    comprendre: ['intro', 'zones', 'types', 'types', 'evolution'],
    charge: ['borg', 'borg', 'fatigue', 'controle', 'controle', 'assis', 'disque'],
    sommeil: ['recuperation', 'recuperation', 'recuperation', 'quart', 'quart', 'quart'],
    hygiene: ['hydratation', 'hydratation', 'habitudes', 'habitudes', 'habitudes'],
    reflexes: ['principe2', 'signaler', 'pousser', 'principe4', 'signaler']
  };
  /* Quiz terminé : chaque question manquée mène à sa leçon. */
  function aRevoir(m) {
    var cur = state.answers[m.id] || {}, st = steps(), vues = {};
    var liens = m.quiz.map(function (q, qi) {
      if (qCorrect(q, cur[qi])) return '';
      var id = (LECON_DU_QUIZ[m.id] || [])[qi], n = m.notions.filter(function (x) { return x.id === id; })[0];
      if (!n || vues[id]) return '';
      vues[id] = true;
      var gi = st.findIndex(function (s) { return s.kind === 'notion' && s.module === m && s.notion === n; });
      return '<li style="margin-top:8px"><button type="button" class="fg-nav" data-open="' + gi + '" style="font:inherit;font-weight:700;text-align:left;min-height:44px;color:#fff;background:#111c2e;border:1px solid #64748b;border-radius:10px;padding:10px 14px;cursor:pointer">' + esc(n.title) + ' →</button></li>';
    }).join('');
    return liens ? '<div style="margin-top:18px;border:1px solid #334155;border-radius:12px;padding:14px 16px"><strong style="color:#fff">À revoir</strong><ul style="list-style:none;margin:0;padding:0">' + liens + '</ul></div>' : '';
  }
  function renderQuiz(m) {
    var cur = state.answers[m.id] || {};
    var sc = moduleScore(m);
    var barPct = Math.round(sc.answered / sc.total * 100);
    var barColor = sc.passed ? '#10b981' : '#d22325';
    var statText = sc.passed ? 'Réussi · ' + sc.score + ' / ' + sc.total : sc.score + ' / ' + sc.total + ' bonnes';
    var statColor = sc.passed ? '#34d399' : '#8694ad';
    var ordre = ordreDuQuiz(m);
    var qs = m.quiz.map(function (q, qi) {
      var a = cur[qi], isMulti = !!q.multi, answered = qAnswered(q, a), correct = qCorrect(q, a);
      var corrSet = isMulti ? (q.answers || []) : [q.answer];
      var selArr = isMulti ? ((a && a.sel) || []) : (typeof a === 'number' ? [a] : []);
      var opts = ordre[qi].map(function (oi) {
        var label = q.options[oi];
        var selected = selArr.indexOf(oi) >= 0, isAns = corrSet.indexOf(oi) >= 0;
        var bg = '#111827', border = '#283449', color = '#cbd5e1', dot = '#8694ad', mark = '', cursor = 'pointer';
        if (answered) { cursor = 'default';
          if (isAns) { bg = 'rgba(16,185,129,.14)'; border = 'rgba(16,185,129,.55)'; color = '#d1fae5'; dot = '#34d399'; mark = '✓'; }
          else if (selected) { bg = 'rgba(239,68,68,.13)'; border = 'rgba(239,68,68,.55)'; color = '#fecaca'; dot = '#f87171'; mark = '✗'; }
          else { color = '#8694ad'; border = '#1e293b'; }
        } else if (selected) { bg = 'rgba(210,35,37,.14)'; border = 'rgba(210,35,37,.6)'; color = '#fff'; dot = '#ef5a5c'; mark = isMulti ? '✓' : '●'; }
        return '<button class="fg-opt" data-q="' + qi + '" data-opt="' + oi + '" data-multi="' + (isMulti ? 1 : 0) + '"' + (answered ? ' disabled' : '') + ' style="display:flex;align-items:center;gap:11px;text-align:left;cursor:' + cursor + ';font-family:\'Barlow\',sans-serif;font-size:.97rem;color:' + color + ';background:' + bg + ';border:1px solid ' + border + ';border-radius:10px;padding:12px 15px"><span style="flex:0 0 auto;width:20px;height:20px;border-radius:' + (isMulti ? '5px' : '50%') + ';border:2px solid ' + dot + ';display:flex;align-items:center;justify-content:center;font-size:.74rem;font-weight:800;color:' + dot + '">' + mark + '</span><span>' + esc(label) + '</span></button>';
      }).join('');
      var validate = (isMulti && !answered && selArr.length > 0) ? '<button class="fg-cta" data-validate="' + qi + '" style="margin-top:12px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.86rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);border:none;border-radius:999px;padding:10px 20px;cursor:pointer">Valider ma réponse</button>' : '';
      var fb = '';
      if (answered) {
        var fbColor = correct ? '#34d399' : '#f87171';
        var fbBg = correct ? 'rgba(16,185,129,.08)' : 'rgba(239,68,68,.08)';
        var fbBorder = correct ? 'rgba(16,185,129,.35)' : 'rgba(239,68,68,.35)';
        fb = '<div id="fgRetour' + qi + '" tabindex="-1" style="margin-top:12px;border-radius:10px;border:1px solid ' + fbBorder + ';background:' + fbBg + ';padding:12px 14px"><div style="display:flex;align-items:center;gap:8px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.84rem;color:' + fbColor + ';margin-bottom:5px">' + (correct ? '✓ Bonne réponse' : '✗ Pas tout à fait') + '</div><p style="color:#dbe3ee;font-size:.93rem;margin:0 0 7px">' + esc(q.explain) + '</p><div style="display:flex;align-items:baseline;gap:6px;font-size:.78rem;color:#8694ad">' + svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>', 2, 13) + '<span style="flex:1 1 0;min-width:0">Référence : ' + esc(q.ref || 'CNESST').replace(/(«|p\.) /g, '$1&nbsp;').replace(/ ([»:;!?])/g, '&nbsp;$1') + '</span></div></div>';
        fb += '<div class="qfb" data-qfb-key="fg:' + esc(m.id) + ':' + qi + '" data-qfb-ref="' + esc('M' + m.num + ' · Q' + (qi + 1)) + '" data-qfb-quiz="' + esc('Formation guidée · Module ' + m.num + ' · ' + m.title) + '" data-qfb-q="' + esc(q.q) + '"></div>';
      }
      var multiHint = isMulti ? '<div style="display:inline-flex;align-items:center;gap:6px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.74rem;color:#ef5a5c;background:rgba(210,35,37,.1);border:1px solid rgba(210,35,37,.3);border-radius:6px;padding:3px 9px;margin:-4px 0 12px 26px">☑ Plusieurs réponses possibles</div>' : '';
      var cardBorder = answered ? (correct ? 'rgba(16,185,129,.4)' : 'rgba(239,68,68,.35)') : '#1e293b';
      return '<div style="background:rgba(13,19,32,.5);border:1px solid ' + cardBorder + ';border-radius:14px;padding:18px 18px 16px"><p style="font-weight:600;color:#f1f5f9;font-size:1.05rem;margin:0 0 12px;display:flex;gap:9px;align-items:baseline"><span style="flex:0 0 auto;color:#ef5a5c;font-family:\'Barlow Condensed\',sans-serif;font-weight:800">Q' + (qi + 1) + '</span><span>' + esc(q.q) + '</span></p>' + multiHint + '<div style="display:flex;flex-direction:column;gap:8px">' + opts + '</div>' + validate + fb + '</div>';
    }).join('');

    var resultText, resultColor, retryBtn = '';
    if (sc.passed) { resultText = '✓ Module réussi (' + sc.score + ' / ' + sc.total + '). Continue.'; resultColor = '#34d399'; }
    else if (sc.answered === sc.total) {
      resultText = sc.score + ' / ' + sc.total + ' : il faut au moins ' + sc.need + ' bonnes réponses (80 %).'; resultColor = '#f87171';
      // sans ce bouton, toutes les options restent désactivées après un échec : le module serait bloqué à jamais
      retryBtn = '<button class="fg-nav" data-retry="' + m.id + '" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:.86rem;color:#e2e8f0;background:rgba(17,24,39,.6);border:1px solid #3b4a63;border-radius:999px;padding:9px 20px;cursor:pointer">↺ Reprendre ce quiz</button>';
    }
    else { resultText = 'Réponds à toutes les questions (' + sc.answered + ' / ' + sc.total + ').'; resultColor = '#8694ad'; }

    return '<p class="lead">Choisis une réponse : tu vois tout de suite si elle est bonne. Il te faut <b style="color:#fff">' + sc.need + ' bonnes réponses sur ' + sc.total + '</b>. <span style="color:#9aa7bd">Réussis les ' + MODULES.length + ' quiz pour avoir ton attestation.</span></p>'
      + '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 22px"><div style="flex:1 1 200px;max-width:340px;height:9px;border-radius:999px;background:#1a2332;overflow:hidden"><div style="height:100%;width:' + barPct + '%;border-radius:999px;background:' + barColor + ';transition:width .4s"></div></div><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.92rem;color:' + statColor + '">' + statText + '</span></div>'
      + '<div style="display:flex;flex-direction:column;gap:22px">' + qs + '</div>'
      + '<div style="margin-top:22px;display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span style="font-weight:700;font-size:1rem;color:' + resultColor + '">' + resultText + '</span>' + retryBtn + '</div>'
      + (sc.answered === sc.total ? aRevoir(m) : '');
  }

  /* ---------------- ACTIONS ---------------- */
  /* Timer visible : rafraîchit chaque seconde l'affichage du temps total.
     Le compteur sous-jacent (liveTotalMs) se fige seul quand l'onglet est masqué. */
  function startTimerTick() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    timerInterval = setInterval(function () {
      var el = document.querySelector('#fg-timer [data-timer]');
      if (!el) { clearInterval(timerInterval); timerInterval = null; return; }
      el.textContent = fmtClock(liveTotalMs());
    }, 1000);
  }

  /* cible : ce que la personne doit lire ensuite. Réécrire la page renverrait sinon le clavier et le
     lecteur d'écran tout en haut, sans rien annoncer. Absente au premier affichage. */
  function render(keepScroll, cible) {
    var prevY = keepScroll ? (window.pageYOffset || document.documentElement.scrollTop || 0) : 0;
    if (mvInterval) { clearInterval(mvInterval); mvInterval = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    app.innerHTML = state.view === 'viewer' ? renderViewer() : renderSommaire();
    bind();
    if (state.view === 'viewer') {
      var st = steps(), cur = st[state.idx];
      rememberStep(cur);
      timeEnter(stepKey(cur));
      startTimerTick();
      if (cur && cur.kind === 'notion' && cur.notion.custom === 'cZones') initModel();
    } else { timeLeave(); }
    if (state.view === 'sommaire' && state.certVisible) { initCert(); initSig(); }
    if (keepScroll) { try { window.scrollTo(0, prevY); } catch (e) {} }
    else { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); } }
    var vise = cible && document.querySelector(cible);
    if (vise) { try { vise.focus({ preventScroll: true }); } catch (e) {} }
  }

  function go(view, idx) {
    /* Avant la première lecture : identification obligatoire via la liste des travailleurs (session.js). */
    if (view === 'viewer' && state.view !== 'viewer' && window.TMSRequireIdentity && !go._ok) {
      window.TMSRequireIdentity(function () { go._ok = true; go(view, idx); go._ok = false; });
      return;
    }
    if (view === 'viewer') {
      var n = chemin.length;
      if (state.view === 'viewer' && idx < state.idx) { if (chemin[n - 2] === idx) chemin.pop(); else chemin[n - 1] = idx; }   // « Précédent » : comme Retour
      else if (chemin[n - 1] !== idx) chemin.push(idx);
    } else chemin = signatureEnAttente() ? chemin.slice(0, chemin.indexOf('att') + 1) : [];
    state.view = view; if (idx != null) state.idx = idx; state.certVisible = view === 'sommaire' && chemin[chemin.length - 1] === 'att'; state.vientDeFinir = false; render(false, '#fgTitre');
    noterChemin();
  }

  /* ---------------- BOUTON RETOUR (retour.js) ----------------
     chemin : ce qui est ouvert par-dessus le sommaire, dans l'ordre. Le numéro d'une étape, ou 'att' pour
     l'attestation. Retour revient à la précédente, puis au sommaire, puis quitte la page. */
  var chemin = [];
  function noterChemin() { if (window.TMSRetour) window.TMSRetour.etapes(chemin); }
  function revenir(liste) {
    var haut = liste[liste.length - 1], att = haut === 'att', viewer = liste.length > 0 && !att, qui = window.TMSRequireIdentity;
    if (viewer && (!(haut < steps().length) || (state.view !== 'viewer' && qui && qui.ok && !qui.ok()))) return false;   // « Avancer » vers une étape : il faut toujours savoir qui lit
    if (att && !allModulesDone()) return false;
    if (chemin.indexOf('att') >= 0 && liste.indexOf('att') < 0 && signatureEnAttente() && !quitterSignature()) return false;
    var fermee = state.certVisible && !liste.length;
    chemin = liste; state.view = viewer ? 'viewer' : 'sommaire'; if (viewer) state.idx = haut;
    state.certVisible = att; state.vientDeFinir = false;
    render(fermee, fermee ? '[data-act="getCert"]' : att ? '#attestation' : '#fgTitre');
    if (att) montrerAttestation();
    return true;
  }
  /* Signature tracée, pas encore transmise : elle n'est que dans cette page. Jamais perdue sans question. */
  function signatureEnAttente() { return !!state.sigData && !attRecorded(); }
  function quitterSignature() {
    if (!window.confirm(attText('Ta signature n’est pas encore transmise. Fermer quand même et l’effacer ?', 'Your signature has not been sent yet. Close anyway and erase it?'))) return false;
    resetAttestation(false);
    return true;
  }
  function garderSignature() {
    window.addEventListener('beforeunload', function (e) { if (signatureEnAttente()) { e.preventDefault(); e.returnValue = ''; } });
    /* iPhone : le navigateur ne demande rien quand on quitte la page. La question vient avec le lien. */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || e.ctrlKey || e.metaKey || e.shiftKey || a.getAttribute('href').charAt(0) === '#' || !signatureEnAttente()) return;
      if (!quitterSignature()) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  function start() {
    go('viewer', resumeIndex());
  }
  function reset() {
    if (!window.confirm('Recommencer à zéro ? Ta progression et tes réponses seront effacées sur cet appareil.')) return;
    state.completed = []; state.answers = {}; state.borgSel = null; state.certVisible = false; state.zonesVues = []; state.times = {};
    resetResume(); resetAttestation(true);
    _tKey = null; _tT0 = 0;
    saveProg(); saveAns(); saveZones(); saveTimes();
    go('sommaire', 0);
  }
  function next() {
    if (state.vientDeFinir) { finishToAttestation(); return; }
    var st = steps();
    if (state.idx >= st.length - 1) { go('sommaire'); return; }
    go('viewer', state.idx + 1);
  }
  function prev() { if (state.idx <= 0) { go('sommaire'); return; } go('viewer', state.idx - 1); }

  function allModulesDone() { return MODULES.every(function (m) { return passed(m.id); }); }
  /* Tous les modules réussis : « Continuer vers mon attestation » amène droit à la confirmation (retour
     au sommaire + ouverture du certificat + défilement). Jamais de minuterie : la personne doit avoir
     le temps de lire l'explication de sa dernière question. */
  function finishToAttestation() {
    state.vientDeFinir = false; state.finished = true; state.certVisible = true; state.view = 'sommaire';
    chemin = ['att']; noterChemin();
    render(true, '#attestation');
    montrerAttestation();
  }
  function montrerAttestation() {
    setTimeout(function () { var el = document.getElementById('attestation'); if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 90);
  }
  function pickSingle(qid, qi, oi) {
    var m = MODULES.find(function (x) { return x.id === qid; });
    if (qAnswered(m.quiz[qi], (state.answers[qid] || {})[qi])) return;
    var wasDone = allModulesDone();
    state.answers[qid] = state.answers[qid] || {};
    state.answers[qid][qi] = oi;
    saveAns(); syncModulePass(m);
    state.vientDeFinir = state.vientDeFinir || (!wasDone && allModulesDone());
    render(true, '#fgRetour' + qi);
  }
  function toggleMulti(qid, qi, oi) {
    var a = state.answers[qid] = state.answers[qid] || {};
    var cell = a[qi]; if (cell && cell.done) return;
    var sel = (cell && cell.sel) ? cell.sel.slice() : [];
    var k = sel.indexOf(oi); if (k >= 0) sel.splice(k, 1); else sel.push(oi);
    a[qi] = { sel: sel, done: false };
    saveAns(); render(true, '[data-q="' + qi + '"][data-opt="' + oi + '"]');
  }
  function retryQuiz(qid) {
    var m = MODULES.find(function (x) { return x.id === qid; }); if (!m) return;
    delete state.answers[qid];
    delete ordres[qid];
    saveAns(); syncModulePass(m); render(false, '#fgTitre');
  }
  function validateMulti(qid, qi) {
    var a = state.answers[qid] = state.answers[qid] || {};
    var cell = a[qi]; if (!cell || !cell.sel || !cell.sel.length) return;
    var wasDone = allModulesDone();
    cell.done = true;
    saveAns(); syncModulePass(MODULES.find(function (x) { return x.id === qid; }));
    state.vientDeFinir = state.vientDeFinir || (!wasDone && allModulesDone());
    render(true, '#fgRetour' + qi);
  }
  function pickBorg(n) {
    state.borgSel = state.borgSel === n ? null : n;
    // mise à jour ciblée (évite de recharger le modèle/widgets)
    var det = document.getElementById('borgDetail');
    if (det) {
      var ligne = document.querySelector('[data-borg="' + n + '"]'), avant = ligne ? ligne.getBoundingClientRect().top : 0;
      det.innerHTML = '';
      if (ligne) ligne.after(det);
      det.innerHTML = borgDetail(); // écrit une fois en place : le lecteur d'écran le dit
      if (ligne) {
        window.scrollBy({ top: ligne.getBoundingClientRect().top - avant, behavior: 'instant' }); // le niveau touché reste sous le doigt
        if (state.borgSel != null) det.scrollIntoView({ block: 'nearest' });
      }
    }
    document.querySelectorAll('[data-borg]').forEach(function (b) {
      var on = +b.getAttribute('data-borg') === state.borgSel;
      var badge = BORG_LEVELS[+b.getAttribute('data-borg')].badge;
      b.style.background = on ? 'rgba(255,255,255,.06)' : 'rgba(17,24,39,.5)';
      b.style.borderColor = on ? badge : '#1e293b';
      b.setAttribute('aria-expanded', on);
    });
  }

  /* ---------- 3D ---------- */
  function applyLayers() {
    var mv = document.getElementById('corps3d');
    if (!mv || !mv.model) return;
    mv.model.materials.forEach(function (mt) {
      var name = (mt.name || '').toLowerCase();
      var key = Object.keys(state.layers).find(function (k) { return name.indexOf(k.toLowerCase()) >= 0; });
      if (!key) return;
      var l = state.layers[key], op = l.on ? l.op / 100 : 0;
      try {
        mt.setAlphaMode(op >= 0.999 ? 'OPAQUE' : 'BLEND');
        var c = mt.pbrMetallicRoughness.baseColorFactor;
        mt.pbrMetallicRoughness.setBaseColorFactor([c[0], c[1], c[2], op]);
      } catch (e) {}
    });
  }
  // Charge le moteur <model-viewer> à la demande (le <script> en dur du <head> a été retiré :
  // ~1 Mo économisé quand on ne visite ni le hero 3D ni la carte des zones).
  function ensureModelViewer() {
    if (window.customElements && customElements.get('model-viewer')) return;
    if (!document.querySelector('script[data-mv]')) {
      var s = document.createElement('script');
      s.type = 'module'; s.src = 'vendor/model-viewer.min.js'; s.setAttribute('data-mv', '');
      document.head.appendChild(s);
    }
  }
  /* Tant que le corps 3D n'est pas affiché, ses pastilles sont cachées (elles s'empileraient dans un
     coin) et un message dit ce qui se passe. La liste des zones sous le cadre marche toujours. */
  function etatModele(pret) {
    var cadre = document.querySelector('.corps-3d'), msg = document.getElementById('corps3dEtat');
    if (cadre) { cadre.classList.toggle('mv-ready', pret); cadre.classList.toggle('mv-absent', !pret); }
    if (msg) { msg.hidden = pret; if (!pret) msg.textContent = 'Le modèle 3D ne s\'affiche pas. Choisis une zone dans la liste ci-dessous.'; }
  }
  function initModel() {
    ensureModelViewer();
    if (mvInterval) clearInterval(mvInterval);
    var tries = 0, mv0 = document.getElementById('corps3d');
    if (mv0) {
      mv0.addEventListener('error', function () { etatModele(false); });
      mv0.addEventListener('load', function () { applyLayers(); etatModele(true); }); // réseau lent : arrivé après l'abandon
    }
    // attend que le modèle soit chargé, applique les calques UNE fois, puis s'arrête
    // (avant : ré-application de tous les matériaux toutes les 700 ms, indéfiniment)
    mvInterval = setInterval(function () {
      var mv = document.getElementById('corps3d');
      if (mv && mv.model) { applyLayers(); etatModele(true); clearInterval(mvInterval); mvInterval = null; }
      else if (++tries > 90) { etatModele(false); clearInterval(mvInterval); mvInterval = null; } // ~1 min : modèle jamais chargé, on abandonne
    }, 700);
  }
  function toggleLayer(mat) {
    var l = state.layers[mat], on = !l.on;
    var op = (on && l.op === 0) ? 100 : l.op;
    state.layers[mat] = { on: on, op: op };
    var row = document.querySelector('.cl-row[data-mat="' + mat + '"]');
    if (row) { row.classList.toggle('on', on); var t = row.querySelector('.cl-tog'); if (t) t.setAttribute('aria-pressed', on ? 'true' : 'false'); var r = row.querySelector('.cl-op'); if (r) r.value = op; }
    applyLayers();
  }
  function setLayerOp(mat, val) {
    var op = parseInt(val, 10) || 0;
    state.layers[mat] = { on: op > 0 ? true : state.layers[mat].on, op: op };
    var row = document.querySelector('.cl-row[data-mat="' + mat + '"]');
    if (row) row.classList.toggle('on', state.layers[mat].on);
    applyLayers();
  }

  /* ---------- ATTESTATION ---------- */
  // localStorage ne garde que des métadonnées. Une attestation signée sans réseau attend, complète,
  // dans la file de l'appareil (attFile, voir formation-attestation.js), puis part toute seule.
  var ATT_EN = false, attMemory = null, attSending = false, attRevision = 0, attCaptureCancel = null, attPadReset = null, attIdentityCommit = null;
  var attTransfer = window.TMSAttestation ? window.TMSAttestation.create({
    endpoint: ATTEST_ENDPOINT,
    storage: { getItem: function (k) { return localStorage.getItem(k); }, setItem: function (k, v) { localStorage.setItem(k, v); }, removeItem: function (k) { localStorage.removeItem(k); } },
    fetch: function (url, options) { return fetch(url, options); },
    online: function () { return navigator.onLine !== false; },
    isCurrent: function (person) { var session = window.TMSSession && window.TMSSession.get(); return !!session && session.name === person.name && (session.empId || '') === person.employeeId; }
  }) : null;
  var attFile = window.TMSAttestation && window.TMSAttestation.duSite ? window.TMSAttestation.duSite(ATTEST_ENDPOINT) : null;
  function attText(fr, en) { return ATT_EN ? en : fr; }
  function attPerson() {
    var input = document.getElementById('attName'), nm = (state.certName || '').trim(), employeeId = input ? input.dataset.empId || '' : '';
    try { var session = window.TMSSession && window.TMSSession.get(); if (!employeeId && session && session.name === nm) employeeId = session.empId || ''; } catch (e) {}
    return { name: nm, employeeId: employeeId };
  }
  function attStatus() {
    var person = attPerson();
    var garde = attFile && attFile.de(person), s = attMemory && attMemory.name === person.name && (attMemory.employeeId || '') === person.employeeId ? attMemory
      : attTransfer ? attTransfer.status(person) : { status: 'unsigned' };
    // Signée et gardée sur l'appareil : la personne n'a plus rien à faire.
    if (garde && ['sent', 'incomplete', 'legacy'].indexOf(s.status) === -1) return { status: 'queued', name: garde.name, employeeId: garde.employeeId, date: garde.date };
    return s;
  }
  function attRecorded() { return ['sent', 'incomplete', 'legacy', 'queued'].indexOf(attStatus().status) !== -1; }
  function attStatusLabel() {
    var s = attStatus().status;
    return s === 'sent' ? attText('Transmise', 'Sent') : s === 'incomplete' ? attText('Enregistrée, signature à vérifier', 'Recorded, check signature')
      : s === 'legacy' ? attText('Enregistrement antérieur', 'Previous submission')
      : s === 'queued' ? (navigator.onLine === false ? attText('Signée, en attente du réseau', 'Signed, waiting for a network') : attText('Signée, pas encore reçue', 'Signed, not received yet'))
      : s === 'waiting' ? attText('En attente de connexion', 'Waiting for a connection')
      : s === 'uncertain' ? attText('Transmission à vérifier', 'Transmission to verify') : attText('À signer', 'To sign');
  }
  function attStatusDescription() {
    var receipt = attStatus(), s = receipt.status;
    /* la copie n'a pas pu être faite, ou le service ne l'a pas gardée : la ligne est là sans elle, et la personne le sait */
    if (s === 'sent' && receipt.imageConfirmed === false) return attText('Ta formation et ta signature ont été reçues, mais pas la copie en image. Garde la tienne : « Imprimer / enregistrer une copie ». Ce reçu reste sur cet appareil jusqu’au changement de travailleur.', 'Your training and signature were received, but not the picture copy. Keep your own: “Print / save a copy”. This receipt stays on this device until you switch worker.');
    if (s === 'sent') return attText('Ta formation et ta signature ont été reçues. Ce reçu reste sur cet appareil jusqu’au changement de travailleur.', 'Your training and signature were received. This receipt stays on this device until you switch worker.');
    if (s === 'queued') return navigator.onLine === false
      ? attText('Ton attestation est signée. Elle est gardée sur cet appareil. Elle partira toute seule quand il y aura du réseau et que ce site sera ouvert. Tu n’as rien à refaire.', 'Your certificate is signed. It is kept on this device. It will be sent on its own once there is a network and this site is open. You have nothing to redo.')
      : attText('Ton attestation est signée. Elle est gardée sur cet appareil. Le service n’a pas encore confirmé qu’il l’a reçue. Nouvel essai chaque minute, tant que ce site est ouvert. Tu n’as rien à refaire.', 'Your certificate is signed. It is kept on this device. The service has not confirmed it yet. A new try is made every minute while this site is open. You have nothing to redo.');
    if (s === 'incomplete' && attFile && attFile.de(attPerson())) return attText('Ta formation est enregistrée. Ta signature n’est pas encore confirmée. Elle repartira toute seule, tant que ce site est ouvert. Ton attestation ne sera pas comptée deux fois.', 'Your training is recorded. Your signature is not confirmed yet. It will be sent again on its own while this site is open. Your certificate will not be counted twice.');
    if (s === 'incomplete') return attText('La formation a été enregistrée, mais le service n’a pas confirmé la signature. Communique cette référence à ton responsable ; ne renvoie pas une deuxième attestation.', 'Your training was recorded, but the service did not confirm the signature. Give this reference to your supervisor; do not submit a second certificate.');
    if (s === 'legacy') return attText('Cet appareil conserve une ancienne confirmation d’envoi. Le détail de la signature n’est pas disponible. Aucun nouvel envoi automatique.', 'This device has a previous submission confirmation. Signature details are unavailable. Nothing is resent automatically.');
    if (s === 'waiting') return attText('Aucun envoi n’a été effectué hors ligne. Reconnecte-toi, puis signe à nouveau si tu as fermé la page et clique sur Transmettre.', 'Nothing was sent while offline. Reconnect, sign again if you closed the page, then select Send.');
    if (s === 'uncertain') return attText('La réponse du service n’est pas arrivée. Vérifie la connexion, puis transmets à nouveau. Tu peux réessayer sans risque : ton attestation ne sera pas comptée deux fois. Si tu as fermé la page, signe à nouveau.', 'The service response did not arrive. Check the connection, then send again. You can safely try again: your certificate will not be counted twice. If you closed the page, sign again.');
    if (attFile) return attText('Ta réussite est acquise. Vérifie ton nom, signe et transmets ton attestation. Pas de réseau ? Signe quand même : elle partira plus tard. Ta signature est effacée de cet appareil une fois reçue.', 'You have passed the training. Check your name, sign and send your certificate. No network? Sign anyway: it will be sent later. Your signature is erased from this device once received.');
    return attText('Ta réussite est acquise. Vérifie ton nom, signe et transmets ton attestation. La signature n’est pas conservée sur cet appareil après fermeture.', 'You have passed the training. Check your name, sign and send your certificate. Your signature is not kept on this device after closing.');
  }
  function attReceiptBlock() {
    var receipt = attStatus();
    var date = receipt.sentAt ? new Date(receipt.sentAt) : receipt.date ? new Date(receipt.date + 'T12:00:00') : null;
    var when = date && !isNaN(date.getTime()) ? date.toLocaleString(ATT_EN ? 'en-CA' : 'fr-CA', receipt.sentAt ? {} : { year: 'numeric', month: 'long', day: 'numeric' }) : '';
    return '<div class="fg-receipt" role="status" tabindex="-1" style="margin:16px 0;padding:16px;border:1px solid #334155;border-radius:12px;color:#cbd5e1;overflow-wrap:anywhere">'
      + '<strong style="display:block;color:#fff">' + esc(attStatusLabel()) + '</strong><p style="margin:6px 0">' + esc(attStatusDescription()) + '</p>'
      + (when ? '<p style="margin:6px 0">' + esc(when) + '</p>' : '')
      + (receipt.recordId ? '<p style="margin:6px 0">' + attText('Référence : ', 'Reference: ') + esc(receipt.recordId) + '</p>' : '')
      + (receipt.status === 'queued' && navigator.onLine !== false ? '<button class="fg-ghost" data-act="renvoyer" style="font:inherit;font-weight:700;margin:0 10px 10px 0;padding:10px 16px;border:0;border-radius:8px;background:#047857;color:#fff;cursor:pointer">' + attText('Envoyer maintenant', 'Send now') + '</button>' : '')
      + (attRecorded() ? '<button class="fg-ghost" data-act="printCert" style="font:inherit;padding:10px 16px;border:1px solid #64748b;border-radius:8px;background:#111c2e;color:#fff;cursor:pointer">' + attText('Imprimer / enregistrer une copie', 'Print / save a copy') + '</button>' : '') + '</div>';
  }
  /* L'envoi vient de répondre : le reçu (« Transmise », « Gardée sur cet appareil ») vient à l'écran et le clavier y arrive.
     Sinon, au téléphone, la personne reste devant le bas de l'attestation, sans savoir si c'est parti. */
  function montrerRecu() {
    var recu = app.querySelector('.fg-receipt'); if (!recu) return;
    try { recu.scrollIntoView({ block: 'center', behavior: 'instant' }); recu.focus({ preventScroll: true }); } catch (e) {}
  }
  /* L'état a changé tout seul (réseau revenu, envoi parti) : la personne qui lisait le reçu y reste. */
  function redessinerRecu() {
    var ici = document.activeElement, surRecu = !!(ici && ici.closest && ici.closest('.fg-receipt'));
    render(true);
    if (surRecu) montrerRecu();
  }
  function resetAttestation(clear) {
    attRevision++; attSending = false; attMemory = null;
    if (attCaptureCancel) { attCaptureCancel(); attCaptureCancel = null; }
    if (attTransfer) attTransfer.cancel(clear);
    state.sigData = '';
    if (attPadReset) attPadReset();
    var canvas = document.getElementById('attSig');
    if (canvas) { try { canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); } catch (e) {} }
    var ph = document.getElementById('attSigPh'); if (ph) ph.style.display = 'flex';
    reflectSig(); syncSaveBtn();
  }
  function initAttestationEvents() {
    window.addEventListener('tms:session-reset', function () {
      resetAttestation(false); _tKey = null; _tT0 = 0;
      state.completed = []; state.answers = {}; state.times = {}; state.appRating = 0; state.appComment = ''; state.certName = '';
    });
    window.addEventListener('tms:identity', function (event) {
      var next = event.detail || {};
      // Le premier rattachement au même nom, au clic Transmettre, garde le tracé.
      var committed = attIdentityCommit && attIdentityCommit.name === next.name && attIdentityCommit.employeeId === (next.empId || '');
      if (!committed && (next.previous || (state.certName && state.certName !== next.name))) resetAttestation(!next.external);
      state.certName = next.name || '';
      if (!committed && !next.external && state.view === 'sommaire' && next.previous) render(true);
    });
    // La file a bougé (envoi réussi, nom corrigé) ou le réseau a changé : l'état affiché suit.
    window.addEventListener('tms:attestations', function (event) {
      var d = event.detail || {}, person = attPerson();
      if (d.name !== person.name || (d.employeeId || '') !== person.employeeId) return;
      if (d.receipt) attMemory = d.receipt;
      if (!attSending && state.view === 'sommaire') redessinerRecu();
    });
    ['online', 'offline'].forEach(function (type) {
      window.addEventListener(type, function () { if (!attSending && state.view === 'sommaire' && attStatus().status === 'queued') redessinerRecu(); });
    });
  }
  /* « Envoyer maintenant » : l'essai qui se fait déjà tout seul, sans attendre la minute. */
  function renvoyer() {
    if (!attFile) return;
    showSaveMsg('pending', attText('Transmission en cours…', 'Sending…'));
    attFile.envoyer('bouton').then(function () {
      if (state.view !== 'sommaire' || attStatus().status !== 'queued') return;
      showSaveMsg('warn', attText('Pas de réponse du service. Ton attestation reste gardée sur cet appareil. Un nouvel essai se fera tout seul.', 'No answer from the service. Your certificate stays on this device. A new try will be made on its own.'));
    });
  }

  function getCert() {
    if (!allModulesDone()) return;
    state.certVisible = true;
    if (chemin.indexOf('att') < 0) chemin.push('att');
    noterChemin();
    render(true); // garde la position (ne pas renvoyer en haut de page)
    setTimeout(function () { var el = document.getElementById('certDoc') || document.getElementById('attestation'); if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 60);
  }
  function setCertName(v) {
    if (v !== state.certName) resetAttestation(true);
    state.certName = v;
    garder(K_NAME, v);
    var cn = document.getElementById('certName'); if (cn) cn.textContent = v || '—';
  }
  /* Message de confirmation de l'enregistrement (états : en cours / succès / erreur). */
  function showSaveMsg(kind, text) {
    var msg = document.getElementById('saveMsg');
    if (!msg) return;
    var palette = {
      pending: ['#111c2e', '#cbd5e1', '#1e293b'],
      ok:      ['rgba(16,185,129,.14)', '#34d399', 'rgba(16,185,129,.45)'],
      err:     ['rgba(239,68,68,.13)', '#f87171', 'rgba(239,68,68,.4)'],
      warn:    ['rgba(234,179,8,.13)', '#facc15', 'rgba(234,179,8,.4)']
    };
    var p = palette[kind] || palette.pending;
    msg.hidden = false;
    msg.style.background = p[0];
    msg.style.color = p[1];
    msg.style.border = '1px solid ' + p[2];
    msg.textContent = text;
  }
  /* Active/désactive le bouton « Enregistrer » selon qu'un nom est saisi. */
  function syncSaveBtn() {
    var btn = document.getElementById('attSave'); if (!btn) return;
    var ready = allModulesDone() && !!(state.certName || '').trim() && !!state.sigData && !attRecorded() && !attSending && !!attTransfer;
    btn.disabled = !ready; btn.style.opacity = ready ? '1' : '.5';
    btn.style.cursor = attSending ? 'wait' : ready ? 'pointer' : 'not-allowed';
  }
  /* Enregistre la formation (envoi à Airtable), sans impression, avec confirmation. */
  function saveCert() {
    if (!allModulesDone() || attSending || attRecorded()) return;
    if (!(state.certName || '').trim() || !state.sigData) {
      showSaveMsg('warn', attText('Vérifie ton nom et signe avant de transmettre.', 'Check your name and sign before sending.')); return;
    }
    var person = attPerson();
    attIdentityCommit = person;
    try { if (window.TMSSession) window.TMSSession.set({ name: person.name, empId: person.employeeId }); } catch (e) {}
    finally { attIdentityCommit = null; }
    // Une correction d'identité exige une nouvelle signature.
    if (!state.sigData) { syncSaveBtn(); showSaveMsg('warn', attText('Le nom a changé. Signe à nouveau avant de transmettre.', 'The name changed. Sign again before sending.')); return; }
    attSending = true; syncSaveBtn();
    showSaveMsg('pending', attText('Transmission en cours…', 'Sending…'));
    var token = attRevision;
    sendAttestation(function (result) {
      if (token !== attRevision) return;
      attSending = false;
      if (result.status === 'cancelled') {
        syncSaveBtn(); showSaveMsg('warn', attText('La session a changé ou ne peut pas être conservée. Vérifie ton identité et les réglages du navigateur avant de réessayer.', 'The session changed or could not be saved. Check your identity and browser settings before retrying.')); return;
      }
      if (result.receipt) attMemory = result.receipt;
      render(true);
      if (result.persisted === false && result.receipt) showSaveMsg('warn', attText('Enregistrement reçu, mais ce navigateur n’a pas conservé le reçu. Imprime une copie maintenant.', 'The submission was received, but this browser could not save the receipt. Print a copy now.'));
      else if (result.status === 'invalid') showSaveMsg('warn', attText('Le dossier est incomplet. Vérifie les quiz, le nom et la signature.', 'The submission is incomplete. Check the quizzes, name and signature.'));
      else if (result.persisted === false && attStatus().status !== 'queued') showSaveMsg('warn', attText('Le navigateur ne peut pas sauvegarder l’état. Garde cette page ouverte pour réessayer.', 'The browser cannot save the status. Keep this page open to retry.'));
      else montrerRecu();
    });
  }
  // Le verrou réseau et le reçu sont gérés par formation-attestation.js.
  function loadShot(cb) {
    if (window.modernScreenshot && window.modernScreenshot.domToPng) { cb(); return; }
    var s = document.createElement('script'); s.src = 'vendor/modern-screenshot.umd.js';
    s.onload = function () { cb(); }; s.onerror = function () { cb(); };
    document.head.appendChild(s);
  }
  /* Détail du temps en texte (envoyé à Airtable, lisible dans la grille). */
  function timeDetailText() {
    var lines = MODULES.map(function (m) {
      var sc = moduleScore(m);
      return '• ' + m.num + ' · ' + m.title + ' — ' + fmtDur(moduleTimeMs(m)) + ' (quiz ' + sc.score + '/' + sc.total + ')';
    });
    return 'Temps total : ' + fmtDur(totalTimeMs()) + '\n' + lines.join('\n');
  }
  /* Attestation DÉTAILLÉE (version Airtable) : mêmes en-têtes que la version du
     travailleur + un tableau « temps par section » et le total. Générée hors
     écran : jamais affichée ni imprimée (le @media print ne montre que #certDoc). */
  function certDetailDoc() {
    var d = new Date().toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
    var th = 'padding:8px 12px;border-bottom:2px solid #d22325;font-family:\'Barlow Condensed\',sans-serif;text-transform:uppercase;letter-spacing:.04em;font-size:.74rem;color:#666';
    var td = 'padding:9px 12px;border-bottom:1px solid #e5e7eb;color:#111;font-size:.86rem';
    var totS = 0, totQ = 0;
    var rows = MODULES.map(function (m) {
      var sc = moduleScore(m); totS += sc.score; totQ += sc.total;
      return '<tr><td style="' + td + ';text-align:left">' + esc(m.num + ' · ' + m.title) + '</td>'
        + '<td style="' + td + ';text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums">' + fmtDur(moduleTimeMs(m)) + '</td>'
        + '<td style="' + td + ';text-align:right;white-space:nowrap">' + sc.score + ' / ' + sc.total + '</td></tr>';
    }).join('');
    return '<div id="certDocDetail" style="background:#fff;color:#111;border-radius:14px;padding:30px 28px;box-shadow:0 10px 30px rgba(0,0,0,.4);width:600px;box-sizing:border-box;font-family:\'Barlow\',sans-serif">'
      + '<div style="text-align:center">'
      + '<img src="images/logo_roger.png" alt="Machines Roger International" style="height:46px;background:#000;border-radius:8px;padding:4px 6px;margin-bottom:12px">'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.06em;font-size:1.35rem;color:#d22325">ATTESTATION DE FORMATION</div>'
      + '<div style="color:#555;font-size:.9rem;margin:4px 0 6px">Prévention des troubles musculosquelettiques · Mine souterraine</div>'
      + '<div style="display:inline-block;font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:.72rem;color:#0e7d57;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.45);border-radius:999px;padding:3px 11px;margin-bottom:14px">Suivi détaillé du temps</div>'
      + '<div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.14em;color:#888">Décerné à</div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.5rem;color:#111;border-bottom:2px solid #d22325;display:inline-block;margin:6px auto 8px;padding:2px 18px 4px">' + (esc(state.certName) || '—') + '</div>'
      + '<div style="color:#333;font-size:.86rem;margin-bottom:10px">Le ' + d + '</div>'
      + (state.sigData ? '<div style="margin:0 auto 12px"><img src="' + state.sigData + '" alt="Signature" style="height:54px;object-fit:contain;display:block;margin:0 auto"><div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.12em;color:#999">Signature du travailleur</div></div>' : '')
      + '</div>'
      + '<table style="width:100%;border-collapse:collapse;margin:0">'
      + '<thead><tr><th style="' + th + ';text-align:left">Section</th><th style="' + th + ';text-align:right">Temps consacré</th><th style="' + th + ';text-align:right">Quiz</th></tr></thead>'
      + '<tbody>' + rows + '</tbody>'
      + '<tfoot><tr>'
      + '<td style="padding:11px 12px;text-align:left;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:.9rem;color:#111">Total</td>'
      + '<td style="padding:11px 12px;text-align:right;font-weight:800;font-size:.95rem;color:#d22325;white-space:nowrap;font-variant-numeric:tabular-nums">' + fmtDur(totalTimeMs()) + '</td>'
      + '<td style="padding:11px 12px;text-align:right;font-weight:800;font-size:.95rem;color:#111;white-space:nowrap">' + totS + ' / ' + totQ + '</td>'
      + '</tr></tfoot></table>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;border-top:1px solid #e5e7eb;padding-top:12px">'
      + '<div style="font-weight:700;color:#111;font-size:.82rem">Machines Roger International</div>'
      + '<div style="color:#888;font-size:.72rem">Suivi enregistré automatiquement · Formation guidée web</div></div></div>';
  }
  function buildCertDetailNode() {
    var wrap = document.createElement('div');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;left:-10000px;top:0;width:600px;pointer-events:none;z-index:-1';
    wrap.innerHTML = certDetailDoc();
    document.body.appendChild(wrap);
    return wrap;
  }
  /* Envoi à Airtable : on téléverse la version DÉTAILLÉE (temps par section).
     Le travailleur, lui, imprime/enregistre la version propre (#certDoc). */
  function sendAttestation(cb) {
    cb = cb || function () {};
    if (!attTransfer || !allModulesDone() || !(state.certName || '').trim() || !state.sigData) { cb({ status: 'invalid' }); return; }
    var person = attPerson(), token = attRevision;
    // Figer le dossier AVANT toute capture asynchrone.
    timeLeave();
    var payload = { name: person.name, employeeId: person.employeeId, lang: ATT_EN ? 'EN' : 'FR',
      date: window.TMSAttestation.localDate(), score: '5/5 modules', signature: state.sigData,
      timeTotal: fmtDur(totalTimeMs()), timeDetail: timeDetailText(), appRating: state.appRating || '',
      appComment: (state.appComment || '').trim(), image: '' };
    try { var sess = window.TMSSession && window.TMSSession.get(); if (!person.employeeId && sess && sess.manual && sess.name === person.name) payload.manualName = true; } catch (e) {}
    var done = false, node = null, timer;
    function clean() { clearTimeout(timer); if (node) { node.remove(); node = null; } }
    // Gardée sur l'appareil avant l'envoi, signature comprise : si le réseau manque ou si la page se
    // ferme, elle partira toute seule. Session non conservée : rien à garder, l'envoi sera refusé.
    var session = window.TMSSession && window.TMSSession.get();
    var fileOk = attFile && session && session.name === person.name && (session.empId || '') === person.employeeId;
    function garder() { return fileOk ? attFile.ajouter(payload).catch(function () { return null; }) : Promise.resolve(null); }
    if (fileOk) garder();
    function finish(image) {
      if (done || token !== attRevision) return;
      done = true; clean(); attCaptureCancel = null;
      payload.image = image || '';
      garder().then(function (dossier) {
        if (token !== attRevision) return;
        if (dossier) payload.date = dossier.payload.date;
        attTransfer.send(payload).then(function (result) {
          // Reçue avec la signature : plus rien à garder sur l'appareil.
          var fini = dossier && result.status === 'sent' ? attFile.retirer(dossier.ref).catch(function () {}) : Promise.resolve();
          fini.then(function () { cb(result); });
        });
      });
    }
    attCaptureCancel = function () { done = true; clean(); };
    // Hors ligne aussi : la copie en image partira avec la signature.
    if (navigator.onLine === false && !fileOk) { finish(''); return; }
    // Sans réseau, rien ne presse : un vieux téléphone peut prendre plus de 4 s pour la copie.
    timer = setTimeout(function () { finish(''); }, navigator.onLine === false ? 15000 : 4000);
    loadShot(function () {
      if (done || token !== attRevision) return;
      var ms = window.modernScreenshot;
      node = buildCertDetailNode();
      if (!ms || !ms.domToPng) { finish(''); return; }
      try { ms.domToPng(node, { scale: 2, backgroundColor: '#ffffff' }).then(function (u) { finish(u || ''); }).catch(function () { finish(''); }); }
      catch (e) { finish(''); }
    });
  }
  function reflectSig() {
    var cs = document.getElementById('certSig'), box = document.getElementById('certSigBox');
    if (cs) cs.src = state.sigData || '';
    if (box) box.style.display = state.sigData ? '' : 'none';
  }
  /* Pad de signature (pointer = souris + tactile + stylet). La signature capturée
     (PNG) est envoyée à Airtable en pièce jointe et affichée sur l'attestation. */
  function initSig() {
    var c = document.getElementById('attSig'); if (!c) { attPadReset = null; return; }
    var ph = document.getElementById('attSigPh'), ctx = c.getContext('2d');
    var ratio = window.devicePixelRatio || 1, rect = c.getBoundingClientRect();
    var cssW = Math.max(160, Math.round(rect.width) || 280), cssH = 150;
    c.width = cssW * ratio; c.height = cssH * ratio; ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#111';
    var drawing = false, last = null, hasInk = !!state.sigData, restoreVersion = 0, pointer = null;
    function clearPad() {
      drawing = false; last = null; hasInk = false; restoreVersion++;
      if (pointer != null) { try { c.releasePointerCapture(pointer); } catch (e) {} pointer = null; }
      ctx.clearRect(0, 0, cssW, cssH); state.sigData = '';
      if (ph) ph.style.display = 'flex';
    }
    attPadReset = clearPad;
    if (state.sigData) {
      var im = new Image(), version = restoreVersion;
      im.onload = function () { if (version === restoreVersion && c.isConnected && state.sigData) { try { ctx.drawImage(im, 0, 0, cssW, cssH); } catch (e) {} } };
      im.src = state.sigData; if (ph) ph.style.display = 'none';
    }
    function xy(e) { var r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * cssW / r.width, y: (e.clientY - r.top) * cssH / r.height }; }
    c.addEventListener('pointerdown', function (e) {
      if (attSending || e.isPrimary === false || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); drawing = true; pointer = e.pointerId; last = xy(e);
      try { c.setPointerCapture(pointer); } catch (e2) {}
    });
    c.addEventListener('pointermove', function (e) {
      if (!drawing || pointer !== e.pointerId) return;
      var p = xy(e);
      if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) > 1) {
        hasInk = true; if (ph) ph.style.display = 'none';
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      last = p;
    });
    function up(e) {
      if (!drawing || pointer !== e.pointerId) return;
      drawing = false; pointer = null;
      if (hasInk) { try { state.sigData = c.toDataURL('image/png'); } catch (err) {} }
      reflectSig(); syncSaveBtn();
    }
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    var clr = document.getElementById('attSigClear');
    if (clr) clr.addEventListener('click', function () { clearPad(); reflectSig(); syncSaveBtn(); });
  }
  function initCert() {
    var input = document.getElementById('attName');
    if (!input) return;
    var sugg = document.getElementById('empSugg'), hint = document.getElementById('empHint');
    var pickedId = '', pickedName = '', tmr = null, lastReq = 0;
    function db(s) { try { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { return s; } }
    /* Au clavier : les flèches parcourent la liste, Entrée choisit, Échap ferme. Le focus reste dans le champ. */
    var noms = [], actif = -1;
    function hideSugg() {
      if (sugg) { sugg.hidden = true; sugg.innerHTML = ''; }
      noms = []; actif = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant');
    }
    function surligner(i) {
      actif = i; input.setAttribute('aria-activedescendant', 'empOpt' + i);
      Array.prototype.forEach.call(sugg.children, function (o, k) { o.classList.toggle('active', k === i); o.setAttribute('aria-selected', String(k === i)); if (k === i) o.scrollIntoView({ block: 'nearest' }); });
    }
    function choisir(it) {
      pickedId = it.id; pickedName = it.name; input.value = it.name; input.dataset.empId = it.id; upd(); setHint('Relié à ton dossier employé ✓'); hideSugg();
      try { if (window.TMSSession) window.TMSSession.set({ name: it.name, empId: it.id }); } catch (e) {}
    }
    function setHint(t) { if (hint) hint.textContent = t; }
    /* Nom déjà donné dans « Ta session » : la ligne d'aide le dit, la personne n'a rien à retaper. */
    function dejaChoisi() {
      var s = null, nm = (input.value || '').trim();
      try { s = window.TMSSession && window.TMSSession.get(); } catch (e) {}
      if (!nm || !s || s.name !== nm || !(s.empId || s.manual)) return;
      pickedId = s.empId || ''; pickedName = nm; input.dataset.empId = pickedId;
      setHint(pickedId ? 'Relié à ton dossier employé ✓' : 'Ton nom n\'est pas relié à un dossier : il sera enregistré tel quel.');
    }
    function upd() {
      setCertName((input.value || '').trim());
      if (pickedName && input.value.trim().toLowerCase() !== pickedName.toLowerCase()) { pickedId = pickedName = ''; input.dataset.empId = ''; setHint('Commence à taper ton nom, puis choisis-le dans la liste.'); }
      else if (!pickedName) dejaChoisi();
      // le nom a changé : on réarme le bouton « Enregistrer » et on masque l'ancien message
      var btn = document.getElementById('attSave');
      if (btn && btn.dataset.done) { delete btn.dataset.done; btn.textContent = '✔ Enregistrer ma formation'; btn.style.background = 'linear-gradient(135deg,#047857,#065f46)'; var msg = document.getElementById('saveMsg'); if (msg) msg.hidden = true; }
      syncSaveBtn();
    }
    dejaChoisi(); syncSaveBtn();
    function hl(name, term) { var t = db(name.toLowerCase()), q = db((term || '').toLowerCase()), i = q ? t.indexOf(q) : -1; if (i < 0) return esc(name); return esc(name.slice(0, i)) + '<b>' + esc(name.slice(i, i + q.length)) + '</b>' + esc(name.slice(i + q.length)); }
    function renderSugg(list, term) {
      if (!sugg) return;
      if (!list.length) { hideSugg(); setHint('Aucune correspondance : ton nom sera enregistré tel quel.'); return; }
      sugg.innerHTML = '';
      list.forEach(function (it, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'emp-item'; b.innerHTML = hl(it.name, term);
        b.id = 'empOpt' + i; b.tabIndex = -1; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', 'false');
        b.addEventListener('mousedown', function (e) { e.preventDefault(); choisir(it); });
        b.addEventListener('click', function () { choisir(it); });
        sugg.appendChild(b);
      });
      noms = list; actif = -1; input.removeAttribute('aria-activedescendant'); input.setAttribute('aria-expanded', 'true');
      sugg.hidden = false;
    }
    function search() {
      var v = (input.value || '').trim();
      if (!ATTEST_ENDPOINT || v.length < 2) { hideSugg(); return; }
      var my = ++lastReq;
      fetch(ATTEST_ENDPOINT + '?q=' + encodeURIComponent(v), { method: 'GET' })
        .then(function (r) { return r && r.ok ? r.json() : null; })
        .then(function (d) { if (my === lastReq && document.activeElement === input) renderSugg((d && d.results) || [], v); })
        .catch(function () {});
    }
    input.addEventListener('input', function () { upd(); if (tmr) clearTimeout(tmr); tmr = setTimeout(search, 220); });
    input.addEventListener('blur', function () { setTimeout(hideSugg, 150); });
    input.addEventListener('keydown', function (e) {
      if (!noms.length) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); surligner(Math.min(actif + 1, noms.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); surligner(Math.max(actif - 1, 0)); }
      else if (e.key === 'Enter' && actif >= 0) { e.preventDefault(); choisir(noms[actif]); }
      else if (e.key === 'Escape') { e.preventDefault(); hideSugg(); }
    });
  }

  /* ---------------- LIAISON D'ÉVÉNEMENTS ---------------- */
  function bind() {
    app.querySelectorAll('[data-act]').forEach(function (el) {
      el.addEventListener('click', function () {
        var a = el.getAttribute('data-act');
        if (a === 'start') start();
        else if (a === 'reset') reset();
        else if (a === 'next') next();
        else if (a === 'prev') prev();
        else if (a === 'goSommaire') go('sommaire');
        else if (a === 'getCert') getCert();
        else if (a === 'save') saveCert();
        else if (a === 'printCert' && allModulesDone() && attRecorded()) window.print();
        else if (a === 'renvoyer') renvoyer();
      });
    });
    app.querySelectorAll('[data-open]').forEach(function (el) {
      el.addEventListener('click', function () { var i = +el.getAttribute('data-open'); if (i >= 0) go('viewer', i); });
    });
    app.querySelectorAll('[data-borg]').forEach(function (el) {
      el.addEventListener('click', function () { pickBorg(+el.getAttribute('data-borg')); });
    });
    app.querySelectorAll('[data-q]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (el.disabled) return;
        var qid = currentQuizId(); if (!qid) return;
        var qi = +el.getAttribute('data-q'), oi = +el.getAttribute('data-opt'), multi = el.getAttribute('data-multi') === '1';
        if (multi) toggleMulti(qid, qi, oi); else pickSingle(qid, qi, oi);
      });
    });
    app.querySelectorAll('[data-validate]').forEach(function (el) {
      el.addEventListener('click', function () { var qid = currentQuizId(); if (qid) validateMulti(qid, +el.getAttribute('data-validate')); });
    });
    app.querySelectorAll('[data-retry]').forEach(function (el) {
      el.addEventListener('click', function () { retryQuiz(el.getAttribute('data-retry')); });
    });
    app.querySelectorAll('[data-layer-toggle]').forEach(function (el) {
      el.addEventListener('click', function () { toggleLayer(el.getAttribute('data-layer-toggle')); });
    });
    app.querySelectorAll('[data-layer-op]').forEach(function (el) {
      el.addEventListener('input', function () { setLayerOp(el.getAttribute('data-layer-op'), el.value); });
    });
    // Zones du corps : pastille 3D OU bouton « zone » -> ouvre la fiche détaillée en surimpression (comme la base de connaissances).
    app.querySelectorAll('.hotspot3d[data-zone], .fg-zone-chip[data-zone]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openZoneFiche(el.getAttribute('data-zone')); });
    });
    // cartes de types de TMS : cliquables (fiche détaillée), comme la base de connaissances
    app.querySelectorAll('.fg-typecard[data-type]').forEach(function (el) {
      el.addEventListener('click', function () { openTypeFiche(el.getAttribute('data-type')); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTypeFiche(el.getAttribute('data-type')); } });
    });
    // sondage d'appréciation (étoiles + commentaire) dans l'attestation
    app.querySelectorAll('.fg-star[data-star]').forEach(function (el) {
      el.addEventListener('click', function () { setAppRating(+el.getAttribute('data-star')); });
    });
    var _ac = document.getElementById('appComment');
    if (_ac) _ac.addEventListener('input', function () { state.appComment = _ac.value; saveAppr(); });
    var zmodal = document.getElementById('zoneFiche');
    if (zmodal) zmodal.addEventListener('click', function (e) { if (e.target === zmodal) closeZoneFiche(); });
    updateZonesProgress();
  }
  function currentQuizId() { var st = steps(), cur = st[state.idx]; return cur && cur.kind === 'quiz' ? cur.module.id : null; }

  /* ---------------- INIT ---------------- */
  function init() {
    app = document.getElementById('app');
    if (!app) return;
    // Décodeur Draco servi en local (vendor/draco/) : le corps 3D (compressé Draco)
    // fonctionne hors ligne et sans dépendre du CDN Google (gstatic).
    try {
      window.customElements.whenDefined('model-viewer').then(function () {
        var MV = window.customElements.get('model-viewer');
        if (MV) { try { MV.dracoDecoderLocation = new URL('vendor/draco/', document.baseURI).href; } catch (e) {} }
      });
    } catch (e) {}
    load();
    // recalcule les modules réussis à partir des réponses enregistrées
    MODULES.forEach(syncModulePass);
    // suivi du temps : pause quand l'onglet est masqué, flush à la fermeture
    document.addEventListener('visibilitychange', function () { if (document.hidden) timePause(); else timeResume(); });
    window.addEventListener('pagehide', _tFlush);
    window.addEventListener('beforeunload', _tFlush);
    render();
    if (window.TMSRetour) window.TMSRetour.suivre(revenir);
    garderSignature();
    initAttestationEvents(); // Seule une attestation déjà signée et transmise par la personne part d'elle-même (attFile).
  }
  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);

  /* Hors ligne : cette page ne charge pas app.js, elle installe donc elle-même le site sur
     l'appareil. Sans cela, qui ouvre la formation par son lien direct n'a rien sous terre. */
  if (window.navigator && 'serviceWorker' in window.navigator) {
    window.addEventListener('load', function () { window.navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
