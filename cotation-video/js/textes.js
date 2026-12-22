/* ============================================================================
   textes.js : tous les textes de l'outil, en français et en anglais

   Une ligne par texte, avec ses deux langues : ["français", "anglais"].
   Le calcul n'existe qu'une fois ; seuls les mots changent.

   - La page porte la clé de chaque texte (data-t, data-t-attr). La page anglaise
     se refait depuis la page française : node outils/pages.mjs
   - Le code demande un texte par sa clé : t("msg.arretee"), t("nio.releve", { t }).
   - {nom} est remplacé par une valeur. La phrase s'accorde avec tn() : clé.un, clé.plusieurs.
   - tests/textes.test.mjs vérifie les deux langues, les clés et les deux pages.

   Aucun tiret long, phrases courtes, tutoiement (« you » en anglais).
   Les termes anglais sont ceux des méthodes publiées : trunk, neck, legs, upper
   arm, lower arm, wrist, coupling, recommended weight limit, lifting index.
   ============================================================================ */

export const TEXTES = {
  /* ---------- Page : en-tête ---------- */
  "p.titre": ["TMS : analyse ergonomique vidéo et photo", "MSDs: ergonomic analysis from video and photo"],
  "p.description": ["Explore les postures d'un poste de travail en vidéo ou en photo avec REBA, RULA et NIOSH. Traitement local dans ton navigateur.",
                    "Explore the postures of a job from a video or a photo with REBA, RULA and NIOSH. Everything is processed in your browser."],
  "p.accueilLien": ["../", "../index.en.html"],
  "p.retour": ["Retour à l'application TMS", "Back to the MSD app"],
  "p.marque": ["TMS<span>Prévention</span>", "MSD<span>Prevention</span>"],
  "p.h1": ["Analyse ergonomique", "Ergonomic analysis"],
  "p.sousTitre": ["Vidéo &amp; photo", "Video &amp; photo"],
  "p.version": ["Version du site", "Site version"],
  "p.beta": ["Bêta", "Beta"],
  "p.methodes": ["Méthode d'évaluation", "Assessment method"],
  "m.reba.sous": ["corps entier", "entire body"],
  "m.rula.sous": ["membre supérieur", "upper limb"],
  "m.niosh.sous": ["levage", "lifting"],
  "p.local": ["Traitement local", "Processed locally"],
  "p.localTitre": ["Aucun fichier n'est téléversé : tout le traitement se fait dans ce navigateur.", "No file is uploaded: everything is processed in this browser."],
  "p.importer": ["Importer un fichier", "Import a file"],

  /* ---------- Page : étapes et accueil ---------- */
  "p.etapes": ["Étapes de l'évaluation", "Assessment steps"],
  "p.etape1": ["Importer", "Import"],
  "p.etape2": ["Vérifier le contexte", "Check the context"],
  "p.etape3": ["Comprendre les résultats", "Understand the results"],
  "p.surtitre": ["OBSERVER · COMPRENDRE · PRÉVENIR", "OBSERVE · UNDERSTAND · PREVENT"],
  "p.accueil": ["Un regard plus précis<br>sur les postures de travail.", "A closer look<br>at working postures."],
  "p.accueilTexte": ["Pars d'une vidéo ou d'une photo. Explore les angles corporels, complète le contexte de la tâche et prépare ton évaluation.",
                     "Start from a video or a photo. Explore the body angles, fill in the task context and prepare your assessment."],
  "p.depot": ["Ton poste de travail, en image", "Your job, in pictures"],
  "p.glisse": ["Glisse une vidéo ou une photo ici", "Drop a video or a photo here"],
  "p.choisir": ["Choisir une vidéo ou une photo", "Choose a video or a photo"],
  "p.formats": ["MP4, WebM, MOV, JPG, PNG… selon ton navigateur", "MP4, WebM, MOV, JPG, PNG… depending on your browser"],
  "p.prive": ["Ton fichier reste sur cet appareil.", "Your file stays on this device."],
  "p.cadrageSur": ["UNE BONNE IMAGE, D'ABORD", "A GOOD IMAGE, FIRST"],
  "p.cadrage": ["Préparer une prise de vue utile", "Prepare a useful shot"],
  "p.conseil1": ["Une seule personne", "Only one person"],
  "p.conseil1t": ["Garde le corps entier dans le cadre, pieds et mains compris. À deux dans l'image, l'outil n'en suit qu'une, parfois la mauvaise.",
                  "Keep the whole body in the frame, feet and hands included. With two people in the picture, the tool follows only one, sometimes the wrong one."],
  "p.conseil2": ["Une vue dégagée", "A clear view"],
  "p.conseil2t": ["Évite les membres cachés par les outils, les charges ou le mobilier.", "Avoid limbs hidden by tools, loads or furniture."],
  "p.conseil3": ["Une caméra stable", "A steady camera"],
  "p.conseil3t": ["Pour une vidéo, filme un cycle de travail représentatif.", "For a video, film one typical work cycle."],
  "p.essai": ["Envie de découvrir les résultats ?", "Want to see what the results look like?"],
  "p.essaiBouton": ["Explorer un exemple simulé →", "Explore a simulated example →"],
  "p.note": ["Le moteur de détection peut être téléchargé au premier usage. Les images sont analysées dans ton navigateur.",
             "The detection engine may be downloaded on first use. The images are analyzed in your browser."],

  /* ---------- Page : visionneuse ---------- */
  "p.media": ["MÉDIA", "MEDIA"],
  "p.nomMedia": ["Ton poste de travail", "Your job"],
  "p.calque": ["Squelette détecté, coloré selon le score. Les mêmes valeurs sont dans le tableau « Comprendre chaque segment ».",
               "Detected skeleton, coloured by score. The same values are in the “Understand each segment” table."],
  "p.detail": ["Détail du segment", "Segment details"],
  "p.fermer": ["Fermer", "Close"],
  "p.astuce": ["Clique un segment du squelette pour voir son score et la règle appliquée.", "Click a segment of the skeleton to see its score and the rule applied."],
  "p.demoTitre": ["Démonstration en cours", "Demo running"],
  "p.demoTexte": ["Les postures ci-dessous sont <em>simulées</em>, pas mesurées : un cycle de levage fabriqué pour montrer ce que produit l'outil. Charge une vidéo pour analyser un vrai poste.",
                  "The postures below are <em>simulated</em>, not measured: a made-up lifting cycle that shows what the tool produces. Load a video to analyze a real job."],
  "p.progression": ["Progression de l'analyse", "Analysis progress"],
  "p.analyse": ["Analyse…", "Analyzing…"],
  "bt.arreter": ["Arrêter", "Stop"],
  "bt.relancer": ["Recommencer l'analyse", "Run the analysis again"],
  "bt.lecture": ["Lecture", "Play"],
  "bt.pause": ["Pause", "Pause"],
  "p.pire": ["Instant le plus contraignant", "Most demanding moment"],
  "bt.pleinEcran": ["Plein écran", "Full screen"],
  "bt.quitterPlein": ["Quitter le plein écran", "Exit full screen"],
  "p.position": ["Position dans la séquence, en secondes", "Position in the sequence, in seconds"],
  "p.notePhoto": ["Une photo décrit une posture à un instant donné. La durée et la répétition du geste sont à renseigner dans le contexte.",
                  "A photo describes a posture at one moment. Fill in the duration and the repetition of the movement in the context."],

  /* ---------- Page : panneau ---------- */
  "p.panneau": ["Panneau d'évaluation", "Assessment panel"],
  "p.resultats": ["Résultats", "Results"],
  "p.contexte": ["Contexte de la tâche", "Task context"],
  "p.qualite": ["Visibilité des repères", "Landmark visibility"],
  "p.nioshPhoto": ["NIOSH nécessite une saisie et une dépose. Une seule photo ne permet pas de repérer le levage entier. Utilise une vidéo pour cette méthode.",
                   "NIOSH needs a pick-up and a set-down. One photo cannot show the whole lift. Use a video for this method."],
  "p.contexteTitre": ["Ce que l'image ne peut pas dire", "What the image cannot tell"],
  "p.contexteTexte": ["Ces renseignements modifient les scores. Vérifie-les pour la tâche observée.", "This information changes the scores. Check it for the task observed."],
  "p.ident": ["Identification du poste", "Job identification"],
  "p.identTexte": ["Reprise en tête du rapport. Facultatif pour l'analyse.", "Shown at the top of the report. Optional for the analysis."],
  "p.idPoste": ["Poste ou tâche", "Job or task"],
  "p.idPosteEx": ["Ex. : déchargement de palettes, quai 2", "E.g. unloading pallets, dock 2"],
  "p.idTravailleur": ["Travailleur observé", "Worker observed"],
  "p.idTravailleurEx": ["Initiales ou matricule", "Initials or employee number"],
  "p.idObservateur": ["Observateur", "Observer"],
  "p.idObservateurEx": ["Ton nom", "Your name"],
  "p.idDate": ["Date d'observation", "Observation date"],
  "p.comparer": ["Comparer les méthodes", "Compare the methods"],
  "p.comparerTexte": ["Chaque méthode a sa propre échelle et son domaine d'application. Les scores ne s'additionnent pas.",
                      "Each method has its own scale and its own scope. The scores do not add up."],
  "p.scoreInstant": ["Score à l'instant affiché", "Score at the moment shown"],

  /* ---------- Page : levage NIOSH ---------- */
  "p.plr": ["Poids limite recommandé", "Recommended weight limit"],
  "p.plrAdmis": ["kg admissibles", "kg allowable"],
  "p.plrReel": ["kg manipulés", "kg handled"],
  "p.multiplicateur": ["Multiplicateur", "Multiplier"],
  "p.mesure": ["Mesure", "Measurement"],
  "p.valeur": ["Valeur", "Value"],
  "p.levage": ["Le levage à évaluer", "The lift to assess"],
  "p.levageTexte": ["NIOSH n'évalue pas une image mais un levage entier, entre une saisie et une dépose. Les distances sont mesurées sur le squelette&nbsp;: vérifie-les, elles restent des estimations.",
                    "NIOSH does not assess one image but a whole lift, from a pick-up to a set-down. The distances are measured on the skeleton: check them, they are only estimates."],
  "p.levageHVA": ["<b>H</b>&nbsp;: distance entre les mains et le milieu des chevilles. <b>V</b>&nbsp;: hauteur des mains au-dessus du sol. <b>A</b>&nbsp;: angle de torsion.",
                  "<b>H</b>: distance from the hands to the midpoint between the ankles. <b>V</b>: height of the hands above the floor. <b>A</b>: twisting angle."],
  "p.origine": ["Origine : la saisie", "Origin: the pick-up"],
  "p.destination": ["Destination : la dépose", "Destination: the set-down"],
  "p.marquer": ["Marquer ici", "Mark here"],
  "p.marquerTitre": ["Relever les distances sur l'image affichée", "Read the distances on the image shown"],
  "p.marquerO": ["Marquer ici la saisie", "Mark here the pick-up"],
  "p.marquerD": ["Marquer ici la dépose", "Mark here the set-down"],
  "p.oH": ["H à la saisie, distance horizontale en centimètres", "H at the pick-up, horizontal distance in centimetres"],
  "p.oV": ["V à la saisie, hauteur des mains en centimètres", "V at the pick-up, hand height in centimetres"],
  "p.oA": ["A à la saisie, angle de torsion en degrés", "A at the pick-up, twisting angle in degrees"],
  "p.dH": ["H à la dépose, distance horizontale en centimètres", "H at the set-down, horizontal distance in centimetres"],
  "p.dV": ["V à la dépose, hauteur des mains en centimètres", "V at the set-down, hand height in centimetres"],
  "p.dA": ["A à la dépose, angle de torsion en degrés", "A at the set-down, twisting angle in degrees"],
  "p.controle": ["La dépose demande du contrôle (charge posée avec précision)", "The set-down needs control (load placed with precision)"],
  "p.poids": ["Poids réel de la charge", "Actual weight of the load"],
  "p.frequence": ["Fréquence des levages", "Lifting frequency"],
  "p.duree": ["Durée de la tâche", "Task duration"],
  "p.dureeAide": ["« 1 h ou moins » vaut si un travail léger suit, pendant au moins 1,2 fois cette durée. « Jusqu'à 2 h » : au moins 0,3 fois. Sinon, additionne les périodes de levage. Source : guide du NIOSH, 94-110.",
                  "“1 h or less” holds if light work follows, for at least 1.2 times as long. “Up to 2 h”: at least 0.3 times as long. If not, add the lifting periods together. Source: NIOSH guide, 94-110."],
  "duree.courte": ["1 h ou moins", "1 h or less"],
  "duree.moyenne": ["Plus de 1 h, jusqu'à 2 h", "More than 1 h, up to 2 h"],
  "duree.longue": ["Plus de 2 h, jusqu'à 8 h", "More than 2 h, up to 8 h"],
  "p.prise": ["Qualité de la prise", "Grip quality (coupling)"],
  "prise.bonne": ["Bonne : poignée ou prise franche", "Good: handle or solid grip"],
  "prise.correcte": ["Correcte : prise acceptable", "Fair: acceptable grip"],
  "prise.mauvaise": ["Mauvaise : pas de prise adaptée", "Poor: no suitable grip"],
  "p.taille": ["Taille du travailleur", "Worker's height"],
  "p.tailleNote": ["(étalonne les distances)", "(sets the scale of the distances)"],

  /* ---------- Page : segments et contexte ---------- */
  "p.segments": ["Comprendre chaque segment", "Understand each segment"],
  "p.segmentsTexte": ["Sélectionne un segment pour voir le pictogramme et la règle appliquée.", "Select a segment to see the pictogram and the rule applied."],
  "p.segment": ["Segment", "Segment"],
  "p.angle": ["Angle", "Angle"],
  "p.score": ["Score", "Score"],
  "p.etat": ["État", "Status"],
  "p.postural": ["Ce que la vidéo ne montre pas", "What the video does not show"],
  "p.posturalTexte": ["Ces informations, la méthode les exige et aucune image ne les contient. Elles sont à toi, et elles pèsent lourd : elles peuvent à elles seules faire passer le score de faible à très élevé.",
                      "The method needs this information and no image contains it. It is up to you, and it weighs a lot: on its own, it can take the score from low to very high."],
  "p.charge": ["Charge manipulée", "Load handled"],
  "prise.0": ["Bonne : poignée adaptée", "Good: well-fitting handle"],
  "prise.1": ["Correcte : prise acceptable", "Fair: acceptable grip"],
  "prise.2": ["Mauvaise : possible mais non adaptée", "Poor: possible but not suitable"],
  "prise.3": ["Inacceptable : pas de prise sûre", "Unacceptable: no safe grip"],
  "p.activite": ["Nature de l'activité", "Type of activity"],
  "p.statique": ["Posture tenue plus d'une minute", "Posture held longer than one minute"],
  "p.repete": ["Geste répété plus de 4 fois par minute", "Movement repeated more than 4 times a minute"],
  "p.instable": ["Amplitude brusque ou appui instable", "Rapid large changes in posture or unstable base"],
  "p.brusque": ["Mise en charge brutale", "Shock or rapid build-up of force"],
  "p.prono": ["Avant-bras en fin de course de pronosupination", "Lower arm twisted to the end of its range"],
  "p.jambes": ["Position des jambes", "Leg position"],
  "jambes.debout": ["Debout, appui sur les deux pieds", "Standing, weight on both feet"],
  "jambes.unilateral": ["Appui sur un pied, ou instable", "Weight on one foot, or unstable"],
  "jambes.flechi": ["Genoux fléchis (30 à 60°)", "Knees bent (30 to 60°)"],
  "jambes.accroupi": ["Accroupi ou à genoux", "Squatting or kneeling"],
  "jambes.assis": ["Assis", "Seated"],
  "jambes.mesure": ["Mesurer depuis l'image malgré tout", "Measure from the image anyway"],
  "p.cote": ["Côté évalué", "Side assessed"],
  "cote.auto": ["Automatique : le bras le plus sollicité", "Automatic: the arm working the hardest"],
  "cote.D": ["Droit", "Right"],
  "cote.G": ["Gauche", "Left"],
  "p.reglages": ["Réglages d'analyse", "Analysis settings"],
  "p.precision": ["Précision du modèle", "Model precision"],
  "precision.full": ["Standard : plus juste", "Standard: more accurate"],
  "precision.lite": ["Rapide : moins juste", "Fast: less accurate"],
  "p.fps": ["Images analysées par seconde", "Images analyzed per second"],
  "p.lissage": ["Lissage (médiane glissante)", "Smoothing (moving median)"],
  "p.verifie": ["J'ai vérifié les renseignements pour cette tâche.", "I have checked the information for this task."],
  "p.voirResultats": ["Voir les résultats →", "See the results →"],

  /* ---------- Page : synthèse, export, limites ---------- */
  "p.synthese": ["Synthèse de la séquence", "Sequence summary"],
  "p.repartition": ["Temps passé par niveau de risque", "Time spent at each risk level"],
  "p.conserver": ["Conserver ton évaluation", "Keep your assessment"],
  "p.exportNote": ["Vérifie le contexte et les repères avant de partager le rapport.", "Check the context and the landmarks before you share the report."],
  "p.json": ["Exporter les données (JSON)", "Export the data (JSON)"],
  "bt.rapport": ["Rapport PDF", "PDF report"],
  "bt.preparation": ["Préparation…", "Preparing…"],
  "p.portee": ["Comprendre la portée des résultats", "Understand what the results cover"],
  "p.mesureTitre": ["Mesuré depuis l'image", "Measured from the image"],
  "p.mesure1": ["Angles du tronc, du cou, des genoux", "Angles of the trunk, the neck and the knees"],
  "p.mesure2": ["Élévation et abduction du bras, flexion du coude", "Upper arm elevation and abduction, elbow flexion"],
  "p.mesure3": ["Torsion dès 20°, inclinaison dès 12°, bras écarté dès 45°, poignet dévié dès 15°. Ces seuils sont ceux de l'outil : les méthodes n'en donnent pas.",
                "Twisting from 20°, side bending from 12°, arm out from 45°, wrist deviation from 15°. These thresholds are the tool's own: the methods give none."],
  "p.saisiTitre": ["Saisi par l'opérateur", "Entered by the operator"],
  "p.saisi1": ["Charge et brutalité de la mise en charge", "Load, and shock when it is taken"],
  "p.saisi2": ["Qualité de la prise", "Grip quality"],
  "p.saisi3": ["Caractère statique, répété ou instable", "Static, repeated or unstable activity"],
  "p.horsTitre": ["Hors de portée de la méthode", "Outside the scope of the method"],
  "p.hors1": ["Vibrations, froid, état du sol", "Vibration, cold, floor condition"],
  "p.hors2": ["Fatigue, sommeil, douleur déjà présente", "Fatigue, sleep, pain already present"],
  "p.hors3": ["Expérience au poste, organisation du travail", "Experience on the job, work organization"],
  "p.avertissement": ["Le score du poignet est le moins fiable de tous : trois repères de main ne suffisent pas à mesurer une flexion au degré près. Traite-le comme une indication, et corrige-le à l'œil quand il compte. Une évaluation REBA reste un jugement professionnel : cet outil l'accélère et la rend reproductible, il ne la remplace pas.",
                      "The wrist score is the least reliable of all: three hand landmarks are not enough to measure a flexion to the degree. Treat it as a hint, and correct it by eye when it matters. A REBA assessment is still a professional judgment: this tool makes it faster and repeatable, it does not replace it."],
  "p.moteur": ["Détection chargée à l'importation", "Detection loaded on import"],

  /* ---------- Méthodes ---------- */
  "m.reba.ref": ["REBA · Hignett &amp; McAtamney (2000)", "REBA · Hignett &amp; McAtamney (2000)"],
  "m.rula.ref": ["RULA · McAtamney &amp; Corlett (1993)", "RULA · McAtamney &amp; Corlett (1993)"],
  "m.niosh.ref": ["NIOSH révisée · Waters et coll. (1993)", "Revised NIOSH equation · Waters et al. (1993)"],
  "m.reba.intro": ["REBA croise la posture avec la charge, la qualité de la prise et la nature de l'activité. Aucune image ne contient ces trois-là.",
                   "REBA combines posture with the load, the grip quality and the type of activity. No image contains those three."],
  "m.rula.intro": ["RULA croise la posture avec la force et le caractère statique ou répété du geste. Son score de force plafonne à 10 kg : c'est une méthode de poste, pas de manutention.",
                   "RULA combines posture with force and with static or repeated movement. Its force score tops out at 10 kg: it is a method for workstations, not for manual handling."],
  "m.reba.calcul": ["Table A {ta} + charge {ch} = <b>A {a}</b> · Table B {tb} + prise {pr} = <b>B {b}</b> · Table C <b>{tc}</b> + activité {ac} = <b>REBA {r}</b>",
                    "Table A {ta} + load {ch} = <b>A {a}</b> · Table B {tb} + coupling {pr} = <b>B {b}</b> · Table C <b>{tc}</b> + activity {ac} = <b>REBA {r}</b>"],
  "m.rula.calcul": ["Posture A {pa} + muscle {mu} + force {fo} = <b>C {c}</b> · Posture B {pb} + muscle {mu} + force {fo} = <b>D {d}</b> · Table C = <b>RULA {r}</b>",
                    "Posture A {pa} + muscle use {mu} + force {fo} = <b>C {c}</b> · Posture B {pb} + muscle use {mu} + force {fo} = <b>D {d}</b> · Table C = <b>RULA {r}</b>"],
  "m.chrono": ["Score {m} dans le temps", "{m} score over time"],
  "m.niosh.chrono": ["Hauteur des mains dans le temps", "Hand height over time"],

  /* ---------- Segments ---------- */
  "seg.tronc": ["Tronc", "Trunk"], "seg.cou": ["Cou", "Neck"], "seg.jambes": ["Jambes", "Legs"],
  "seg.bras": ["Bras", "Upper arm"], "seg.avantBras": ["Avant-bras", "Lower arm"],
  "seg.poignet": ["Poignet", "Wrist"], "seg.pronosupination": ["Pronosupination", "Wrist twist"],
  "seg.bras.G": ["Bras gauche", "Left upper arm"], "seg.bras.D": ["Bras droit", "Right upper arm"],
  "seg.avantBras.G": ["Avant-bras gauche", "Left lower arm"], "seg.avantBras.D": ["Avant-bras droit", "Right lower arm"],
  "seg.poignet.G": ["Poignet gauche", "Left wrist"], "seg.poignet.D": ["Poignet droit", "Right wrist"],
  "le.tronc": ["le tronc", "the trunk"], "le.cou": ["le cou", "the neck"], "le.jambes": ["les jambes", "the legs"],
  "le.bras": ["le bras", "the upper arm"], "le.avantBras": ["l'avant-bras", "the lower arm"], "le.poignet": ["le poignet", "the wrist"],
  "u.flexion": ["flexion", "flexion"], "u.genou": ["genou", "knee"], "u.elevation": ["élévation", "elevation"], "u.coude": ["coude", "elbow"],
  "de.tronc": ["de flexion du tronc", "of trunk flexion"], "de.cou": ["de flexion du cou", "of neck flexion"],
  "de.jambes": ["de flexion du genou", "of knee flexion"], "de.bras": ["d'élévation du bras", "of upper arm elevation"],
  "de.avantBras": ["de flexion du coude", "of elbow flexion"], "de.poignet": ["de flexion du poignet", "of wrist flexion"],
  "sev.0": ["Confort", "Comfortable"], "sev.1": ["À surveiller", "Watch"], "sev.2": ["Élevé", "High"], "sev.3": ["Contraignant", "Demanding"],

  /* ---------- Niveaux publiés ---------- */
  "reba.n0": ["Négligeable", "Negligible"], "reba.a0": ["Aucune intervention nécessaire.", "No action necessary."],
  "reba.n1": ["Faible", "Low"], "reba.a1": ["Une intervention peut être nécessaire.", "Action may be necessary."],
  "reba.n2": ["Moyen", "Medium"], "reba.a2": ["Intervention nécessaire.", "Action necessary."],
  "reba.n3": ["Élevé", "High"], "reba.a3": ["Intervention nécessaire rapidement.", "Action necessary soon."],
  "reba.n4": ["Très élevé", "Very high"], "reba.a4": ["Intervention immédiate.", "Action necessary now."],
  "rula.n1": ["Acceptable", "Acceptable"],
  "rula.a1": ["Posture acceptable si elle n'est pas tenue longtemps ni répétée.", "Posture is acceptable if it is not held or repeated for long periods."],
  "rula.n2": ["À investiguer", "Investigate further"],
  "rula.a2": ["Examen plus poussé nécessaire ; des changements peuvent s'imposer.", "Further investigation is needed; changes may be required."],
  "rula.n3": ["À corriger bientôt", "Change soon"],
  "rula.a3": ["Examen et modifications requis à brève échéance.", "Investigation and changes are required soon."],
  "rula.n4": ["À corriger immédiatement", "Change immediately"],
  "rula.a4": ["Examen et modifications requis sans délai.", "Investigation and changes are required immediately."],
  "niosh.n1": ["Acceptable", "Acceptable"],
  "niosh.a1": ["Charge tolérable pour la grande majorité des travailleurs.", "Load tolerable for the great majority of workers."],
  "niosh.n2": ["Risque accru", "Increased risk"],
  "niosh.a2": ["Une partie des travailleurs est exposée. Réduire la charge ou revoir le poste.", "Some workers are at risk. Reduce the load or redesign the job."],
  "niosh.n3": ["Risque élevé", "High risk"],
  "niosh.a3": ["Exposition importante. Correction requise.", "Significant exposure. Correction required."],
  "niosh.n4": ["Risque très élevé", "Very high risk"],
  "niosh.a4": ["Charge inacceptable en l'état. Correction immédiate.", "Load unacceptable as is. Correct it immediately."],

  /* ---------- Multiplicateurs du NIOSH ---------- */
  "mult.HM": ["Distance horizontale", "Horizontal distance"], "mult.VM": ["Hauteur des mains", "Hand height"],
  "mult.DM": ["Déplacement vertical", "Vertical travel"], "mult.AM": ["Asymétrie", "Asymmetry"],
  "mult.FM": ["Fréquence", "Frequency"], "mult.CM": ["Prise", "Coupling (grip)"],
  "motif.H": ["distance horizontale inconnue", "horizontal distance unknown"],
  "motif.H63": ["charge à plus de 63 cm du corps : hors domaine de la méthode", "load more than 63 cm from the body: outside the scope of the method"],
  "motif.V": ["hauteur des mains inconnue", "hand height unknown"],
  "motif.V175": ["mains à plus de 175 cm : hors domaine", "hands above 175 cm: out of scope"],
  "motif.V0": ["hauteur négative", "negative height"],
  "motif.D": ["déplacement inconnu", "vertical travel unknown"],
  "motif.D175": ["déplacement de plus de 175 cm : hors domaine", "vertical travel of more than 175 cm: out of scope"],
  "motif.A": ["angle d'asymétrie inconnu", "asymmetry angle unknown"],
  "motif.A135": ["torsion de plus de 135° : hors domaine", "twisting of more than 135°: out of scope"],
  "motif.F15": ["plus de 15 levages/min : hors domaine", "more than 15 lifts/min: out of scope"],
  "motif.F": ["{n} levages/min sur {duree} : hors domaine", "{n} lifts/min for {duree}: out of scope"],
  "mes.HM": ["{v} cm du corps", "{v} cm from the body"], "mes.VM": ["mains à {v} cm", "hands at {v} cm"],
  "mes.DM": ["{v} cm de déplacement", "{v} cm of travel"], "mes.AM": ["{v}° de torsion", "{v}° of twisting"],

  /* ---------- Règles, dans la fiche d'un segment ---------- */
  "regle.reba.tronc.repere": ["Mesuré entre l'axe du tronc et la verticale. Positif = penché vers l'avant, négatif = cambré vers l'arrière.",
    "Measured between the trunk axis and the vertical. Positive = leaning forward, negative = arched backward."],
  "regle.reba.tronc.seuils": ["Droit, à moins de 5° : score 1. Penché ou cambré jusqu'à 20° : score 2. Au-delà de 20° : score 3. Penché au-delà de 60° : score 4. Une torsion ou une inclinaison latérale ajoute 1.",
    "Upright, within 5°: score 1. Bent or arched up to 20°: score 2. Beyond 20°: score 3. Bent beyond 60°: score 4. Twisting or side bending adds 1."],
  "regle.reba.cou.repere": ["Mesuré par rapport au tronc, pas à la verticale. Penché en avant, quelqu'un qui garde la tête droite est donc en extension du cou. C'est bien ce que subit la nuque.",
    "Measured relative to the trunk, not to the vertical. If you lean forward and keep your head level, your neck is in extension. That is what the neck really goes through."],
  "regle.reba.cou.seuils": ["Au-delà de 20° de flexion, ou dès 5° d'extension : score 2 au lieu de 1. Une torsion ou une inclinaison ajoute 1.",
    "Beyond 20° of flexion, or from 5° of extension: score 2 instead of 1. Twisting or side bending adds 1."],
  "regle.reba.jambes.repere": ["Flexion du genou le plus fléchi. Le score de base vient de l'appui : 1 sur deux pieds, 2 sur un seul ou en équilibre instable.",
    "Flexion of the most bent knee. The base score comes from the support: 1 on both feet, 2 on one foot or off balance."],
  "regle.reba.jambes.seuils": ["Le genou ajoute par-dessus : 1 entre 30 et 60°, 2 au-delà. Sans effet en position assise.",
    "The knee adds to it: 1 between 30 and 60°, 2 beyond. No effect when seated."],
  "regle.reba.bras.repere": ["Élévation mesurée par rapport au tronc, bras au repos = 0°. Positif = vers l'avant, négatif = vers l'arrière.",
    "Elevation measured relative to the trunk, arm at rest = 0°. Positive = forward, negative = backward."],
  "regle.reba.bras.seuils": ["Au-delà de 20° : score 2. De 45 à 90° : 3. Au-delà de 90° : 4. Épaule haussée +1, abduction +1, bras soutenu −1.",
    "Beyond 20°: score 2. From 45 to 90°: 3. Beyond 90°: 4. Raised shoulder +1, abduction +1, supported arm −1."],
  "regle.reba.avantBras.repere": ["Angle du coude : 0° bras tendu, 90° angle droit.", "Elbow angle: 0° arm straight, 90° right angle."],
  "regle.reba.avantBras.seuils": ["Entre 60 et 100°, score 1. En dehors de cette plage, 2 : un coude trop ouvert coûte autant qu'un coude trop fermé.",
    "Between 60 and 100°, score 1. Outside that range, 2: an elbow too open costs as much as an elbow too closed."],
  "regle.reba.poignet.repere": ["Flexion de la main par rapport à l'avant-bras. Mesure la moins fiable de toutes : trois repères de main ne suffisent pas à la donner au degré près.",
    "Flexion of the hand relative to the lower arm. The least reliable measurement of all: three hand landmarks cannot give it to the degree."],
  "regle.reba.poignet.seuils": ["Au-delà de 15° dans un sens ou dans l'autre : score 2. Une déviation latérale ajoute 1.",
    "Beyond 15° either way: score 2. A sideways deviation adds 1."],
  "regle.rula.tronc.repere": ["Mesuré entre l'axe du tronc et la verticale. Assis avec appui et tronc droit, le score reste à 1.",
    "Measured between the trunk axis and the vertical. Seated, supported and upright, the score stays at 1."],
  "regle.rula.tronc.seuils": ["Droit, à moins de 5° : score 1. Jusqu'à 20° : 2. Au-delà de 20° : 3. Au-delà de 60° : 4. Torsion +1, inclinaison +1, cumulables.",
    "Upright, within 5°: score 1. Up to 20°: 2. Beyond 20°: 3. Beyond 60°: 4. Twisting +1, side bending +1, and both can apply."],
  "regle.rula.cou.repere": ["Mesuré par rapport au tronc, pas à la verticale. Penché en avant, quelqu'un qui garde la tête droite est donc en extension du cou.",
    "Measured relative to the trunk, not to the vertical. If you lean forward and keep your head level, your neck is in extension."],
  "regle.rula.cou.seuils": ["De 10 à 20° : score 2. Au-delà de 20° : 3. Dès 5° d'extension : 4, le score le plus fort. Torsion +1, inclinaison +1.",
    "From 10 to 20°: score 2. Beyond 20°: 3. From 5° of extension: 4, the highest score. Twisting +1, side bending +1."],
  "regle.rula.jambes.repere": ["Jambes appuyées et équilibrées, ou non. RULA ne mesure pas l'angle du genou.",
    "Legs supported and balanced, or not. RULA does not measure the knee angle."],
  "regle.rula.jambes.seuils": ["Appuyées et équilibrées : 1. Sinon : 2.", "Supported and balanced: 1. Otherwise: 2."],
  "regle.rula.bras.repere": ["Élévation mesurée par rapport au tronc, bras au repos = 0°. Positif = vers l'avant.",
    "Elevation measured relative to the trunk, arm at rest = 0°. Positive = forward."],
  "regle.rula.bras.seuils": ["Au-delà de 20° : score 2. De 45 à 90° : 3. Au-delà de 90° : 4. Épaule haussée +1, abduction +1, bras soutenu −1.",
    "Beyond 20°: score 2. From 45 to 90°: 3. Beyond 90°: 4. Raised shoulder +1, abduction +1, supported arm −1."],
  "regle.rula.avantBras.repere": ["Angle du coude : 0° bras tendu, 90° angle droit.", "Elbow angle: 0° arm straight, 90° right angle."],
  "regle.rula.avantBras.seuils": ["Entre 60 et 100°, score 1. En dehors, 2. Travailler en travers du corps ou nettement à l'écart ajoute 1.",
    "Between 60 and 100°, score 1. Outside that range, 2. Working across the body or well out to the side adds 1."],
  "regle.rula.poignet.repere": ["Flexion de la main par rapport à l'avant-bras. RULA la découpe plus finement que REBA. Mesure la moins fiable de toutes.",
    "Flexion of the hand relative to the lower arm. RULA divides it more finely than REBA. The least reliable measurement of all."],
  "regle.rula.poignet.seuils": ["Jusqu'à 15° : score 2. Au-delà : 3. Une déviation latérale ajoute 1.", "Up to 15°: score 2. Beyond: 3. A sideways deviation adds 1."],

  /* ---------- Fiche d'un segment ---------- */
  "maj.torsion": ["torsion {deg}", "twisting {deg}"], "maj.inclinaison": ["inclinaison latérale {deg}", "side bending {deg}"],
  "maj.abduction": ["abduction {deg}", "abduction {deg}"], "maj.epaule": ["épaule haussée (déclarée)", "raised shoulder (declared)"],
  "maj.soutenu": ["bras soutenu (déclaré)", "supported arm (declared)"], "maj.deviation": ["déviation {deg}", "deviation {deg}"],
  "maj.horsAxe": ["avant-bras hors de l'axe du corps", "lower arm across the body or out to the side"],
  "maj.appui": ["appui unilatéral ou instable", "support on one foot or unstable"], "maj.genou": ["genou fléchi {deg}", "knee bent {deg}"],
  "fiche.nonEvalue": ["Côté non évalué", "Side not assessed"],
  "fiche.unCote.G": ["{m} s'applique à un côté à la fois. Le côté retenu est le gauche, modifiable dans « Côté évalué ».",
                     "{m} applies to one side at a time. The left side is used. You can change it under “Side assessed”."],
  "fiche.unCote.D": ["{m} s'applique à un côté à la fois. Le côté retenu est le droit, modifiable dans « Côté évalué ».",
                     "{m} applies to one side at a time. The right side is used. You can change it under “Side assessed”."],
  "fiche.score": ["Score <b>{c}</b> sur {max}", "Score <b>{c}</b> out of {max}"],
  "fiche.declaree": ["Position déclarée dans le contexte : aucun angle du genou n'est mesuré.", "Position declared in the context: no knee angle is measured."],
  "fiche.base": ["base {n}", "base {n}"],
  "fiche.regle": ["Règle de la méthode :", "Rule of the method:"],
  "fiche.comment": ["Comment c'est mesuré :", "How it is measured:"],
  "fiche.monter": ["Ce qui fait monter le score :", "What raises the score:"],
  "picto.aria": ["Le corps dans la posture mesurée, {deg} degrés, et les plages de score du segment", "The body in the measured posture, {deg} degrees, and the score ranges of the segment"],
  "picto.tronc": ["tronc de profil · pointillé : 0° · en avant = +", "trunk, side view · dotted: 0° · forward = +"],
  "picto.cou": ["cou de profil · pointillé : 0° · tête baissée = +", "neck, side view · dotted: 0° · head down = +"],
  "picto.bras": ["bras de profil · pointillé : 0° · levé devant = +", "upper arm, side view · dotted: 0° · raised in front = +"],
  "picto.avantBras": ["coude de profil · pointillé : 0°, bras tendu", "elbow, side view · dotted: 0°, arm straight"],
  "picto.poignet": ["paume en bas · pointillé : 0° · main baissée = +", "palm down · dotted: 0° · hand lowered = +"],
  "picto.jambes": ["genou de profil · pointillé : 0°, jambe tendue", "knee, side view · dotted: 0°, leg straight"],

  /* ---------- Visibilité des repères ---------- */
  "q.brasEvalue": ["Bras évalué", "Arm assessed"],
  "q.etat.visible": ["visible", "visible"], "q.etat.declare": ["déclarées", "declared"], "q.etat.a_verifier": ["à vérifier", "to check"],
  "q.etat.simule": ["simulé", "simulated"], "q.etat.inconnu": ["non évalué", "not assessed"],
  "q.demo": ["Postures simulées", "Simulated postures"],
  "q.demoTexte": ["Cet exemple sert à découvrir l'outil. Les postures et les scores sont simulés.", "This example helps you discover the tool. The postures and the scores are simulated."],
  "q.demoRepere": ["Repères simulés", "Simulated landmarks"],
  "q.demoAvis": ["Aucune mesure provenant d'une photo ou d'une vidéo.", "No measurement comes from a photo or a video."],
  "q.attente": ["En attente d'une analyse", "Waiting for an analysis"],
  "q.attenteTexte": ["Importe une photo ou une vidéo pour examiner les repères détectés.", "Import a photo or a video to look at the landmarks detected."],
  "q.aucune": ["Aucune observation", "No observation"],
  "q.visibles": ["Repères visibles", "Landmarks visible"], "q.peuVisibles": ["Repères peu visibles", "Landmarks hard to see"],
  "q.indisponible": ["Visibilité non disponible", "Visibility not available"],
  "q.jambesDeclarees": ["Position déclarée · repères insuffisants", "Position declared · not enough landmarks"],
  "q.jambesVerifier": ["Repères insuffisants · mesure à vérifier", "Not enough landmarks · check the measurement"],
  "q.poignet": ["Angle approximatif · à vérifier visuellement", "Approximate angle · check by eye"],
  "q.avisTronc": ["Vérifie le cadrage du tronc et des hanches.", "Check that the trunk and the hips are in the frame."],
  "q.avisCou": ["Vérifie les repères du cou et de la tête.", "Check the landmarks of the neck and the head."],
  "q.avisBras.G": ["Le bras gauche retenu pour la cotation présente des repères à vérifier.", "The left arm used for scoring has landmarks to check."],
  "q.avisBras.D": ["Le bras droit retenu pour la cotation présente des repères à vérifier.", "The right arm used for scoring has landmarks to check."],
  "q.avisCote": ["Le côté évalué n'est pas disponible.", "The side assessed is not available."],
  "q.avisJambesDeclarees": ["La cotation des jambes utilise la position déclarée dans les paramètres.", "The leg score uses the position declared in the settings."],
  "q.avisJambes": ["Vérifie le cadrage des jambes ou renseigne leur position.", "Check that the legs are in the frame, or enter their position."],
  "q.avisPoignet": ["Le poignet reste à vérifier visuellement, même lorsque le bras est visible.", "Always check the wrist by eye, even when the arm is visible."],
  "q.aVerifier": ["Repères à vérifier", "Landmarks to check"],
  "q.texte": ["La visibilité décrit les repères détectés. Elle ne garantit ni l'exactitude des angles ni la validité du score.",
              "Visibility describes the landmarks detected. It guarantees neither the accuracy of the angles nor the validity of the score."],

  /* ---------- État de l'interface ---------- */
  "i.demo": ["Démonstration · simulée", "Demo · simulated"], "i.photo": ["Photo · locale", "Photo · local"], "i.video": ["Vidéo · locale", "Video · local"],
  "i.typeDemo": ["EXEMPLE DE LEVAGE", "LIFTING EXAMPLE"], "i.typePhoto": ["POSTURE OBSERVÉE", "OBSERVED POSTURE"], "i.typeVideo": ["SÉQUENCE OBSERVÉE", "OBSERVED SEQUENCE"],
  "i.nomDemo": ["Cycle de levage · exemple simulé", "Lifting cycle · simulated example"],
  "i.scoreNiosh": ["Indice de levage NIOSH", "NIOSH lifting index"], "i.scorePhoto": ["{m} · posture analysée", "{m} · posture analyzed"],
  "i.scoreInstant": ["{m} · instant affiché", "{m} · moment shown"],
  "i.verifie": ["Vérifié", "Checked"], "i.aVerifier": ["À vérifier", "To check"],
  "i.lienVerifie": ["Contexte vérifié · consulter ou modifier →", "Context checked · view or change →"],
  "i.lienACompleter": ["Compléter la charge, la prise et l'activité →", "Fill in the load, the grip and the activity →"],
  "i.exportDemo": ["Exemple simulé : les exports portent la mention Démonstration.", "Simulated example: the exports are marked as a demo."],
  "i.exportVerifie": ["Contexte vérifié par l'observateur. Examine aussi l'alignement du squelette.", "Context checked by the observer. Also look at how the skeleton lines up with the body."],
  "i.exportAVerifier": ["Contexte à vérifier : les valeurs affichées reposent sur les paramètres actuels.", "Context to check: the values shown rely on the current settings."],
  "i.enCours": ["Analyse en cours…", "Analysis in progress…"], "i.exemple": ["Exemple simulé", "Simulated example"],
  "i.contexteVerifie": ["Contexte vérifié", "Context checked"], "i.contexteACompleter": ["Contexte à compléter", "Context to fill in"],
  "i.nouvelle": ["Nouvelle évaluation", "New assessment"],
  "i.moteur": ["Moteur : {s}", "Engine: {s}"], "i.moteurCharge": ["Moteur : chargé", "Engine: loaded"],

  /* ---------- Suivi de l'analyse ---------- */
  "etape.moteur": ["Moteur", "Engine"], "etape.modele": ["Modèle", "Model"], "etape.analyse": ["Analyse", "Analysis"], "etape.cotation": ["Scores", "Scores"],
  "source.local": ["local (hors ligne)", "local (offline)"], "source.distant": ["CDN public", "public CDN"],
  "suivi.moteur": ["Moteur de pose ({s})", "Pose engine ({s})"],
  "suivi.modeleCache": ["Modèle chargé depuis le cache", "Model loaded from the cache"],
  "suivi.modele": ["Téléchargement du modèle de pose", "Downloading the pose model"],
  "suivi.enCache": ["en cache", "cached"],
  "suivi.octets": ["{recu} / {total} Mo", "{recu} / {total} MB"],
  "suivi.premiere": ["première utilisation seulement", "first use only"],
  "suivi.preparation": ["Préparation du détecteur", "Preparing the detector"],
  "suivi.images": ["Analyse des images", "Analyzing the images"],
  "suivi.evaluees.un": ["{n} image évaluée", "{n} image scored"], "suivi.evaluees.plusieurs": ["{n} images évaluées", "{n} images scored"],
  "suivi.sans": ["{n} sans détection", "{n} with nobody detected"],
  "suivi.reste": ["reste ~{t}", "~{t} left"],
  "suivi.cotation": ["Évaluation de {n} images", "Scoring {n} images"],
  "suivi.arret": ["Arrêt demandé…", "Stopping…"], "suivi.arretDetail": ["Fin de l'opération en cours", "Finishing the current step"],

  /* ---------- Messages ---------- */
  "msg.genre": ["Ce fichier n'est pas reconnu comme une vidéo ou une photo. Essaie un fichier MP4, WebM, JPG ou PNG.",
                "This file is not recognized as a video or a photo. Try an MP4, WebM, JPG or PNG file."],
  "msg.photoIllisible": ["Ce navigateur ne peut pas ouvrir cette photo. Essaie un fichier JPG ou PNG.", "This browser cannot open this photo. Try a JPG or PNG file."],
  "msg.videoIllisible": ["Ce navigateur ne peut pas lire cette vidéo. Essaie un fichier MP4 (H.264).", "This browser cannot play this video. Try an MP4 file (H.264)."],
  "msg.telechargement": ["Le moteur de détection n'a pas pu être téléchargé. Vérifie la connexion Internet, puis réessaie.",
                         "The detection engine could not be downloaded. Check the Internet connection, then try again."],
  "msg.personne": ["Aucune personne détectée. Essaie une vue plus dégagée, avec une personne entière et suffisamment grande dans le cadre.",
                   "Nobody detected. Try a clearer view, with one whole person who is large enough in the frame."],
  "msg.peuVisible": ["Les repères sont trop peu visibles pour produire une synthèse. Examine le squelette et essaie une prise de vue plus dégagée.",
                     "The landmarks are too hard to see to produce a summary. Look at the skeleton and try a clearer shot."],
  "msg.incomplete": ["Analyse incomplète : la vidéo n'a pu être lue que jusqu'à {t} sur {duree}.", "Incomplete analysis: the video could only be read up to {t} out of {duree}."],
  "msg.incompletePartie": ["Analyse incomplète : la vidéo n'a pu être lue que jusqu'à {t} sur {duree}. Les scores ne portent que sur cette partie.",
                           "Incomplete analysis: the video could only be read up to {t} out of {duree}. The scores only cover that part."],
  "msg.arretee": ["Analyse arrêtée. Aucun résultat partiel n'est présenté. Tu peux importer un fichier à nouveau.",
                  "Analysis stopped. No partial result is shown. You can import a file again."],
  "msg.longue": ["Vidéo longue : il reste environ {t}. Pour aller plus vite, arrête. Garde seulement le geste à évaluer, ou baisse « Images analysées par seconde » dans les réglages.",
                 "Long video: about {t} left. To go faster, stop. Keep only the movement to assess, or lower “Images analyzed per second” in the settings."],
  "msg.saut": ["Vers {t}, le squelette semble passer d'une personne à une autre. Regarde la vidéo à cet endroit. Si c'est le cas, filme une seule personne, puis recommence.",
               "Around {t}, the skeleton seems to jump from one person to another. Look at the video there. If so, film only one person, then start again."],
  "msg.deux": ["Il y a plus d'une personne sur la photo. L'outil en évalue une seule : celle où le squelette est dessiné. Si ce n'est pas la bonne, recadre la photo, puis recommence.",
                    "There is more than one person in the photo. The tool scores only one: the one with the skeleton drawn on it. If it is the wrong one, crop the photo, then start again."],
  "msg.rechargee": ["L'analyse de « {nom} » n'est plus là : la page a été rechargée ou fermée, et l'outil ne garde rien. Choisis le fichier de nouveau.",
                    "The analysis of “{nom}” is gone: the page was reloaded or closed, and the tool keeps nothing. Choose the file again."],
  "msg.reglage": ["Ce réglage servira à la prochaine analyse. Les résultats affichés ne changent pas.",
                  "This setting will be used in the next analysis. The results shown do not change."],
  "msg.echec": ["L'analyse n'a pas abouti. Réessaie, ou choisis un autre fichier. Détail : {d}", "The analysis did not finish. Try again, or choose another file. Details: {d}"],

  /* ---------- Résultats ---------- */
  "r.niveau": ["{libelle}, niveau {n}", "{libelle}, level {n}"],
  "r.scoreLu": ["Score {m} : {s} sur {max}.", "{m} score: {s} out of {max}."],
  "r.detail": ["Détail du segment : {nom}", "Segment details: {nom}"],
  "r.declare": ["déclaré", "declared"],
  "r.peuVisibles": ["repères peu visibles", "landmarks hard to see"],
  "r.jambesSupposees": ["(hors cadre, supposée)", "(out of frame, assumed)"], "r.jambesMesurees": ["(mesurée)", "(measured)"],
  "r.jambesHors": ["Jambes hors du cadre : évaluées d'après la position choisie, pas mesurées.", "Legs out of the frame: scored from the position chosen, not measured."],
  "r.photo": ["Une photo décrit une posture, sans mesure de durée ni de répétition.", "A photo describes a posture, with no measure of duration or repetition."],
  "r.median": ["Score médian : la posture habituelle", "Median score: the usual posture"],
  "r.pire": ["Pire score, à {t} s", "Worst score, at {t} s"],
  "r.decile": ["9<sup>e</sup> décile : le haut du cycle", "90<sup>th</sup> percentile: the high end of the cycle"],
  "r.images": ["Images évaluées", "Images scored"], "r.ecartees": ["{n} écartées", "{n} left out"],
  "r.conclusion": ["La posture reste à <b>{med}</b> l'essentiel du temps et culmine à <b>{max}</b> ({niveau}) à <b>{t} s</b>.",
                   "The posture stays at <b>{med}</b> most of the time and peaks at <b>{max}</b> ({niveau}) at <b>{t} s</b>."],
  "r.dominant": ["C'est <b>{seg}</b> qui pèse le plus lourd, sur {part} des images évaluées.", "What weighs the most is <b>{seg}</b>, on {part} of the images scored."],
  "r.bornes": ["{min} à {max}", "{min} to {max}"],
  "r.courbe": ["Clique la courbe pour te déplacer dans la séquence.", "Click the curve to move through the sequence."],
  "r.courbeEcartees.un": ["{n} image écartée faute de repères visibles, marquée en bas de la courbe.", "{n} image left out because its landmarks were not visible, marked at the bottom of the curve."],
  "r.courbeEcartees.plusieurs": ["{n} images écartées faute de repères visibles, marquées en bas de la courbe.", "{n} images left out because their landmarks were not visible, marked at the bottom of the curve."],
  "r.aucun": ["aucun", "none"],

  /* ---------- Levage NIOSH ---------- */
  "nio.releve": ["relevé à {t} s", "read at {t} s"], "nio.nonDefini": ["non défini", "not set"],
  "nio.mains": ["mains peu visibles : vérifie H, V et A", "hands hard to see: check H, V and A"],
  "nio.pieds": ["pieds hors cadre : entre l'angle A, vérifie H et V", "feet out of the frame: enter angle A, check H and V"],
  "nio.manqueO": ["{cles} à la saisie", "{cles} at the pick-up"], "nio.manqueD": ["{cles} à la dépose", "{cles} at the set-down"],
  "nio.completer": ["À compléter pour calculer l'indice : {liste}.", "Fill in to calculate the index: {liste}."],
  "nio.sansIndice": ["Aucun indice de levage pour l'instant. À compléter dans « Contexte de la tâche » : {liste}.", "No lifting index for now. Fill in under “Task context”: {liste}."],
  "nio.courbe": ["Hauteur des mains au-dessus du sol. Place-toi sur une image, puis marque la saisie ou la dépose.",
                 "Height of the hands above the floor. Move to an image, then mark the pick-up or the set-down."],
  "nio.indiceLu": ["Indice de levage NIOSH : {v}.", "NIOSH lifting index: {v}."],
  "nio.hors": ["Hors du domaine de la méthode : {liste}.", "Outside the scope of the method: {liste}."],
  "nio.indice": ["indice {v}", "index {v}"], "nio.pirePoint": ["(point le plus défavorable : {point})", "(least favourable point: {point})"],
  "point.origine": ["origine", "origin"], "point.destination": ["destination", "destination"],
  "nio.optimale": ["75 cm · hauteur optimale", "75 cm · best height"],

  /* ---------- Pertinence et avis ---------- */
  "per.rebaAssis": ["Conçue pour le corps entier debout ; RULA est plus fine sur un poste assis.", "Designed for the entire body, standing; RULA is finer for seated work."],
  "per.rebaCharge": ["Adaptée : posture et charge, corps entier.", "Suitable: posture and load, entire body."],
  "per.reba": ["Adaptée à la posture. Sans charge déclarée, elle n'évalue que le geste.", "Suitable for posture. With no load declared, it only assesses the movement."],
  "per.rulaCharge": ["Hors de son domaine : son score de force plafonne à 10 kg, elle sature ici.", "Out of its scope: its force score tops out at 10 kg, so it is maxed out here."],
  "per.rulaAssis": ["Adaptée : poste assis, membre supérieur.", "Suitable: seated work, upper limb."],
  "per.rula": ["Adaptée au membre supérieur et aux gestes répétés.", "Suitable for the upper limb and for repeated movements."],
  "per.nioshPhoto": ["Une photo ne montre pas un levage entier. Utilise une vidéo.", "A photo does not show a whole lift. Use a video."],
  "per.nioshManque": ["Levage à compléter. Choisis NIOSH, puis entre les mesures de la saisie et de la dépose.", "Lift to complete. Choose NIOSH, then enter the measurements of the pick-up and the set-down."],
  "per.nioshHors": ["Hors domaine : {motif}.", "Out of scope: {motif}."],
  "per.niosh": ["Adaptée : levage. {v} kg admissibles.", "Suitable: lifting. {v} kg allowable."],
  "avis.rula": ["RULA plafonne son score de force au-delà de 10 kg : à {v} kg elle sature et cesse de discriminer. Pour de la manutention de charge, REBA est l'instrument approprié.",
                "RULA caps its force score above 10 kg: at {v} kg it is maxed out and no longer tells tasks apart. For manual handling of loads, REBA is the right tool."],
  "avis.reba": ["Sans charge déclarée, REBA n'évalue que la posture. Pour un poste de précision ou assis, RULA est plus sensible au membre supérieur.",
                "With no load declared, REBA only assesses posture. For precision work or seated work, RULA is more sensitive to the upper limb."],

  /* ---------- Rapport ---------- */
  "rap.titreDemo": ["Démonstration : postures simulées", "Demo: simulated postures"], "rap.titre": ["Évaluation ergonomique du poste", "Ergonomic assessment of the job"],
  "rap.photo": ["Analyse photo · une posture observée", "Photo analysis · one posture observed"],
  "rap.demo": ["Exemple simulé", "Simulated example"], "rap.video": ["Analyse vidéo", "Video analysis"],
  "rap.images": ["{n} images évaluées", "{n} images scored"], "rap.ecartees": ["{n} écartées faute de repères visibles", "{n} left out because landmarks were not visible"],
  "rap.echantillon": ["échantillonnage {n}/s", "sampling {n}/s"],
  "rap.contexteVerifie": ["contexte vérifié par l'observateur", "context checked by the observer"], "rap.contexteAVerifier": ["contexte à vérifier", "context to check"],
  "rap.poste": ["Poste", "Job"], "rap.travailleur": ["Travailleur", "Worker"], "rap.observateur": ["Observateur", "Observer"],
  "rap.observation": ["Observation", "Observed"], "rap.rapport": ["Rapport", "Report"], "rap.nonPrecise": ["non précisé", "not given"],
  "rap.legendePhoto": ["Posture observée sur la photo.", "Posture observed on the photo."],
  "rap.legende": ["Instant retenu selon {m}, à {t} s.", "Moment chosen with {m}, at {t} s."],
  "rap.legendeSquelette": ["Squelette coloré par segment ; les scores figurent au tableau ci-dessous.", "Skeleton coloured by segment; the scores are in the table below."],
  "rap.sur": ["sur {max}", "out of {max}"], "rap.admissibles": ["{v} kg admissibles", "{v} kg allowable"], "rap.indice": ["indice de levage", "lifting index"],
  "rap.synthese": ["Synthèse de la séquence · {m}", "Sequence summary · {m}"], "rap.decile": ["9<sup>e</sup> décile", "90<sup>th</sup> percentile"],
  "rap.posture": ["Posture analysée · {m}", "Posture analyzed · {m}"],
  "rap.posturePhoto": ["Une seule photo : aucune durée d'exposition ni répétition ne peut être déduite de cette image.", "A single photo: no exposure time and no repetition can be drawn from this image."],
  "rap.detailPhoto": ["Détail de la posture analysée", "Details of the posture analyzed"], "rap.detail": ["Décomposition à l'instant retenu", "Breakdown at the moment chosen"],
  "rap.angleMesure": ["Angle mesuré", "Angle measured"],
  "rap.levage": ["Levage : équation révisée du NIOSH", "Lifting: revised NIOSH equation"],
  "rap.plr": ["Poids limite recommandé {plr} kg pour {poids} kg manipulés.", "Recommended weight limit {plr} kg for {poids} kg handled."],
  "rap.visibilite": ["Visibilité des repères :", "Landmark visibility:"],
  "rap.parametres": ["Paramètres déclarés :", "Declared settings:"],
  "rap.charge": ["charge {v} kg", "load {v} kg"],
  "rap.prise0": ["prise bonne", "good grip"], "rap.prise1": ["prise correcte", "fair grip"], "rap.prise2": ["prise mauvaise", "poor grip"], "rap.prise3": ["prise inacceptable", "unacceptable grip"],
  "rap.statique": ["posture tenue", "posture held"], "rap.repete": ["geste répété", "repeated movement"], "rap.instable": ["amplitude brusque", "rapid large changes"],
  "rap.sansActivite": ["activité non majorée", "no activity points"],
  "rap.coteAuto": ["côté automatique", "side: automatic"], "rap.coteG": ["côté gauche", "left side"], "rap.coteD": ["côté droit", "right side"],
  "rap.portee": ["Portée et limites :", "Scope and limits:"],
  "rap.porteeTexte": ["Les angles sont mesurés sur une estimation de pose à partir d'une seule caméra. La charge, la prise et la nature de l'activité sont déclarées par l'observateur, non mesurées. Le score du poignet est le moins fiable. Une évaluation reste un jugement professionnel : cet outil l'accélère et la rend reproductible, il ne la remplace pas.",
                      "The angles are measured on a pose estimated from a single camera. The load, the grip and the type of activity are declared by the observer, not measured. The wrist score is the least reliable. An assessment is still a professional judgment: this tool makes it faster and repeatable, it does not replace it."],
  "rap.methodes": ["Méthodes :", "Methods:"],
  "json.demo": ["séquence de démonstration (postures simulées)", "demo sequence (simulated postures)"]
};

