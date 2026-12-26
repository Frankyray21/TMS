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
    { id: 'comprendre', num: '01', title: 'Understanding MSDs',
      notions: [
        { id: 'intro', title: "What is an MSD?", custom: 'cIntro' },
        { id: 'zones', title: 'The body areas affected', custom: 'cZones' },
        { id: 'types', title: 'The types of MSDs', custom: 'cTypes' },
        { id: 'facteurs', title: 'The risk factors', custom: 'cFacteurs' },
        { id: 'evolution', title: "How the pain develops", custom: 'cEvolution' }
      ],
      quiz: [
        { q: "In most cases, an MSD is…", options: ["A sudden accident that happens all at once", "An injury that sets in gradually", "Normal muscle soreness that goes away on its own"], answer: 1,
          explain: "An MSD rarely comes from one single movement, and it is not just sore muscles. It builds up little by little, when the effort goes beyond what your body can recover from.", ref: "CCOHS, “Musculoskeletal Disorders (MSDs)” (2026)" },
        { q: "Which body area is most often affected in workers?", options: ["The shoulders and neck", "The lower back", "The knees"], answer: 1,
          explain: "The lower back is by far the most affected area (low-back pain). Material handling, awkward postures and repeated efforts all concentrate there.", ref: "INSPQ, “Les troubles musculo-squelettiques reconnus par la CNESST de 2010 à 2012” (2021, in French), p. 10 and 11" },
        { q: "Among these injuries, which one is an MSD?", options: ["Shoulder tendinitis", "A fracture after a fall", "A cut on the hand"], answer: 0,
          explain: "Tendinitis, bursitis, low-back pain and carpal tunnel syndrome are MSDs. A fracture or a cut is an accidental injury, not an MSD.", ref: "CCOHS, “Musculoskeletal Disorders (MSDs)” (2026)" },
        { q: "Carpal tunnel syndrome is…", options: ["An inflammation of the knee that stays bent", "A compression of the median nerve at the wrist", "A pain in the neck that lasts a long time"], answer: 1,
          explain: "At the wrist, the median nerve passes through a narrow tunnel. Repeated movements and forced postures squeeze it. The hand tingles and loses strength.", ref: "CCOHS, “Carpal Tunnel Syndrome” (2024)" },
        { q: "Why should you act at the very first sign of discomfort?", options: ["To finish your task before the pain gets too strong", "Because it's easier to deal with early on", "To handle it without telling anyone"], answer: 1,
          explain: "The longer the pain lasts, the more it becomes chronic and slow to recover from. Acting early (reporting it, adjusting the workstation) helps prevent lasting injury.", ref: "CCOHS, “Musculoskeletal Disorders (MSDs)” (2026)" }
      ] },
    { id: 'charge', num: '02', title: 'Fatigue & load',
      notions: [
        { id: 'borg', title: "The effort scale", extra: 'borg', intro: "To know whether an effort is risky, you listen to your body. The Borg scale rates the intensity you feel, from “no effort” to “maximal effort”.",
          points: [ { title: 'Find your zone', text: "From 0 to 3, you can keep going. At 4 and 5, watch it. From 6, “somewhat hard”, lighten up or take a break. At 8, stop or ask for help." } ] },
        { id: 'fatigue', title: 'Muscle fatigue', extra: 'fatigue', intro: "A tired muscle protects the joint less and gets injured more easily.",
          points: [ { title: "It builds up", text: "Fatigue rises over the shift and over the week if recovery is lacking." }, { title: 'Listen to the signals', text: "Short of breath, burning muscles, less precise movements: these are warning signs." }, { title: 'Vary your efforts', text: "Switching task or grip spreads the load across the body." }, { title: 'Alternate', text: "Regular micro-breaks beat one long effort without letup." }, { title: 'Recover for real', text: "Breaks, water and sleep are part of the prevention work." } ] },
        { id: 'assis', title: 'Static work', extra: 'diapo', intro: "Staying frozen, sitting or standing, is tiring too: blood circulates less and the postural muscles stay tensed nonstop.",
          points: [ { title: 'Why it tires you out', text: "Without movement, the same muscles stay contracted and poorly supplied with blood: tension builds up." }, { title: 'Move', text: "Stand up or change position every 20 to 30 minutes." }, { title: 'Vary your support', text: "Alternate sitting/standing and change your point of support to spread the load." } ] },
        { id: 'disque', title: 'Moving feeds your discs', extra: 'diapo', intro: "The discs in your spine are fed through movement: varying the pressure draws in water, nutrients and oxygen, whereas prolonged static pressure starves them and weakens them." },
        { id: 'source', title: 'First, reduce the effort', custom: 'cSource' },
        { id: 'controle', title: 'Control measures', extra: 'diapo', intro: "Simple actions to limit muscle fatigue and recover as the day goes on.",
          cards: [ { num: 1, title: 'Micro-breaks', text: "30 to 60 seconds, every 20 to 30 minutes, to relax the muscles." }, { num: 2, title: 'Task rotation', text: "Alternate tasks to vary the muscles being used." }, { num: 3, title: 'Stretching', text: "Warm up and stretch a little, as an extra. Fixing the task and the workstation comes first." }, { num: 4, title: 'Alternate postures', text: "Avoid staying too long in the same position." } ] }
      ],
      quiz: [
        { q: "The Borg scale is used to…", options: ["Measure the exact weight of a load", "Count the number of breaks in your shift", "Estimate the intensity of the effort you feel"], answer: 2,
          explain: "The Borg scale rates the effort you feel, from “no effort” to “maximal effort”. It is a simple marker to use during a task.", ref: "INSPQ, “Contraintes du travail associées aux troubles musculosquelettiques : évaluation rapide” (2021, in French), p. 14" },
        { q: "On the effort scale, at what level should you lighten the load or take a break?", options: ["As soon as the effort feels “somewhat hard” to you", "Only at maximal effort, when you can't take any more", "As soon as it gets a bit more than “very easy”"], answer: 0,
          explain: "From 0 to 3, green zone: you can keep going. At 4 and 5, yellow zone: watch it and plan breaks. From 6, “somewhat hard”, it is the orange zone: lighten up, take a micro-break or switch tasks. At 8 and above, red zone: stop or ask for help.", ref: "lesson “The effort scale”" },
        { q: "A tired muscle…", options: ["Works as usual, because fatigue changes nothing", "Protects the joint even better, as it's warmed up", "Protects the joint less and gets injured more easily"], answer: 2,
          explain: "A tired muscle supports and cushions less well: it protects what surrounds it less, and injury becomes more likely.", ref: "lesson “Muscle fatigue”" },
        { q: "Which habits help limit fatigue over a shift?", multi: true, answers: [0, 1, 3], options: ["Taking regular micro-breaks", "Varying tasks and postures", "Giving it everything at the start of the shift to finish sooner", "Moving and hydrating between efforts", "Holding the same position as long as possible"],
          explain: "Micro-breaks, varying tasks and postures, hydration and small movements spread the load and delay fatigue. Going all out or staying frozen does the opposite.", ref: "lesson “Control measures”; lesson “Hydration & nutrition”" },
        { q: "How often should you take micro-breaks to relax the muscles?", options: ["A single long break in the middle of the shift is enough", "30 to 60 seconds, every 20 to 30 minutes", "A full five minutes, once an hour"], answer: 1,
          explain: "A micro-break of 30 to 60 seconds, every 20 to 30 minutes, relaxes your muscles. Your blood keeps moving and you keep your rhythm.", ref: "lesson “Control measures”" },
        { q: "Sitting or standing without moving for a long time…", options: ["Is restful for the muscles since you're not moving", "Carries no risk as long as you don't carry a load", "Is tiring too: staying frozen is a static load"], answer: 2,
          explain: "Staying still tenses the muscles and slows blood flow. Changing position every 20 to 30 minutes reduces the tension.", ref: "CCOHS, “Working in a Sitting Position - Overview” (2022)" },
        { q: "How do the discs in your spine get nourished, mainly?", options: ["By staying very still so as not to wear them out", "Through movement, which draws water into them", "Mainly by drinking a lot of water during the shift"], answer: 1,
          explain: "The discs have no blood vessels. They feed by “pumping”: moving brings in water, nutrients and oxygen. A pressure that never changes starves and weakens them.", ref: "lesson “Moving feeds your discs”; CCOHS, “Working in a Sitting Position - Overview” (2022)" }
      ] },
    { id: 'sommeil', num: '03', title: 'Sleep & recovery',
      notions: [
        { id: 'balance', title: 'Workload and recovery', extra: 'balance', intro: "An MSD appears when the load placed on the body repeatedly exceeds its ability to recover. The whole point: limit what weighs you down and take care of what repairs you." },
        { id: 'recuperation', title: 'Recovery & sleep', extra: 'sommeil', intro: "Sleep is the body's repair shop: muscles and tendons regenerate while you sleep.",
          points: [ { title: 'Sleep to repair', text: "A shortened night means a less protected body the next day." }, { title: 'Consistency', text: "Regular sleep schedules improve recovery." }, { title: 'Quality', text: "A dark, quiet, cool room, screens off before sleep." } ] },
        { id: 'quart', title: 'The night shift', extra: 'nuit', intro: "Working nights disrupts the body clock: you have to protect your daytime sleep.",
          points: [ { title: 'Daytime sleep', text: "Total darkness, masked noise, phone on silent." }, { title: 'Strategic nap', text: "A short nap before the shift helps you make it through." }, { title: 'Moderate coffee', text: "Avoid caffeine late in the shift so you don't spoil the sleep that follows." } ] }
      ],
      quiz: [
        { q: "You finish a shift after staying awake for about 17 hours straight. Your alertness level is…", options: ["About the same as at the start of your shift", "Comparable to a blood alcohol level of about 0.05", "Intact as long as you stay standing and active"], answer: 1,
          explain: "After about 17 h awake, your alertness drops as it does with a blood alcohol level of about 0.05. Your reflexes and judgment slow down. The risk of a wrong move climbs.", ref: "CCOHS, “Fatigue” (2024)" },
        { q: "How many hours of sleep should you aim for per 24-hour period to recover well?", options: ["4 to 5 h if you feel fine", "7 to 9 h", "Doesn't matter on weekdays, you catch up on the weekend"], answer: 1,
          explain: "The target is 7 to 9 h per 24 h. Below that, the debt builds up and tissue repair happens poorly.", ref: "CCOHS, “Fatigue” (2024)" },
        { q: "Can you make up a week's accumulated fatigue with one big sleep-in?", options: ["Yes, a long morning in bed wipes out the debt", "No, the debt can't be cleared all at once", "Yes, as long as you have a coffee when you wake up"], answer: 1,
          explain: "Fatigue can't be made up all at once: it behaves like a debt. Only enough regular sleep truly clears it.", ref: "NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 2 (2020)" },
        { q: "After a night shift, which habits really protect your daytime sleep?", multi: true, answers: [0, 1, 3], options: ["A dark, quiet, cool room", "No caffeine in the 6 h before sleep", "Keeping the TV on for background noise", "Letting those around you know and turning off notifications", "Having a coffee right before going to bed"],
          explain: "A dark, quiet, cool room feels like night. Cutting caffeine and notifications protects your sleep. The TV on and a coffee right before bed break it up.", ref: "lesson “The night shift”; CCOHS, “Rotational Shiftwork” (2023)" },
        { q: "During a night shift, at break time, a good nap lasts…", options: ["One hour", "20 to 30 minutes", "As long as possible"], answer: 1,
          explain: "A nap of 20 to 30 min brings back your alertness. After one hour, you are in deep sleep: waking up is hard and you stay slow for a while. In the afternoon before a night shift, a longer nap helps too, if you have time to wake up fully.", ref: "NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 7 (2020)" },
        { q: "When you wake up, to quickly boost your alertness, it's best to…", options: ["Stay in the dark for a while longer", "Expose yourself to bright light", "Take another short nap"], answer: 1,
          explain: "Bright light tells your body it is time to be awake. Staying in the dark keeps you drowsy.", ref: "NIOSH, “Training for Nurses on Shift Work and Long Work Hours”, module 8 (2020)" }
      ] },
    { id: 'hygiene', num: '04', title: 'Healthy lifestyle',
      notions: [
        { id: 'hydratation', title: 'Hydration & nutrition', extra: 'leviers12', intro: "Drinking and eating well strengthens the tissues and your resistance to effort.",
          points: [ { title: 'Drink regularly', text: "Hydrated muscles tire less, especially underground." }, { title: 'Eat balanced meals', text: "Protein and carbohydrates help recovery." }, { title: "Limit excess", text: "Alcohol and too much sugar harm sleep and recovery." } ] },
        { id: 'habitudes', title: 'Habits & activity', extra: 'leviers34', intro: "A few simple habits keep the body supple and strong.",
          points: [ { title: 'Move outside work', text: "Regular physical activity protects the joints." }, { title: 'Warm up', text: "A few movements before an intense effort prepare the muscles. It is an extra." }, { title: 'Listen to the signals', text: "Don't ignore the first aches." } ] }
      ],
      quiz: [
        { q: "When should you drink to stay well hydrated during the shift?", options: ["Only when you're starting to feel thirsty", "Regularly, before you even feel thirsty", "Only at meal breaks"], answer: 1,
          explain: "Thirst is already a sign of dehydration: by then, you've already fallen behind. Drinking regularly, before you're thirsty, keeps the muscles performing.", ref: "CCOHS, “Hot Environments - Assessment and Control Measures” (2026)" },
        { q: "Why limit fast sugars (sugary drinks, candy) during the shift?", options: ["They hydrate less well than water but feed the muscle", "They give an energy spike, then cravings and fatigue", "They replace a full meal with no downside"], answer: 1,
          explain: "Fast sugar gives an energy spike followed by a crash: cravings, fatigue and loss of focus. It is the opposite of stable energy.", ref: "Transport Canada, “Fatigue Risk Management for Employees” (accessed in 2026)" },
        { q: "Among these habits, which ones harm recovery or alertness?", multi: true, answers: [0, 2, 4], options: ["Smoking", "Regular physical activity", "Alcohol before sleep", "Good hydration", "Cannabis"],
          explain: "Smoking reduces blood flow. Alcohol breaks up deep sleep. Cannabis slows your alertness and reflexes. Moving and drinking water, on the other hand, help you recover.", ref: "lesson “Habits & activity”" },
        { q: "Smoking slows tissue healing because it…", options: ["Reduces blood flow to the tissues", "Makes your muscles more flexible", "Improves deep sleep"], answer: 0,
          explain: "Smoking reduces blood flow. The tissues get less oxygen and fewer nutrients. Injuries and muscles heal more slowly.", ref: "Health Canada, “The visible health consequences of smoking” (2023)" },
        { q: "You work sitting for several hours straight. The best thing for your body is to…", options: ["Stay still to save your energy", "Move a little every 20 to 30 minutes", "Wait until the end of the shift to stretch"], answer: 1,
          explain: "Sitting for a long time stiffens the body. Moving a little every 20 to 30 minutes keeps you supple and the blood flowing. It works far better than a single stretch at the end of the shift.", ref: "lesson “Habits & activity”" }
      ] },
    { id: 'reflexes', num: '05', title: 'Good habits on the job',
      notions: [
        { id: 'contraignantes', title: 'Awkward positions', extra: 'diapo', intro: "The further a position moves from neutral, the more strain on the shoulder, wrist and hand. Spot the angles to watch.",
          points: [ { title: 'Arm too far', text: "An arm held far from the body puts more strain on the shoulder." }, { title: 'Arm raised', text: "Working with a raised arm puts more strain on the shoulder and neck." }, { title: 'Trunk bent', text: "A bent trunk puts more strain on the back and the muscles." }, { title: 'Fingers spread', text: "A grip with the fingers wide apart takes more effort. Keep them closer together." }, { title: 'The angles', text: "0 to 20°: comfort zone. 20 to 45°: zone to watch. Over 45°: awkward zone. In sustained work over 60°, the risk rises sharply." } ] },
        { id: 'principes', title: "The 4 principles of good posture", extra: 'diapo', intro: "Four simple habits to adopt so you lift and work while protecting your back. We'll go through them one by one." },
        { id: 'principe1', title: '1. Load close to the body', extra: 'diapo', intro: "Keeping the load close to the body reduces the strain on your lower back.", points: [ { title: 'Protects', text: "Load close: less tension on your lower back." }, { title: 'Avoid', text: "Load far away: more leverage and more pressure on your back." } ] },
        { id: 'principe2', title: '2. Back in its natural position', extra: 'diapo', intro: "Keeping your back in its natural position during effort helps spread the pressure across the discs and ligaments.", points: [ { title: 'Protects', text: "Natural back: less pressure on the discs and ligaments." }, { title: 'Avoid', text: "Rounded back: more pressure on the discs and ligaments." } ] },
        { id: 'principe3', title: '3. Pivot with your feet', extra: 'diapo', intro: "When you change direction, turn with your feet, not with your trunk.", points: [ { title: 'Protects', text: "Pivoting with your feet: less twisting and less risk for your back." }, { title: 'Avoid', text: "Twisting your trunk: more risk of back injury." } ] },
        { id: 'principe4', title: '4. Suitable working height', extra: 'diapo', intro: "Working between hip and shoulder height limits the strain on your back, neck and shoulders.", points: [ { title: 'Protects', text: "Right height: less tension on your back, neck and shoulders." }, { title: 'Avoid', text: "Arms held out for a long time: more tension on your shoulders, neck and upper back." } ] },
        { id: 'pousser', title: 'Push rather than pull', custom: 'cPousser' },
        { id: 'signaler', title: 'Report early: who to tell, and how', custom: 'cSignaler' }
      ],
      quiz: [
        { q: "To lift a load off the ground, you should…", options: ["Bend your back and keep your legs fully straight", "Bend your knees, back in its natural position", "Twist your trunk as you lift the load"], answer: 1,
          explain: "Bend your knees, keep your back in its natural position and the load close to your body. Your legs are stronger: they do the work. Not your lower back.", ref: "CCOHS, “Lifting - General” (2026)" },
        { q: "When discomfort persists, the right thing to do is to…", options: ["Report it early", "Wait for it to get worse", "Say nothing"], answer: 0,
          explain: "Reporting early helps adjust the workstation and act before an injury. It also protects co-workers exposed to the same risk.", ref: "CCOHS, “Chronic Pain at Work” (2025)" },
        { q: "Between pushing and pulling a heavy load, it's better to…", options: ["Pull, because it's always safer", "Push using your body weight", "It doesn't matter, it's the same"], answer: 1,
          explain: "Pushing uses your body weight and keeps your back in a neutral position. Pulling puts more strain on the shoulders and lower back.", ref: "CCOHS, “Pushing and Pulling - Handcarts” (2024)" },
        { q: "Working with your arms above your shoulders for a long time…", options: ["Rests the shoulders and the upper back", "Increases the risk of a shoulder MSD", "Has no effect if the load is light"], answer: 1,
          explain: "Raised arms pull on the shoulder tendons and reduce their blood supply. It is a common cause of shoulder tendinitis.", ref: "CCOHS, “Work-related Musculoskeletal Disorders (WMSDs) - Risk Factors” (2024)" },
        { q: "Who should you report a workstation-related discomfort to first?", options: ["No one, it'll pass", "Your supervisor", "Only if it's serious"], answer: 1,
          explain: "The supervisor can adjust the task, the workstation or the equipment. Early reporting is part of prevention.", ref: "lesson “Report early: who to tell, and how”" }
      ] }
  ];

  var BORG_LEVELS = [
    { num: 0, name: 'No effort', desc: "No effort at all.", badge: '#22c55e' },
    { num: 1, name: 'Extremely easy', desc: 'Barely noticeable.', badge: '#34c759' },
    { num: 2, name: 'Very easy', desc: 'Very light effort.', badge: '#4ec13a' },
    { num: 3, name: 'Easy', desc: 'Light effort.', badge: '#86c531' },
    { num: 4, name: 'Moderate effort', desc: 'Comfortable but noticeable effort.', badge: '#f9d423' },
    { num: 5, name: 'Medium', desc: 'Sustained effort, breathing more noticeable.', badge: '#eab308' },
    { num: 6, name: 'Somewhat hard', desc: 'Demanding effort.', badge: '#f97316' },
    { num: 7, name: 'Hard', desc: 'Difficult effort, heavy breathing.', badge: '#f76b1c' },
    { num: 8, name: 'Very hard', desc: 'Very difficult effort.', badge: '#ef4444' },
    { num: 9, name: 'Extremely hard', desc: 'Extremely difficult effort.', badge: '#e02424' },
    { num: 10, name: 'Maximal', desc: 'Maximal effort, at the limit of my capacity.', badge: '#c81e1e' }
  ];
  var BORG_ZONES = {
    vert: { label: 'Green zone · sustainable effort', color: '#34d399',
      work: "An effort you can sustain for a long time without wearing yourself out. This is where you find your comfortable working zone.",
      action: "Work at your own pace. This is the right level for tasks that last; still keep the load close to the body." },
    jaune: { label: 'Yellow zone · to watch', color: '#eab308',
      work: "A noticeable but still manageable effort. Your breathing picks up: you're nearing the limit of what's sustainable.",
      action: "Stay alert: keep the load close to the body, hydrate and plan micro-breaks so you don't slip into the orange." },
    orange: { label: 'Orange zone · warning', color: '#f97316',
      work: "A demanding effort: the risk of an MSD climbs fast if you stay at this level for long. Your movements become less precise.",
      action: "Listen to the signals: lighten the load, take a micro-break or switch tasks to spread the effort." },
    rouge: { label: 'Red zone · to avoid', color: '#ef4444',
      work: "An effort too intense to keep up. At this level, the tired muscle protects the joint poorly: injury is close.",
      action: "Stop or ask for help (a mechanical aid, a co-worker). If the effort often returns to this level, report it so the workstation can be adjusted." }
  };
  function borgZone(n) { return n <= 3 ? BORG_ZONES.vert : n <= 5 ? BORG_ZONES.jaune : n <= 7 ? BORG_ZONES.orange : BORG_ZONES.rouge; }

  var FATIGUE = [
    { cause: 'Your muscles have less strength', color: '#fbbf24', icon: '<path d="M6.5 6.5h11M6.5 17.5h11M6.5 6.5v11M17.5 6.5v11"/><rect x="3" y="9" width="3.5" height="6" rx="1"/><rect x="17.5" y="9" width="3.5" height="6" rx="1"/>', effect: "For the same task, your body strains somewhere else to make up for it." },
    { cause: 'You no longer move the same way', color: '#f97316', icon: '<circle cx="13" cy="4.5" r="1.8"/><path d="M13 8l-2.5 4 3 2 1 5M10.5 12L6 11M16 14l3 1M10 21l1.5-4"/>', effect: "Your movements are less efficient and load the wrong places." },
    { cause: 'Your joints are less stable', color: '#ef5a5c', icon: '<path d="M7 4c0 2.2 1.5 3 1.5 5S7 12 7 14M17 4c0 2.2-1.5 3-1.5 5S17 12 17 14"/><circle cx="8" cy="18.5" r="1.8"/><circle cx="16" cy="18.5" r="1.8"/>', effect: "You control them less: more wrong moves and more injuries." }
  ];
  var BALANCE = {
    load: [
      { label: 'Force, heavy loads', icon: '<path d="M5 8h14l-1 3H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M6 11l1 8h10l1-8"/>' },
      { label: 'Repeated movements, long hours', icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v4h-4"/>' },
      { label: 'Awkward postures, vibration', icon: '<circle cx="11" cy="4.5" r="1.6"/><path d="M11 7l-1.5 5 3.5 1 1 6M9.5 12L6 13M14 13l3 1M9 20l1.5-5"/>' },
      { label: 'Cold, stress, high pace', icon: '<path d="M12 2v20M4 7l16 10M20 7L4 17"/>' }
    ],
    restore: [
      { label: 'Enough quality sleep', icon: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/>' },
      { label: 'Hydration and nutrition', icon: '<path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/>' },
      { label: 'Physical activity, mobility', icon: '<circle cx="13" cy="4.5" r="1.7"/><path d="M13 7l-2.5 4.5L14 13l1.5 6M10.5 11.5L6.5 10M14 13l4 .5M10 19l2-5"/>' },
      { label: 'Breaks, stress management', icon: '<circle cx="12" cy="5" r="1.7"/><path d="M7 21l2-7h6l2 7M9 14l-3-3M15 14l3-3"/>' }
    ]
  };
  var NUIT = [
    { title: 'Dark, cool room', text: "Blackout curtains, earplugs, a mask. Darkness mimics night.", icon: '<path d="M20 13.4A7 7 0 1 1 10.6 4a5.5 5.5 0 0 0 9.4 9.4z"/><path d="M18 3.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L16 5.5l1.5-.5z"/>' },
    { title: 'Fixed routine', text: "Always do the same things before sleep, even in the morning.", icon: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v4h-4"/><path d="M3 12a9 9 0 0 0 3 6.7"/><path d="M3 20v-4h4"/>' },
    { title: 'No coffee too late', text: "No coffee in the 6 h before you sleep.", icon: '<path d="M18 8h1a3 3 0 0 1 0 6h-1"/><path d="M3 8h15v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5z"/><line x1="6" y1="3" x2="6" y2="5"/><line x1="10" y1="3" x2="10" y2="5"/><line x1="14" y1="3" x2="14" y2="5"/>' },
    { title: 'A good nap', text: "At break time or right before the shift: 20 to 30 min. In the afternoon before a night shift, a longer nap helps too, if you have time to wake up fully.", icon: '<path d="M2 18v-5a2 2 0 0 1 2-2h11a4 4 0 0 1 4 4v3"/><path d="M2 14h17M2 18h20"/><circle cx="7" cy="9" r="1.6"/>' },
    { title: 'Light on waking', text: "Get into bright light: it wakes you up.", icon: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
    { title: 'Protect your sleep', text: "Let those around you know. Turn off notifications.", icon: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>' }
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
    leviers12: { kicker: 'Habits 1 and 2', title: 'Drinking and eating to get through the shift', cards: [
      { title: "Hydration", icon: IC.drop, rows: [
        { icon: IC.drop, bold: "Drink before you're thirsty", text: "thirst is already a sign of dehydration." },
        { icon: IC.bottle, bold: 'Keep a water bottle at your station', text: "within reach, you drink more often." },
        { icon: IC.dropCheck, bold: 'Watch the colour', text: "clear urine, all is well; dark urine, drink more." } ] },
      { title: "Nutrition", icon: IC.leaf, rows: [
        { icon: IC.wheat, bold: 'Stable energy', text: "eat full meals, with whole grains, vegetables and protein." },
        { icon: IC.meat, bold: 'Protein to repair', text: "meat, fish, eggs and legumes rebuild muscle." },
        { icon: IC.noSugar, bold: 'Limit fast sugar', text: "its energy doesn't last. Then you get hungry and tired, and you focus less." } ] } ] },
    leviers34: { kicker: 'Habits 3 and 4', title: 'Move more, healthy habits', cards: [
      { title: 'Move', icon: IC.stretch, rows: [
        { icon: IC.torso, bold: 'Strengthen your core and back', text: "a strong back and abs protect your spine when you carry." },
        { icon: IC.stretch, bold: 'Stay flexible', text: "supple muscles move more easily." },
        { icon: IC.sitting, bold: 'Move every 20 to 30 minutes', text: "sitting for a long time stiffens the body." } ] },
      { title: 'Habits', icon: IC.noSmoke, rows: [
        { icon: IC.noSmoke, bold: 'Smoking', text: "it reduces blood flow. Your tissues heal more slowly." },
        { icon: IC.wine, bold: 'Alcohol', text: "it breaks up deep sleep. Your body repairs less, you are more tired." },
        { icon: IC.leaf, bold: 'Cannabis', text: "it slows your attention and reflexes, sometimes several hours later." } ] } ] }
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
  /* Live total: recorded time + the in-progress segment (not yet flushed).
     Freezes while the tab is hidden, because timePause() resets _tT0 to 0. */
  function liveTotalMs() { var t = totalTimeMs(); if (_tKey && _tT0) { var dt = _tNow() - _tT0; if (dt > 0 && dt < 21600000) t += dt; } return t; }
  /* Clock format for the on-screen timer: MM:SS, or H:MM:SS beyond one hour. */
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
    var resumeLabel = 'module ' + (resumeStep.mi + 1) + (resumeStep.kind === 'quiz' ? ' · quiz' : ' · topic ' + (resumeStep.ni + 1));
    var startLabel = allDone ? 'Review the training' : (started ? 'Resume' + (resumeState.stepKey ? ': ' + resumeLabel : '') : 'Start the training');
    var progressHint = allDone ? 'Well done, all 5 quizzes passed!' : (started ? (stockageRefuse ? 'Keep this page open: your progress is not saved.' : 'Your reading is saved. Quizzes validate the modules.') : 'Ready to start, at your own pace.');
    var visitedCount = resumeState.visited.length;

    var cards = MODULES.map(function (m, mi) {
      var isDone = passed(m.id), isStarted = moduleStarted(m), isCur = started && mi === resumeStep.mi && !isDone;
      var numGlyph = isDone ? '✓' : m.num;
      var numBg = isDone ? 'linear-gradient(135deg,#047857,#065f46)' : (isCur ? 'rgba(210,35,37,.16)' : '#1a2332');
      var numBorder = isDone ? 'transparent' : (isCur ? 'rgba(210,35,37,.5)' : '#1e293b');
      var numColor = isDone ? '#fff' : (isCur ? '#ef5a5c' : '#8694ad');
      var cardBg = isDone ? 'rgba(16,185,129,.05)' : (isCur ? 'rgba(17,24,39,.8)' : 'rgba(17,24,39,.5)');
      var cardBorder = isDone ? 'rgba(16,185,129,.3)' : (isCur ? 'rgba(210,35,37,.4)' : '#1e293b');
      var statusLabel = isDone ? 'Quiz passed' : (isStarted ? 'In progress' : 'Not started');
      var pillBg = isDone ? 'rgba(16,185,129,.16)' : (isCur ? 'rgba(210,35,37,.16)' : '#1a2332');
      var pillColor = isDone ? '#34d399' : (isCur ? '#ef5a5c' : '#8694ad');
      var items = m.notions.map(function (n, ni) {
        var gi = st.findIndex(function (s) { return s.kind === 'notion' && s.mi === mi && s.ni === ni; });
        var consulted = resumeState.visited.indexOf(stepKey(st[gi])) >= 0;
        return notionRow((mi + 1) + '.' + (ni + 1), n.title, gi, consulted, '#0d1320', '#1e293b', consulted ? 'Viewed' : '');
      }).join('');
      var giq = st.findIndex(function (s) { return s.kind === 'quiz' && s.mi === mi; });
      items += notionRow('✓', 'Module quiz', giq, isDone, 'rgba(210,35,37,.06)', 'rgba(210,35,37,.22)', isDone ? 'Passed' : 'To pass');
      return '<div style="background:' + cardBg + ';border:1px solid ' + cardBorder + ';border-radius:16px;padding:18px 20px">'
        + '<div style="display:flex;gap:16px;align-items:center;margin-bottom:12px">'
        + '<div style="flex:0 0 auto;width:48px;height:48px;border-radius:13px;display:flex;align-items:center;justify-content:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.35rem;background:' + numBg + ';border:1px solid ' + numBorder + ';color:' + numColor + '">' + numGlyph + '</div>'
        + '<div style="flex:1 1 auto;min-width:0"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
        + '<span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.28rem;line-height:1.2;color:#fff">' + esc(m.title) + '</span>'
        + '<span style="font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em;padding:3px 9px;border-radius:999px;background:' + pillBg + ';color:' + pillColor + '">' + statusLabel + '</span></div>'
        + '<div style="color:#8694ad;font-size:.86rem">' + m.notions.length + ' topics · 1 quiz</div></div></div>'
        + '<div style="display:flex;flex-direction:column;gap:7px;padding-left:4px">' + items + '</div></div>';
    }).join('');

    var attBorder = allDone ? 'rgba(16,185,129,.4)' : '#1e293b';
    var attBg = allDone ? 'linear-gradient(120deg,rgba(16,185,129,.12),rgba(13,19,32,.6))' : '#0d1320';
    var attKick = allDone ? '#34d399' : '#8694ad';
    var attTitle = allDone ? attText('Formation réussie', 'Training passed') : 'Complete all 5 modules to unlock';
    var attDesc = allDone ? attStatusDescription() : "Read the notions and pass each module quiz to generate your certificate.";
    var attBtnBg = allDone ? 'linear-gradient(135deg,#047857,#065f46)' : '#1a2332';
    var attBtnColor = allDone ? '#fff' : '#9aa7bd';
    var att = '<div id="attestation" tabindex="-1" style="margin-top:18px;border-radius:18px;border:1px solid ' + attBorder + ';background:' + attBg + ';padding:28px">'
      + '<div style="display:flex;flex-wrap:wrap;gap:22px;align-items:center;justify-content:space-between">'
      + '<div class="fg-att-summary" style="flex:1 1 360px;min-width:260px">'
      + '<div style="display:inline-flex;align-items:center;gap:9px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.82rem;color:' + attKick + ';margin-bottom:8px"><span>' + (allDone ? '🎓' : '🔒') + '</span> Training certificate</div>'
      + '<h3 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;font-size:1.6rem;margin:0 0 6px;color:#fff">' + attTitle + '</h3>'
      + '<p style="color:#cbd5e1;font-size:.96rem;margin:0;max-width:520px">' + attDesc + '</p></div>'
      + '<button data-act="getCert"' + (allDone ? '' : ' disabled') + ' style="flex:0 0 auto;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1rem;color:' + attBtnColor + ';background:' + attBtnBg + ';border:none;cursor:' + (allDone ? 'pointer' : 'not-allowed') + ';padding:14px 26px;border-radius:999px">' + (allDone ? attText('Mon attestation · ', 'My certificate · ') + attStatusLabel() : attText('Verrouillé', 'Locked')) + '</button></div>'
      + (state.certVisible && allDone ? certBlock() : '') + '</div>';

    return '<div><section style="position:relative;overflow:hidden;border-bottom:1px solid #1e293b;background:radial-gradient(120% 100% at 80% -10%,#16202f 0%,#0a0e17 55%)">'
      + '<svg viewBox="0 0 520 600" aria-hidden="true" style="position:absolute;right:-40px;top:50%;transform:translateY(-50%);height:150%;opacity:.5;pointer-events:none"><g fill="none" stroke-linecap="round"><path d="M40 600 V330 A220 220 0 0 1 480 330 V600" stroke="rgba(255,255,255,.06)" stroke-width="2"></path><path d="M130 600 V350 A130 130 0 0 1 390 350 V600" stroke="rgba(210,35,37,.34)" stroke-width="3"></path><path d="M175 600 V360 A85 85 0 0 1 345 360 V600" stroke="rgba(255,255,255,.09)" stroke-width="2"></path><circle cx="260" cy="330" r="5" fill="rgba(239,90,92,.85)" stroke="none" style="animation:fgPulse 3.2s ease-in-out infinite"></circle></g></svg>'
      + '<div class="fg-hero-inner" style="position:relative;max-width:1120px;margin:0 auto;padding:52px 28px 44px;display:flex;flex-wrap:wrap;gap:44px;align-items:center;justify-content:space-between">'
      + '<div style="flex:1 1 520px;min-width:300px">'
      + '<div style="display:inline-flex;align-items:center;gap:10px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.14em;text-transform:uppercase;font-size:1rem;line-height:1.2;color:#ef5a5c;margin-bottom:18px"><span style="width:7px;height:7px;border-radius:50%;background:#d22325;box-shadow:0 0 8px rgba(210,35,37,.9)"></span>Guided training · New workers</div>'
      + '<h1 class="fg-h1" id="fgTitre" tabindex="-1" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;line-height:1.02;font-size:clamp(2.3rem,5vw,3.5rem);margin:0 0 16px">MSD prevention,<br><span class="mr-plate" style="color:#ef5a5c">step by step.</span></h1>'
      + '<p class="fg-hero-sub" style="max-width:540px;color:#cbd5e1;font-size:1.1rem;margin:0 0 24px">A training course broken into <strong style="color:#fff">short topics</strong>: one page per topic, in order. At the end of each module, a mini-quiz. Your certificate is waiting at the finish.</p>'
      + '<div class="fg-hero-actions" style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">'
      + '<button class="fg-cta" data-act="start" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.02rem;color:#fff;border:none;cursor:pointer;padding:14px 26px;border-radius:999px;background:linear-gradient(135deg,#e23a3c,#a81a1c);box-shadow:0 6px 20px rgba(210,35,37,.36)">' + startLabel + ' →</button>'
      + (started ? '<button class="fg-ghost" data-act="reset" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:.88rem;color:#8694ad;background:transparent;border:1px solid #1e293b;cursor:pointer;padding:13px 20px;border-radius:999px">↺ Start over</button>' : '') + '</div></div>'
      + '<div class="fg-hero-visual">'
      + '<div class="fg-hero-anatomy" aria-hidden="true"><anatomy-hero-model data-src="models/male-full-body-ecorche-hero.glb" data-poster="images/hero-anatomy.webp"></anatomy-hero-model></div>'
      + '<div class="fg-hero-card" style="position:relative;z-index:2;flex:0 0 auto;width:264px;background:rgba(13,19,32,.82);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid #1e293b;border-radius:18px;padding:22px 24px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.55)">'
      + '<div class="fg-ring" style="position:relative;width:148px;height:148px;margin:0 auto 8px"><svg viewBox="0 0 120 120" style="width:148px;height:148px;transform:rotate(-90deg)"><circle cx="60" cy="60" r="52" fill="none" stroke="#1e293b" stroke-width="11"></circle><circle cx="60" cy="60" r="52" fill="none" stroke="#d22325" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + ringDash + '" style="transition:stroke-dasharray .6s"></circle></svg>'
      + '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><span class="fg-pct" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:min(2.6rem,46px);line-height:1;color:#fff">' + pct + '%</span></div></div>'
      + '<div style="font-size:.78rem;line-height:1.3;text-transform:uppercase;letter-spacing:.12em;color:#8694ad;font-weight:700;margin-bottom:10px">quizzes passed</div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.05rem;line-height:1.2;color:#fff">' + doneCount + ' / ' + total + ' modules passed</div>'
      + '<div style="color:#cbd5e1;font-size:.86rem;margin-top:6px">' + visitedCount + ' / ' + totalNotions + ' topics viewed</div>'
      + '<div style="color:#8694ad;font-size:.86rem;margin-top:2px">' + progressHint + '</div></div></div></div></section>'
      + '<section style="max-width:1120px;margin:0 auto;padding:34px 28px 64px">'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.5rem;line-height:1.2;display:flex;align-items:center;gap:10px;margin-bottom:22px"><span style="width:5px;height:1.25rem;background:#d22325;border-radius:3px"></span>The path · ' + totalNotions + ' topics</div>'
      + '<div style="display:flex;flex-direction:column;gap:14px">' + cards + '</div>'
      + att
      + '<p style="color:#8694ad;font-size:.82rem;margin:20px 2px 0;line-height:1.6">Guided training · New workers &nbsp;·&nbsp; Sources: CNESST (2023) · INSPQ. ' + (stockageRefuse ? 'This device is not saving your progress.' : 'Your progress is saved on this device.') + '</p>'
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

  /* ---------- app appreciation survey (before saving) ---------- */
  var STAR_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>';
  function starRow() {
    var r = state.appRating || 0, s = '';
    for (var i = 1; i <= 5; i++) { var on = i <= r; s += '<button type="button" class="fg-star' + (on ? ' on' : '') + '" data-star="' + i + '" aria-label="' + i + ' out of 5" aria-pressed="' + on + '">' + STAR_SVG + '</button>'; }
    return s;
  }
  function appSurveyBlock() {
    return '<div class="att-survey" style="margin:0 0 20px">'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px">Your opinion on the app</label>'
      + '<p style="color:#8694ad;font-size:.84rem;margin:0 0 12px">How do you find the app? <span style="opacity:.8">(optional)</span></p>'
      + '<div class="fg-stars" id="appStars" role="radiogroup" aria-label="App rating">' + starRow() + '</div>'
      + '<textarea id="appComment" rows="2" placeholder="Any remark about the app? (optional)" style="width:100%;background:#0d1320;border:1px solid #1e293b;border-radius:10px;padding:.6rem .8rem;color:#f1f5f9;font:inherit;font-size:.95rem;resize:vertical;min-height:40px;margin-top:12px">' + esc(state.appComment || '') + '</textarea>'
      + '</div>';
  }
  function setAppRating(n) {
    state.appRating = n; saveAppr();
    if (!app) return;
    app.querySelectorAll('#appStars .fg-star').forEach(function (b) { var v = +b.getAttribute('data-star'), on = v <= n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  }
  /* ---------- required (drawn) signature ---------- */
  function appSignBlock() {
    return '<div class="att-sign" style="margin:0 0 20px">'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">2</span> Sign your certificate</label>'
      + '<p style="color:#8694ad;font-size:.84rem;margin:0 0 10px">Draw your signature in the box with your finger, stylus or mouse.</p>'
      + '<div class="fg-sig-wrap" style="position:relative;background:#fff;border:1px solid #1e293b;border-radius:10px;overflow:hidden">'
      + '<canvas id="attSig" class="fg-sig" style="display:block;width:100%;height:150px;touch-action:none;cursor:crosshair"></canvas>'
      + '<span id="attSigPh" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:.95rem;font-style:italic;pointer-events:none">✍ Sign here</span>'
      + '</div>'
      + '<div style="display:flex;justify-content:flex-end;margin-top:8px"><button type="button" id="attSigClear" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.03em;font-size:.78rem;color:#8694ad;background:transparent;border:1px solid #1e293b;border-radius:999px;padding:7px 16px;cursor:pointer">↺ Clear</button></div>'
      + '</div>';
  }

  /* Une fois l'attestation reçue : passer de la formation à son propre poste. */
  function evalBlock() {
    return '<div style="margin-top:18px;background:#0d1320;border:1px solid #1e293b;border-radius:14px;padding:20px 22px"><h3 style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.25rem;color:#fff;margin:0 0 6px">What about your workstation?</h3>'
      + '<p style="color:#cbd5e1;margin:0 0 14px">Check off what matches your work. The self-assessment shows you what to improve.</p>'
      + '<a href="evaluation/index.en.html" style="display:inline-block;font-weight:700;color:#fff;background:#a81a1c;border-radius:10px;padding:12px 18px;text-decoration:none">Do my self-assessment →</a></div>';
  }
  function certBlock() {
    var receipt = attStatus(), recorded = attRecorded();
    var certDate = /^\d{4}-\d{2}-\d{2}$/.test(receipt.date || '') ? new Date(receipt.date + 'T12:00:00') : new Date();
    var d = certDate.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
    return '<div class="fg-att-details" style="margin-top:24px;position:relative;max-width:560px">' + attReceiptBlock()
      + '<div id="certDoc" style="background:#fff;color:#111;border-radius:14px;padding:32px 30px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.4)">'
      + '<img src="images/logo_roger.png" alt="Machines Roger International" style="height:50px;background:#000;border-radius:8px;padding:4px 6px;margin-bottom:14px">'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.06em;font-size:1.4rem;line-height:1.2;color:#d22325">TRAINING CERTIFICATE</div>'
      + '<div style="color:#555;font-size:.92rem;margin:4px 0 20px">Prevention of musculoskeletal disorders · Underground mine</div>'
      + '<div style="font-size:.74rem;text-transform:uppercase;letter-spacing:.14em;color:#888">Awarded to</div>'
      + '<div id="certName" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.6rem;color:#111;border-bottom:2px solid #d22325;display:inline-block;margin:8px auto 12px;padding:2px 18px 4px">' + (esc(state.certName) || '—') + '</div>'
      + '<div id="certSigBox" style="' + (state.sigData ? '' : 'display:none;') + 'margin:0 auto 14px"><img id="certSig" src="' + (state.sigData || '') + '" alt="Signature" style="height:52px;object-fit:contain;display:block;margin:0 auto"><div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.12em;color:#999;margin-top:2px">Signature</div></div>'
      + '<div style="display:flex;gap:26px;justify-content:center;flex-wrap:wrap;color:#333;font-size:.9rem;margin-bottom:14px"><span>5 modules passed</span><span>' + d + '</span></div>'
      + (receipt.signatureConfirmed ? '<p style="font-size:.75rem;color:#555">' + attText('Signature transmise au service de formation.', 'Signature received by the training service.') + '</p>' : '')
      + '<div style="font-weight:700;color:#111;font-size:.86rem">Machines Roger International</div></div>'
      + (recorded ? evalBlock() : '<div class="att-save" style="margin-top:22px;background:#0d1320;border:1px solid #1e293b;border-radius:14px;padding:20px 22px">'
      + '<div style="display:inline-flex;align-items:center;gap:8px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:1.05rem;line-height:1.2;color:#fff;margin-bottom:8px">📋 Save your training</div>'
      + '<p style="color:#8694ad;font-size:.88rem;margin:0 0 18px">Your completion must be <strong style="color:#cbd5e1">saved</strong> to be sent to Machines Roger International.</p>'
      + '<div class="att-emp" style="position:relative;margin:0 0 18px">'
      + '<label for="attName" style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">1</span> Pick your name from the list</label>'
      + '<input id="attName" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="empSugg" aria-describedby="empHint" placeholder="First and last name" value="' + esc(state.certName) + '" style="width:100%;background:#0d1320;border:1px solid #1e293b;border-radius:10px;padding:.7rem .9rem;color:#f1f5f9;font:inherit;font-size:1rem">'
      + '<div id="empSugg" class="emp-sugg" role="listbox" aria-label="Names found" hidden></div>'
      + '<p id="empHint" role="status" style="color:#8694ad;font-size:.82rem;margin:.5rem 0 0">Start typing your name, then pick it from the list.</p></div>'
      + appSignBlock()
      + '<details style="margin-bottom:20px"><summary style="cursor:pointer;padding:8px 0">' + attText('Donner un avis (facultatif)', 'Leave feedback (optional)') + '</summary>' + appSurveyBlock() + '</details>'
      + '<label style="display:flex;align-items:center;gap:9px;font-size:.82rem;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#e2e8f0;margin-bottom:8px"><span style="flex:0 0 auto;width:22px;height:22px;border-radius:50%;background:#d22325;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:.82rem;font-weight:800">3</span> Save your training</label>'
      + '<button class="fg-cta" data-act="save" id="attSave" disabled style="width:100%;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.05rem;color:#fff;background:linear-gradient(135deg,#047857,#065f46);border:none;border-radius:12px;padding:15px 24px;cursor:pointer;box-shadow:0 6px 18px rgba(16,185,129,.35);opacity:.5;transition:opacity .2s">✔ Send my certificate</button>'
      + '</div>')
      + '<div id="saveMsg" role="status" aria-live="polite" hidden style="margin-top:14px;border-radius:10px;padding:12px 14px;font-size:.92rem;font-weight:600;line-height:1.5"></div>'
      + '</div>';
  }

  /* Ce que la personne saura faire : affiché à l'ouverture de chaque module. */
  var OBJECTIFS = {
    comprendre: "By the end, you will know how to recognize an MSD and act at the first discomfort.",
    charge: "By the end, you will know how to rate your effort and reduce muscle fatigue.",
    sommeil: "By the end, you will know how to protect your sleep, even after a night shift.",
    hygiene: "By the end, you will know which habits help you recover.",
    reflexes: "By the end, you will know how to position yourself to lift a load, and who to tell about a discomfort."
  };
  /* ---------------- RENDU : LECTEUR ---------------- */
  function renderViewer() {
    var st = steps();
    var cur = st[state.idx] || st[0];
    var m = cur.module, notionCount = m.notions.length;
    var kicker, counter, barPct, title, body = '';
    if (cur.kind === 'notion') {
      kicker = 'Topic ' + (cur.ni + 1) + ' of ' + notionCount;
      counter = (cur.ni + 1) + ' / ' + notionCount;
      barPct = Math.round((cur.ni + 1) / (notionCount + 1) * 100);
      title = cur.notion.title;
      body = (cur.ni === 0 && OBJECTIFS[m.id] ? '<p class="fg-objectif">🎯 ' + esc(OBJECTIFS[m.id]) + '</p>' : '')
        + (cur.notion.custom ? renderCustom(cur.notion) : renderGeneric(cur.notion));
    } else {
      kicker = 'Module quiz'; counter = 'Quiz'; barPct = 100; title = 'Quiz · ' + m.title;
      body = renderQuiz(m);
    }
    var last = state.idx >= st.length - 1;
    var nextLabel, nextBg;
    if (cur.kind === 'quiz') {
      var sc = moduleScore(m);
      nextLabel = state.vientDeFinir ? 'Continue to my certificate →' : last ? 'Finish →' : 'Next module →';
      nextBg = sc.passed ? 'linear-gradient(135deg,#047857,#065f46)' : 'linear-gradient(135deg,#e23a3c,#a81a1c)';
    } else { nextLabel = 'Next →'; nextBg = 'linear-gradient(135deg,#e23a3c,#a81a1c)'; }
    var prevDis = state.idx <= 0;

    return '<div><div class="fg-barre-fixe" style="z-index:30;background:rgba(13,19,32,.94);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid #1e293b">'
      + '<div class="fg-barre" style="max-width:880px;margin:0 auto;padding:11px 28px;display:flex;align-items:center;gap:16px;justify-content:space-between">'
      + '<button class="fg-nav" data-act="goSommaire" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.03em;font-size:.8rem;color:#8694ad;background:none;border:1px solid #1e293b;border-radius:999px;padding:7px 15px;cursor:pointer;white-space:nowrap;flex:0 0 auto">☰ Contents</button>'
      + '<div class="fg-barre-t" style="flex:1 1 auto;text-align:center;min-width:0"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:.74rem;color:#ef5a5c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Module ' + m.num + ' · ' + esc(m.title) + '</div></div>'
      + '<div style="flex:0 0 auto;display:flex;align-items:center;gap:12px">'
      + '<div id="fg-timer" title="Time spent in the training" style="display:inline-flex;align-items:center;gap:6px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.82rem;color:#8694ad;white-space:nowrap;font-variant-numeric:tabular-nums"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="opacity:.7"><circle cx="12" cy="12" r="9"></circle><path d="M12 7.5V12l3 1.8"></path></svg><span data-timer>' + fmtClock(liveTotalMs()) + '</span></div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.82rem;color:#8694ad;white-space:nowrap">' + counter + '</div></div></div>'
      + '<div style="height:4px;background:#0a0e17"><div style="height:100%;width:' + barPct + '%;background:linear-gradient(90deg,#e23a3c,#ef5a5c);transition:width .4s"></div></div></div>'
      + '<main style="max-width:880px;margin:0 auto;padding:30px clamp(16px,5vw,28px) 40px;min-height:50vh">'
      + '<div style="display:inline-flex;align-items:center;gap:9px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.1em;text-transform:uppercase;font-size:.84rem;color:#ef5a5c;margin-bottom:10px"><span style="width:7px;height:7px;border-radius:50%;background:#d22325;box-shadow:0 0 8px rgba(210,35,37,.9)"></span>' + kicker + '</div>'
      + '<h1 id="fgTitre" tabindex="-1" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.01em;line-height:1.05;font-size:clamp(1.9rem,4vw,2.7rem);margin:0 0 22px;color:#fff">' + esc(title) + '</h1>'
      + body
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:40px;padding-top:22px;border-top:1px solid #1e293b">'
      + '<button class="fg-nav" data-act="prev"' + (prevDis ? ' disabled' : '') + ' style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.9rem;color:' + (prevDis ? '#475569' : '#8694ad') + ';background:none;border:1px solid #1e293b;border-radius:999px;padding:11px 20px;cursor:' + (prevDis ? 'not-allowed' : 'pointer') + '">← Previous</button>'
      + '<button class="fg-cta" data-act="next" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.95rem;color:#fff;background:' + nextBg + ';border:none;border-radius:999px;padding:12px 24px;cursor:pointer">' + nextLabel + '</button></div></main></div>';
  }

  function renderGeneric(n) { return renderExtra(n); }

  /* Slide written in the page (diapos.js): a picture without words and real text, readable on a phone and by a screen reader.
     If diapos.js is missing (page kept from an older version), the lesson's message still shows. */
  function diapo(n) {
    return (window.TMSDiapos && window.TMSDiapos.html(n.id, 'en')) || '<div class="fg-kb"><p class="lead">' + esc(n.intro) + '</p><ul class="plainlist">'
      + (n.points || n.cards || []).map(function (p) { return '<li>' + esc(p.title) + ': ' + esc(p.text) + '</li>'; }).join('') + '</ul></div>';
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
    return '<div style="margin-top:26px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.35rem;line-height:1.2;color:#ef5a5c;display:flex;align-items:baseline;gap:0 10px;flex-wrap:wrap;margin-bottom:8px">Perceived exertion scale <span style="font-size:.92rem;color:#8694ad;letter-spacing:.02em">(adapted from Borg)</span></div>'
      + '<p style="color:#9aa7bd;font-size:.96rem;margin:0 0 16px">Pick a level: you will see what it means at work, and what to do.</p>'
      + '<div style="display:flex;gap:clamp(8px,2vw,14px);align-items:stretch"><div style="flex:0 0 auto;display:flex;flex-direction:column;align-items:center;width:clamp(58px,14vw,78px)"><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:.72rem;color:#34d399;text-align:center;line-height:1.2;margin-bottom:6px">Low<br>intensity</span><span style="flex:1 1 auto;width:9px;border-radius:999px;background:linear-gradient(#22c55e,#86c531 32%,#f9d423 40%,#eab308 51%,#f97316 60%,#f76b1c 70%,#ef4444 78%,#c81e1e)"></span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;font-size:.72rem;color:#ef4444;text-align:center;line-height:1.2;margin-top:6px">High<br>intensity</span></div>'
      + '<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:7px">' + rows + (state.borgSel == null ? BORG_DETAIL + '</div>' : '') + '</div></div></div>';
  }
  function borgDetail() {
    if (state.borgSel == null) return '';
    var l = BORG_LEVELS[state.borgSel], z = borgZone(state.borgSel);
    return '<div style="border-radius:14px;border:1px solid #1e293b;background:rgba(13,19,32,.6);overflow:hidden">'
      + '<div style="display:flex;align-items:center;gap:14px;padding:15px 18px;border-bottom:1px solid #1e293b"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.6rem;color:#0a0e17;background:' + l.badge + '">' + l.num + '</span>'
      + '<div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:1.15rem;line-height:1.2;color:#fff">' + esc(l.name) + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.78rem;color:' + z.color + '">' + z.label + '</div></div></div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:1px;background:#1e293b">'
      + '<div style="background:#0a0e17;padding:14px 18px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.78rem;color:#8694ad;margin-bottom:5px">At work</div><p style="color:#dbe3ee;font-size:.95rem;margin:0">' + esc(z.work) + '</p></div>'
      + '<div style="background:#0a0e17;padding:14px 18px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.78rem;color:' + z.color + ';margin-bottom:5px">What to do</div><p style="color:#dbe3ee;font-size:.95rem;margin:0">' + esc(z.action) + '</p></div></div></div>';
  }

  function fatigueWidget() {
    var rows = FATIGUE.map(function (r) {
      return '<div class="fg-fat-cause" style="grid-column:1;display:flex;align-items:center;gap:14px;background:#0c111b;border:1px solid #1e293b;border-radius:12px;padding:14px 16px"><span style="flex:0 0 auto;width:46px;height:46px;display:flex;align-items:center;justify-content:center;color:' + r.color + ';background:rgba(255,255,255,.04);border:1px solid #283449;clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg(r.icon, 2.1, 20) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.02rem;color:#fff;line-height:1.2">' + esc(r.cause) + '</span></div>'
        + '<div class="fg-fat-fleche" style="grid-column:2;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg('<path d="M6 5l7 7-7 7"></path><path d="M13 5l7 7-7 7" opacity=".5"></path>', 2.6, 26) + '</div>'
        + '<div class="fg-fat-effet" style="grid-column:3;display:flex;align-items:center;background:#0c111b;border:1px solid #1e293b;border-radius:12px;padding:14px 16px"><span style="color:#cbd5e1;font-size:.94rem">' + esc(r.effect) + '</span></div>';
    }).join('');
    return '<div style="margin-top:26px"><div style="display:flex;align-items:center;gap:14px;background:#0d1320;border:1px solid rgba(210,35,37,.4);border-radius:12px;padding:14px 18px;margin-bottom:20px"><span style="flex:0 0 auto;width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:#ef5a5c;background:rgba(210,35,37,.12);border:1px solid rgba(210,35,37,.4);clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg('<line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2.3, 18) + '</span><span style="color:#dbe3ee;font-size:.98rem">Muscle fatigue leads to an <strong style="color:#ef5a5c">increased risk of injury</strong>.</span></div>'
      + '<strong style="color:#fff;display:block;margin-bottom:12px">Three consequences follow one another:</strong>'
      + '<div class="fg-fat" style="display:grid;grid-template-columns:1fr 44px 1fr;gap:14px 10px;align-items:stretch">'
      + '<div class="fg-fat-tete" style="grid-column:1;display:flex"><div style="flex:1;text-align:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.92rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);padding:9px 0;clip-path:polygon(0 0,100% 0,92% 50%,100% 100%,0 100%)">Cause</div></div><div class="fg-fat-tete" style="grid-column:2"></div><div class="fg-fat-tete" style="grid-column:3;display:flex"><div style="flex:1;text-align:center;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.1em;font-size:.92rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);padding:9px 0;clip-path:polygon(8% 0,100% 0,100% 100%,8% 100%,0 50%)">Effect</div></div>'
      + rows + '</div>'
      + '<div style="display:flex;align-items:center;gap:14px;background:#0d1320;border:1px solid rgba(210,35,37,.4);border-radius:12px;padding:14px 18px;margin-top:20px"><span style="flex:0 0 auto;width:38px;height:38px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)">' + svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1h6c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"></path>', 2.2, 18) + '</span><span style="color:#dbe3ee;font-size:.98rem"><strong style="color:#fff">Acting early</strong> lets you preserve your abilities, <strong style="color:#ef5a5c">reduce the risk of injury</strong> and protect your long-term health.</span></div></div>';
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
    var load = balanceCol('What increases the load', BALANCE.load, '#ef5a5c', '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c1 3-1.5 4-1.5 6.5A4 4 0 0 0 14 12c.3-1 .2-1.8-.2-2.8 1.8.9 3.2 2.9 3.2 5.3a5 5 0 1 1-10 0c0-3.6 3.5-5 5.2-12.5z"></path></svg>', 'rgba(210,35,37,.16)', 'rgba(210,35,37,.4)');
    var rest = balanceCol('What helps you recover', BALANCE.restore, '#34d399', svg('<path d="M3 12h3l2 5 4-10 2 5h4"></path>', 2.3, 24), 'rgba(16,185,129,.16)', 'rgba(16,185,129,.4)');
    return '<div style="margin-top:24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px">' + load + rest + '</div>';
  }

  function sommeilWidget() {
    function card(ic, t, p) { return '<div style="border:1px solid #1e293b;border-radius:14px;background:rgba(13,19,32,.6);padding:20px"><div style="display:flex;align-items:center;gap:14px;border-bottom:1px solid #1e293b;padding-bottom:13px;margin-bottom:13px"><span style="flex:0 0 auto;width:46px;height:46px;border-radius:50%;background:#d22325;display:flex;align-items:center;justify-content:center;color:#fff">' + svg(ic, 2.2, 22) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.2rem;color:#fff;line-height:1.05">' + t + '</span></div><p style="color:#cbd5e1;font-size:1rem;margin:0">' + p + '</p></div>'; }
    return '<div style="margin-top:24px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:.86rem;color:#ef5a5c;margin-bottom:6px">The #1 repairer</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02;margin-bottom:20px">While you sleep, your body repairs itself</div>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:16px">'
      + card('<path d="M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2 2.5-2.5z"></path>', 'The body repairs itself', 'Your muscles and joints recover mainly while you sleep.')
      + card('<path d="M9 12h6"></path><path d="M10 8H7a4 4 0 0 0 0 8h3"></path><path d="M14 8h3a4 4 0 0 1 0 8h-3"></path>', 'Fewer injuries', "When you're short on sleep, the risk of an accident and a wrong move rises sharply.")
      + card('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 'Alertness', "Awake for 17 h straight, your alertness is equivalent to a blood alcohol level of 0.05.")
      + '</div>'
      + '<div style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;gap:16px 22px;background:linear-gradient(120deg,rgba(210,35,37,.16),rgba(210,35,37,.06));border:1px solid rgba(210,35,37,.45);border-radius:14px;padding:16px 20px"><div style="display:flex;align-items:center;gap:14px;flex:1 1 360px"><span style="flex:0 0 auto;width:42px;height:42px;border-radius:50%;background:#d22325;display:flex;align-items:center;justify-content:center;color:#fff">' + svg('<rect x="2" y="7" width="16" height="10" rx="2"></rect><line x1="22" y1="11" x2="22" y2="13"></line>', 2.2, 20) + '</span><div><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:1.18rem;display:block;line-height:1.2;color:#fff">Fatigue can\'t be made up</span><span style="display:block;color:#cbd5e1;font-size:.95rem">with a sleep-in: it builds up like a debt.</span></div></div>'
      + '<div style="display:flex;align-items:center;gap:12px;border-left:1px solid rgba(210,35,37,.4);padding-left:20px"><span style="flex:0 0 auto;width:42px;height:42px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid #283449;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg('<rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>', 2.2, 20) + '</span><div style="color:#fff;font-size:1rem;line-height:1.2">Aim for <b style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.3rem;color:#ef5a5c">7 to 9 h</b><span style="display:block;color:#cbd5e1;font-size:.92rem">per 24 h.</span></div></div></div></div>';
  }

  function nuitWidget() {
    var cards = NUIT.map(function (c) {
      return '<div style="border:1px solid #1e293b;border-radius:14px;background:rgba(13,19,32,.6);padding:18px 18px 20px"><div style="display:flex;align-items:center;gap:13px;border-bottom:1px solid #1e293b;padding-bottom:12px;margin-bottom:12px"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:50%;background:#0c0f17;border:1px solid #283449;display:flex;align-items:center;justify-content:center;color:#ef5a5c">' + svg(c.icon, 2.1, 21) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.12rem;color:#fff;line-height:1.05">' + esc(c.title) + '</span></div><p style="color:#cbd5e1;font-size:.97rem;margin:0">' + esc(c.text) + '</p></div>';
    }).join('');
    return '<div style="margin-top:24px"><div style="display:flex;align-items:center;gap:14px;margin-bottom:6px"><span style="flex:0 0 auto;color:#fff"><svg width="34" height="34" viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"></path></svg></span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02">Sleeping by day, working by night</span></div>'
      + '<p style="color:#9aa7bd;font-size:1.02rem;margin:0 0 20px;max-width:680px">The body doesn\'t naturally like sleeping during the day. These habits help you recover better between shifts.</p>'
      + '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px">' + cards + '</div></div>';
  }

  function leviersWidget(which) {
    var g = LEVIERS[which];
    var cards = g.cards.map(function (card) {
      var rows = card.rows.map(function (row) {
        return '<div style="display:flex;align-items:center;gap:15px;padding:14px 0;border-bottom:1px solid rgba(255,255,255,.05)"><span style="flex:0 0 auto;width:46px;height:46px;border-radius:50%;border:1.5px solid rgba(210,35,37,.55);display:flex;align-items:center;justify-content:center;color:#fff">' + svg(row.icon, 2, 22) + '</span><span style="flex:0 0 auto;width:2px;height:38px;background:#d22325;border-radius:2px"></span><span style="color:#9aa7bd;font-size:.97rem"><b style="color:#fff;font-weight:700">' + esc(row.bold) + ':</b> ' + esc(row.text) + '</span></div>';
      }).join('');
      return '<div style="border:1px solid rgba(210,35,37,.4);border-radius:16px;overflow:hidden;background:rgba(13,19,32,.5)"><div style="display:flex;align-items:center;gap:14px;background:linear-gradient(90deg,#d22325,#a81a1c);padding:14px 18px"><span style="flex:0 0 auto;width:44px;height:44px;border-radius:50%;background:#0a0e17;display:flex;align-items:center;justify-content:center;color:#fff">' + svg(card.icon, 2, 22) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.02em;font-size:1.4rem;color:#fff;line-height:1">' + esc(card.title) + '</span></div><div style="padding:8px 18px 14px">' + rows + '</div></div>';
    }).join('');
    return '<div style="margin-top:24px"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.12em;font-size:.86rem;color:#ef5a5c;margin-bottom:4px">' + esc(g.kicker) + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.005em;font-size:clamp(1.6rem,3.2vw,2.2rem);color:#fff;line-height:1.02;margin-bottom:20px">' + esc(g.title) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px">' + cards + '</div></div>';
  }

  /* ---------- Module 1 : notions « base de connaissances » ---------- */
  function renderCustom(n) {
    if (n.custom === 'cSource') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>Start by reducing the effort.</strong> Then organize the work. Last, take care of your movements.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>1. Reduce the effort</h4><ul class="plainlist"><li>Use a mechanical aid whenever you can</li><li>Carry less at a time</li><li>Work in pairs for bulky objects</li><li>Position the work between your hips and your shoulders</li></ul></div>'
      + '<div class="card"><h4>2. Organize the work</h4><ul class="plainlist"><li>Clear the space before you start</li><li>Keep the gear you use often within reach</li><li>Alternate tasks</li></ul></div>'
      + '<div class="card"><h4>3. Take care of your movements</h4><ul class="plainlist"><li>Keep the load close to your body</li><li>Bend your knees</li><li>Pivot with your feet, never with your trunk</li></ul></div>'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>Example: rods or hoses to move</h4><ul class="plainlist"><li>Is there a mechanical aid? Use it</li><li>If not, carry less at a time or ask for help</li><li>Only then: load close to your body, knees bent</li></ul></div>' + '</div></div>';
    if (n.custom === 'cPousser') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>Push a heavy load, don\'t pull it.</strong> Your body weight does the work.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>When you push</h4><ul class="plainlist"><li>You use your body weight</li><li>Your back stays in a neutral position</li></ul></div>'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>When you pull</h4><ul class="plainlist"><li>Your shoulders work harder</li><li>So does your lower back</li></ul></div>' + '</div></div>';
    if (n.custom === 'cSignaler') return '<div class="fg-kb"><div class="alert"><div class="i" aria-hidden="true">' + svg('<path d="M3 11l18-7v18L3 13v-2z"></path><path d="M11.6 16.8a3 3 0 11-5.8-1.6"></path>', 2, 22) + '</div><div><strong>A discomfort that keeps coming back isn\'t a weakness to hide.</strong> It\'s information to share fast.</div></div><div class="grid g2" style="margin-top:18px">'
      + '<div class="card" style="border-color:rgba(210,35,37,.4)"><h4>Why report early</h4><ul class="plainlist"><li>An MSD caught early is easier to treat</li><li>The workstation or the task can be adjusted</li><li>It lowers the risk of it becoming chronic</li><li>Your report protects your co-workers</li></ul></div>'
      + '<div class="card green" style="border-color:rgba(16,185,129,.4)"><h4>Who to talk to</h4><ul class="plainlist"><li>Your immediate supervisor, first</li><li>The health and safety advisor or committee</li><li>The on-site first-aiders if needed</li><li>Don\'t wait for it to get worse</li></ul></div>' + '</div></div>';
    if (n.custom === 'cIntro') return '<div class="fg-kb"><p class="lead">A musculoskeletal disorder (MSD) is an injury to the <strong>muscles</strong>, <strong>tendons</strong>, <strong>nerves</strong>, <strong>ligaments</strong> or <strong>joints</strong>. Work causes it or makes it worse.</p><p class="lead">It rarely comes from a single accident: it <strong style="color:var(--accent-l)">sets in gradually</strong>. Repeated movements, efforts and postures add up. Your body <strong>no longer recovers enough</strong>.</p><p class="lead">It starts with simple <strong style="color:var(--accent-l)">discomfort</strong>. It can end in <strong style="color:var(--accent-l)">lasting injury</strong>.</p><div class="alert"><div class="i">' + svg('<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2, 22) + '</div><div>An MSD has no single cause: effort, posture, repetition, fatigue and environment add up. Acting at the very first discomfort helps keep the problem from setting in.</div></div></div>';
    if (n.custom === 'cTypes') return '<div class="fg-kb"><p class="lead">The most common forms of MSD in workers. <strong style="color:var(--accent-l)">The lower back is by far the most affected area.</strong></p><div class="icards tms-c">'
      + '<article class="imgcard fg-typecard" data-type="lombalgie" role="button" tabindex="0" aria-label="View details: Low-back pain" style="cursor:pointer;border:2px solid #d22325;box-shadow:0 0 0 4px rgba(210,35,37,.16),0 14px 38px rgba(0,0,0,.45)"><div style="position:absolute;top:.65rem;left:.65rem;z-index:3;background:linear-gradient(135deg,#e23a3c,#a81a1c);color:#fff;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.72rem;padding:.28rem .6rem;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.4)">★ Most common</div><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_lombalgie.jpeg" alt="Low-back pain" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4 style="color:#ef5a5c">Low-back pain</h4><p>Pain in the lower back: <strong style="color:#e2e8f0">the most affected area</strong> in workers.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="tendinite" role="button" tabindex="0" aria-label="View details: Tendinitis" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_tendinite.jpeg" alt="Tendinitis" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Tendinitis</h4><p>Inflammation of a tendon: shoulder, elbow, wrist.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="bursite" role="button" tabindex="0" aria-label="View details: Bursitis" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_bursite.jpeg" alt="Bursitis" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Bursitis</h4><p>Inflammation of the small cushions in the joints: knees, shoulders.</p></div></article>'
      + '<article class="imgcard fg-typecard" data-type="carpien" role="button" tabindex="0" aria-label="View details: Carpal tunnel" style="cursor:pointer"><div class="media" style="height:220px;background:#0a0e17"><img src="images/tms_carpien.jpeg" alt="Carpal tunnel syndrome" loading="lazy" decoding="async" style="object-fit:contain;display:block"></div><div class="body"><h4>Carpal tunnel syndrome</h4><p>A nerve is squeezed at the wrist: the median nerve.</p></div></article></div></div>';
    if (n.custom === 'cZones') return renderZones();
    if (n.custom === 'cFacteurs') return renderFacteurs();
    if (n.custom === 'cEvolution') return renderEvolution();
    return '';
  }

  var ZONE_FICHES = [
    { z: 'cou', nom: 'Neck', icone: '🧣', img: 'images/zone_cou.jpeg',
      tms: ['Neck pain (cervicalgia)', 'Neck tension', 'Headaches that start in the neck'],
      desc: "Your neck carries your head all day. Every time you tilt it forward, its muscles work much harder.",
      conseils: ["Work between hip and shoulder height: it takes strain off your neck.", "Release your neck with short, regular movements.", "Keep your head in line rather than twisted to the side."] },
    { z: 'epaules', nom: 'Shoulders', icone: '💪', img: 'images/zone_epaules.jpeg',
      tms: ['Shoulder tendinitis (rotator cuff)', 'Bursitis', 'Frozen shoulder (capsulitis)'],
      desc: "Your shoulder moves in every direction, but it is not very stable. Working with your arms raised or away from your body quickly wears its tendons.",
      conseils: ["Work with your elbows close to your body.", "Keep the work surface below shoulder level.", "Alternate tasks that require working with raised arms."] },
    { z: 'haut-dos', nom: 'Upper back', icone: '🦴', img: 'images/zone_dos.jpeg',
      tms: ['Mid-back pain', 'Tension between the shoulder blades'],
      desc: "Your upper back strains when you bend over or work with your arms forward. First warning sign: it pulls between the shoulder blades.",
      conseils: ["Adjust the height of the work surface.", "Open your shoulders and vary your posture regularly.", "Bring the task closer so you don't work with outstretched arms."] },
    { z: 'bas-dos', nom: 'Lower back', icone: '🦴', img: 'images/zone_dos.jpeg',
      tms: ['Low-back pain', 'Herniated disc', 'Sciatica'],
      desc: "Your lower back is the area most affected by MSDs. Your discs take enormous pressure as soon as you bend or twist with a load.",
      conseils: ["Bend your knees and keep the load close to your body.", "Pivot with your feet rather than your trunk.", "Use the mechanical aids available."] },
    { z: 'coudes', nom: 'Elbows', icone: '🦾', img: 'images/zone_coudes.jpeg',
      tms: ['Tennis elbow (lateral epicondylitis)', 'Medial epicondylitis (inner elbow)'],
      desc: "Your elbows flare up when you grip, screw and twist repeatedly. This is the well-known tennis elbow.",
      conseils: ["Reduce your gripping force with better tools.", "Avoid repeated wrist rotations under effort.", "Take breaks before the burning sensation sets in."] },
    { z: 'poignets-mains', nom: 'Wrists / hands', icone: '✋', img: 'images/zone_poignets.jpeg',
      tms: ['Carpal tunnel syndrome', "Thumb tendinitis (De Quervain)", 'Hand-arm vibration (white fingers)'],
      desc: "In your wrist, tendons and a nerve go through a narrow tunnel. Repeated movements, pinch grips, vibration and cold quickly add up.",
      conseils: ["Keep your wrist aligned with your forearm.", "Alternate hands and types of grip.", "Report tingling and night numbness early."] },
    { z: 'genoux', nom: 'Knees', icone: '🦵', img: 'images/zone_genoux.jpeg',
      tms: ['Knee bursitis', 'Meniscus injury', 'Kneecap pain (patellofemoral syndrome)'],
      desc: "Your knees aren't made to lean on. Working on your knees or squatting often wears them down.",
      conseils: ["Wear knee pads suited to your job.", "Use a mat or a low bench.", "Stand up and stretch your legs often."] },
    { z: 'chevilles-pieds', nom: 'Ankles / feet', icone: '🦶', img: '',
      tms: ['Achilles tendinitis', 'Pain under the foot (plantar fasciitis)', 'Recurring sprains'],
      desc: "Your feet and Achilles tendon get tired when you stand on hard floors. An uneven or slippery floor adds missteps.",
      conseils: ["Wear cushioned work shoes suited to the job.", "Keep walkways flat and clear."] }
  ];
  function zoneByKey(k) { for (var i = 0; i < ZONE_FICHES.length; i++) { if (ZONE_FICHES[i].z === k) return ZONE_FICHES[i]; } return null; }
  function clearZoneActive() { app.querySelectorAll('.fg-zone-chip.active, .hotspot3d.h3-open').forEach(function (o) { o.classList.remove('active'); o.classList.remove('h3-open'); }); }
  function updateZonesProgress() {
    var el = document.getElementById('fgZoneProg'); if (!el) return;
    var n = 0; ZONE_FICHES.forEach(function (z) { if (state.zonesVues.indexOf(z.z) >= 0) n++; });
    var all = n >= ZONE_FICHES.length;
    el.textContent = all ? ('✓ All areas viewed (' + n + '/' + ZONE_FICHES.length + ')') : (n + ' / ' + ZONE_FICHES.length + ' areas viewed');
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
      + '<button type="button" class="zf-close" aria-label="Close the card">✕</button>'
      + (z.img ? '<img src="' + z.img + '" alt="' + esc(z.nom) + '" class="zf-img" loading="lazy" decoding="async">' : '')
      + '<div class="zf-body"><h4 class="zf-title">' + z.icone + ' ' + esc(z.nom) + '</h4>'
      + '<div class="zf-tms">' + z.tms.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>'
      + '<p class="zf-desc">' + esc(z.desc) + '</p>'
      + '<p class="zf-h">Good reflexes</p><ul class="zf-list">' + z.conseils.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div></div>';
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

  /* MSD TYPE cards — same details as the knowledge base, reuse the zone modal (#zoneFiche) so they are clickable here too. */
  var TYPE_FICHES = {
    lombalgie: { title: 'Low-back pain', img: 'images/tms_lombalgie.jpeg', desc: "A lower-back problem affecting the lumbar vertebrae, the discs and the muscles. It's the most common musculoskeletal disorder in the workplace.", risk: ['Handling heavy loads', 'Repeated bending and twisting of the trunk', 'Prolonged leaning or sitting postures', 'Whole-body vibration'], prev: ['Bend your knees, back in its natural position', 'Keep the load close to your body', "Don't twist your trunk while lifting", 'Use a mechanical aid or ask for help'] },
    tendinite: { title: 'Tendinitis', img: 'images/tms_tendinite.jpeg', desc: "Inflammation of a tendon, most often in the shoulder, elbow or wrist. It shows up when the tendon is overworked without enough recovery.", risk: ['Repetitive movements', 'Intense or prolonged effort', 'Frequent gripping and clamping', 'Tool vibration'], prev: ['Adjust the tool and the working height', 'Alternate your tasks and movements', 'Take micro-breaks', 'Warm up before effort'] },
    bursite: { title: 'Bursitis', img: 'images/tms_bursite.jpeg', desc: "Inflammation of the bursae, the small cushions that absorb shock in the joints. Common in the knees and shoulders.", risk: ['Prolonged kneeling', 'Repeated pressure and rubbing', 'Direct impacts or pressure', 'Working with arms raised'], prev: ['Wear knee pads', 'Vary your postures regularly', 'Avoid prolonged pressure', 'Set up a support under your knees'] },
    carpien: { title: 'Carpal tunnel', img: 'images/tms_carpien.jpeg', desc: "Compression of the median nerve in the wrist. Causes numbness, tingling and loss of strength in the hand.", risk: ['Repetitive wrist movements', 'Gripping hard with your hand', 'Wrist bent for a long time', 'Tool vibration'], prev: ['Keep your wrist straight', 'Use ergonomic tools', 'Reduce your gripping force', 'Take breaks and stretches'] }
  };
  /* The type fiche has its OWN persistent container: type cards live in the
     "types" notion, where the zone modal isn't rendered. */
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
      + '<button type="button" class="zf-close" aria-label="Close">✕</button>'
      + '<img src="' + t.img + '" alt="' + esc(t.title) + '" class="zf-img" loading="lazy" decoding="async">'
      + '<div class="zf-body"><h4 class="zf-title">' + esc(t.title) + '</h4>'
      + '<div class="zf-tms"><span>Type of MSD</span></div>'
      + '<p class="zf-desc">' + esc(t.desc) + '</p>'
      + '<p class="zf-h">Risk factors</p><ul class="zf-list">' + t.risk.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
      + '<p class="zf-h">Prevention</p><ul class="zf-list">' + t.prev.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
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
      ['h3-t', 'cou', '0 1.45 0.08', '0 0 1', 'Neck', 'Neck pain · Neck tension', 'cou'],
      ['h3-l', 'ep', '-0.18 1.37 0.05', '0 0 1', 'Shoulders', 'Rotator cuff tendinitis · Bursitis', 'epaules'],
      ['h3-r', 'hd', '0 1.20 -0.10', '0 0 -1', 'Upper back', 'Mid-back pain · Tension between the shoulder blades', 'haut-dos'],
      ['h3-r', 'bd', '0 0.97 -0.12', '0 0 -1', 'Lower back', 'Low-back pain · Herniated disc', 'bas-dos'],
      ['h3-l', 'co', '-0.21 1.02 0', '0 0 1', 'Elbows', 'Lateral epicondylitis · Medial epicondylitis', 'coudes'],
      ['h3-l', 'po', '-0.22 0.80 0.02', '0 0 1', 'Wrists / hands', 'Carpal tunnel syndrome · De Quervain', 'poignets-mains'],
      ['h3-r', 'ge', '0.10 0.46 0.10', '0 0 1', 'Knees', 'Knee bursitis · Meniscus', 'genoux'],
      ['h3-r', 'ch', '0.10 0.08 0.08', '0 0 1', 'Ankles / feet', "Achilles tendinitis · Plantar fasciitis", 'chevilles-pieds']
    ].map(function (h, i) {
      return '<button class="hotspot3d ' + h[0] + (state.zonesVues.indexOf(h[6]) >= 0 ? ' vu' : '') + '" slot="hotspot-' + i + '" data-position="' + h[2] + '" data-normal="' + h[3] + '" data-zone="' + h[6] + '"><span class="h3-card"><b>' + esc(h[4]) + '</b><i>' + esc(h[5]) + '</i></span></button>';
    }).join('');
    var LAYER_LABELS = { Muscles: 'Muscles', Os: 'Bones', Articulations: 'Joints', Nerfs: 'Nerves' };
    var layers = ['Muscles', 'Os', 'Articulations', 'Nerfs'].map(function (mat) {
      var l = state.layers[mat];
      return '<div class="cl-row ' + (l.on ? 'on' : '') + '" data-mat="' + mat + '"><button class="cl-tog" type="button" aria-pressed="' + (l.on ? 'true' : 'false') + '" data-layer-toggle="' + mat + '" aria-label="Show or hide: ' + LAYER_LABELS[mat] + '"></button><span class="cl-name">' + LAYER_LABELS[mat] + '</span><input class="cl-op" type="range" min="0" max="100" value="' + l.op + '" data-layer-op="' + mat + '" aria-label="Opacity: ' + LAYER_LABELS[mat] + '"></div>';
    }).join('');
    var chips = ZONE_FICHES.map(function (z) {
      var vu = state.zonesVues.indexOf(z.z) >= 0;
      return '<button type="button" class="fg-zone-chip' + (vu ? ' vu' : '') + '" data-zone="' + z.z + '"><span class="zc-ico">' + z.icone + '</span>' + esc(z.nom) + '<span class="zc-check" aria-hidden="true">✓</span></button>';
    }).join('');
    return '<div class="fg-kb"><p class="lead">Underground, the most exposed areas range from the neck to the ankles. <strong style="color:#e2e8f0">Rotate the 3D model</strong> and display the structures (muscles, bones, joints, nerves):</p>'
      + '<p class="corps-3d-etat" id="corps3dEtat" role="status">Loading the 3D model…</p><div class="corps-3d"><model-viewer id="corps3d" src="' + MODEL_SRC + '" loading="eager" reveal="auto" alt="3D anatomical model: rotate it to explore the at-risk areas" camera-controls touch-action="pan-y" interaction-prompt="none" auto-rotate environment-image="neutral" tone-mapping="aces" shadow-intensity="0.85" shadow-softness="0.75" exposure="1.05" min-camera-orbit="auto 20deg auto" max-camera-orbit="auto 160deg auto" style="width:100%;max-width:560px;height:min(64vh,560px)">' + hot + '</model-viewer>'
      + '<div class="corps-layers" role="group" aria-label="Body structures to display"><p class="cl-title">Structures</p>' + layers + '</div>'
      + '<p class="corps-3d-note corps-3d-note-lg">Rotate the body, display the structures, then <strong>pick an area</strong> to open its card.</p></div>'
      + '<div class="fg-zone-pick"><p class="fg-zone-pick-t">The most affected body areas: pick an area to see the frequent MSDs and the good reflexes. <span class="fg-zone-prog" id="fgZoneProg"></span></p><div class="fg-zone-chips">' + chips + '</div></div>'
      + '<div id="zoneFiche" class="zfm-overlay" hidden></div>'
      + '</div>';
  }

  function renderFacteurs() {
    function fam(num, t, li) { return '<div style="border:2px solid rgba(210,35,37,.5);border-radius:14px;padding:18px 18px 16px;background:rgba(20,28,42,.5)"><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.8rem;color:#ef5a5c;text-align:center;line-height:1">' + num + '</div><div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:1.05rem;line-height:1.2;color:#fff;text-align:center;margin:.35rem 0 .9rem">' + t + '</div><ul style="margin:0;padding-left:1.1rem;color:#cbd5e1;font-size:.92rem;line-height:1.7">' + li + '</ul></div>'; }
    return '<div class="fg-kb"><p class="lead">In workers, the risk comes mainly from the <strong style="color:#e2e8f0">task</strong>, the <strong style="color:#e2e8f0">body</strong> and the <strong style="color:#e2e8f0">immediate environment</strong>. We distinguish three groups, which add up:</p>'
      + '<div class="fg-facteurs">'
      + '<div style="border:2px solid rgba(210,35,37,.55);border-radius:14px;padding:18px 18px 16px;background:rgba(210,35,37,.06)"><div style="display:flex;align-items:center;gap:9px;margin-bottom:12px"><span style="flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#d22325;color:#fff">' + svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1h6c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z"></path>', 2.2, 14) + '</span><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:.92rem;color:#ef5a5c">Key takeaway</span></div><p style="color:#cbd5e1;font-size:.92rem;margin:0 0 .7rem">An MSD has no single cause.</p><p style="color:#9aa7bd;font-size:.9rem;margin:0 0 .7rem">Often it\'s a mix of effort, posture, repetition, fatigue and environment.</p><p style="color:#9aa7bd;font-size:.9rem;margin:0">Acting early helps keep the problem from setting in.</p></div>'
      + fam('1', 'The task', '<li>Efforts and postures</li><li>Repetition, pace</li><li>Handling loads</li>')
      + fam('2', "The individual", '<li>Physical condition</li><li>Fatigue, recovery</li><li>Lifestyle</li>')
      + fam('3', "The environment", '<li>Workstation and tools</li><li>Work space</li><li>Cold, vibration</li>') + '</div>'
      + '<div style="display:flex;align-items:center;gap:12px;justify-content:center;background:linear-gradient(135deg,#e23a3c,#a81a1c);border-radius:12px;padding:14px 18px;box-shadow:0 6px 18px rgba(210,35,37,.3)">' + svg('<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>', 2.2, 24) + '<span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:700;font-size:1.08rem;color:#fff;text-align:center">It\'s not a single factor. It\'s often the combination that increases the risk.</span></div></div>';
  }

  function renderEvolution() {
    return '<div class="fg-kb"><p class="lead">An MSD sets in by stages. The same injury goes from simple <strong style="color:var(--accent-l)">discomfort</strong> to nagging <strong style="color:var(--accent-l)">pain</strong>, then to lasting <strong style="color:var(--accent-l)">injury</strong>. The longer the pain lasts, the longer the recovery. That is why acting early matters.</p>'
      + '<div class="evo3"><div class="evo-banner">'
      + '<div class="eb-stage eb1"><span class="eb-num" aria-hidden="true">1</span><div><span class="eb-name">Discomfort</span><span class="eb-phase">During effort, then it eases off</span></div></div>' + '<span class="eb-arrow" aria-hidden="true" style="display:flex">' + svg('<path d="M5 12h14M13 6l6 6-6 6"></path>', 2, 24) + '</span>'
      + '<div class="eb-stage eb2"><span class="eb-num" aria-hidden="true">2</span><div><span class="eb-name">Pain</span><span class="eb-phase">At work, and still afterwards</span></div></div>' + '<span class="eb-arrow" aria-hidden="true" style="display:flex">' + svg('<path d="M5 12h14M13 6l6 6-6 6"></path>', 2, 24) + '</span>'
      + '<div class="eb-stage eb3"><span class="eb-num" aria-hidden="true">3</span><div><span class="eb-name">Injury</span><span class="eb-phase">All the time, even at rest</span></div></div></div>'
      + '<div class="evo-cols"><div class="evo-col ev1"><h4>The right time to act</h4><p>It pulls or burns <b>under effort</b>, then eases off at rest. <span class="ec-act">This is when to act.</span></p></div>'
      + '<div class="evo-col ev2"><h4>The pain sets in</h4><p>It comes back faster and sticks around <b>after work</b>. Sleep suffers.</p></div>'
      + '<div class="evo-col ev3"><h4>The pain may stay</h4><p>The pain is there <b>all the time, even at rest</b>: long and uncertain recovery.</p></div></div></div></div>';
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
    return liens ? '<div style="margin-top:18px;border:1px solid #334155;border-radius:12px;padding:14px 16px"><strong style="color:#fff">To review</strong><ul style="list-style:none;margin:0;padding:0">' + liens + '</ul></div>' : '';
  }
  function renderQuiz(m) {
    var cur = state.answers[m.id] || {};
    var sc = moduleScore(m);
    var barPct = Math.round(sc.answered / sc.total * 100);
    var barColor = sc.passed ? '#10b981' : '#d22325';
    var statText = sc.passed ? 'Passed · ' + sc.score + ' / ' + sc.total : sc.score + ' / ' + sc.total + ' correct';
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
      var validate = (isMulti && !answered && selArr.length > 0) ? '<button class="fg-cta" data-validate="' + qi + '" style="margin-top:12px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.03em;font-size:.86rem;color:#fff;background:linear-gradient(135deg,#e23a3c,#a81a1c);border:none;border-radius:999px;padding:10px 20px;cursor:pointer">Submit my answer</button>' : '';
      var fb = '';
      if (answered) {
        var fbColor = correct ? '#34d399' : '#f87171';
        var fbBg = correct ? 'rgba(16,185,129,.08)' : 'rgba(239,68,68,.08)';
        var fbBorder = correct ? 'rgba(16,185,129,.35)' : 'rgba(239,68,68,.35)';
        fb = '<div id="fgRetour' + qi + '" tabindex="-1" style="margin-top:12px;border-radius:10px;border:1px solid ' + fbBorder + ';background:' + fbBg + ';padding:12px 14px"><div style="display:flex;align-items:center;gap:8px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.05em;font-size:.84rem;color:' + fbColor + ';margin-bottom:5px">' + (correct ? '✓ Correct answer' : '✗ Not quite') + '</div><p style="color:#dbe3ee;font-size:.93rem;margin:0 0 7px">' + esc(q.explain) + '</p><div style="display:flex;align-items:baseline;gap:6px;font-size:.78rem;color:#8694ad">' + svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>', 2, 13) + '<span style="flex:1 1 0;min-width:0">Reference: ' + esc(q.ref || 'CNESST').replace(/(«|p\.) /g, '$1&nbsp;').replace(/ ([»:;!?])/g, '&nbsp;$1') + '</span></div></div>';
        fb += '<div class="qfb" data-qfb-key="fg:' + esc(m.id) + ':' + qi + '" data-qfb-ref="' + esc('M' + m.num + ' · Q' + (qi + 1)) + '" data-qfb-quiz="' + esc('Guided training · Module ' + m.num + ' · ' + m.title) + '" data-qfb-q="' + esc(q.q) + '"></div>';
      }
      var multiHint = isMulti ? '<div style="display:inline-flex;align-items:center;gap:6px;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:.74rem;color:#ef5a5c;background:rgba(210,35,37,.1);border:1px solid rgba(210,35,37,.3);border-radius:6px;padding:3px 9px;margin:-4px 0 12px 26px">☑ Multiple answers possible</div>' : '';
      var cardBorder = answered ? (correct ? 'rgba(16,185,129,.4)' : 'rgba(239,68,68,.35)') : '#1e293b';
      return '<div style="background:rgba(13,19,32,.5);border:1px solid ' + cardBorder + ';border-radius:14px;padding:18px 18px 16px"><p style="font-weight:600;color:#f1f5f9;font-size:1.05rem;margin:0 0 12px;display:flex;gap:9px;align-items:baseline"><span style="flex:0 0 auto;color:#ef5a5c;font-family:\'Barlow Condensed\',sans-serif;font-weight:800">Q' + (qi + 1) + '</span><span>' + esc(q.q) + '</span></p>' + multiHint + '<div style="display:flex;flex-direction:column;gap:8px">' + opts + '</div>' + validate + fb + '</div>';
    }).join('');

    var resultText, resultColor, retryBtn = '';
    if (sc.passed) { resultText = '✓ Module passed (' + sc.score + ' / ' + sc.total + '). Keep going.'; resultColor = '#34d399'; }
    else if (sc.answered === sc.total) {
      resultText = sc.score + ' / ' + sc.total + ': you need at least ' + sc.need + ' correct answers (80 %).'; resultColor = '#f87171';
      // sans ce bouton, toutes les options restent désactivées après un échec : le module serait bloqué à jamais
      retryBtn = '<button class="fg-nav" data-retry="' + m.id + '" style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:.86rem;color:#e2e8f0;background:rgba(17,24,39,.6);border:1px solid #3b4a63;border-radius:999px;padding:9px 20px;cursor:pointer">↺ Retake this quiz</button>';
    }
    else { resultText = 'Answer all the questions (' + sc.answered + ' / ' + sc.total + ').'; resultColor = '#8694ad'; }

    return '<p class="lead">Choose an answer: you see right away if it is correct. You need <b style="color:#fff">' + sc.need + ' correct answers out of ' + sc.total + '</b>. <span style="color:#9aa7bd">Pass the ' + MODULES.length + ' quizzes to get your certificate.</span></p>'
      + '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 22px"><div style="flex:1 1 200px;max-width:340px;height:9px;border-radius:999px;background:#1a2332;overflow:hidden"><div style="height:100%;width:' + barPct + '%;border-radius:999px;background:' + barColor + ';transition:width .4s"></div></div><span style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:.92rem;color:' + statColor + '">' + statText + '</span></div>'
      + '<div style="display:flex;flex-direction:column;gap:22px">' + qs + '</div>'
      + '<div style="margin-top:22px;display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span style="font-weight:700;font-size:1rem;color:' + resultColor + '">' + resultText + '</span>' + retryBtn + '</div>'
      + (sc.answered === sc.total ? aRevoir(m) : '');
  }

  /* ---------------- ACTIONS ---------------- */
  /* Visible timer: refreshes the total-time display every second.
     The underlying counter (liveTotalMs) freezes on its own when the tab is hidden. */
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
    if (!window.confirm('Start over from scratch? Your progress and answers will be erased on this device.')) return;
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
  /* All modules passed: take the worker straight to the attestation confirmation. */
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
      det.innerHTML = borgDetail(); // written once in place, so the screen reader says it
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
    if (msg) { msg.hidden = pret; if (!pret) msg.textContent = 'The 3D model is not showing. Pick an area in the list below.'; }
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
  var ATT_EN = true, attMemory = null, attSending = false, attRevision = 0, attCaptureCancel = null, attPadReset = null, attIdentityCommit = null;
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
  /* The send has just answered: the receipt ("Sent", "Kept on this device") comes on screen and the keyboard lands on it.
     Otherwise, on a phone, the person stays at the bottom of the certificate, not knowing whether it went through. */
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
    render(true); // keep scroll position (do not jump to top of page)
    setTimeout(function () { var el = document.getElementById('certDoc') || document.getElementById('attestation'); if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} } }, 60);
  }
  function setCertName(v) {
    if (v !== state.certName) resetAttestation(true);
    state.certName = v;
    garder(K_NAME, v);
    var cn = document.getElementById('certName'); if (cn) cn.textContent = v || '—';
  }
  /* Save confirmation message (states: pending / success / error). */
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
  /* Enable/disable the "Save" button depending on whether a name is entered. */
  function syncSaveBtn() {
    var btn = document.getElementById('attSave'); if (!btn) return;
    var ready = allModulesDone() && !!(state.certName || '').trim() && !!state.sigData && !attRecorded() && !attSending && !!attTransfer;
    btn.disabled = !ready; btn.style.opacity = ready ? '1' : '.5';
    btn.style.cursor = attSending ? 'wait' : ready ? 'pointer' : 'not-allowed';
  }
  /* Save the training (send to Airtable), no printing, with confirmation. */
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
    return 'Total time: ' + fmtDur(totalTimeMs()) + '\n' + lines.join('\n');
  }
  /* Attestation DÉTAILLÉE (version Airtable) : mêmes en-têtes que la version du
     travailleur + un tableau « temps par section » et le total. Générée hors
     écran : jamais affichée ni imprimée (le @media print ne montre que #certDoc). */
  function certDetailDoc() {
    var d = new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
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
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;letter-spacing:.06em;font-size:1.35rem;color:#d22325">TRAINING CERTIFICATE</div>'
      + '<div style="color:#555;font-size:.9rem;margin:4px 0 6px">Prevention of musculoskeletal disorders · Underground mine</div>'
      + '<div style="display:inline-block;font-family:\'Barlow Condensed\',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-size:.72rem;color:#0e7d57;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.45);border-radius:999px;padding:3px 11px;margin-bottom:14px">Detailed time tracking</div>'
      + '<div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.14em;color:#888">Awarded to</div>'
      + '<div style="font-family:\'Barlow Condensed\',sans-serif;font-weight:800;font-size:1.5rem;color:#111;border-bottom:2px solid #d22325;display:inline-block;margin:6px auto 8px;padding:2px 18px 4px">' + (esc(state.certName) || '—') + '</div>'
      + '<div style="color:#333;font-size:.86rem;margin-bottom:10px">On ' + d + '</div>'
      + (state.sigData ? '<div style="margin:0 auto 12px"><img src="' + state.sigData + '" alt="Signature" style="height:54px;object-fit:contain;display:block;margin:0 auto"><div style="font-size:.72rem;text-transform:uppercase;letter-spacing:.12em;color:#999">Worker\'s signature</div></div>' : '')
      + '</div>'
      + '<table style="width:100%;border-collapse:collapse;margin:0">'
      + '<thead><tr><th style="' + th + ';text-align:left">Section</th><th style="' + th + ';text-align:right">Time spent</th><th style="' + th + ';text-align:right">Quiz</th></tr></thead>'
      + '<tbody>' + rows + '</tbody>'
      + '<tfoot><tr>'
      + '<td style="padding:11px 12px;text-align:left;font-family:\'Barlow Condensed\',sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:.04em;font-size:.9rem;color:#111">Total</td>'
      + '<td style="padding:11px 12px;text-align:right;font-weight:800;font-size:.95rem;color:#d22325;white-space:nowrap;font-variant-numeric:tabular-nums">' + fmtDur(totalTimeMs()) + '</td>'
      + '<td style="padding:11px 12px;text-align:right;font-weight:800;font-size:.95rem;color:#111;white-space:nowrap">' + totS + ' / ' + totQ + '</td>'
      + '</tr></tfoot></table>'
      + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;border-top:1px solid #e5e7eb;padding-top:12px">'
      + '<div style="font-weight:700;color:#111;font-size:.82rem">Machines Roger International</div>'
      + '<div style="color:#888;font-size:.72rem">Automatically recorded · Web guided training</div></div></div>';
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
    /* With the keyboard: arrows move through the list, Enter picks, Escape closes. Focus stays in the field. */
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
      pickedId = it.id; pickedName = it.name; input.value = it.name; input.dataset.empId = it.id; upd(); setHint('Linked to your employee record ✓'); hideSugg();
      try { if (window.TMSSession) window.TMSSession.set({ name: it.name, empId: it.id }); } catch (e) {}
    }
    function setHint(t) { if (hint) hint.textContent = t; }
    /* Name already given in "Your session": the help line says so, nothing to type again. */
    function dejaChoisi() {
      var s = null, nm = (input.value || '').trim();
      try { s = window.TMSSession && window.TMSSession.get(); } catch (e) {}
      if (!nm || !s || s.name !== nm || !(s.empId || s.manual)) return;
      pickedId = s.empId || ''; pickedName = nm; input.dataset.empId = pickedId;
      setHint(pickedId ? 'Linked to your employee record ✓' : 'Your name is not linked to a record: it will be saved as entered.');
    }
    function upd() {
      setCertName((input.value || '').trim());
      if (pickedName && input.value.trim().toLowerCase() !== pickedName.toLowerCase()) { pickedId = pickedName = ''; input.dataset.empId = ''; setHint('Start typing your name, then pick it from the list.'); }
      else if (!pickedName) dejaChoisi();
      // name changed: re-arm the "Save" button and hide the previous message
      var btn = document.getElementById('attSave');
      if (btn && btn.dataset.done) { delete btn.dataset.done; btn.textContent = '✔ Save my training'; btn.style.background = 'linear-gradient(135deg,#047857,#065f46)'; var msg = document.getElementById('saveMsg'); if (msg) msg.hidden = true; }
      syncSaveBtn();
    }
    dejaChoisi(); syncSaveBtn();
    function hl(name, term) { var t = db(name.toLowerCase()), q = db((term || '').toLowerCase()), i = q ? t.indexOf(q) : -1; if (i < 0) return esc(name); return esc(name.slice(0, i)) + '<b>' + esc(name.slice(i, i + q.length)) + '</b>' + esc(name.slice(i + q.length)); }
    function renderSugg(list, term) {
      if (!sugg) return;
      if (!list.length) { hideSugg(); setHint('No match: your name will be saved as entered.'); return; }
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
    // Body areas: a 3D marker OR an area button -> opens the detailed card as an overlay (like the knowledge base).
    app.querySelectorAll('.hotspot3d[data-zone], .fg-zone-chip[data-zone]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openZoneFiche(el.getAttribute('data-zone')); });
    });
    // MSD type cards: clickable (detailed fiche), like the knowledge base
    app.querySelectorAll('.fg-typecard[data-type]').forEach(function (el) {
      el.addEventListener('click', function () { openTypeFiche(el.getAttribute('data-type')); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTypeFiche(el.getAttribute('data-type')); } });
    });
    // app appreciation survey (stars + comment) in the attestation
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
    // Local Draco decoder (vendor/draco/): the Draco-compressed 3D body works
    // offline and without depending on Google's CDN (gstatic).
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
