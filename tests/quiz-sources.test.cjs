/* Quiz de la formation guidée : ce qu'il compte juste ou faux tient devant une source reconnue. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const lire = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const bloc = (f, debut, fin) => { const s = lire(f), i = s.indexOf(debut); assert.ok(i >= 0, f + ' : ' + debut); return s.slice(i, s.indexOf(fin, i) + fin.length); };
const modules = f => new Function(bloc(f, 'var MODULES = [', '\n  ];') + 'return MODULES;')();
const GUIDEE = { fr: 'formation-guidee.js', en: 'formation-guidee.en.js' };

/* « 2 à 3 heures » était compté faux avant un quart de nuit, alors que le NIOSH décrit cette longue sieste de
   l'après-midi comme utile (formation « Work hours », module 7, page « Before Nights »). À la pause, 20 à 30 minutes :
   au bout d'une heure environ, on se réveille en plein sommeil profond (même module, « Nap Duration » et « Sleep Inertia »).
   SFMT 2012 : moins de 30 minutes, avant le poste ou aux pauses. */
const SIESTE = {
  fr: { app: 'app.js', pause: /à la pause/i, courte: /20 à 30 min/, longue: /L'après-midi d'avant une nuit, une sieste plus longue aide aussi, si tu as le temps de bien te réveiller\./, conseillee: /[23] h|deux|trois|90|1 h 30/i },
  en: { app: 'app.en.js', pause: /at break time/i, courte: /20 to 30 min/, longue: /In the afternoon before a night shift, a longer nap helps too, if you have time to wake up fully\./, conseillee: /[23] h|two|three|90|1\.5/i }
};
for (const langue of ['fr', 'en']) {
  const s = SIESTE[langue], q = modules(GUIDEE[langue]).find(m => m.id === 'sommeil').quiz[4];

  test(langue + ' : sieste, la question porte sur la pause, et aucun choix faux n\'est une durée conseillée ailleurs', () => {
    assert.match(q.q, s.pause);
    assert.match(q.options[q.answer], s.courte);
    q.options.forEach((o, i) => { if (i !== q.answer) assert.doesNotMatch(o, s.conseillee, o); });
  });

  test(langue + ' : sieste, le quiz, la leçon et la base disent la même chose, pour la pause et pour l\'après-midi', () => {
    const fiche = new Function(bloc(GUIDEE[langue], 'var NUIT = [', '\n  ];') + 'return NUIT;')().find(c => s.courte.test(c.text));
    const base = (bloc(s.app, '    quarts:{t:"', '</ul>"}').match(/<li>[^•]*?<\/li>/g) || []).find(l => s.courte.test(l));
    for (const [ou, texte] of [['quiz', q.explain], ['leçon', fiche && fiche.text], ['base', base]]) {
      assert.ok(texte, ou);
      assert.match(texte, s.courte, ou);
      assert.match(texte, s.longue, ou);
    }
    for (const texte of [fiche.text, base]) assert.match(texte, s.pause);
  });
}

/* « Référence » de chaque question : « INSPQ, Sieste et vigilance » ou « INSPQ, Colonne et disques intervertébraux »
   n'existent pas. Chaque document ci-dessous est public et a été ouvert le 26 décembre 2026 ; « dit » est la phrase, ou
   son résumé, qui prouve la bonne réponse. Une question sans document renvoie à la leçon qui y répond.
   Pas de lien dans la page : le site sert sous terre, sans réseau. Le titre, l'organisme et l'année suffisent à le retrouver. */