/* ---------- Langue du moment ---------- */

const RANG = { fr: 0, en: 1 };
export const LANGUES = Object.keys(RANG);
let actuelle = globalThis.document?.documentElement?.lang === "en" ? "en" : "fr";

export const langue = () => actuelle;
export function choisirLangue(l) { if (l in RANG) actuelle = l; return actuelle; }

/** Un texte dans la langue du moment. Une clé inconnue se voit : elle s'affiche telle quelle. */
export function t(cle, valeurs = {}) {
  const texte = TEXTES[cle]?.[RANG[actuelle]] ?? cle;
  return texte.replace(/\{(\w+)\}/g, (tout, nom) => nom in valeurs ? valeurs[nom] : tout);
}

/** Le même, accordé avec un nombre. En français, zéro est au singulier. */
export function tn(cle, n, valeurs = {}) {
  const un = actuelle === "en" ? n === 1 : Math.abs(n) < 2;
  return t(`${cle}.${un ? "un" : "plusieurs"}`, { n, ...valeurs });
}

/** Ajoute à un objet des libellés qui se relisent à chaque lecture, dans la langue du moment. */
export function avecTextes(objet, cles) {
  for (const [nom, cle] of Object.entries(cles)) {
    Object.defineProperty(objet, nom, { get: () => t(cle), enumerable: true, configurable: true });
  }
  return objet;
}

