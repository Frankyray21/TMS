/* Diapos des leçons, écrites dans la page : un dessin sans aucun mot, et du vrai texte en français et en anglais.
   Avant, ces leçons étaient des images en français : trop petites au téléphone, muettes au lecteur d'écran,
   et en français aussi dans la formation en anglais. Même contenu, au « tu ».
   Servi à formation-guidee(.en).html. Les pages partie-2, partie-5, formation-2 et formation-5 portent le même HTML,
   écrit d'avance : tests/diapos.test.cjs vérifie que les deux restent identiques. */
(function (racine) {
  'use strict';

  var MOTS = {
    fr: { oui: 'Protège', non: 'À éviter', cle: 'Message clé', dp: '&nbsp;: ' },
    en: { oui: 'Protects', non: 'Avoid', cle: 'Key message', dp: ': ' }
  };

  var TEXTES = {
    fr: {
      principe1: {
        dit: 'Garder la charge près du corps réduit la tension sur le dos.',
        oui: { photo: ['posture-1-oui', 250, 396, 'Debout, une personne tient une boîte collée à son ventre.'], t: 'Charge près', x: 'moins de tension sur le bas du dos.' },
        non: { photo: ['posture-1-non', 310, 396, 'La même personne tient la boîte à bout de bras, loin devant elle.'], t: 'Charge loin', x: 'effet de levier plus grand et plus de pression sur le dos.' },
        cle: 'Plus la charge est près du corps, moins le dos force.'
      },
      principe2: {
        dit: 'Garder le dos dans sa position naturelle aide à mieux répartir l\'effort.',
        oui: { photo: ['posture-2-oui', 315, 348, 'Accroupie, genoux pliés, une personne soulève une boîte. Son dos n\'est pas arrondi.'], t: 'Dos naturel', x: 'moins de pression sur les disques et les ligaments.' },
        non: { photo: ['posture-2-non', 300, 417, 'Penchée, jambes presque droites, la même personne soulève la boîte avec le dos arrondi.'], t: 'Dos arrondi', x: 'plus de pression sur les disques et les ligaments.' },
        courbes: { t: 'Les courbures naturelles du dos', alt: 'Colonne vertébrale vue de côté, avec ses trois courbures.', l: ['Cou (courbure cervicale)', 'Haut du dos (courbure thoracique)', 'Bas du dos (courbure lombaire)'] },
        cle: 'Garde le dos dans sa position naturelle pendant l\'effort.'
      },
      principe3: {
        dit: 'Tourner avec les pieds réduit la torsion du tronc sous charge.',
        oui: { photo: ['posture-3-oui', 420, 412, 'Une personne qui porte une boîte tourne tout son corps. Ses pieds suivent, son dos reste droit.'], t: 'Pivoter avec les pieds', x: 'moins de torsion et moins de risque pour le dos.' },
        non: { photo: ['posture-3-non', 240, 396, 'La même personne tourne les épaules sans bouger les pieds : son tronc se tord.'], t: 'Torsion du tronc', x: 'plus de risque de blessure au dos.' },
        cle: 'Quand tu changes de direction, tourne avec les pieds, pas avec le tronc.'
      },
      principe4: {
        dit: 'Travailler entre la hauteur des hanches et des épaules limite les contraintes.',
        oui: { photo: ['posture-4-oui', 410, 388, 'Une personne travaille debout. La boîte est sur une table, entre ses hanches et ses épaules, tout près d\'elle.'], t: 'Bonne hauteur, entre les hanches et les épaules', x: 'moins de tension sur le dos, le cou et les épaules.' },
        non: { photo: ['posture-4-non', 405, 388, 'La même personne se penche, les bras tendus, pour tenir une boîte posée trop loin sur la table.'], t: 'Bras en extension prolongée', x: 'plus de tension sur les épaules, le cou et le haut du dos.' },
        cle: 'Organise le travail pour garder la charge dans une zone confortable.'
      },
      principes: {
        dit: 'Quatre gestes simples à adopter pour soulever et travailler en protégeant ton dos.',
        l: ['1. Charge près du corps', '2. Dos en position naturelle', '3. Pivoter avec les pieds', '4. Hauteur de travail adaptée'],
        but: 'Objectif', cle: 'Réduire les contraintes sur le dos et prévenir les troubles musculosquelettiques (TMS).'
      },
      assis: {
        dit: 'Rester longtemps dans la même position fatigue les muscles, même sans gros effort.',
        t1: 'Ce qui se passe', alt: 'Un vaisseau sanguin serré par un muscle contracté : peu de sang passe.', e1: 'Moins de sang et d\'oxygène', e2: 'Muscle contracté',
        x1: 'Le muscle reste contracté. Il reçoit moins de sang et d\'oxygène et élimine moins bien les déchets.',
        t2: 'Les effets', x2: ['La fatigue s\'installe : le muscle devient moins efficace et plus sensible.', 'Les tensions augmentent et peuvent causer de l\'inconfort ou de la douleur.'],
        t3: 'Quoi faire', x3: ['Lève-toi ou change de position toutes les 20 à 30 minutes.', 'Alterne assis et debout, et change de point d\'appui.'],
        cle: 'Un muscle immobile se fatigue en silence. Varie tes postures avant de sentir la douleur.', suite: 'Bouger régulièrement nourrit tes muscles et les garde efficaces plus longtemps.'
      },
      disque: {
        legende: ['Eau', 'Nutriments', 'Oxygène'],
        oui: { t: 'Les variations de pression', x: 'aident à faire entrer l\'eau, les nutriments et l\'oxygène dans le disque.', b: 'Alternance de pression et de relâchement = échanges favorisés', alt: 'Un disque épais entre deux vertèbres : l\'eau, les nutriments et l\'oxygène y entrent.',
          e: ['Corps vertébral', 'Cartilage terminal', 'Anneau fibreux', 'Noyau pulpeux', 'Cartilage terminal', 'Corps vertébral'], fin: 'Les échanges se font par diffusion à travers les cartilages terminaux. <b>Le disque reste bien hydraté et en santé.</b>' },
        non: { t: 'Une pression statique prolongée', x: 'comprime le disque et limite l\'entrée d\'eau, de nutriments et d\'oxygène.', b: 'Pression statique = échanges réduits', alt: 'Le même disque, écrasé entre les deux vertèbres : moins d\'eau, moins de nutriments, moins d\'oxygène.',
          fin: 'Moins d\'eau, de nutriments et d\'oxygène. Le disque s\'assèche. <b>Il devient moins souple et plus fragile.</b>' }
      },
      controle: {
        dit: 'Des gestes simples pour limiter la fatigue musculaire et récupérer au fil de la journée.',
        c: [['Micro-pauses', '<b>30 à 60 secondes, toutes les 20 à 30 minutes,</b> pour relâcher les muscles.'], ['Rotation des tâches', 'Alterner les tâches pour varier les muscles sollicités.'], ['Étirements', 'S\'échauffer et s\'étirer un peu, en complément. <b>Corriger la tâche et le poste reste la priorité.</b>'], ['Alterner les postures', 'Éviter de rester trop longtemps dans la même position.']],
        cle: 'Ces gestes simples aident à réduire la fatigue musculaire.'
      },
      contraignantes: {
        dit: 'Épaules, poignets et mains : plus la position s\'éloigne de la position neutre, plus la contrainte augmente.',
        legende: [['0 à 20°', 'zone de confort, position neutre'], ['20 à 45°', 'zone à surveiller'], ['Plus de 45°', 'zone contraignante']],
        c: [
          { t: 'Bras trop loin', x: 'Le bras tendu loin du corps augmente la contrainte sur l\'épaule.', photo: ['position-bras-loin', 'Bras tendu à l\'horizontale devant le corps. Il a dépassé 45° : il est dans la zone rouge.'], l: 'Bras par rapport au corps', n: '<b>Travail soutenu à plus de 60° :</b> le risque augmente fortement.' },
          { t: 'Bras élevé', x: 'Travailler avec le bras haut sollicite davantage l\'épaule et le cou.', photo: ['position-bras-leve', 'Bras levé plus haut que l\'épaule. Il est loin dans la zone rouge.'], l: 'Bras par rapport au corps', n: '<b>Travail soutenu à plus de 60° :</b> le risque augmente fortement.' },
          { t: 'Tronc incliné', x: 'Un tronc incliné augmente la contrainte sur le dos et les muscles.', photo: ['position-tronc', 'Personne penchée vers l\'avant. De 0 à 20° : zone verte. De 20 à 45° : zone jaune. De 45 à 90° : zone rouge.'], l: 'Inclinaison du corps (flexion)', n: 'Le risque augmente davantage <b>quand la flexion approche ou dépasse 60°.</b>' },
          { t: 'Doigts écartés', x: 'Une prise avec les doigts très écartés demande plus d\'effort.', photo: ['position-doigts', 'Main posée sur le bord d\'une planche, les doigts très écartés.'], l: '', n: '<b>Prise neutre :</b> doigts plus rapprochés.' }
        ],
        source: 'Repères simplifiés, inspirés de RULA et NIOSH.'
      }
    },
    en: {
      principe1: {
        dit: 'Keeping the load close to your body reduces the strain on your back.',
        oui: { photo: ['posture-1-oui', 250, 396, 'A person stands holding a box tight against their belly.'], t: 'Load close', x: 'less tension on your lower back.' },
        non: { photo: ['posture-1-non', 310, 396, 'The same person holds the box at arm\'s length, far in front of them.'], t: 'Load far away', x: 'more leverage and more pressure on your back.' },
        cle: 'The closer the load is to your body, the less your back has to work.'
      },
      principe2: {
        dit: 'Keeping your back in its natural position helps spread the effort.',
        oui: { photo: ['posture-2-oui', 315, 348, 'Squatting with bent knees, a person lifts a box. Their back is not rounded.'], t: 'Natural back', x: 'less pressure on the discs and ligaments.' },
        non: { photo: ['posture-2-non', 300, 417, 'Bent over with almost straight legs, the same person lifts the box with a rounded back.'], t: 'Rounded back', x: 'more pressure on the discs and ligaments.' },
        courbes: { t: 'The natural curves of your back', alt: 'Spine seen from the side, with its three curves.', l: ['Neck (cervical curve)', 'Upper back (thoracic curve)', 'Lower back (lumbar curve)'] },
        cle: 'Keep your back in its natural position during effort.'
      },
      principe3: {
        dit: 'Turning with your feet reduces twisting of the trunk under load.',
        oui: { photo: ['posture-3-oui', 420, 412, 'A person carrying a box turns their whole body. Their feet follow and their back stays straight.'], t: 'Pivoting with your feet', x: 'less twisting and less risk for your back.' },
        non: { photo: ['posture-3-non', 240, 396, 'The same person turns their shoulders without moving their feet: their trunk twists.'], t: 'Twisting your trunk', x: 'more risk of back injury.' },
        cle: 'When you change direction, turn with your feet, not with your trunk.'
      },
      principe4: {
        dit: 'Working between hip and shoulder height limits the strain.',
        oui: { photo: ['posture-4-oui', 410, 388, 'A person works standing up. The box is on a table, between their hips and shoulders, right next to them.'], t: 'Right height, between your hips and shoulders', x: 'less tension on your back, neck and shoulders.' },
        non: { photo: ['posture-4-non', 405, 388, 'The same person leans over with outstretched arms to hold a box placed too far away on the table.'], t: 'Arms held out for a long time', x: 'more tension on your shoulders, neck and upper back.' },
        cle: 'Organize the work to keep the load in a comfortable zone.'
      },
      principes: {
        dit: 'Four simple habits to adopt so you lift and work while protecting your back.',
        l: ['1. Load close to the body', '2. Back in its natural position', '3. Pivot with your feet', '4. Suitable working height'],
        but: 'Goal', cle: 'Reduce the strain on your back and prevent musculoskeletal disorders (MSDs).'
      },
      assis: {
        dit: 'Staying in the same position for a long time tires your muscles, even without heavy effort.',
        t1: 'What happens', alt: 'A blood vessel squeezed by a tense muscle: little blood gets through.', e1: 'Less blood and oxygen', e2: 'Tense muscle',
        x1: 'The muscle stays tense. It gets less blood and oxygen, and clears waste less well.',
        t2: 'The effects', x2: ['Fatigue sets in: the muscle works less well and gets more sensitive.', 'Tension builds up and can cause discomfort or pain.'],
        t3: 'What to do', x3: ['Stand up or change position every 20 to 30 minutes.', 'Alternate sitting and standing, and change your point of support.'],
        cle: 'A muscle that doesn\'t move gets tired in silence. Vary your postures before you feel pain.', suite: 'Moving regularly feeds your muscles and keeps them working well for longer.'
      },
      disque: {
        legende: ['Water', 'Nutrients', 'Oxygen'],
        oui: { t: 'Changes in pressure', x: 'help water, nutrients and oxygen get into the disc.', b: 'Pressure, then release = better exchanges', alt: 'A thick disc between two vertebrae: water, nutrients and oxygen get in.',
          e: ['Vertebral body', 'Cartilage endplate', 'Outer ring', 'Soft core', 'Cartilage endplate', 'Vertebral body'], fin: 'Exchanges happen through the cartilage endplates. <b>The disc stays hydrated and healthy.</b>' },
        non: { t: 'Prolonged static pressure', x: 'squeezes the disc and limits the water, nutrients and oxygen that get in.', b: 'Static pressure = fewer exchanges', alt: 'The same disc, squashed between the two vertebrae: less water, fewer nutrients, less oxygen.',
          fin: 'Less water, fewer nutrients and less oxygen. The disc dries out. <b>It gets less flexible and more fragile.</b>' }
      },
      controle: {
        dit: 'Simple actions to limit muscle fatigue and recover as the day goes on.',
        c: [['Micro-breaks', '<b>30 to 60 seconds, every 20 to 30 minutes,</b> to relax the muscles.'], ['Task rotation', 'Alternate tasks to vary the muscles being used.'], ['Stretching', 'Warm up and stretch a little, as an extra. <b>Fixing the task and the workstation comes first.</b>'], ['Alternate postures', 'Avoid staying too long in the same position.']],
        cle: 'These simple actions help reduce muscle fatigue.'
      },
      contraignantes: {
        dit: 'Shoulders, wrists and hands: the further a position moves from neutral, the more the strain goes up.',
        legende: [['0 to 20°', 'comfort zone, neutral position'], ['20 to 45°', 'zone to watch'], ['Over 45°', 'awkward zone']],
        c: [
          { t: 'Arm too far', x: 'An arm held far from the body puts more strain on the shoulder.', photo: ['position-bras-loin', 'Arm held out level in front of the body. It is past 45°: it is in the red zone.'], l: 'Arm compared with the body', n: '<b>Sustained work past 60°:</b> the risk rises sharply.' },
          { t: 'Arm raised', x: 'Working with a raised arm puts more strain on the shoulder and neck.', photo: ['position-bras-leve', 'Arm raised higher than the shoulder. It is far into the red zone.'], l: 'Arm compared with the body', n: '<b>Sustained work past 60°:</b> the risk rises sharply.' },
          { t: 'Trunk bent', x: 'A bent trunk puts more strain on the back and the muscles.', photo: ['position-tronc', 'Person leaning forward. From 0 to 20°: green zone. From 20 to 45°: yellow zone. From 45 to 90°: red zone.'], l: 'Forward bend of the body', n: 'The risk rises even more <b>when the bend gets close to 60° or goes past it.</b>' },
          { t: 'Fingers spread', x: 'A grip with the fingers wide apart takes more effort.', photo: ['position-doigts', 'Hand resting on the edge of a board, fingers wide apart.'], l: '', n: '<b>Neutral grip:</b> fingers closer together.' }
        ],
        source: 'Simplified markers, based on RULA and NIOSH.'
      }
    }
  };

  var COCHE = '<svg class="dp-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 12l3 3 5-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CROIX = '<svg class="dp-ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#c81e1e"/><path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
  /* Travail statique : les deux traits qui relient les mots au dessin. */
  var TRAITS = '<svg class="dp-traits" viewBox="0 0 640 270" aria-hidden="true"><path d="M37 138v49M540 97v74" stroke="#fff" stroke-width="2.5"/><g fill="#fff"><circle cx="37" cy="138" r="4"/><circle cx="37" cy="187" r="4"/><circle cx="540" cy="97" r="4"/><circle cx="540" cy="171" r="4"/></g></svg>';
  /* Moyens de contrôle : chronomètre, rotation, étirement, position assise ou debout. */
  var GESTES = [
    '<circle cx="30" cy="35" r="20" fill="none" stroke="#fff" stroke-width="4"/><path d="M25 7h10M30 8v6" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M30 35V19a16 16 0 0 1 16 16z" fill="#ef4444"/><circle cx="48" cy="49" r="11" fill="#d22325"/><path d="M45 44.5v9M51 44.5v9" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>',
    '<path d="M12.5 35A19.5 19.5 0 0 1 45 18" fill="none" stroke="#ef4444" stroke-width="5.5"/><path d="M53 11.5V28H36.5z" fill="#ef4444"/><path d="M51.5 29A19.5 19.5 0 0 1 19 46" fill="none" stroke="#fff" stroke-width="5.5"/><path d="M11 52.5V36h16.5z" fill="#fff"/>',
    '<g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="40" cy="17" r="5"/><path d="M29 39c0-6 1-11 5-15M34 24c-5-8 0-16 13-14M34 25c7 3 8 9-1 13M29 39l-7 18M30 39l8 18"/></g><path d="M47 27l6-3M48 33h7M47 39l6 3" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/>',
    '<path d="M16 22v34M16 41h20M36 41v15" fill="none" stroke="#8694ad" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="12" r="4.5" fill="#fff"/><path d="M27 23v12h16v19h5M27 26l10 4"/></g><path d="M53 36V12M47.5 17l5.5-6 5.5 6" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>'
  ];

  function image(nom, l, h, alt, classe) {
    return '<img class="' + classe + '" src="images/' + nom + '.webp" width="' + l + '" height="' + h + '" alt="' + alt.replace(/"/g, '&quot;') + '" loading="lazy" decoding="async">';
  }
  function tete(H, quoi) { return '<' + H + ' class="dp-tete">' + quoi + '</' + H + '>'; }
  function numero(n) { return '<span class="dp-num" aria-hidden="true">' + n + '</span>'; }
  function cle(titre, texte, suite) { return '<p class="dp-cle"><b>' + titre + '</b><span>' + texte + (suite ? '<small>' + suite + '</small>' : '') + '</span></p>'; }
  function liste(l) { return '<ul class="dp-liste">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }

  /* Deux photos côte à côte : le bon geste, puis celui à éviter. */
  function duo(d, M, H) {
    function carte(sens, c) {
      return '<div class="dp-carte dp-' + sens + '">' + tete(H, (sens === 'oui' ? COCHE : CROIX) + M[sens])
        + image(c.photo[0], c.photo[1], c.photo[2], c.photo[3], 'dp-photo')
        + '<p class="dp-txt"><b>' + c.t + M.dp + '</b>' + c.x + '</p></div>';
    }
    var k = d.courbes;
    return '<p class="dp-dit">' + d.dit + '</p><div class="dp-cartes">' + carte('oui', d.oui) + carte('non', d.non)
      + (k ? '<div class="dp-carte dp-large dp-courbes">' + tete(H, k.t) + '<div>' + image('posture-2-courbes', 155, 342, k.alt, 'dp-photo') + '<ul>' + k.l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div></div>' : '')
      + '</div>' + cle(M.cle, d.cle);
  }
  function principes(d) {
    return '<p class="dp-dit">' + d.dit + '</p><ul class="dp-quatre">' + d.l.map(function (x, i) {
      return '<li>' + image('posture-' + (i + 1) + '-oui', [250, 315, 420, 410][i], [396, 348, 412, 388][i], '', 'dp-photo') + '<span>' + x + '</span></li>';
    }).join('') + '</ul>' + cle(d.but, d.cle);
  }
  function statique(d, M, H) {
    return '<p class="dp-dit">' + d.dit + '</p><div class="dp-cartes">'
      + '<div class="dp-carte dp-large">' + tete(H, numero(1) + d.t1) + '<div class="dp-muscle">' + image('statique-muscle', 640, 270, d.alt, 'dp-photo') + TRAITS + '<span class="dp-e1">' + d.e1 + '</span><span class="dp-e2">' + d.e2 + '</span></div><p class="dp-txt">' + d.x1 + '</p></div>'
      + '<div class="dp-carte">' + tete(H, numero(2) + d.t2) + liste(d.x2) + '</div>'
      + '<div class="dp-carte dp-oui">' + tete(H, numero(3) + d.t3) + liste(d.x3) + '</div></div>' + cle(M.cle, d.cle, d.suite);
  }
  function disque(d, M, H) {
    function carte(sens, c, nom, l, h) {
      return '<div class="dp-carte dp-' + sens + '">' + tete(H, c.t) + '<p class="dp-txt">' + c.x + '</p><p class="dp-bande">' + c.b + '</p>'
        + '<div class="dp-schema">' + image(nom, l, h, c.alt, 'dp-photo') + (c.e ? '<ul>' + c.e.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') + '</div>'
        + '<p class="dp-txt dp-fin">' + (sens === 'oui' ? COCHE : CROIX) + '<span>' + c.fin + '</span></p></div>';
    }
    return '<ul class="dp-legende dp-points">' + d.legende.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul><div class="dp-cartes">' + carte('oui', d.oui, 'disque-bouge', 387, 354) + carte('non', d.non, 'disque-fige', 387, 340) + '</div>';
  }
  function controle(d, M, H) {
    return '<p class="dp-dit">' + d.dit + '</p><div class="dp-gestes">' + d.c.map(function (c, i) {
      return '<div class="dp-carte">' + numero(i + 1) + '<svg class="dp-geste" viewBox="0 0 64 64" aria-hidden="true">' + GESTES[i] + '</svg><div>' + tete(H, c[0]) + '<p class="dp-txt">' + c[1] + '</p></div></div>';
    }).join('') + '</div>' + cle(M.cle, d.cle);
  }
  function contraignantes(d, M, H) {
    return '<p class="dp-dit">' + d.dit + '</p><ul class="dp-legende dp-zones">' + d.legende.map(function (z) { return '<li><span><b>' + z[0] + M.dp + '</b>' + z[1] + '</span></li>'; }).join('') + '</ul>'
      + '<div class="dp-cartes">' + d.c.map(function (c, i) {
        return '<div class="dp-carte">' + tete(H, numero(i + 1) + c.t) + '<p class="dp-txt">' + c.x + '</p><div class="dp-dessin">' + image(c.photo[0], 639, 426, c.photo[1], 'dp-trait') + (c.l ? '<p>' + c.l + '</p>' : '') + '</div><p class="dp-txt dp-note">' + c.n + '</p></div>';
      }).join('') + '</div><p class="dp-source">' + d.source + '</p>';
  }

  var RENDU = { principe1: duo, principe2: duo, principe3: duo, principe4: duo, principes: principes, assis: statique, disque: disque, controle: controle, contraignantes: contraignantes };

  /** Le HTML d'une diapo (id de la leçon), ou '' si la leçon n'en a pas.
      niveau : titre des cartes (h2 dans la formation, h4 dans les pages). sansDit : la page dit déjà la phrase d'ouverture. */
  function html(id, langue, niveau, sansDit) {
    var d = (TEXTES[langue] || TEXTES.fr)[id];
    if (!d) return '';
    var h = RENDU[id](d, MOTS[langue] || MOTS.fr, niveau || 'h2');
    return '<div class="dp dp-' + id + '">' + (sansDit ? h.replace(/^<p class="dp-dit">.*?<\/p>/, '') : h) + '</div>';
  }
  var api = { html: html, TEXTES: TEXTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.TMSDiapos = api;
})(typeof window !== 'undefined' ? window : this);