const TC = 'tc.canada.ca/fr/aviation/services-aeriens-commerciaux/gestion-fatigue-dans-aviation/gestion-risques-lies-fatigue-employes';
const NIOSH = 'www.cdc.gov/niosh/work-hour-training-for-nurses/longhours/';
const DOCUMENTS = {
  fr: {
    'CNESST, « Troubles musculosquelettiques : une démarche simple de prévention » (2019)': { url: 'www.cnesst.gouv.qc.ca/sites/default/files/publications/prevenir-les-troubles-musculosquelettiques.pdf', dit: 'se développent graduellement ; il faut intervenir tôt lorsque ces symptômes se manifestent' },
    'INSPQ, « Les troubles musculo-squelettiques reconnus par la CNESST de 2010 à 2012 » (2021), p. 10 et 11': { url: 'www.inspq.qc.ca/publications/2801', dit: 'dos : 59 % des cas chez les hommes, 55 % chez les femmes, dont un peu plus de 80 % au bas du dos' },
    'INSPQ, « Les troubles musculo-squelettiques liés au travail : un fardeau humain et économique évitable » (2021)': { url: 'www.inspq.qc.ca/publications/2714', dit: 'exemples : tendinites, bursites, maux de dos, canal carpien ; l\'origine traumatique est exclue' },
    'CCHST, « Syndrome du canal carpien » (2024)': { url: 'www.cchst.ca/oshanswers/diseases/carpal.html', dit: 'le nerf médian est endommagé par une compression, au poignet' },
    'INSPQ, « Contraintes du travail associées aux troubles musculosquelettiques : évaluation rapide » (2021), p. 14': { url: 'inspq.qc.ca/publications/2796-contraintes-travail-tms-guide-rapide', dit: 'la perception du travailleur de l\'effort à fournir, cotée de 0 à 10' },
    'CCHST, « Travail en position assise - Aperçu » (2022)': { url: 'www.cchst.ca/oshanswers/ergonomics/sitting/sitting_overview.html', dit: 'rester fixe comprime les vaisseaux des muscles et les disques, et nuit à la nutrition des disques' },
    'CCHST, « Fatigue » (2024)': { url: 'www.cchst.ca/oshanswers/psychosocial/fatigue.html', dit: '17 heures sans sommeil équivalent à 0,05 d\'alcoolémie ; au moins 7 à 9 heures de sommeil chaque jour' },
    'NIOSH, « Training for Nurses on Shift Work and Long Work Hours », module 2 (2020, en anglais)': { url: NIOSH + 'mod2/12.html', dit: 'risqué d\'accumuler une dette et de la rembourser plus tard ; dormir assez de façon régulière' },
    'CCHST, « Travail en rotation » (2023)': { url: 'www.cchst.ca/oshanswers/ergonomics/shiftwrk.html', dit: 'une pièce sombre et tranquille pour dormir le jour ; téléphone à « ne pas déranger »' },
    'SFMT et INRS, « Surveillance médico-professionnelle des travailleurs postés et/ou de nuit » (2012)': { url: 'inrs.fr/dam/jcr:dbd5ba3a-65cc-4b69-850c-7f414ad10191/tm25.pdf', dit: 'sieste inférieure à 30 minutes, avant la prise de poste ou au cours des pauses' },
    'Transports Canada, « Gestion des risques liés à la fatigue pour les employés » (2026)': { url: TC, dit: 'la lumière indique à l\'organisme qu\'il est temps de se réveiller ; le sucre : un afflux d\'énergie, puis une baisse' },
    'CNESST, « Travailler à la chaleur... Attention ! » (2019)': { url: 'www.cnesst.gouv.qc.ca/sites/default/files/publications/travailler-a-la-chaleur.pdf', dit: 'buvez de l\'eau fraîche, même si vous n\'avez pas soif' },
    'Santé Canada, « Les conséquences visibles du tabagisme sur la santé » (2023)': { url: 'www.canada.ca/fr/sante-canada/services/preoccupations-liees-sante/tabagisme/legislation/etiquetage-produits-tabac/consequences-visibles-tabagisme.html', dit: 'réduit la circulation sanguine vers la peau et la capacité à guérir les plaies' },
    'CCHST, « Levage - Généralités » (2026)': { url: 'www.cchst.ca/oshanswers/ergonomics/lifting-general.html', dit: 'plier les genoux, colonne droite, charge près du corps' },
    'CCHST, « Douleur chronique au travail » (2025)': { url: 'www.cchst.ca/oshanswers/diseases/chronic-pain-at-work.html', dit: 'signaler les premiers symptômes ; adapter le milieu de travail' },
    'CCHST, « Poussée et traction - Chariots à main » (2024)': { url: 'www.cchst.ca/oshanswers/ergonomics/push2.html', dit: 'pousser les chariots plutôt que les tirer' },
    'CCHST, « Troubles musculo-squelettiques liés au travail - Facteurs de risque » (2024)': { url: 'www.cchst.ca/oshanswers/diseases/wmsd/risk.html', dit: 'lever les bras au-dessus des épaules ; le risque augmente avec la durée de la position' }
  },
  en: {
    'CCOHS, “Musculoskeletal Disorders (MSDs)” (2026)': { url: 'www.ccohs.ca/oshanswers/diseases/rmirsi.html', dit: 'develop gradually as a result of repeated trauma ; tendinitis ; the earlier symptoms are recognized, the sooner to respond' },
    'INSPQ, “Les troubles musculo-squelettiques reconnus par la CNESST de 2010 à 2012” (2021, in French), p. 10 and 11': { url: 'www.inspq.qc.ca/publications/2801', dit: 'même document qu\'en français' },
    'CCOHS, “Carpal Tunnel Syndrome” (2024)': { url: 'www.ccohs.ca/oshanswers/diseases/carpal.html', dit: 'pressure on the median nerve, in the wrist' },
    'INSPQ, “Contraintes du travail associées aux troubles musculosquelettiques : évaluation rapide” (2021, in French), p. 14': { url: 'inspq.qc.ca/publications/2796-contraintes-travail-tms-guide-rapide', dit: 'même document qu\'en français' },
    'CCOHS, “Working in a Sitting Position - Overview” (2022)': { url: 'www.ccohs.ca/oshanswers/ergonomics/sitting/sitting_overview.html', dit: 'a fixed position squeezes the blood vessels and accelerates fatigue ; compression of the discs hinders their nutrition' },
    'CCOHS, “Fatigue” (2024)': { url: 'www.ccohs.ca/oshanswers/psychosocial/fatigue.html', dit: '17 hours awake is equivalent to 0.05 ; at least 7 to 9 hours every day' },
    'NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 2 (2020)': { url: NIOSH + 'mod2/12.html', dit: 'risky to build up a sleep debt and try to pay it off later' },
    'CCOHS, “Rotational Shiftwork” (2023)': { url: 'www.ccohs.ca/oshanswers/ergonomics/shiftwrk.html', dit: 'dark, quiet place to sleep during the day ; do not disturb ; family aware of sleep hours' },
    'NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 7 (2020)': { url: NIOSH + 'mod7/07.html', dit: 'a brief (about 30-minute) nap increases alertness during the night shift ; deepest sleep at about 1 hour (mod7/05)' },
    'NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 8 (2020)': { url: NIOSH + 'mod8/05.html', dit: 'bright light has a direct alerting influence' },
    'CCOHS, “Hot Environments - Assessment and Control Measures” (2026)': { url: 'www.ccohs.ca/oshanswers/phys_agents/heat/heat_control.html', dit: 'drink plenty of water even if you do not feel thirsty' },
    'Transport Canada, “Fatigue Risk Management for Employees” (accessed in 2026)': { url: 'tc.canada.ca/en/aviation/commercial-air-services/fatigue-management-aviation/fatigue-risk-management-employees', dit: 'sugary foods give a rush of energy, then a low that makes you tired' },
    'Health Canada, “The visible health consequences of smoking” (2023)': { url: 'www.canada.ca/en/health-canada/services/health-concerns/tobacco/legislation/tobacco-product-labelling/visible-consequences-smoking.html', dit: 'reduces blood flow to the skin and the ability to heal wounds' },
    'CCOHS, “Lifting - General” (2026)': { url: 'www.ccohs.ca/oshanswers/ergonomics/lifting-general.html', dit: 'bend the knees, spine straight, load close to the body' },
    'CCOHS, “Chronic Pain at Work” (2025)': { url: 'www.ccohs.ca/oshanswers/diseases/chronic-pain-at-work.html', dit: 'encourage workers to report early symptoms ; adjust the work' },
    'CCOHS, “Pushing and Pulling - Handcarts” (2024)': { url: 'www.ccohs.ca/oshanswers/ergonomics/push2.pdf', dit: 'push rather than pull carts wherever possible' },
    'CCOHS, “Work-related Musculoskeletal Disorders (WMSDs) - Risk Factors” (2024)': { url: 'www.ccohs.ca/oshanswers/diseases/wmsd/risk.html', dit: 'reaching above shoulder level ; the longer the position, the higher the risk' }
  }
};