/* ---------- Nombres et dates ---------- */

/** Un nombre écrit comme dans la langue : 2,5 en français, 2.5 en anglais. */
export const nombre = (v, decimales) => {
  const s = decimales == null ? String(v) : v.toFixed(decimales);
  return actuelle === "en" ? s : s.replace(".", ",");
};
/** « : » et « ; » prennent une espace avant en français, pas en anglais. */
export const ponctuation = signe => actuelle === "en" ? `${signe} ` : `\u00a0${signe} `;
export const pourcent = part => `${Math.round(part * 100)}${actuelle === "en" ? "" : "\u00a0"}%`;
export const secondes = s => {
  const r = Math.round(s);          // arrondir d'abord : 119,7 s s'écrivait « 1 min 60 s »
  return r >= 60 ? `${Math.floor(r / 60)} min ${String(r % 60).padStart(2, "0")} s` : `${nombre(s, s < 9.95 ? 1 : 0)} s`;
};
export const dateLongue = v => v
  ? new Date(v + "T12:00:00").toLocaleDateString(actuelle === "en" ? "en-CA" : "fr-CA", { year: "numeric", month: "long", day: "numeric" })
  : "";

/* ---------- Application à la page ---------- */

/** Écrit les textes de la page dans la langue du moment, sans toucher au travail en cours. */
export function ecrireTextes(racine = document) {
  for (const e of racine.querySelectorAll("[data-t]")) e.innerHTML = t(e.dataset.t);
  for (const e of racine.querySelectorAll("[data-t-attr]")) {
    for (const paire of e.dataset.tAttr.split(";")) {
      const [attribut, cle] = paire.split(":");
      e.setAttribute(attribut, t(cle));
    }
  }
}