for (const langue of ['fr', 'en']) {
  test(langue + ' : la « Référence » de chaque question est un vrai document, ou la leçon qui y répond', () => {
    const lecons = new Function(bloc(GUIDEE[langue], 'var LECON_DU_QUIZ = {', '\n  };') + 'return LECON_DU_QUIZ;')();
    const cites = new Set(), docs = DOCUMENTS[langue];
    const titre = n => langue === 'fr' ? `leçon « ${n.title} »` : `lesson “${n.title}”`;
    const tous = modules(GUIDEE[langue]), existantes = tous.flatMap(m => m.notions.map(titre));
    let nb = 0, seules = 0;
    for (const m of tous) m.quiz.forEach((q, i) => {
      const ou = m.num + ', question ' + (i + 1) + ' : ' + q.ref, morceaux = q.ref.split(/ ?; /), citees = morceaux.filter(r => !docs[r]);
      morceaux.filter(r => docs[r]).forEach(r => cites.add(r));
      for (const r of citees) assert.ok(existantes.includes(r), ou);
      /* la première leçon citée est celle du bouton « À revoir » à la fin du quiz */
      if (citees.length) assert.equal(citees[0], titre(m.notions.find(n => n.id === lecons[m.id][i])), ou);
      assert.ok(q.ref.length <= 120, ou + ' : trop long pour un téléphone');
      if (!morceaux.some(r => docs[r])) seules++;
      nb++;
    });
    assert.equal(nb, 28);
    assert.equal(seules, 7, 'questions prouvées par la leçon seulement');
    assert.deepEqual([...cites].sort(), Object.keys(docs).sort(), 'aucun document gardé ici sans être cité');
    for (const [titre, d] of Object.entries(docs)) assert.ok(/\b(19|20)\d\d\b/.test(titre) && /^[a-z0-9.-]+\.[a-z]{2,}\//.test(d.url) && d.dit, titre);
  });
}
