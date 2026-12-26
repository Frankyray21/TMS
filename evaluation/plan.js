/* ================================================================
   Autoévaluation TMS : « Mon plan d'action »
   Pour chaque contrainte cochée, le travailleur choisit les mesures qu'il va
   mettre en place, ajoute les siennes, puis imprime ou
   partage son plan pour en parler avec son superviseur.

   Données : l'évaluation en cours est publiée par app.js / app.en.js
   (window.TMS_EVAL + événement « tms:evaluation »). Les mesures proposées
   viennent du conseil de chaque contrainte et des pistes de prévention de
   ses fiches : une seule source de contenu avec le reste du site.
   Le plan reste sur l'appareil (localStorage) ; « Enregistrer » crée le PDF
   et le transmet à Airtable (Worker, POST /plan), en différé si hors ligne.
   ================================================================ */
(function () {
  "use strict";
  var racine = document.getElementById("planApp");
  if (!racine) return;

  var EN = (document.documentElement.lang || "fr").indexOf("en") === 0;
  var T = EN ? {
    vide: "First check the strains at your workstation above: the possible measures will appear here.",
    videT: "First, check your strains", videS: "Your measures will show up here.", videBtn: "↑ Check my strains",
    aChoisir: "To choose", modifier: "Change ›", optsLabel: function (l) { return "Corrective measures for: " + l; }, priorite: "Priority",
    nMesures: function (n) { return n + (n > 1 ? " measures chosen" : " measure chosen"); },
    conseil: "Recommended",
    ajoutPh: "Another measure you have in mind…",
    ajout: "Add",
    ajoutLabel: function (l) { return "Add your own measure for: " + l; },
    fiches: "Learn more:",
    progres: function (a, t) { return "Strains with a measure: " + a + " of " + t; },
    sep: ": ",
    cta: "Go to my action plan ↓",
    resumeT: "My plan",
    resumeVide: ["0 measures", "↑ Tick 1 per strain"],
    enregistrer: "📄 View my plan (PDF)",
    pdfVoir: "📄 View my PDF",
    pdfTelecharger: "⬇ Download PDF",
    pdfFermer: "Close",
    pdfTitre: "My action plan",
    pdfChargement: "Preparing the PDF…",
    pdfPage: function (n, t) { return "Page " + n + " of " + t; },
    nomL: "Your name (optional)", anonyme: "Anonymous",
    nomPh: "Start typing your name…",
    nomRelie: "✓ Linked to the employee list", pasToi: "Not you? Change the name.",
    cestToi: function (n) { return "Are you " + n + "? Your plan will be saved under this name."; },
    enreg: "✓ PDF ready on this device.",
    pdfErreur: "The PDF could not be created on this device. Try again, or use Share.",
    ENV: {
      attente: "⏳ No network: your plan is kept on this device. It will be sent on its own when the app or the site is open with a network.",
      envoi: "Sending to Machines Roger…",
      ok: function (d) { return "✓ Sent to Machines Roger on " + d + "."; },
      modifie: "Your plan has changed since it was sent: save it again to send the update.",
      erreur: "⚠ Sending failed. It will retry automatically as soon as possible.",
      service: "⏳ Sending is not available yet: your plan is kept on this device. It will be sent on its own when the app or the site is open with a network.",
      reessayer: "Retry now",
      autres: function (n) { return "⏳ " + n + (n > 1 ? " other saved plans are" : " other saved plan is") + " waiting to be sent."; },
      volatile: "⚠ This device cannot keep your plan. Stay on this page until you see “Sent”, or download the PDF."
    },
    memoire: "This device is not saving your choices. They will be lost if you close this page. Free up space or leave private browsing.",
    memoireX: "Close this message",
    avisVolatil: "🔒 Cleared from the screen. Your plan has not been sent yet: leave this page open until the network is back.",
    fichier: "msd-action-plan",
    docNom: "Worker",
    docDate: "Date",
    docPerso: "(my own idea)",
    docPage: function (a, b) { return "Page " + a + " of " + b; },
    partager: "📤 Share my plan",
    copier: "📋 Copy my plan",
    copie: "✓ Plan copied",
    effacer: "Clear my plan",
    effacerQ: "Clear your plan, your answers and your name on this device? A saved plan will still be sent.",
    fini: "✓ I'm done: clear the screen",
    avisFini: "🔒 Cleared. The next worker won't see anything from your plan.",
    avisReste: " It has not been sent yet: it is kept on this device. It will be sent on its own when the app or the site is open with a network.",
    avisInactif: "🔒 Screen cleared after 30 minutes without activity, to protect the previous worker's information. A saved plan will still be sent.",
    avisSession: "🔒 Someone has just signed in on the site. The previous answers are cleared from this screen. A saved plan will still be sent.",
    docT: "My action plan",
    docApp: "MSD self-assessment · Machines Roger International",
    docNiveau: "Risk level",
    docContrainte: "Strain",
    docMesure: "Measure I will put in place",
    docSign: ["Worker", "Supervisor", "Follow-up date"],
    etapes: ["Choose your measures", "Check your plan", "Name and signatures", "Save"],
    plus: function (n) { return "See " + n + " more measure" + (n > 1 ? "s" : ""); },
    ouvrirCarte: "Show the measures", suivante: "Next strain →",
    sigT: ["Worker's signature", "Supervisor's signature"],
    sigOk: "OK", sigAnnuler: "Cancel", sigGrand: "Sign here with your finger.", sigPerdue: "Your signature is not kept yet. Close anyway?", sigQuitter: "Your signature is not saved yet. Leave anyway?", finT: "✓ All done!",
    sigEffacer: "Clear", sigLabel: function (q) { return q + ": signing area"; }, sigSigne: "✓ Signed",
    docPied: "Risk level calculated from the strains checked. Not a diagnosis. If you are in pain, report it to your supervisor.",
    partageTitre: "My MSD action plan",
    date: function (d) { return d.toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" }); }
  } : {
    vide: "Coche d'abord les contraintes de ton poste plus haut : les mesures possibles apparaîtront ici.",
    videT: "Coche d'abord tes contraintes", videS: "Tes mesures apparaîtront ici.", videBtn: "↑ Cocher mes contraintes",
    aChoisir: "À choisir", modifier: "Modifier ›", optsLabel: function (l) { return "Mesures correctives pour : " + l; }, priorite: "Priorité",
    nMesures: function (n) { return n + (n > 1 ? " mesures choisies" : " mesure choisie"); },
    conseil: "Recommandé",
    ajoutPh: "Une autre mesure à laquelle tu penses…",
    ajout: "Ajouter",
    ajoutLabel: function (l) { return "Ajouter ta propre mesure pour : " + l; },
    fiches: "Pour en savoir plus :",
    progres: function (a, t) { return "Contraintes avec une mesure : " + a + " sur " + t; },
    sep: " : ",
    cta: "Passer à mon plan d'action ↓",
    resumeT: "Mon plan",
    resumeVide: ["0 mesure", "↑ Coche-en 1 par contrainte"],
    enregistrer: "📄 Voir mon plan (PDF)",
    pdfVoir: "📄 Voir mon PDF",
    pdfTelecharger: "⬇ Télécharger le PDF",
    pdfFermer: "Fermer",
    pdfTitre: "Mon plan d'action",
    pdfChargement: "Préparation du PDF…",
    pdfPage: function (n, t) { return "Page " + n + " sur " + t; },
    nomL: "Ton nom (facultatif)", anonyme: "Anonyme",
    nomPh: "Commence à taper ton nom…",
    nomRelie: "✓ Relié à la liste des employés", pasToi: "Ce n'est pas toi ? Change le nom.",
    cestToi: function (n) { return "Es-tu " + n + " ? Ton plan sera enregistré à ce nom."; },
    enreg: "✓ PDF prêt sur l'appareil.",
    pdfErreur: "Le PDF n'a pas pu être créé sur cet appareil. Réessaie, ou utilise Partager.",
    ENV: {
      attente: "⏳ Pas de réseau : ton plan est gardé sur cet appareil. Il partira tout seul quand l'app ou le site sera ouvert avec du réseau.",
      envoi: "Transmission à Machines Roger…",
      ok: function (d) { return "✓ Transmis à Machines Roger le " + d + "."; },
      modifie: "Ton plan a changé depuis l'envoi : enregistre-le de nouveau pour transmettre la mise à jour.",
      erreur: "⚠ La transmission n'a pas abouti. Nouvel essai automatique dès que possible.",
      service: "⏳ Transmission pas encore disponible : ton plan est gardé sur cet appareil. Il partira tout seul quand l'app ou le site sera ouvert avec du réseau.",
      reessayer: "Réessayer maintenant",
      autres: function (n) { return "⏳ " + n + (n > 1 ? " autres plans enregistrés attendent" : " autre plan enregistré attend") + " d'être transmis."; },
      volatile: "⚠ Cet appareil ne peut pas garder ton plan. Reste sur cette page jusqu'à « Transmis », ou télécharge le PDF."
    },
    memoire: "Cet appareil n'enregistre pas tes choix. Ils seront perdus si tu fermes cette page. Libère de l'espace ou quitte la navigation privée.",
    memoireX: "Fermer ce message",
    avisVolatil: "🔒 C'est effacé de l'écran. Ton plan n'est pas encore parti : laisse cette page ouverte jusqu'au retour du réseau.",
    fichier: "plan-action-tms",
    docNom: "Travailleur",
    docDate: "Date",
    docPerso: "(ma proposition)",
    docPage: function (a, b) { return "Page " + a + " sur " + b; },
    partager: "📤 Partager mon plan",
    copier: "📋 Copier mon plan",
    copie: "✓ Plan copié",
    effacer: "Effacer mon plan",
    effacerQ: "Effacer ton plan, tes réponses et ton nom sur cet appareil ? Un plan déjà enregistré sera quand même transmis.",
    fini: "✓ J'ai fini : effacer l'écran",
    avisFini: "🔒 C'est effacé. Le prochain travailleur ne verra rien de ton plan.",
    avisReste: " Il n'est pas encore parti : il est gardé sur cet appareil. Il partira tout seul quand l'app ou le site sera ouvert avec du réseau.",
    avisInactif: "🔒 Écran effacé après 30 minutes sans activité, pour protéger les infos du travailleur précédent. Un plan déjà enregistré sera quand même transmis.",
    avisSession: "🔒 Quelqu'un vient de s'identifier sur le site. Les réponses d'avant sont effacées de cet écran. Un plan déjà enregistré sera quand même transmis.",
    docT: "Mon plan d'action",
    docApp: "Autoévaluation TMS · Machines Roger International",
    docNiveau: "Niveau de risque",
    docContrainte: "Contrainte",
    docMesure: "Mesure que je mets en place",
    docSign: ["Travailleur", "Superviseur", "Date de suivi"],
    etapes: ["Choisis tes mesures", "Vérifie ton plan", "Nom et signatures", "Enregistre"],
    plus: function (n) { return "Voir " + n + " autre" + (n > 1 ? "s" : "") + " mesure" + (n > 1 ? "s" : ""); },
    ouvrirCarte: "Afficher les mesures", suivante: "Contrainte suivante →",
    sigT: ["Signature du travailleur", "Signature du superviseur"],
    sigOk: "OK", sigAnnuler: "Annuler", sigGrand: "Signe ici avec ton doigt.", sigPerdue: "Ta signature n'est pas encore gardée. Fermer quand même ?", sigQuitter: "Ta signature n'est pas encore enregistrée. Quitter quand même ?", finT: "✓ C'est fait !",
    sigEffacer: "Effacer", sigLabel: function (q) { return q + " : zone de signature"; }, sigSigne: "✓ Signé",
    docPied: "Niveau de risque calculé à partir des contraintes cochées. Ce n'est pas un diagnostic. Une douleur ? Signale-la à ton superviseur.",
    partageTitre: "Mon plan d'action TMS",
    date: function (d) { return d.toLocaleDateString("fr-CA", { year: "numeric", month: "long", day: "numeric" }); }
  };

  /* ---- Stockage : les cases cochées (communes FR/EN) et le plan (par langue, les textes diffèrent) ---- */
  var CLE_PLAN = "tms-plan-" + (EN ? "en" : "fr");
  var CLE_COCHES = "tms-eval-coches";
  /* Mémoire pleine ou bloquée : ce que l'appareil refuse reste dans la page. Le plan peut
     donc encore partir, et le travailleur est averti de ne pas fermer la page. */
  var memoire = {}, fileVolatile = false;
  function lire(cle, defaut) { try { var v = JSON.parse(memoire[cle] !== undefined ? memoire[cle] : localStorage.getItem(cle)); return v == null ? defaut : v; } catch (e) { return defaut; } }
  function poser(cle, v) { var s = JSON.stringify(v); try { localStorage.setItem(cle, s); delete memoire[cle]; return true; } catch (e) { memoire[cle] = s; return false; } }
  function ecrire(cle, v) { if (!poser(cle, v)) avertirMemoire(); }
  function oublier(cle) { delete memoire[cle]; try { localStorage.removeItem(cle); } catch (e) {} }
  function lireFile() { var f = lire(CLE_ENVOI, {}); return f && typeof f === "object" && !Array.isArray(f) ? f : {}; }
  /* File d'envoi trop lourde : la page garde tout, l'appareil garde ce qui rentre
     (sans le PDF du dernier plan, puis sans aucun PDF). Rien ne rentre : « volatile ». */
  function ecrireFile(f) {
    if (poser(CLE_ENVOI, f)) { fileVolatile = false; return; }
    var refs = Object.keys(f).sort(function (a, b) { return f[b].maj - f[a].maj; });
    fileVolatile = ![refs.slice(0, 1), refs].some(function (l) {
      var leger = JSON.parse(JSON.stringify(f));
      l.forEach(function (r) { if (leger[r].payload) leger[r].payload.pdf = ""; });
      try { localStorage.setItem(CLE_ENVOI, JSON.stringify(leger)); return true; } catch (e) { return false; }
    });
  }
  var averti = false;
  function avertirMemoire() {
    if (averti || !document.body) return;
    averti = true;
    bandeau("⚠ " + T.memoire);
  }
  /* Message visible où que l'on soit dans la page, jusqu'à ce qu'on le ferme */
  function bandeau(texte) {
    var a = document.createElement("div"); a.className = "sess-alerte"; a.setAttribute("role", "alert");
    var p = document.createElement("p"); p.textContent = texte;
    var x = document.createElement("button"); x.type = "button"; x.className = "sess-x"; x.textContent = "×"; x.setAttribute("aria-label", T.memoireX);
    x.addEventListener("click", function () { a.remove(); });
    a.appendChild(p); a.appendChild(x); document.body.appendChild(a);
    return a;
  }

  /* plan = { "s-efforts": [ { t: "texte", qui: 0, quand: 0, perso: false }, … ], … } */
  var plan = lire(CLE_PLAN, {});
  /* v2.54 : mesures proposées par contrainte, dédoublonnées et à l'impératif (revues avec François le 2026-12-08).
     Remplacent conseil + pistes des fiches dans le plan. ANCIENNES : ancien libellé -> nouveau, pour les plans déjà enregistrés. */
  var MESURES = EN ? {
 "s-efforts": [
  "Use a mechanical aid or a proper tool for the most intense efforts.",
  "Ask for help with the heavy one-off efforts.",
  "Work in pairs for bulky objects.",
  "Keep the load close to your body and bend your knees."
 ],
 "s-repetition": [
  "Rotate tasks among coworkers.",
  "Build in regular micro-breaks: 30 to 60 seconds, every 20 to 30 minutes, to relax your muscles, change position and move a little.",
  "Mechanize the most repetitive movements when you can.",
  "Go for a full-hand grip instead of a pinch.",
  "Wear well-fitted gloves that don't make you grip harder."
 ],
 "s-postures": [
  "Set up your workstation to keep your joints close to neutral.",
  "Bring the work closer to your body.",
  "Change position often.",
  "Get up, walk and stretch regularly."
 ],
 "s-charges": [
  "Break loads into smaller parts and use a material-handling aid.",
  "Keep the load close to your body and bend your knees.",
  "Work in pairs for bulky objects.",
  "Slide or turn the load toward you instead of reaching out.",
  "Pivot with your feet, never with your trunk under load."
 ],
 "s-bras": [
  "Lower the work or use a platform: keep it between your hips and your shoulders.",
  "Use an adjustable support to hold the part or the tool.",
  "Keep arms-raised tasks short and switch them up (under 2 h a day in total, in short spells).",
  "Set up your gear within reach before you go up."
 ],
 "s-genoux": [
  "Get up often, move your legs and change your resting position.",
  "Cover or round off the hard edges you lean on (foam, edge guards)."
 ],
 "s-fatigue": [
  "Aim for 7 to 9 hours of regular sleep.",
  "Keep your schedule as steady as you can.",
  "Cut back on screens and stimulants late in the evening.",
  "Take real breaks before you're worn out.",
  "Alternate demanding tasks with lighter ones.",
  "Listen to what your body's telling you, and speak up."
 ],
 "s-quarts": [
  "Keep the demanding tasks for the start of the shift.",
  "Take real breaks before you're worn out.",
  "Alternate demanding tasks with lighter ones.",
  "Listen to what your body's telling you, and speak up."
 ],
 "s-douleur": [
  "Report your pain early to your immediate supervisor, then to the health and safety advisor or committee.",
  "Take the first signals seriously: discomfort, stiffness, tingling.",
  "Adjust your task or pace right away.",
  "See a health professional."
 ],
 "s-experience": [
  "Get mentored and ask questions.",
  "Learn the efficient work techniques.",
  "Ramp up your pace gradually."
 ],
 "s-condition": [
  "Ease back in gradually after time off and adjust your workload.",
  "Move and get regular physical activity.",
  "Do the under-5-minute warm-up routine before your shift."
 ],
 "s-pauses": [
  "Plan your breaks as required steps of the job.",
  "Take real breaks before you're worn out.",
  "Alternate demanding tasks with lighter ones."
 ],
 "s-froid": [
  "Match your clothing and gloves to the temperature, and stay dry.",
  "Take warm-up breaks in a heated area.",
  "Warm up before effort."
 ],
 "s-chaleur": [
  "Drink water often in the heat.",
  "Take breaks in a temperate area.",
  "Get used to the heat gradually (7 to 14 days, adding a bit more time in the heat each day).",
  "Match your work clothing to the temperature."
 ],
 "s-vibrations": [
  "Get the tool serviced or replaced if it vibrates too much.",
  "Limit your daily exposure time and switch between tasks.",
  "Let the weight of the tool do the work instead of bearing down hard.",
  "Wear anti-vibration gloves without gripping the tool too tight: they help, but they are not enough."
 ],
 "s-espace": [
  "Clear and organize the space before you start.",
  "Keep the gear you use often within reach.",
  "Prep the job to cut down the time in an awkward position.",
  "Clear and widen the main walkways.",
  "Plan your route before you carry a load."
 ],
 "s-sol": [
  "Maintain and clear the walkways.",
  "Light the walkways and pick the safest routes.",
  "Make sure your footing is stable and wide enough before you work."
 ],
 "s-outils": [
  "Get a worn, dull or poorly suited tool serviced or replaced.",
  "Go for a full-hand grip instead of a pinch.",
  "Wear well-fitted gloves that don't make you grip harder."
 ]
} : {
 "s-efforts": [
  "Utilise une aide mécanique ou un outil adapté pour les efforts les plus intenses.",
  "Demande de l'aide pour les efforts exceptionnels.",
  "Travaille à deux pour les objets encombrants.",
  "Garde la charge près du corps et plie les genoux."
 ],
 "s-repetition": [
  "Fais une rotation des tâches entre collègues.",
  "Introduis des micro-pauses régulières : 30 à 60 secondes, toutes les 20 à 30 minutes, pour relâcher les muscles, changer de position et bouger un peu.",
  "Mécanise les gestes les plus répétitifs quand c'est possible.",
  "Privilégie la prise pleine main plutôt que la pince.",
  "Porte des gants ajustés qui n'obligent pas à serrer plus."
 ],
 "s-postures": [
  "Aménage ton poste pour garder tes articulations proches du neutre.",
  "Rapproche le travail de ton corps.",
  "Change souvent de position.",
  "Lève-toi, marche et étire-toi régulièrement."
 ],
 "s-charges": [
  "Fractionne les charges et utilise une aide à la manutention.",
  "Garde la charge près du corps et plie les genoux.",
  "Travaille à deux pour les objets encombrants.",
  "Glisse ou pivote la charge vers toi plutôt que de tendre les bras.",
  "Pivote avec tes pieds, jamais avec le tronc en charge."
 ],
 "s-bras": [
  "Abaisse le travail ou monte sur une plateforme : garde-le entre tes hanches et tes épaules.",
  "Utilise un support réglable pour tenir la pièce ou l'outil.",
  "Limite la durée des tâches bras levés et alterne (moins de 2 h par jour au total, en courtes séquences).",
  "Prépare le matériel à portée de main avant de monter."
 ],
 "s-genoux": [
  "Relève-toi souvent, bouge les jambes et change de position d'appui.",
  "Recouvre ou arrondis les bords durs sur lesquels tu t'appuies (mousse, protège-arête)."
 ],
 "s-fatigue": [
  "Vise 7 à 9 heures de sommeil régulier.",
  "Stabilise tes horaires autant que possible.",
  "Limite les écrans et les stimulants en fin de soirée.",
  "Prends de vraies pauses avant l'épuisement.",
  "Alterne les tâches exigeantes et légères.",
  "Écoute les signaux de ton corps et dis-le."
 ],
 "s-quarts": [
  "Garde les tâches exigeantes pour le début du quart.",
  "Prends de vraies pauses avant l'épuisement.",
  "Alterne les tâches exigeantes et légères.",
  "Écoute les signaux de ton corps et dis-le."
 ],
 "s-douleur": [
  "Signale ta douleur tôt à ton superviseur immédiat, puis au conseiller ou au comité santé-sécurité.",
  "Prends au sérieux les premiers signaux : gêne, raideur, fourmillements.",
  "Ajuste vite ta tâche ou ton rythme.",
  "Consulte un professionnel de la santé."
 ],
 "s-experience": [
  "Fais-toi parrainer et pose des questions.",
  "Apprends les gestes professionnels économes.",
  "Augmente ta cadence progressivement."
 ],
 "s-condition": [
  "Reprends graduellement après une absence et ajuste ta charge de travail.",
  "Bouge et pratique une activité physique régulière.",
  "Fais la routine d'échauffement de moins de 5 minutes avant ton quart."
 ],
 "s-pauses": [
  "Planifie tes pauses comme des étapes obligatoires du travail.",
  "Prends de vraies pauses avant l'épuisement.",
  "Alterne les tâches exigeantes et légères."
 ],
 "s-froid": [
  "Adapte tes vêtements et tes gants à la température, et reste au sec.",
  "Prends des pauses de réchauffement dans un endroit tempéré.",
  "Échauffe-toi avant l'effort."
 ],
 "s-chaleur": [
  "Hydrate-toi souvent à la chaleur.",
  "Prends des pauses dans un endroit tempéré.",
  "Habitue-toi à la chaleur progressivement (7 à 14 jours, en augmentant chaque jour le temps passé au chaud).",
  "Adapte tes vêtements de travail à la température."
 ],
 "s-vibrations": [
  "Fais entretenir ou changer l'outil s'il vibre trop.",
  "Limite le temps d'exposition par jour et alterne les tâches.",
  "Laisse le poids de l'outil travailler plutôt que d'appuyer fort.",
  "Porte des gants antivibrations sans trop serrer l'outil : ils aident, mais ne suffisent pas."
 ],
 "s-espace": [
  "Dégage et organise l'espace avant de commencer.",
  "Garde le matériel fréquent à portée de main.",
  "Prépare l'intervention pour limiter le temps en position contraignante.",
  "Dégage et élargis les voies de passage prioritaires.",
  "Planifie ton trajet avant de transporter une charge."
 ],
 "s-sol": [
  "Entretiens et dégage les voies de circulation.",
  "Éclaire les zones de passage et choisis les trajets les plus sûrs.",
  "Assure-toi d'appuis stables et assez larges avant de travailler."
 ],
 "s-outils": [
  "Fais entretenir ou changer l'outil usé, émoussé ou mal adapté.",
  "Privilégie la prise pleine main plutôt que la pince.",
  "Porte des gants ajustés qui n'obligent pas à serrer plus."
 ]
};
  var ANCIENNES = {
 "s-efforts": {
  "Réduire les efforts avec des aides mécaniques et des outils adaptés.": "Utilise une aide mécanique ou un outil adapté pour les efforts les plus intenses.",
  "Mécanise ou utilise une aide pour les efforts les plus intenses.": "Utilise une aide mécanique ou un outil adapté pour les efforts les plus intenses.",
  "Utilise une aide mécanique quand c'est possible.": "Utilise une aide mécanique ou un outil adapté pour les efforts les plus intenses.",
  "Cut down the effort with mechanical aids and proper tools.": "Use a mechanical aid or a proper tool for the most intense efforts.",
  "Mechanize or use an aid for the most intense efforts.": "Use a mechanical aid or a proper tool for the most intense efforts.",
  "Use a mechanical aid whenever you can.": "Use a mechanical aid or a proper tool for the most intense efforts."
 },
 "s-repetition": {
  "Mettre en place la rotation des tâches et des micro-pauses.": "Fais une rotation des tâches entre collègues.",
  "Set up task rotation and micro-breaks.": "Rotate tasks among coworkers."
 },
 "s-postures": {
  "Aménager le poste de travail pour garder les articulations en position neutre.": "Aménage ton poste pour garder tes articulations proches du neutre.",
  "Garde tes articulations proches du neutre.": "Aménage ton poste pour garder tes articulations proches du neutre.",
  "Set up the workstation to keep your joints in a neutral position.": "Set up your workstation to keep your joints close to neutral.",
  "Keep your joints close to neutral.": "Set up your workstation to keep your joints close to neutral.",
  "Alterne les positions assise et debout.": "Change souvent de position.",
  "Switch between sitting and standing.": "Change position often.",
  "Planifie des pauses actives dans ton horaire.": "Lève-toi, marche et étire-toi régulièrement.",
  "Schedule active breaks into your day.": "Get up, walk and stretch regularly."
 },
 "s-charges": {
  "Fractionner les charges et utiliser des équipements d'aide à la manutention.": "Fractionne les charges et utilise une aide à la manutention.",
  "Utilise une aide mécanique quand c'est possible.": "Fractionne les charges et utilise une aide à la manutention.",
  "Break loads into smaller parts and use material-handling aids.": "Break loads into smaller parts and use a material-handling aid.",
  "Use a mechanical aid whenever you can.": "Break loads into smaller parts and use a material-handling aid.",
  "Rapproche la charge de ton tronc avant de soulever.": "Garde la charge près du corps et plie les genoux.",
  "Bring the load close to your trunk before you lift.": "Keep the load close to your body and bend your knees."
 },
 "s-bras": {
  "Limite la durée des tâches bras levés et alterne.": "Limite la durée des tâches bras levés et alterne (moins de 2 h par jour au total, en courtes séquences).",
  "Keep arms-raised tasks short and switch them up.": "Keep arms-raised tasks short and switch them up (under 2 h a day in total, in short spells).",
  "Abaisser le travail ou utiliser une plateforme pour travailler sous hauteur d'épaules.": "Abaisse le travail ou monte sur une plateforme : garde-le entre tes hanches et tes épaules.",
  "Utilise une plateforme pour travailler à hauteur d'épaule.": "Abaisse le travail ou monte sur une plateforme : garde-le entre tes hanches et tes épaules.",
  "Règle la hauteur du travail à la tâche et à ta taille.": "Abaisse le travail ou monte sur une plateforme : garde-le entre tes hanches et tes épaules.",
  "Place le travail entre tes hanches et tes épaules.": "Abaisse le travail ou monte sur une plateforme : garde-le entre tes hanches et tes épaules.",
  "Lower the work or use a platform to work below shoulder height.": "Lower the work or use a platform: keep it between your hips and your shoulders.",
  "Use a platform to work at shoulder height.": "Lower the work or use a platform: keep it between your hips and your shoulders.",
  "Set the work height to the task and your size.": "Lower the work or use a platform: keep it between your hips and your shoulders.",
  "Position the work between your hips and your shoulders.": "Lower the work or use a platform: keep it between your hips and your shoulders.",
  "Utilise un support réglable ou une plateforme.": "Utilise un support réglable pour tenir la pièce ou l'outil.",
  "Use an adjustable support or a platform.": "Use an adjustable support to hold the part or the tool."
 },
 "s-genoux": {
  "Capitonne ou arrondis les arêtes des surfaces.": "Recouvre ou arrondis les bords durs sur lesquels tu t'appuies (mousse, protège-arête).",
  "Round off or pad the edges of surfaces.": "Cover or round off the hard edges you lean on (foam, edge guards).",
  "Genouillères, banc bas, et se relever régulièrement pour bouger les jambes.": "Relève-toi souvent, bouge les jambes et change de position d'appui.",
  "Knee pads, a low bench, and stand up regularly to move your legs.": "Get up often, move your legs and change your resting position.",
  "Relève-toi et bouge les jambes fréquemment.": "Relève-toi souvent, bouge les jambes et change de position d'appui.",
  "Change régulièrement de position d'appui.": "Relève-toi souvent, bouge les jambes et change de position d'appui.",
  "Get up and move your legs often.": "Get up often, move your legs and change your resting position.",
  "Change your resting position regularly.": "Get up often, move your legs and change your resting position."
 },
 "s-fatigue": {
  "Préserver le sommeil et prendre de vraies pauses de récupération.": "Vise 7 à 9 heures de sommeil régulier.",
  "Protect your sleep and take real recovery breaks.": "Aim for 7 to 9 hours of regular sleep."
 },
 "s-quarts": {
  "Garder les tâches exigeantes pour le début du quart et faire de vraies coupures.": "Garde les tâches exigeantes pour le début du quart.",
  "Keep the demanding tasks for the start of the shift and take real breaks.": "Keep the demanding tasks for the start of the shift.",
  "Prends de vraies pauses et fais-en de vraies coupures.": "Prends de vraies pauses avant l'épuisement.",
  "Take real breaks and make them real breaks.": "Take real breaks before you're worn out.",
  "Alterne tâches exigeantes et tâches légères.": "Alterne les tâches exigeantes et légères."
 },
 "s-douleur": {
  "Signaler la douleur tôt et adapter la tâche sans attendre.": "Signale ta douleur tôt à ton superviseur immédiat, puis au conseiller ou au comité santé-sécurité.",
  "Signale ta douleur tôt, sans attendre qu'elle s'aggrave.": "Signale ta douleur tôt à ton superviseur immédiat, puis au conseiller ou au comité santé-sécurité.",
  "Parles-en tôt à un collègue, un supérieur ou le comité de santé-sécurité.": "Signale ta douleur tôt à ton superviseur immédiat, puis au conseiller ou au comité santé-sécurité.",
  "Report pain early and adjust the task without waiting.": "Report your pain early to your immediate supervisor, then to the health and safety advisor or committee.",
  "Report the pain early, before it gets worse.": "Report your pain early to your immediate supervisor, then to the health and safety advisor or committee.",
  "Talk about it early to a coworker, a supervisor or the health and safety committee.": "Report your pain early to your immediate supervisor, then to the health and safety advisor or committee.",
  "Signale ta douleur tôt à un collègue, un supérieur ou le comité de santé-sécurité.": "Signale ta douleur tôt à ton superviseur immédiat, puis au conseiller ou au comité santé-sécurité.",
  "Report your pain early to a coworker, a supervisor or the health and safety committee.": "Report your pain early to your immediate supervisor, then to the health and safety advisor or committee.",
  "Ajuste temporairement ta tâche ou ton rythme.": "Ajuste vite ta tâche ou ton rythme.",
  "Ajuste vite ton poste ou ton rythme, et consulte sans attendre.": "Ajuste vite ta tâche ou ton rythme.",
  "Adjust the task or the pace for a while.": "Adjust your task or pace right away.",
  "Adjust your workstation or pace quickly, and see someone without waiting.": "Adjust your task or pace right away."
 },
 "s-experience": {
  "Prévoir parrainage, formation aux gestes et montée en cadence progressive.": "Fais-toi parrainer et pose des questions.",
  "Provide mentoring, hands-on training and a gradual ramp-up in pace.": "Get mentored and ask questions."
 },
 "s-condition": {
  "Échauffe-toi avant les tâches exigeantes.": "Fais la routine d'échauffement de moins de 5 minutes avant ton quart.",
  "Échauffe-toi avant les tâches exigeantes (quelques minutes à bouger épaules, dos, poignets et jambes, plutôt que de longs étirements).": "Fais la routine d'échauffement de moins de 5 minutes avant ton quart.",
  "Warm up before demanding tasks.": "Do the under-5-minute warm-up routine before your shift.",
  "Do the under-5-minute warm-up routine before your shift (at the morning meeting).": "Do the under-5-minute warm-up routine before your shift.",
  "Fais la routine d'échauffement de moins de 5 minutes avant ton quart (au meeting du matin).": "Fais la routine d'échauffement de moins de 5 minutes avant ton quart.",
  "Warm up before demanding tasks (a few minutes moving your shoulders, back, wrists and legs, rather than long stretches).": "Do the under-5-minute warm-up routine before your shift.",
  "Reprendre graduellement et ajuster la charge de travail.": "Reprends graduellement après une absence et ajuste ta charge de travail.",
  "Reprends graduellement après une absence.": "Reprends graduellement après une absence et ajuste ta charge de travail.",
  "Ease back in gradually and adjust the workload.": "Ease back in gradually after time off and adjust your workload.",
  "Ease back in gradually after time off.": "Ease back in gradually after time off and adjust your workload."
 },
 "s-pauses": {
  "Planifier les pauses comme des étapes obligatoires du travail.": "Planifie tes pauses comme des étapes obligatoires du travail.",
  "Plan breaks as required steps of the job.": "Plan your breaks as required steps of the job.",
  "Prends de vraies pauses et fais-en de vraies coupures.": "Prends de vraies pauses avant l'épuisement.",
  "Take real breaks and make them real breaks.": "Take real breaks before you're worn out.",
  "Alterne tâches exigeantes et tâches légères.": "Alterne les tâches exigeantes et légères."
 },
 "s-froid": {
  "Hydrate-toi souvent à la chaleur et acclimate-toi progressivement.": "Hydrate-toi souvent à la chaleur.",
  "Drink water often in the heat and acclimatize gradually.": "Drink water often in the heat.",
  "Échauffe-toi avant l'effort et isole les poignées d'outils.": "Échauffe-toi avant l'effort.",
  "Warm up before effort and insulate tool handles.": "Warm up before effort.",
  "Adapter les vêtements et prévoir des pauses en local tempéré.": "Adapte tes vêtements et tes gants à la température, et reste au sec.",
  "Porte des vêtements et des gants adaptés au froid et reste au sec.": "Adapte tes vêtements et tes gants à la température, et reste au sec.",
  "Adapte tes vêtements de travail à la température.": "Adapte tes vêtements et tes gants à la température, et reste au sec.",
  "Dress for it and plan breaks in a temperate area.": "Match your clothing and gloves to the temperature, and stay dry.",
  "Wear clothing and gloves suited to the cold and stay dry.": "Match your clothing and gloves to the temperature, and stay dry.",
  "Match your work clothing to the temperature.": "Match your clothing and gloves to the temperature, and stay dry.",
  "Prends des pauses dans un endroit tempéré.": "Prends des pauses de réchauffement dans un endroit tempéré.",
  "Take breaks in a heated area.": "Take warm-up breaks in a heated area."
 },
 "s-vibrations": {
  "Choisir des outils antivibratiles et limiter la durée d'exposition.": "Limite le temps d'exposition par jour et alterne les tâches.",
  "Choose anti-vibration tools and limit how long you're exposed.": "Limit your daily exposure time and switch between tasks.",
  "Porte des gants antivibrations et évite de trop serrer l'outil.": "Porte des gants antivibrations sans trop serrer l'outil : ils aident, mais ne suffisent pas.",
  "Wear anti-vibration gloves and don't grip the tool too tight.": "Wear anti-vibration gloves without gripping the tool too tight: they help, but they are not enough.",
  "Alterne les tâches et porte des gants antivibrations.": "Porte des gants antivibrations sans trop serrer l'outil : ils aident, mais ne suffisent pas.",
  "Switch between tasks and wear anti-vibration gloves.": "Wear anti-vibration gloves without gripping the tool too tight: they help, but they are not enough."
 },
 "s-espace": {
  "Dégager et réorganiser l'espace de travail.": "Dégage et organise l'espace avant de commencer.",
  "Clear out and reorganize the work space.": "Clear and organize the space before you start."
 },
 "s-sol": {
  "Entretenir et dégager les sols.": "Entretiens et dégage les voies de circulation.",
  "Maintain the floors and keep them clear.": "Maintain and clear the walkways."
 },
 "s-outils": {
  "Choisir des outils ergonomiques et les entretenir régulièrement.": "Choisis des outils adaptés à la tâche, avec des poignées à ta main.",
  "Choisis des outils adaptés à la tâche et à ta main.": "Choisis des outils adaptés à la tâche, avec des poignées à ta main.",
  "Choisis des outils avec des poignées adaptées à ta main.": "Choisis des outils adaptés à la tâche, avec des poignées à ta main.",
  "Choose ergonomic tools and maintain them regularly.": "Pick tools suited to the task, with handles that fit your hand.",
  "Pick tools suited to the task and your hand.": "Pick tools suited to the task, with handles that fit your hand.",
  "Pick tools with handles that fit your hand.": "Pick tools suited to the task, with handles that fit your hand.",
  "Affûte et entretiens régulièrement.": "Affûte et entretiens tes outils régulièrement.",
  "Sharpen and maintain them regularly.": "Sharpen and maintain your tools regularly."
 }
};
  /* Plans déjà enregistrés : ancien libellé -> nouveau (sans doublon) ; une mesure retirée sans équivalent
     reste dans le plan comme mesure du travailleur, sauf les poignées sous « Gestes répétés » (retirées à sa demande). */
  function nouveauLibelle(cle, t) { var a = ANCIENNES[cle]; return (a && a[t]) || t; }
  (function () {
    if (!plan || typeof plan !== "object") return;
    /* « Froid ou chaleur » était une seule case : ses mesures de chaleur passent à la case « Chaleur excessive » */
    if (Array.isArray(plan["s-froid"])) {
      var chaud = plan["s-froid"].filter(function (m) { return m && !m.perso && MESURES["s-chaleur"].indexOf(nouveauLibelle("s-froid", m.t)) >= 0; });
      if (chaud.length) {
        plan["s-froid"] = plan["s-froid"].filter(function (m) { return chaud.indexOf(m) < 0; });
        plan["s-chaleur"] = (Array.isArray(plan["s-chaleur"]) ? plan["s-chaleur"] : []).concat(chaud.map(function (m) { m.t = nouveauLibelle("s-froid", m.t); return m; }));
      }
    }
    Object.keys(MESURES).forEach(function (cle) {
      if (!Array.isArray(plan[cle])) return;
      var vu = {}, out = [];
      plan[cle].forEach(function (m) {
        if (!m || typeof m.t !== "string") return;
        if (!m.perso) {
          m.t = nouveauLibelle(cle, m.t);
          if (MESURES[cle].indexOf(m.t) < 0) {
            if (cle === "s-repetition" && /poignées adaptées à ta main|handles that fit your hand/i.test(m.t)) return;
            if (cle === "s-genoux" && /genouillères|petit banc|knee pads|small bench/i.test(m.t)) return; /* v2.57 : retirées de cette carte à sa demande */
            if (/^(limite les heures supplémentaires répétées|cut down on repeated overtime)\.$/i.test(m.t)) return; /* v2.59 : retirée à sa demande */
            if (/^(choisis des outils antivibratiles et bien entretenus|pick anti-vibration tools and keep them well maintained)\.$/i.test(m.t)) return; /* v2.60 : retirée à sa demande */
            if (/^(porte\ des\ chaussures\ antidérapantes\ adaptées|wear\ suitable,\ slip\-resistant\ footwear|utilise\ un\ tapis\ antifatigue\ aux\ postes\ debout\ fixes|use\ anti\-fatigue\ mats\ at\ fixed\ standing\ stations|choisis\ des\ outils\ adaptés\ à\ la\ tâche,\ avec\ des\ poignées\ à\ ta\ main|pick\ tools\ suited\ to\ the\ task,\ with\ handles\ that\ fit\ your\ hand|choisis\ des\ outils\ adaptés\ à\ la\ tâche\ et\ à\ ta\ main|pick\ tools\ suited\ to\ the\ task\ and\ your\ hand|affûte\ et\ entretiens\ tes\ outils\ régulièrement|sharpen\ and\ maintain\ your\ tools\ regularly|affûte\ et\ entretiens\ régulièrement|sharpen\ and\ maintain\ them\ regularly|suspends\ ou\ équilibre\ les\ outils\ lourds|hang\ or\ counterbalance\ heavy\ tools)\.$/i.test(m.t)) return; /* v2.61 : retirées à sa demande */
            if (/^(pendant tes micro-pauses, fais quelques étirements doux \(cou, épaules, poignets, dos\)|during your micro-breaks, do a few gentle stretches \(neck, shoulders, wrists, back\))\.$/i.test(m.t)) return; /* v2.66 : étirements retirés à sa demande */
            if (/^(prévois des genouillères ou un coussin pour le travail au sol|plan for knee pads or a cushion for floor-level work)\.$/i.test(m.t)) return; /* v2.63 : retirée à sa demande */
            if (/^(entretiens tes outils pour réduire la résistance|maintain your tools to cut down on resistance|dégage les obstacles pour te placer au plus près|clear the obstacles so you can get as close as possible)\.$/i.test(m.t)) return; /* v2.55-56 : retirées à sa demande */
            m.perso = true;
          }
        }
        if (vu[m.t]) return;
        vu[m.t] = 1; out.push(m);
      });
      plan[cle] = out;
    });
  })();
  if (!plan || typeof plan !== "object") plan = {};
  var evalEnCours = window.TMS_EVAL || { coches: [] };

  function el(tag, classe, texte) {
    var e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  }
  /* pastilles courtes (texte épuré, « adapté app ») : une liste de libellés → ul.pl-pastilles */
  function pastilles(liste, classe) {
    var ul = el("ul", "pl-pastilles" + (classe ? " " + classe : ""));
    [].concat(liste).forEach(function (t) { ul.appendChild(el("li", null, t)); });
    return ul;
  }
  function choix(cle) { return plan[cle] || []; }
  function trouve(cle, t) { var l = choix(cle); for (var i = 0; i < l.length; i++) if (l[i].t === t) return l[i]; return null; }
  function sauver() { ecrire(CLE_PLAN, plan); signaler(); }
  /* Le bilan (evaluation/bilan.js) affiche « Dans mon plan » sur ses conseils : il écoute cet événement */
  function signaler() { try { document.dispatchEvent(new CustomEvent("tms:plan")); } catch (e) {} }
  /* Pont pour le bilan : ajouter ou retirer une mesure proposée (le conseil d'une contrainte) sans passer par le plan */
  window.TMS_PLAN = {
    contient: function (cle, t) { return !!trouve(cle, nouveauLibelle(cle, t)); },
    basculer: function (cle, t) {
      t = nouveauLibelle(cle, t);
      var l = plan[cle] = choix(cle).slice();
      var deja = !!trouve(cle, t);
      if (deja) plan[cle] = l.filter(function (m) { return m.t !== t; });
      else l.push({ t: t, qui: 0, quand: 0, perso: false });
      if (!plan[cle].length) delete plan[cle];
      sauver();
      if (zoneCartes) rendre();
      return !deja;
    },
    /* pour le parcours guidé (evaluation/parcours.js) : où en est le plan */
    etat: function () {
      var f = lireFile()[lire(CLE_REF, "")];
      return {
        mesures: planActuel().some(function (x) { return x.m.length; }),
        nom: !!(champNom && champNom.value.trim()),
        signe: !!signatures[0],
        enregistre: !!(zoneEnvoi && zoneEnvoi.dataset.enreg && f && f.empreinte === empreinte())
      };
    },
    /* depuis une priorité du bilan : aller au plan et déplier cette contrainte */
    ouvrir: function (cle) {
      carteOuverte = cle;
      if (zoneCartes) rendre(cle, undefined, false, true);
      var a = document.getElementById("pl-" + cle) || document.getElementById("plan");
      if (a) a.scrollIntoView({ block: "center" });
    }
  };

  /* Mesures proposées pour une contrainte : son conseil d'abord, puis les pistes de ses fiches (sans doublon) */
  function propositions(c) {
    var vu = {}, out = [];
    if (MESURES[c.cle]) return MESURES[c.cle].slice();
    [c.conseil].concat(c.pistes || []).forEach(function (t) {
      if (!t) return;
      var k = t.toLowerCase();
      if (vu[k]) return;
      vu[k] = 1; out.push(t);
    });
    return out.slice(0, 6);
  }


  /* Une mesure : case à cocher (une mesure personnelle décochée disparaît) */
  function ligneMesure(c, t, perso, recommande) {
    var li = el("li", "pl-mesure");
    var choisi = trouve(c.cle, t);
    if (choisi) li.classList.add("on");
    var lab = el("label", "pl-option");
    var cb = el("input"); cb.type = "checkbox"; cb.checked = !!choisi;
    lab.appendChild(cb);
    lab.appendChild(el("span", "pl-boite"));
    var txt = el("span", "pl-texte", t);
    /* v2.50 : pastille « Recommandé » retirée à la demande de François. */
    lab.appendChild(txt);
    li.appendChild(lab);
    /* v2.69 : routine d'échauffement de François (echauffement.js), repliée sous la mesure */
    var ECH = window.TMS_ECHAUFFEMENT;
    if (ECH && ECH.estMesure(t)) li.appendChild(ECH.bloc(EN ? "en" : "fr"));
    cb.addEventListener("change", function () {
      var l = plan[c.cle] = choix(c.cle).slice();
      if (cb.checked) { if (!trouve(c.cle, t)) l.push({ t: t, qui: 0, quand: 0, perso: !!perso }); }
      else plan[c.cle] = l.filter(function (m) { return m.t !== t; });   /* une mesure personnelle décochée disparaît */
      if (!plan[c.cle].length) delete plan[c.cle];
      carteOuverte = c.cle;
      sauver(); rendre(c.cle, t);
    });
    return li;
  }

  /* Une seule carte dépliée à la fois (la première sans mesure au départ) ; 3 mesures proposées
     d'abord, le reste sous « Voir les autres mesures » : moins à lire sur un téléphone. */
  var carteOuverte, plusOuvert = {};
  function carte(c, suivante) {
    var art = el("article", "pl-facteur c-" + c.cat);
    art.id = "pl-" + c.cle;
    var n = choix(c.cle).length;
    if (n) art.classList.add("fait");
    var ouverte = carteOuverte === c.cle;
    art.classList.toggle("ouverte", ouverte);
    var tete = el("button", "pl-tete");
    tete.type = "button";
    tete.setAttribute("aria-expanded", ouverte ? "true" : "false");
    tete.setAttribute("aria-controls", "pl-corps-" + c.cle);
    var bloc = el("span", "pl-tete-txt");
    var rg = rangPriorite(c.cle);
    if (rg) { art.classList.add("pl-prioritaire"); bloc.appendChild(el("span", "pl-prio", T.priorite + " " + rg)); }
    bloc.appendChild(el("span", "pl-libelle", c.libelle));
    tete.appendChild(bloc);
    /* repliée avec des mesures : les mesures se lisent sous le titre, la pastille invite à les changer (v2.44) */
    tete.appendChild(el("span", "pl-etat", !n ? T.aChoisir : ouverte ? T.nMesures(n) : T.modifier));
    var chev = el("span", "pl-chev"); chev.setAttribute("aria-hidden", "true"); tete.appendChild(chev);
    tete.addEventListener("click", function () { carteOuverte = ouverte ? null : c.cle; rendre(c.cle, undefined, false, true); });
    var h = el("h6", "pl-tete-h"); h.appendChild(tete);
    art.appendChild(h);
    var corps = el("div", "pl-corps");
    corps.id = "pl-corps-" + c.cle;
    corps.hidden = !ouverte;
    art.appendChild(corps);
    if (!ouverte) {
      /* v2.46 : carte repliée = toutes les mesures correctives proposées, en pastilles à toucher
         (✓ choisie, ＋ à ajouter) ; « Modifier › » ouvre la carte pour écrire sa propre mesure */
      var props0 = propositions(c), montrees = props0.slice(0, 3);
      choix(c.cle).forEach(function (m) { if (montrees.indexOf(m.t) < 0) montrees.push(m.t); });
      var opts = el("ul", "pl-opts");
      opts.setAttribute("aria-label", T.optsLabel(c.libelle));
      montrees.forEach(function (t) {
        var on = !!trouve(c.cle, t), li = el("li"), bt = el("button", "pl-opt" + (on ? " on" : ""));
        bt.type = "button"; bt.setAttribute("role", "checkbox"); bt.setAttribute("aria-checked", on ? "true" : "false");
        var ic = el("span", "pl-opt-i", on ? "✓" : ""); ic.setAttribute("aria-hidden", "true"); bt.appendChild(ic);
        bt.appendChild(el("span", "pl-opt-t", t));
        bt.addEventListener("click", function () {
          var l = plan[c.cle] = choix(c.cle).slice();
          if (!trouve(c.cle, t)) l.push({ t: t, qui: 0, quand: 0, perso: props0.indexOf(t) < 0 });
          else plan[c.cle] = l.filter(function (m) { return m.t !== t; });
          if (!plan[c.cle].length) delete plan[c.cle];
          var y = window.scrollY;
          sauver(); rendre(); window.scrollTo(0, y);
          var a = document.getElementById("pl-" + c.cle);
          if (a) a.querySelectorAll(".pl-opt").forEach(function (b) { if (b.querySelector(".pl-opt-t").textContent === t) b.focus({ preventScroll: true }); });
        });
        li.appendChild(bt); opts.appendChild(li);
      });
      var reste = props0.length - props0.slice(0, 3).length;
      if (reste > 0) {
        var pl = el("button", "pl-opt-plus", T.plus(reste)); pl.type = "button";
        pl.addEventListener("click", function () { plusOuvert[c.cle] = true; tete.click(); });
        var lp = el("li"); lp.appendChild(pl); opts.appendChild(lp);
      }
      art.insertBefore(opts, corps);
      return art;
    }

    var ul = el("ul", "pl-mesures");
    var props = propositions(c);
    var tout = plusOuvert[c.cle] || props.length <= 4;
    var caches = 0;
    props.forEach(function (t, i) {
      if (!tout && i >= 3 && !trouve(c.cle, t)) { caches++; return; }
      ul.appendChild(ligneMesure(c, t, false, i === 0));
    });
    /* mesures ajoutées par le travailleur */
    choix(c.cle).forEach(function (m) { if (props.indexOf(m.t) < 0) ul.appendChild(ligneMesure(c, m.t, true, false)); });
    corps.appendChild(ul);
    if (caches) {
      var plus = el("button", "pl-plus", T.plus(caches)); plus.type = "button";
      plus.addEventListener("click", function () { plusOuvert[c.cle] = true; rendre(c.cle, undefined, false, true); });
      corps.appendChild(plus);
    }
    art = corps;   /* le formulaire d'ajout et les fiches vont dans le corps replié */

    var f = el("form", "pl-ajout");
    var inp = el("input"); inp.type = "text"; inp.maxLength = 160; inp.placeholder = T.ajoutPh;
    inp.setAttribute("aria-label", T.ajoutLabel(c.libelle));
    var b = el("button", "pl-ajout-btn", T.ajout); b.type = "submit";
    f.appendChild(inp); f.appendChild(b);
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = inp.value.replace(/\s+/g, " ").trim();
      if (!t) { inp.focus(); return; }
      if (!trouve(c.cle, t)) { (plan[c.cle] = choix(c.cle).slice()).push({ t: t, qui: 0, quand: 0, perso: props.indexOf(t) < 0 }); sauver(); }
      rendre(c.cle, null, true);
    });
    art.appendChild(f);

    if (c.fiches && c.fiches.length) {
      var p = el("div", "pl-fiches");
      p.appendChild(el("span", "pl-fiches-l", T.fiches));
      /* data-cle : app.js ouvre la fiche correspondante au clic */
      c.fiches.forEach(function (fi) { var bt = el("button", "puce", fi.icone + " " + fi.titre); bt.type = "button"; bt.setAttribute("data-cle", fi.cle); p.appendChild(bt); });
      art.appendChild(p);
    }
    if (suivante) {
      var sv = el("button", "pl-suivante", T.suivante); sv.type = "button";
      sv.addEventListener("click", function () { carteOuverte = suivante; rendre(suivante, undefined, false, true); var a = document.getElementById("pl-" + suivante); if (a) a.scrollIntoView({ block: "nearest" }); });
      art.appendChild(sv);
    }
    return art.parentNode;
  }

  /* ---- Signatures au doigt (travailleur, superviseur) : gardées en mémoire seulement, jamais sur l'appareil ;
     elles partent dans le PDF. Effacées avec le reste (« J'ai fini », « Effacer mon plan », 30 min). ---- */
  var signatures = [null, null], padsSig = [], fermerSignature = null;
  function padSignature(k) {
    var bloc = el("div", "pl-sig");
    var tete = el("div", "pl-sig-tete");
    tete.appendChild(el("span", "pl-sig-t", T.sigT[k]));
    var etat = el("span", "pl-sig-etat"); tete.appendChild(etat);
    var raz = el("button", "pl-sig-raz", T.sigEffacer); raz.type = "button"; tete.appendChild(raz);
    bloc.appendChild(tete);
    var cv = document.createElement("canvas");
    cv.className = "pl-sig-zone"; cv.width = 640; cv.height = 200;
    cv.setAttribute("role", "img"); cv.setAttribute("aria-label", T.sigLabel(T.docSign[k]));
    bloc.appendChild(cv);
    var ctx = cv.getContext("2d"), trace = false, encre = false;
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / (r.width || 1), y: (e.clientY - r.top) * cv.height / (r.height || 1) }; }
    function maj() { etat.textContent = encre ? T.sigSigne : ""; raz.hidden = !encre; signatures[k] = encre ? cv.toDataURL("image/png") : null; }
    function vider() { ctx.clearRect(0, 0, cv.width, cv.height); encre = false; maj(); }
    /* Téléphone : la zone est petite pour un doigt, on signe dans une grande fenêtre puis on reporte ici */
    function petitEcran() { return !!(window.matchMedia && window.matchMedia("(max-width: 700px)").matches); }
    function grand() {
      var ov = el("div", "pl-sigplein"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", T.sigT[k]);
      var boite = el("div", "pl-sigplein-b");
      boite.appendChild(el("h4", "pl-sigplein-t", T.sigT[k]));
      boite.appendChild(el("p", "pl-sigplein-aide", T.sigGrand));
      var g = document.createElement("canvas"); g.className = "pl-sigplein-zone"; g.width = 800; g.height = 520;
      boite.appendChild(g);
      var act = el("div", "pl-sigplein-act");
      var bRaz = el("button", "ev-btn", T.sigEffacer), bNon = el("button", "ev-btn", T.sigAnnuler), bOk = el("button", "ev-btn ev-btn-plein", T.sigOk);
      [bRaz, bNon, bOk].forEach(function (b) { b.type = "button"; act.appendChild(b); });
      bNon.classList.add("pl-sigplein-non");   /* bouton Retour du téléphone (retour.js) : une question avant de perdre le tracé */
      ov.addEventListener("tms:retour", function (e) { if (bx && !window.confirm(T.sigPerdue)) e.preventDefault(); });
      boite.appendChild(act); ov.appendChild(boite);
      var c2 = g.getContext("2d"), tr = false, bx = null;
      function q(e) { var r = g.getBoundingClientRect(); return { x: (e.clientX - r.left) * g.width / (r.width || 1), y: (e.clientY - r.top) * g.height / (r.height || 1) }; }
      function note(p) { if (!bx) bx = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; bx.x0 = Math.min(bx.x0, p.x); bx.y0 = Math.min(bx.y0, p.y); bx.x1 = Math.max(bx.x1, p.x); bx.y1 = Math.max(bx.y1, p.y); }
      g.addEventListener("pointerdown", function (e) {
        e.preventDefault(); tr = true; try { g.setPointerCapture(e.pointerId); } catch (x) {}
        var p = q(e); note(p);
        c2.lineWidth = 5; c2.lineCap = "round"; c2.lineJoin = "round"; c2.strokeStyle = "#0f172a";
        c2.beginPath(); c2.moveTo(p.x, p.y); c2.lineTo(p.x + 0.1, p.y + 0.1); c2.stroke();
      });
      g.addEventListener("pointermove", function (e) { if (!tr) return; e.preventDefault(); var p = q(e); note(p); c2.lineTo(p.x, p.y); c2.stroke(); });
      function stop() { tr = false; noterActivite(); }
      g.addEventListener("pointerup", stop); g.addEventListener("pointercancel", stop);
      var coquille = document.querySelector(".layout");
      function fermer() {
        fermerSignature = null; ov.remove(); if (coquille) coquille.removeAttribute("inert"); document.body.style.overflow = "";
      }
      bRaz.addEventListener("click", function () { c2.clearRect(0, 0, g.width, g.height); bx = null; });
      bNon.addEventListener("click", fermer);
      bOk.addEventListener("click", function () {
        ctx.clearRect(0, 0, cv.width, cv.height);
        if (bx) {
          var m = 14, sx = Math.max(0, bx.x0 - m), sy = Math.max(0, bx.y0 - m);
          var sw = Math.min(g.width, bx.x1 + m) - sx, sh = Math.min(g.height, bx.y1 + m) - sy;
          var ech = Math.min((cv.width - 16) / sw, (cv.height - 16) / sh);
          ctx.drawImage(g, sx, sy, sw, sh, (cv.width - sw * ech) / 2, (cv.height - sh * ech) / 2, sw * ech, sh * ech);
        }
        encre = !!bx; maj(); fermer();
      });
      ov.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.preventDefault(); fermer(); } });
      document.body.appendChild(ov); fermerSignature = fermer;
      if (coquille) coquille.setAttribute("inert", "");
      document.body.style.overflow = "hidden";
      bOk.focus();
    }
    cv.addEventListener("pointerdown", function (e) {
      if (petitEcran()) { e.preventDefault(); grand(); return; }
      e.preventDefault(); trace = true;
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      var p = pt(e);
      ctx.lineWidth = 3.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0f172a";
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 0.1, p.y + 0.1); ctx.stroke();
      encre = true;
    });
    cv.addEventListener("pointermove", function (e) { if (!trace) return; e.preventDefault(); var p = pt(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
    function fin() { if (!trace) return; trace = false; maj(); noterActivite(); }
    cv.addEventListener("pointerup", fin); cv.addEventListener("pointercancel", fin); cv.addEventListener("pointerleave", fin);
    raz.addEventListener("click", vider);
    padsSig[k] = vider;
    maj();
    return bloc;
  }
  function blocSignatures() {
    var b = el("div", "pl-sigs");
    var g = el("div", "pl-sigs-grille");
    g.appendChild(padSignature(0)); g.appendChild(padSignature(1));
    b.appendChild(g);
    return b;
  }
  function etape(n) {
    var h = el("h4", "pl-etape");
    h.appendChild(el("span", "pl-etape-n", String(n + 1)));
    h.appendChild(document.createTextNode(T.etapes[n]));
    return h;
  }

  var zoneCartes, zoneProgres, zoneResume, zoneEnvoi, zoneAvis, boutons = {};

  function construire() {
    racine.innerHTML = "";
    /* v2.49 : l'astuce « Vise d'abord la source » est repliée dans le bouton ⓘ de l'en-tête du plan (index.html). */
    zoneAvis = el("p", "pl-avis"); zoneAvis.setAttribute("role", "status"); zoneAvis.setAttribute("aria-live", "polite"); zoneAvis.hidden = true;
    racine.appendChild(zoneAvis);
    zoneProgres = el("div", "pl-progres"); zoneProgres.setAttribute("role", "status"); zoneProgres.setAttribute("aria-live", "polite");
    racine.appendChild(zoneProgres);
    var e1 = etape(0); e1.classList.add("pl-etape-1"); racine.appendChild(e1);
    zoneCartes = el("div", "pl-cartes");
    racine.appendChild(zoneCartes);

    var res = el("div", "pl-resume");
    res.appendChild(etape(1));
    zoneResume = el("div", "pl-resume-corps");
    res.appendChild(zoneResume);
    res.appendChild(etape(2));
    res.appendChild(blocIdentite());
    res.appendChild(blocSignatures());
    res.appendChild(etape(3));
    var act = el("div", "pl-actions");
    boutons.enregistrer = el("button", "ev-btn ev-btn-plein pl-enregistrer", T.enregistrer);
    boutons.partager = el("button", "ev-btn", navigator.share ? T.partager : T.copier);
    boutons.effacer = el("button", "pl-effacer", T.effacer);
    [boutons.enregistrer, boutons.partager, boutons.effacer].forEach(function (b) { b.type = "button"; act.appendChild(b); });
    res.appendChild(act);
    zoneEnvoi = el("div", "pl-envoi"); zoneEnvoi.setAttribute("role", "status"); zoneEnvoi.setAttribute("aria-live", "polite");
    res.appendChild(zoneEnvoi);
    racine.appendChild(res);

    boutons.enregistrer.addEventListener("click", enregistrer);
    boutons.partager.addEventListener("click", partager);
    boutons.effacer.addEventListener("click", function () {
      if (!window.confirm(T.effacerQ)) return;
      toutEffacer(T.avisFini);
    });
  }

  /* Mesures choisies pour les contraintes actuellement cochées, dans l'ordre d'affichage */
  /* Le plan suit les trois familles de l'évaluation (tâche, personne, milieu), puis le poids */
  var FAMILLES = ["bio", "ind", "env"];
  function rangFamille(c) { var i = FAMILLES.indexOf(c.cat); return i < 0 ? FAMILLES.length : i; }
  function trier(coches) {
    return (coches || []).slice().sort(function (a, b) { return rangFamille(a) - rangFamille(b) || b.poids - a.poids; });
  }
  /* Les 3 contraintes les plus lourdes sont marquées « Priorité 1, 2, 3 » dans le plan (elles ne sont plus listées dans le bilan) */
  function rangPriorite(cle) {
    var top = (evalEnCours.coches || []).slice().sort(function (a, b) { return b.poids - a.poids; }).slice(0, 3);
    for (var i = 0; i < top.length; i++) if (top[i].cle === cle) return i + 1;
    return 0;
  }
  function planActuel() {
    return trier(evalEnCours.coches).map(function (c) { return { c: c, m: choix(c.cle) }; });
  }

  function rendreResume() {
    var lignes = planActuel(), total = lignes.length;
    var faites = lignes.filter(function (x) { return x.m.length; }).length;
    zoneProgres.innerHTML = "";
    if (total) {
      var barre = el("span", "pl-barre"); var i = el("i"); i.style.width = Math.round(100 * faites / total) + "%"; barre.appendChild(i);
      /* v2.56 : plus de message vert « Fait » (retiré à la demande de François) : le compteur reste */
      zoneProgres.appendChild(el("span", "pl-progres-t", T.progres(faites, total)));
      zoneProgres.appendChild(barre);
    }
    zoneResume.innerHTML = "";
    var choisies = lignes.filter(function (x) { return x.m.length; });
    if (!choisies.length) { zoneResume.appendChild(pastilles(T.resumeVide, "pl-resume-vide")); }
    else {
      var ol, catResume, num = 0;
      choisies.forEach(function (x) {
        if (!ol || x.c.cat !== catResume) {
          catResume = x.c.cat;
          zoneResume.appendChild(el("p", "pl-resume-fam c-" + x.c.cat, x.c.catNom));
          ol = el("ol", "pl-resume-liste"); ol.start = num + 1;
          zoneResume.appendChild(ol);
        }
        x.m.forEach(function (m) {
          num++;
          var li = el("li");
          li.appendChild(el("strong", null, m.t));
          var rg = rangPriorite(x.c.cle);
          li.appendChild(el("span", "pl-resume-meta", (rg ? T.priorite + " " + rg + " · " : "") + x.c.libelle));
          ol.appendChild(li);
        });
      });
    }
    var aucun = !choisies.length;
    boutons.enregistrer.disabled = aucun; boutons.partager.disabled = aucun; boutons.effacer.hidden = aucun;
    rendreEnvoi();
  }

  /* Redessine tout ; garde le focus sur l'élément manipulé (case ou champ d'ajout) */
  function rendre(cleFocus, texteFocus, focusAjout, sansFocus) {
    var y = window.scrollY;
    var coches = evalEnCours.coches || [];
    racine.classList.toggle("pl-inactif", !coches.length);
    if (cta) cta.hidden = !coches.length;
    zoneCartes.innerHTML = "";
    if (!coches.length) {
      /* Plan vide : encadré bien visible + bouton qui remonte aux cases de l'autoévaluation */
      var vide = el("div", "pl-vide");
      var vm = el("span", "pl-vide-ico", "☝️"); vm.setAttribute("aria-hidden", "true");
      vide.appendChild(vm);
      var vt = el("div", "pl-vide-tx");
      vt.appendChild(el("strong", "pl-vide-t", T.videT));
      vt.appendChild(el("span", "pl-vide-s", T.videS));
      vide.appendChild(vt);
      var vb = el("button", "pl-vide-btn", T.videBtn);
      vb.type = "button";
      vb.addEventListener("click", function () {
        var c = document.querySelector("#evaluation input[type=checkbox]"), sec = document.getElementById("evaluation");
        var cible = c ? (c.closest("label") || c) : sec;
        if (cible) cible.scrollIntoView({ behavior: "smooth", block: "center" });
        if (c) setTimeout(function () { c.focus({ preventScroll: true }); }, 450);
      });
      vide.appendChild(vb);
      zoneCartes.appendChild(vide);
    } else {
      var tri = trier(coches);
      /* au départ, ou si la carte ouverte n'est plus cochée : la première contrainte sans mesure */
      if (carteOuverte === undefined || (carteOuverte && !tri.some(function (c) { return c.cle === carteOuverte; }))) {
        var libre = tri.filter(function (c) { return !choix(c.cle).length; })[0];
        carteOuverte = libre ? libre.cle : null;
      }
      var groupe = null, catGroupe;
      tri.forEach(function (c, i) {
        if (!groupe || c.cat !== catGroupe) {
          catGroupe = c.cat;
          groupe = el("div", "pl-famille c-" + c.cat); groupe.setAttribute("role", "group"); groupe.setAttribute("aria-label", c.catNom);
          groupe.appendChild(el("h5", "pl-famille-t", c.catNom));
          zoneCartes.appendChild(groupe);
        }
        var apres = tri.slice(i + 1).filter(function (x) { return !choix(x.cle).length; })[0];
        groupe.appendChild(carte(c, apres ? apres.cle : null));
      });
    }
    rendreResume();
    if (cleFocus) {
      var art = document.getElementById("pl-" + cleFocus);
      if (art && sansFocus) { var bt = art.querySelector(".pl-tete"); if (bt) bt.focus({ preventScroll: true }); }
      else if (art) {
        var cible = null;
        if (focusAjout) cible = art.querySelector(".pl-ajout input");
        else if (texteFocus != null) {
          art.querySelectorAll(".pl-texte").forEach(function (s) { if (!cible && s.firstChild && s.firstChild.nodeValue === texteFocus) cible = s.parentNode.querySelector("input"); });
        }
        if (!cible) cible = art.querySelector(".pl-ajout input");
        if (cible) cible.focus({ preventScroll: true });
      }
      window.scrollTo(0, y);
    }
  }

  /* ---- Texte du plan (partage, copie) ---- */
  function texteDuPlan() {
    var l = [T.partageTitre + " · " + T.date(new Date())];
    if (evalEnCours.niveauTexte) l.push(T.docNiveau + T.sep + evalEnCours.score + "/100 · " + evalEnCours.niveauTexte);
    planActuel().forEach(function (x) {
      if (!x.m.length) return;
      l.push("", "• " + x.c.libelle);
      x.m.forEach(function (m) { l.push("   → " + m.t); });
    });
    l.push("", "frankyray21.github.io/TMS/evaluation");
    return l.join("\n");
  }

  function partager() {
    var txt = texteDuPlan();
    if (navigator.share) { navigator.share({ title: T.partageTitre, text: txt }).catch(function () {}); return; }
    var b = boutons.partager;
    function ok() { b.textContent = T.copie; clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = T.copier; }, 2500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { window.prompt("", txt); });
    else window.prompt("", txt);
  }

  /* ================================================================
     IDENTIFICATION : le nom du travailleur, relié à la liste Airtable
     (« Liste employé (registre formation) ») par le Worker du site.
     En ligne : recherche au fil de la frappe. Hors ligne : nom libre,
     relié par correspondance exacte au moment de l'envoi.
     ================================================================ */
  var ENDPOINT = "https://attestations-tms.frankyray-21.workers.dev";
  /* { name, empId, manual } ; « session » : nom repris du site (date d'ouverture de cette session) ;
     « anonyme » : nom retiré par la personne, ou écran effacé par la précédente. Celui de la session
     ne vient pas s'y mettre tant que l'évaluation est en cours. */
  var CLE_IDENT = "tms-eval-identite";
  var CLE_REF = "tms-plan-ref";             /* identifiant du plan en cours (une ligne Airtable par plan) */
  var CLE_ENVOI = "tms-plan-envois";        /* file d'envoi : { ref: { ref, payload, etat, empreinte, maj, envoyeLe, id } } */

  /* La personne identifiée sur le site est suivie plus bas (suivreSession), une fois effacé ce qui a trop attendu */
  var identite = lire(CLE_IDENT, null);
  if (!identite || typeof identite !== "object") identite = { name: "", empId: "", manual: false };
  var champNom, aideNom, listeNom;

  function enLigne() { return navigator.onLine !== false; }

  /* Copie de la liste des employés gardée sur l'appareil (v2.83) : la
     recherche du nom et le lien au dossier marchent aussi sous terre.
     Téléchargée en ligne à l'ouverture (au plus toutes les 6 h) et au retour
     du réseau ; gardée par « J'ai fini » / « Effacer » (ce n'est pas le plan). */
  var CLE_EMPLOYES = "tms-employes";        /* { maj: ms, liste: [{ id, name }] } */
  var employes = (function () {
    var e = lire(CLE_EMPLOYES, null);
    return e && Array.isArray(e.liste) ? e : { maj: 0, liste: [] };
  })();
  function plat(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }
  var chargementEmployes = null;
  function majEmployes(forcer) {
    if (!enLigne() || chargementEmployes) return chargementEmployes;
    if (!forcer && employes.liste.length && Date.now() - employes.maj < 6 * 3600 * 1000) return null;
    chargementEmployes = fetch(ENDPOINT + "/employes", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.ok && Array.isArray(d.employes) && d.employes.length) {
          employes = { maj: Date.now(), liste: d.employes.map(function (x) { return { id: String(x.id), name: String(x.name) }; }) };
          ecrire(CLE_EMPLOYES, employes);
          /* un nom tapé hors ligne trouve son dossier dès que la liste arrive */
          if (identite.name && !identite.empId) relierExact();
        }
      })
      .catch(function () {})
      .then(function () { chargementEmployes = null; });
    return chargementEmployes;
  }
  function chercherLocal(v) {
    var t = plat(v);
    if (t.length < 2) return [];
    return employes.liste
      .filter(function (r) { return plat(r.name).indexOf(t) >= 0; })
      .sort(function (a, b) {
        var sa = plat(a.name).indexOf(t) === 0 ? 0 : 1, sb = plat(b.name).indexOf(t) === 0 ? 0 : 1;
        return sa - sb || a.name.localeCompare(b.name, "fr");
      })
      .slice(0, 8);
  }
  /* nom tapé en entier, identique à UN seul nom de la liste : relié d'office */
  function relierExact() {
    var t = plat(identite.name);
    var memes = employes.liste.filter(function (r) { return plat(r.name) === t; });
    if (memes.length !== 1) return false;
    identite = { name: memes[0].name, empId: memes[0].id, manual: false, session: identite.session, averifier: identite.averifier };  /* orthographe de la liste */
    ecrire(CLE_IDENT, identite); majAideNom(); if (typeof rendreEnvoi === "function") rendreEnvoi();
    return true;
  }

  function majAideNom() {
    if (!aideNom) return;
    aideNom.className = "pl-nom-aide";
    /* v2.81 : les pastilles d'aide (nom, hors ligne, signatures) sont retirées à la demande de François ;
       seule la confirmation « ✓ Relié à la liste » reste quand un nom de la liste est choisi. */
    /* nom repris de la session du site : sur une tablette partagée, ce n'est pas toujours celui de la personne présente */
    aideNom.textContent = [identite.empId ? T.nomRelie : "", identite.session ? T.pasToi : ""].filter(Boolean).join(". ");
    aideNom.hidden = !aideNom.textContent;
    if (identite.empId) aideNom.classList.add("ok");
  }

  function blocIdentite() {
    var bloc = el("div", "pl-ident");
    var lab = el("label", "pl-nom-l", T.nomL); lab.htmlFor = "plNom";
    bloc.appendChild(lab);
    var wrap = el("div", "pl-nom-wrap");
    champNom = el("input", "pl-nom"); champNom.id = "plNom"; champNom.type = "text"; champNom.autocomplete = "off";
    champNom.maxLength = 120; champNom.placeholder = T.nomPh; champNom.value = identite.name || "";
    champNom.setAttribute("role", "combobox"); champNom.setAttribute("aria-autocomplete", "list");
    champNom.setAttribute("aria-expanded", "false"); champNom.setAttribute("aria-controls", "plNomListe");
    champNom.setAttribute("aria-describedby", "plNomAide");
    listeNom = el("ul", "pl-nom-liste"); listeNom.id = "plNomListe"; listeNom.setAttribute("role", "listbox"); listeNom.hidden = true;
    wrap.appendChild(champNom); wrap.appendChild(listeNom);
    bloc.appendChild(wrap);
    aideNom = el("div", "pl-nom-aide"); aideNom.id = "plNomAide";
    bloc.appendChild(aideNom);
    majAideNom();

    var minuterie = null, requete = null, actif = -1, resultats = [];
    function fermer() { listeNom.hidden = true; listeNom.innerHTML = ""; champNom.setAttribute("aria-expanded", "false"); champNom.removeAttribute("aria-activedescendant"); actif = -1; }
    function choisir(r) {
      identite = { name: r.name, empId: r.id, manual: false };
      ecrire(CLE_IDENT, identite); champNom.value = r.name; fermer(); majAideNom(); rendreEnvoi();
    }
    function surligner(i) {
      var opts = listeNom.querySelectorAll("[role=option]");
      opts.forEach(function (o, k) { o.setAttribute("aria-selected", k === i ? "true" : "false"); });
      actif = i;
      if (opts[i]) champNom.setAttribute("aria-activedescendant", opts[i].id);
    }
    function afficher(liste) {
      resultats = liste; listeNom.innerHTML = "";
      if (!liste.length) { fermer(); return; }
      liste.forEach(function (r, i) {
        var li = el("li", "pl-nom-opt", r.name); li.id = "plNomOpt" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
        li.addEventListener("mousedown", function (e) { e.preventDefault(); choisir(r); });
        listeNom.appendChild(li);
      });
      listeNom.hidden = false; champNom.setAttribute("aria-expanded", "true"); actif = -1;
    }
    champNom.addEventListener("input", function () {
      var v = champNom.value.replace(/\s+/g, " ").trim();
      identite = v ? { name: v, empId: "", manual: true } : { name: "", empId: "", manual: false, anonyme: true };
      ecrire(CLE_IDENT, identite); majAideNom(); rendreEnvoi();
      clearTimeout(minuterie);
      if (requete) { try { requete.abort(); } catch (e) {} requete = null; }
      if (v.length < 2) { fermer(); return; }
      /* liste gardée sur l'appareil : réponse immédiate, réseau ou pas */
      if (employes.liste.length) {
        relierExact();
        afficher(chercherLocal(v)); return;
      }
      if (!enLigne()) { fermer(); return; }
      minuterie = setTimeout(function () {
        requete = window.AbortController ? new AbortController() : null;
        fetch(ENDPOINT + "?q=" + encodeURIComponent(v), { signal: requete ? requete.signal : undefined })
          .then(function (r) { return r.json(); })
          .then(function (d) { if (champNom.value.replace(/\s+/g, " ").trim() === v) afficher((d && d.results) || []); })
          .catch(function () {});
      }, 250);
    });
    champNom.addEventListener("keydown", function (e) {
      if (listeNom.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); surligner(Math.min(actif + 1, resultats.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); surligner(Math.max(actif - 1, 0)); }
      else if (e.key === "Enter" && actif >= 0) { e.preventDefault(); choisir(resultats[actif]); }
      else if (e.key === "Escape") { e.preventDefault(); fermer(); }
    });
    champNom.addEventListener("blur", function () {
      setTimeout(fermer, 150);
      if (identite.empId && champNom.value !== identite.name) champNom.value = identite.name;
    });
    return bloc;
  }

  /* ================================================================
     PDF : un vrai fichier, généré sur l'appareil (jsPDF, servi en local
     et mis en cache par le service worker : fonctionne hors ligne).
     ================================================================ */
  var jsPDFCharge = null;
  function chargerJsPDF() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (jsPDFCharge) return jsPDFCharge;
    jsPDFCharge = new Promise(function (ok, ko) {
      var s = document.createElement("script");
      s.src = "vendor/jspdf.umd.min.js";   /* <base href="../"> : racine du site */
      s.onload = function () { window.jspdf && window.jspdf.jsPDF ? ok(window.jspdf.jsPDF) : ko(new Error("jsPDF")); };
      s.onerror = function () { jsPDFCharge = null; ko(new Error("jsPDF")); };
      document.head.appendChild(s);
    });
    return jsPDFCharge;
  }

  function dateISO(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  function construirePDF(JsPDF, nom, imgsEch) {
    /* La police du PDF ne connaît que l'alphabet occidental. Le reste sortait illisible (« Nguyễn » devenait « NguyÅn ») :
       un signe devient son équivalent simple, une lettre perd ses accents, un émoji disparaît. Le nom complet
       reste dans la ligne transmise. */
    var PDF_CONNUS = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
    var PDF_SIGNES = { "→": "->", "←": "<-", "↔": "<->", "⇒": "=>", "➜": "->", "➔": "->", "➡": "->", "≤": "<=", "≥": ">=", "≠": "!=", "≈": "~", "−": "-", "‐": "-", "‑": "-", "―": "-", "⁄": "/", "′": "'", "″": "\"", "ʼ": "'",
      "●": "•", "▪": "•", "■": "•", "μ": "µ", "℃": "°C", "⅓": "1/3", "⅔": "2/3", "đ": "d", "Đ": "D", "ł": "l", "Ł": "L", "ı": "i", "ħ": "h", "Ħ": "H", "ŋ": "n", "Ŋ": "N", "ŧ": "t", "Ŧ": "T", "ə": "e", "Ə": "E" };
    function textePDF(t) {
      var retire = false;
      var s = Array.from(String(t == null ? "" : t).normalize("NFC")).map(function (c) {
        var n = c.codePointAt(0);
        if (n > 31 && n < 127 || n > 159 && n < 256 || PDF_CONNUS.indexOf(c) !== -1) return c;
        if (PDF_SIGNES[c]) return PDF_SIGNES[c];
        if (n < 160 || /\s/.test(c)) return " ";
        var nue = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (nue !== c) return nue && textePDF(nue);
        if (n > 0xFFFF || n >= 0x200B && n <= 0x206F || n >= 0x20D0 && n <= 0x2BFF || n >= 0xE000 && n <= 0xF8FF || n >= 0xFE00 && n <= 0xFE0F || n === 0xFEFF) { retire = true; return ""; }
        return "?";
      }).join("");
      return retire ? s.replace(/ {2,}/g, " ").trim() : s;
    }
    var doc = new JsPDF({ unit: "pt", format: "letter", compress: true });
    /* tout ce qui s'écrit dans le PDF, nom et mesures tapés compris, passe par textePDF */
    ["text", "splitTextToSize", "getTextWidth"].forEach(function (f) {
      var vraie = doc[f];
      doc[f] = function (t) { arguments[0] = Array.isArray(t) ? t.map(textePDF) : textePDF(t); return vraie.apply(doc, arguments); };
    });
    var W = 612, H = 792, M = 40, y;
    var ROUGE = [210, 35, 37], NOIR = [10, 14, 23], GRIS = [75, 85, 99], TRAIT = [154, 163, 178];
    var COL = [{ l: T.docContrainte, w: 190 }, { l: T.docMesure, w: 324 }, { l: "", w: 18 }];
    function entete() {
      doc.setFillColor.apply(doc, ROUGE); doc.rect(0, 0, W, 6, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, ROUGE);
      doc.text(T.docApp.toUpperCase(), M, 30);
    }
    function enteteTableau() {
      doc.setFillColor(238, 241, 245); doc.setDrawColor.apply(doc, TRAIT); doc.setLineWidth(0.6);
      doc.rect(M, y, W - 2 * M, 22, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.setTextColor.apply(doc, NOIR);
      var x = M;
      COL.forEach(function (c) { if (c.l) doc.text(c.l.toUpperCase(), x + 5, y + 14); x += c.w; });
      y += 22;
    }
    entete();
    doc.setFont("helvetica", "bold"); doc.setFontSize(22); doc.setTextColor.apply(doc, NOIR);
    doc.text(T.docT.toUpperCase(), M, 58);
    doc.setFillColor.apply(doc, ROUGE); doc.rect(M, 66, 56, 3.5, "F");
    doc.setFontSize(10.5); y = 90;
    function meta(lbl, val) {
      doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, GRIS); doc.text(lbl + T.sep, M, y);
      var w = doc.getTextWidth(lbl + T.sep);
      doc.setFont("helvetica", "normal"); doc.setTextColor.apply(doc, NOIR); doc.text(val, M + w, y); y += 15;
    }
    meta(T.docNom, nom);
    meta(T.docDate, T.date(new Date()));
    if (evalEnCours.niveauTexte) meta(T.docNiveau, evalEnCours.score + "/100 · " + evalEnCours.niveauTexte);
    /* le cadran de l'app, redessiné pour le papier (en haut à droite) */
    if (evalEnCours.niveauTexte) {
      try {
        var cv = document.createElement("canvas"); cv.width = 440; cv.height = 280;
        var g = cv.getContext("2d"), pc = Math.max(0, Math.min(100, Number(evalEnCours.score) || 0));
        var gr = g.createLinearGradient(44, 0, 396, 0);
        gr.addColorStop(0, "#6fc24a"); gr.addColorStop(0.15, "#e3c54a"); gr.addColorStop(0.5, "#f08a2e"); gr.addColorStop(0.85, "#e8404a");
        g.lineWidth = 32; g.lineCap = "round";
        g.strokeStyle = "#e2e6ec"; g.beginPath(); g.arc(220, 224, 176, Math.PI, 2 * Math.PI); g.stroke();
        if (pc > 0) { g.strokeStyle = gr; g.beginPath(); g.arc(220, 224, 176, Math.PI, Math.PI * (1 + pc / 100)); g.stroke(); }
        var an = Math.PI * (1 + pc / 100);
        g.strokeStyle = "#0a0e17"; g.lineWidth = 8; g.beginPath(); g.moveTo(220, 224); g.lineTo(220 + 148 * Math.cos(an), 224 + 148 * Math.sin(an)); g.stroke();
        g.fillStyle = "#0a0e17"; g.beginPath(); g.arc(220, 224, 16, 0, 2 * Math.PI); g.fill();
        doc.addImage(cv.toDataURL("image/png"), "PNG", W - M - 110, 28, 110, 70);
        doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor.apply(doc, NOIR);
        doc.text(String(pc) + " / 100", W - M - 55, 112, { align: "center" });
        doc.setFontSize(10.5);
      } catch (e) {}
    }
    y += 8;
    enteteTableau();

    var LH = 11.5, PAD = 6;
    /* mêmes familles et mêmes teintes qu'à l'écran, foncées pour rester lisibles sur papier blanc */
    var TEINTE = { bio: [[29, 111, 165], [230, 242, 250]], ind: [[180, 95, 6], [253, 240, 224]], env: [[77, 124, 15], [236, 246, 222]] };
    var catPDF = null;
    function libPDF(c) { var rg = rangPriorite(c.cle); return (rg ? T.priorite + " " + rg + T.sep : "") + c.libelle; }
    function bandeFamille(c) {
      var t = TEINTE[c.cat] || [GRIS, [238, 241, 245]];
      doc.setFillColor.apply(doc, t[1]); doc.setDrawColor.apply(doc, TRAIT); doc.setLineWidth(0.6);
      doc.rect(M, y, W - 2 * M, 20, "FD");
      doc.setFillColor.apply(doc, t[0]); doc.rect(M, y, 4, 20, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, t[0]);
      doc.text(c.catNom.toUpperCase(), M + 10, y + 13.5);
      y += 20; doc.setFontSize(9);
    }
    doc.setFontSize(9);
    planActuel().forEach(function (x) {
      if (!x.m.length) return;
      if (x.c.cat !== catPDF) {
        if (y + 20 + 40 > H - 120) { doc.addPage(); entete(); y = 48; enteteTableau(); }
        catPDF = x.c.cat; bandeFamille(x.c);
      }
      x.m.forEach(function (m, i) {
        doc.setFont("helvetica", "normal");
        var mes = doc.splitTextToSize(m.t + (m.perso ? " " + T.docPerso : ""), COL[1].w - 10);
        doc.setFont("helvetica", "bold");
        var con = i === 0 ? doc.splitTextToSize(libPDF(x.c), COL[0].w - 10) : [];
        doc.setFont("helvetica", "normal"); doc.setFontSize(7);
        var cat = [];   /* la famille est dans la bande de couleur au-dessus */
        doc.setFontSize(9);
        var lignesCon = con.length + cat.length * 0.8;
        var h = Math.max(mes.length, lignesCon, 1) * LH + 2 * PAD;
        if (y + h > H - 120) {
          doc.addPage(); entete(); y = 48; enteteTableau(); bandeFamille(x.c);
          if (i > 0) { doc.setFont("helvetica", "bold"); con = doc.splitTextToSize(libPDF(x.c), COL[0].w - 10); doc.setFont("helvetica", "normal"); }
        }
        doc.setDrawColor.apply(doc, TRAIT); doc.setLineWidth(0.6);
        var xx = M;
        COL.forEach(function (c) { doc.rect(xx, y, c.w, h); xx += c.w; });
        var ty = y + PAD + 8;
        if (cat.length) { doc.setFont("helvetica", "bold"); doc.setFontSize(7); doc.setTextColor.apply(doc, GRIS); doc.text(cat, M + 5, ty, { lineHeightFactor: 1.15 }); ty += cat.length * 8.5 + 2; doc.setFontSize(9); }
        doc.setTextColor.apply(doc, NOIR);
        if (con.length) { doc.setFont("helvetica", "bold"); doc.text(con, M + 5, ty, { lineHeightFactor: 1.28 }); }
        doc.setFont("helvetica", "normal");
        doc.text(mes, M + COL[0].w + 5, y + PAD + 8, { lineHeightFactor: 1.28 });
        doc.rect(M + W - 2 * M - COL[2].w + 4, y + PAD, 10, 10);   /* case à cocher « fait » */
        y += h;
      });
    });

    /* v2.70 : routine d'échauffement (images de François) EN GRAND, sur sa propre page à la fin du plan */
    var pageEch = null;
    if (imgsEch) pageEch = function () {
      var Ed = window.TMS_ECHAUFFEMENT.donnees(EN ? "en" : "fr");
      doc.addPage(); entete();
      var yy = 58;
      doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor.apply(doc, NOIR);
      doc.text(Ed.titre.toUpperCase(), M, yy);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor.apply(doc, GRIS);
      doc.text(Ed.pastilles.map(function (p) { return p.replace(/^\S+\s/, ""); }).join("  ·  ") + "  ·  " + Ed.note, M, yy + 18);
      var gap = 16, cw = (W - 2 * M - gap) / 2, ih = 118, rh = ih + 40, y0 = yy + 34;
      Ed.ex.forEach(function (e, i) {
        var cx = M + (i % 2) * (cw + gap), cy = y0 + Math.floor(i / 2) * rh, im = imgsEch[e[0]];
        doc.setDrawColor.apply(doc, TRAIT); doc.setLineWidth(0.6); doc.rect(cx, cy, cw, rh - 8);
        if (im) {
          var sc = Math.min((cw - 12) / im.w, (ih - 10) / im.h), iw = im.w * sc, hh = im.h * sc;
          try { doc.addImage(im.src, "JPEG", cx + (cw - iw) / 2, cy + 5 + (ih - 10 - hh) / 2, iw, hh); } catch (er) {}
        }
        doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor.apply(doc, NOIR);
        doc.text((i + 1) + ". " + e[1] + "  (" + e[2] + ")", cx + 6, cy + ih + 6);
        doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, GRIS);
        doc.text(doc.splitTextToSize(e[3], cw - 12).slice(0, 2), cx + 6, cy + ih + 18, { lineHeightFactor: 1.2 });
      });
    };

    /* signatures et pied */
    if (y > H - 120) { doc.addPage(); entete(); y = 60; }
    y += 46;
    var lw = (W - 2 * M - 40) / 3;
    doc.setDrawColor.apply(doc, NOIR); doc.setLineWidth(0.8); doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, GRIS);
    T.docSign.forEach(function (s, k) {
      var x = M + k * (lw + 20);
      /* signature tracée dans l'app : posée sur sa ligne (sinon la ligne reste libre pour signer à la main) */
      if (signatures[k]) { try { doc.addImage(signatures[k], "PNG", x + 4, y - 40, 122, 38); } catch (e) {} }
      doc.line(x, y, x + lw, y); doc.text(s, x, y + 12);
    });
    if (pageEch) pageEch();
    var pied = doc.splitTextToSize(T.docPied, W - 2 * M);
    var n = doc.getNumberOfPages();
    for (var pg = 1; pg <= n; pg++) {
      doc.setPage(pg); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GRIS);
      if (pg === n) doc.text(pied, M, H - 48);
      doc.text("frankyray21.github.io/TMS/evaluation", M, H - 24);
      doc.text(T.docPage(pg, n), W - M, H - 24, { align: "right" });
    }
    return doc;
  }

  function base64(buf) {
    var b = new Uint8Array(buf), s = "", pas = 0x8000;
    for (var i = 0; i < b.length; i += pas) s += String.fromCharCode.apply(null, b.subarray(i, i + pas));
    return btoa(s);
  }

  function telecharger(blob, nomFichier) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = nomFichier; a.rel = "noopener"; a.style.display = "none";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  /* ================================================================
     APERÇU DU PDF EN PLEINE PAGE (v2.79) : le PDF créé s'affiche dans
     l'app, page par page (pdf.js servi en local dans vendor/pdfjs, en
     cache hors ligne), avec « Télécharger le PDF » en haut. Le PDF reste
     en mémoire seulement : il s'efface avec le plan.
     ================================================================ */
  var dernierPDF = null;   /* { blob, nom } */
  var pdfjsCharge = null;
  function chargerPdfjs() {
    if (pdfjsCharge) return pdfjsCharge;
    var base = document.baseURI;   /* <base href="../"> : racine du site */
    pdfjsCharge = import(new URL("vendor/pdfjs/pdf.min.mjs", base).href).then(function (m) {
      m.GlobalWorkerOptions.workerSrc = new URL("vendor/pdfjs/pdf.worker.min.mjs", base).href;
      return m;
    }).catch(function (e) { pdfjsCharge = null; throw e; });
    return pdfjsCharge;
  }
  /* préchargé quand le navigateur est libre, pour un aperçu immédiat */
  try { (window.requestIdleCallback || function (f) { setTimeout(f, 3000); })(function () { chargerPdfjs().catch(function () {}); }); } catch (e) {}

  var apercu = null;   /* { boite, pages, avant, urlSecours } */
  function telechargerDernier() { if (dernierPDF) telecharger(dernierPDF.blob, dernierPDF.nom); }

  function ouvrirApercu() {
    if (!dernierPDF) return;
    if (apercu) fermerApercu(true);
    var boite = el("div", "pdfv");
    boite.setAttribute("role", "dialog"); boite.setAttribute("aria-modal", "true"); boite.setAttribute("aria-label", T.pdfTitre);
    var barre = el("div", "pdfv-barre");
    var bFermer = el("button", "pdfv-fermer", "✕"); bFermer.type = "button"; bFermer.setAttribute("aria-label", T.pdfFermer); bFermer.title = T.pdfFermer;
    var titre = el("strong", "pdfv-titre", T.pdfTitre);
    var bDl = el("button", "ev-btn ev-btn-plein pdfv-dl", T.pdfTelecharger); bDl.type = "button";
    barre.appendChild(bFermer); barre.appendChild(titre); barre.appendChild(bDl);
    var pages = el("div", "pdfv-pages"); pages.tabIndex = 0;
    pages.appendChild(el("p", "pdfv-charge", T.pdfChargement));
    boite.appendChild(barre); boite.appendChild(pages);
    document.body.appendChild(boite);
    document.documentElement.classList.add("pdfv-ouvert");
    apercu = { boite: boite, pages: pages, avant: document.activeElement, urlSecours: null };
    try { history.pushState({ pdfv: 1 }, ""); apercu.historique = true; } catch (e) {}

    bFermer.addEventListener("click", function () { fermerApercu(); });
    bDl.addEventListener("click", telechargerDernier);
    boite.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); fermerApercu(); return; }
      if (e.key !== "Tab") return;
      var f = [bFermer, bDl, pages], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    bFermer.focus();
    dessinerPages(apercu);
  }

  function dessinerPages(a) {
    var blob = dernierPDF.blob, gen = a.gen = (a.gen || 0) + 1;
    function perime() { return apercu !== a || a.gen !== gen; }
    Promise.all([chargerPdfjs(), blob.arrayBuffer()]).then(function (r) {
      var pdfjs = r[0];
      return pdfjs.getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false }).promise.then(function (pdf) {
        if (perime()) return;
        a.pages.innerHTML = "";
        var largeur = a.largeur = Math.min(a.pages.clientWidth - 24, 900);
        var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        var suite = Promise.resolve();
        for (var n = 1; n <= pdf.numPages; n++) (function (n) {
          suite = suite.then(function () {
            if (perime()) return;
            return pdf.getPage(n).then(function (page) {
              var v1 = page.getViewport({ scale: 1 });
              var echelle = Math.min(largeur * dpr * 1.25, 1700) / v1.width;   /* un peu plus fin que l'écran : reste net au zoom */
              var vp = page.getViewport({ scale: echelle });
              var c = document.createElement("canvas");
              c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
              c.className = "pdfv-page";
              c.setAttribute("role", "img"); c.setAttribute("aria-label", T.pdfPage(n, pdf.numPages));
              a.pages.appendChild(c);
              return page.render({ canvasContext: c.getContext("2d"), viewport: vp, canvas: c }).promise;
            });
          });
        })(n);
        return suite;
      });
    }).catch(function () {
      /* pdf.js indisponible : le lecteur PDF du navigateur, s'il en a un ; « Télécharger » marche toujours */
      if (perime()) return;
      a.pages.innerHTML = "";
      if (a.urlSecours) URL.revokeObjectURL(a.urlSecours);
      a.urlSecours = URL.createObjectURL(blob);
      var f = document.createElement("iframe");
      f.className = "pdfv-secours"; f.title = T.pdfTitre; f.src = a.urlSecours;
      a.pages.appendChild(f);
    });
  }

  function fermerApercu(sansHistorique) {
    var a = apercu; if (!a) return;
    apercu = null;
    a.boite.remove();
    if (a.urlSecours) URL.revokeObjectURL(a.urlSecours);
    document.documentElement.classList.remove("pdfv-ouvert");
    if (a.historique && !sansHistorique && history.state && history.state.pdfv) { try { history.back(); } catch (e) {} }
    if (a.avant && a.avant.focus && document.contains(a.avant)) a.avant.focus({ preventScroll: true });
  }
  /* bouton « retour » du téléphone : ferme l'aperçu au lieu de quitter la page */
  window.addEventListener("popstate", function () { if (apercu) fermerApercu(true); });
  /* rotation de la tablette, fenêtre agrandie : pages redessinées nettes à la nouvelle largeur */
  var minuterieApercu = 0;
  window.addEventListener("resize", function () {
    clearTimeout(minuterieApercu);
    minuterieApercu = setTimeout(function () {
      var a = apercu; if (!a || !a.largeur || a.urlSecours) return;
      var l = Math.min(a.pages.clientWidth - 24, 900);
      if (Math.abs(l - a.largeur) / a.largeur > 0.15) dessinerPages(a);
    }, 250);
  });

  /* Ce que contient le plan (sert à détecter un plan modifié après l'envoi) */
  function contenuPlan() {
    var mesures = [], contraintes = [];
    planActuel().forEach(function (x) {
      contraintes.push(x.c.libelle);
      x.m.forEach(function (m) { mesures.push({ t: m.t, contrainte: x.c.libelle, perso: !!m.perso }); });
    });
    return { name: identite.name, employeeId: identite.empId || "", contraintes: contraintes, mesures: mesures, score: evalEnCours.score || 0, niveau: evalEnCours.niveau || "" };
  }
  function empreinte() { return JSON.stringify(contenuPlan()); }

  function refPlan() {
    var ref = lire(CLE_REF, "");
    if (!/^pa-[A-Za-z0-9-]{6,76}$/.test(ref || "")) {
      var alea = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));
      ref = "pa-" + alea.replace(/[^A-Za-z0-9-]/g, "").slice(0, 60);
      ecrire(CLE_REF, ref);
    }
    return ref;
  }

  /* Même travailleur (nom corrigé, prénom abrégé, dossier choisi après coup) ou quelqu'un d'autre ?
     p et q : { name, employeeId }. Sans nom d'un côté, on garde le même plan. */
  function memePersonne(p, q) {
    function plat(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
    function ecart(a, b) {
      var l = [], i, j, d, t;
      for (j = 0; j <= b.length; j++) l[j] = j;
      for (i = 1; i <= a.length; i++) for (d = l[0], l[0] = i, j = 1; j <= b.length; j++) { t = l[j]; l[j] = Math.min(l[j] + 1, l[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; }
      return l[b.length];
    }
    var a = plat(p.name), b = plat(q.name);
    if (!a || !b) return true;
    if (p.employeeId && q.employeeId) return p.employeeId === q.employeeId;
    var x = a.split(" "), y = b.split(" ");
    if (x.length > y.length) { var z = x; x = y; y = z; }
    return x.every(function (m) {
      return y.some(function (n) { return n.indexOf(m) === 0 || m.indexOf(n) === 0 || ecart(m, n) <= (Math.min(m.length, n.length) < 5 ? 1 : 2); });
    });
  }
  var signaturesEnregistrees = null;   /* signatures parties avec le dernier plan enregistré */
  /* Signature tracée, pas encore dans un plan enregistré : elle n'est que dans cette page. Une question avant de la quitter.
     iPhone : le navigateur ne demande rien quand on quitte la page. La question vient avec le lien. */
  var partir = false;
  function signatureNonGardee() {
    return !partir && signatures.some(function (sg, k) { return sg && !(signaturesEnregistrees && signaturesEnregistrees[k] === sg); });
  }
  window.addEventListener("beforeunload", function (e) { if (signatureNonGardee()) { e.preventDefault(); e.returnValue = ""; } });
  window.addEventListener("pageshow", function () { partir = false; });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target === "_blank" || a.hasAttribute("download") || e.ctrlKey || e.metaKey || e.shiftKey || !/^http/.test(a.href) ||
        a.href.split("#")[0] === location.href.split("#")[0] || !signatureNonGardee()) return;
    if (window.confirm(T.sigQuitter)) partir = true; else { e.preventDefault(); e.stopPropagation(); }
  }, true);
  var effacements = 0;                 /* « J'ai fini » pendant la création du PDF : ce PDF est abandonné */

  function enregistrer() {
    var nom = (champNom && champNom.value || "").replace(/\s+/g, " ").trim();
    /* Nom de la session revenu dans une app vidée (« J'ai fini », longue absence) : l'appareil a pu changer de mains.
       Une question avant d'enregistrer : sans elle, ce plan irait au dossier de la personne d'avant. */
    if (nom && identite.averifier) {
      if (!window.confirm(T.cestToi(nom))) {
        identite = { name: "", empId: "", manual: false, anonyme: true }; ecrire(CLE_IDENT, identite);
        champNom.value = ""; majAideNom(); rendreEnvoi();
        champNom.scrollIntoView({ block: "center" }); champNom.focus({ preventScroll: true });
        return;
      }
      delete identite.averifier;
    }
    /* le nom est facultatif : sans nom, le plan est enregistré et envoyé comme « Anonyme », sans lien à un dossier */
    var anonyme = !nom;
    if (anonyme) identite = { name: "", empId: "", manual: false, anonyme: true };
    else identite.name = nom;
    ecrire(CLE_IDENT, identite);
    /* Appareil partagé : le plan déjà enregistré était celui de quelqu'un d'autre qui n'a pas touché « J'ai fini ».
       Nouveau plan (nouvelle ligne), sinon le sien serait remplacé ; ses signatures ne passent pas sur celui-ci. */
    var avant = lireFile()[lire(CLE_REF, "")];
    if (avant && avant.payload && !avant.payload.anonymous && !memePersonne(avant.payload, { name: nom, employeeId: identite.empId })) {
      oublier(CLE_REF);
      if (signaturesEnregistrees) signaturesEnregistrees.forEach(function (sg, k) { if (sg && sg === signatures[k] && padsSig[k]) padsSig[k](); });
    }
    var tour = effacements;
    var b = boutons.enregistrer; b.disabled = true;
    var ECHp = window.TMS_ECHAUFFEMENT, avecEch = !!ECHp && planActuel().some(function (x) { return x.m.some(function (m) { return ECHp.estMesure(m.t); }); });
    Promise.all([chargerJsPDF(), avecEch ? ECHp.imagesPDF().catch(function () { return {}; }) : null]).then(function (r) {
      if (tour !== effacements) { rendreResume(); return; }
      var JsPDF = r[0];
      var doc = construirePDF(JsPDF, nom || T.anonyme, r[1]);
      var buf = doc.output("arraybuffer");
      var nomFichier = T.fichier + "-" + dateISO(new Date()) + ".pdf";
      dernierPDF = { blob: new Blob([buf], { type: "application/pdf" }), nom: nomFichier };
      var c = contenuPlan();
      var payload = {
        ref: refPlan(), name: nom || "Anonyme", anonymous: anonyme, employeeId: anonyme ? "" : (identite.empId || ""), manualName: !anonyme && !identite.empId,
        lang: EN ? "EN" : "FR", date: dateISO(new Date()), score: c.score, niveau: c.niveau,
        contraintes: c.contraintes.filter(function (l, i) { return planActuel()[i].m.length; }),
        mesures: c.mesures, pdf: "data:application/pdf;base64," + base64(buf), filename: nomFichier
      };
      /* La file garde chaque plan sous sa référence : un plan encore en attente n'est jamais écrasé
         par le suivant (plan effacé puis refait hors ligne, par exemple). */
      var file = lireFile();
      file[payload.ref] = { ref: payload.ref, payload: payload, etat: "attente", empreinte: empreinte(), maj: Date.now() };
      Object.keys(file).forEach(function (r) { if (r !== payload.ref && file[r].etat === "envoye") delete file[r]; });   /* garder seulement les plans à envoyer */
      ecrireFile(file);
      b.disabled = false;
      signaturesEnregistrees = signatures.slice();
      zoneEnvoi.dataset.enreg = "1";
      envoyer();
      rendreEnvoi();
      try { zoneEnvoi.scrollIntoView({ block: "center" }); } catch (e) {}
      ouvrirApercu();
    }).catch(function () {
      b.disabled = false;
      zoneEnvoi.innerHTML = ""; zoneEnvoi.appendChild(el("p", "pl-envoi-t erreur", T.pdfErreur));
    });
  }

  function aEnvoyer(f) { return Object.keys(f).map(function (r) { return f[r]; }).filter(function (x) { return x && x.payload && x.etat !== "envoye"; }); }
  function majEntree(ref, modif) { var f = lireFile(); if (!f[ref]) return; modif(f[ref]); ecrireFile(f); }

  /* ================================================================
     ENVOI DIFFÉRÉ vers Airtable : chaque plan reste dans la file de
     l'appareil tant que le Worker n'a pas confirmé. Réessais : au
     chargement, au retour du réseau, au retour dans l'app et toutes les
     minutes. La logique est dans evaluation/plan-envoi.js, chargé au besoin :
     les pages du site s'en servent aussi quand l'app est fermée (session.js).
     ================================================================ */
  var expedition = null, chargementEnvoi = false;
  function envoyer() {
    if (expedition) { expedition.envoyer(); return; }
    var liste = aEnvoyer(lireFile());
    if (!liste.length || chargementEnvoi) { rendreEnvoi(); return; }
    chargementEnvoi = true;
    var s = document.createElement("script");
    s.src = "evaluation/plan-envoi.js";   /* <base href="../"> : racine du site */
    s.onload = function () {
      chargementEnvoi = false;
      expedition = window.TMSPlanEnvoi.creer({ ENDPOINT: ENDPOINT, lireFile: lireFile, majEntree: majEntree, enLigne: enLigne, rendre: rendreEnvoi });
      expedition.envoyer();
    };
    s.onerror = function () { chargementEnvoi = false; liste.forEach(function (x) { majEntree(x.ref, function (g) { g.etat = enLigne() ? "erreur" : "attente"; }); }); rendreEnvoi(); };
    document.head.appendChild(s);
    rendreEnvoi();
  }

  function rendreEnvoi() {
    if (!zoneEnvoi) return;
    var file = lireFile(), refCourante = lire(CLE_REF, ""), envoiEnCours = chargementEnvoi || !!(expedition && expedition.enCours());
    var f = file[refCourante] || null;
    var autres = aEnvoyer(file).filter(function (x) { return x.ref !== refCourante; }).length;
    zoneEnvoi.innerHTML = "";
    var termine = !!(zoneEnvoi.dataset.enreg && f && f.empreinte === empreinte());
    zoneEnvoi.classList.toggle("pl-fin", termine);   /* écran de fin : « C'est fait », état de l'envoi, un seul gros bouton */
    if (termine) zoneEnvoi.appendChild(el("p", "pl-fin-t", T.finT));
    if (zoneEnvoi.dataset.enreg) zoneEnvoi.appendChild(el("p", "pl-envoi-t ok", T.enreg));
    if (termine && dernierPDF) {
      var pdfAct = el("div", "pl-pdf-act");
      var bVoir = el("button", "ev-btn ev-btn-plein", T.pdfVoir); bVoir.type = "button"; bVoir.addEventListener("click", ouvrirApercu);
      var bDl = el("button", "ev-btn", T.pdfTelecharger); bDl.type = "button"; bDl.addEventListener("click", telechargerDernier);
      pdfAct.appendChild(bVoir); pdfAct.appendChild(bDl);
      zoneEnvoi.appendChild(pdfAct);
    }
    if (f && f.payload) {
      var p = el("p", "pl-envoi-t");
      if (envoiEnCours && f.etat !== "envoye") { p.textContent = T.ENV.envoi; p.classList.add("encours"); }
      else if (f.etat === "envoye") {
        p.textContent = T.ENV.ok(T.date(new Date(f.envoyeLe))); p.classList.add("ok");
        if (f.empreinte !== empreinte()) { zoneEnvoi.appendChild(p); p = el("p", "pl-envoi-t attente", T.ENV.modifie); }
      }
      else if (f.etat === "service") { p.textContent = T.ENV.service; p.classList.add("attente"); }
      else if (f.etat === "erreur") { p.textContent = T.ENV.erreur; p.classList.add("erreur"); }
      else { p.textContent = enLigne() ? T.ENV.envoi : T.ENV.attente; p.classList.add("attente"); }
      /* mémoire pleine : « ton plan est gardé sur cet appareil » serait faux, l'avertissement prend sa place */
      var volatil = fileVolatile && f.etat !== "envoye";
      if (!volatil || (p.textContent !== T.ENV.attente && p.textContent !== T.ENV.service)) zoneEnvoi.appendChild(p);
      if (volatil) zoneEnvoi.appendChild(el("p", "pl-envoi-t erreur", T.ENV.volatile));
    }
    if (autres) zoneEnvoi.appendChild(el("p", "pl-envoi-t attente", T.ENV.autres(autres)));
    /* appareil partagé : une fois le plan enregistré, le travailleur libère l'écran pour le suivant */
    if (zoneEnvoi.dataset.enreg && f && f.empreinte === empreinte()) {
      var fin = el("button", "ev-btn pl-fini", T.fini); fin.type = "button";
      fin.addEventListener("click", function () { toutEffacer(T.avisFini); });
      zoneEnvoi.appendChild(fin);
    }
    if (!envoiEnCours && aEnvoyer(file).length && enLigne()) {
      var b = el("button", "pl-reessayer", T.ENV.reessayer); b.type = "button";
      b.addEventListener("click", envoyer);
      zoneEnvoi.appendChild(b);
    }
  }

  window.addEventListener("online", function () { majAideNom(); majEmployes(true); envoyer(); });
  majEmployes(false);
  window.addEventListener("offline", function () { majAideNom(); rendreEnvoi(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") envoyer(); });
  /* un PDF refusé cinq fois ne repart plus chaque minute : seulement à l'ouverture, au retour du réseau ou avec « Réessayer » */
  setInterval(function () { if (expedition) expedition.minute(); else if (enLigne()) envoyer(); }, 60000);

  /* Plus de bouton « Passer à mon plan d'action » sous le bilan : le plan suit directement le bilan (v2.43). */
  var cta = null;

  /* ================================================================
     APPAREIL PARTAGÉ : le plan contient des infos de santé. Le travailleur
     suivant ne doit pas voir celui du précédent. L'écran (plan, cases
     cochées, nom) s'efface sur « J'ai fini », sur « Effacer mon plan »,
     après 30 minutes sans activité (mesuré aussi d'une visite à l'autre) et
     quand quelqu'un d'autre s'identifie sur le site (suivreSession).
     La file d'envoi n'est jamais touchée : un plan enregistré part quand même.
     ================================================================ */
  var CLE_ACTIVITE = "tms-eval-activite";
  var DELAI_INACTIF = 30 * 60 * 1000;
  var derniereActivite = 0, activiteEcrite = 0;

  function formEval() { return document.getElementById("form-sim"); }
  /* un nom repris de la session du site n'est pas une donnée laissée ici : le site l'affiche partout */
  function aDesDonnees() { return aDesReponses() || !!(identite.name && !identite.session); }
  function aDesReponses() {
    var f = formEval();
    return Object.keys(plan).length > 0 ||
      (evalEnCours.coches || []).length > 0 || !!(f && f.querySelector("input:checked")) ||
      lire(CLE_COCHES, []).length > 0 ||
      Object.keys(lire("tms-plan-fr", {}) || {}).length > 0 || Object.keys(lire("tms-plan-en", {}) || {}).length > 0;
  }
  function dernierUsage() { return Math.max(derniereActivite, +lire(CLE_ACTIVITE, 0) || 0); }
  function inactif() { return Date.now() - dernierUsage() > DELAI_INACTIF; }
  function noterActivite() {
    var n = Date.now();
    derniereActivite = n;
    if (n - activiteEcrite > 10000) { activiteEcrite = n; ecrire(CLE_ACTIVITE, n); }
  }

  /* Cocher une contrainte met tout de suite sa mesure recommandée au plan (une seule fois par contrainte :
     si le travailleur la retire ensuite, elle ne revient pas tant que la case reste cochée). */
  var CLE_AUTO = "tms-plan-auto-" + (EN ? "en" : "fr");
  function ajoutAuto() {
    return;   /* v2.47 : à la demande de François, plus aucune mesure cochée d'office ; le travailleur coche lui-même */
    var vus = lire(CLE_AUTO, []), cles = evalEnCours.coches.map(function (c) { return c.cle; }), change = false;
    if (!Array.isArray(vus)) vus = [];
    var garde = vus.filter(function (k) { return cles.indexOf(k) !== -1; });   /* case décochée : oubliée */
    evalEnCours.coches.forEach(function (c) {
      if (garde.indexOf(c.cle) !== -1) return;
      garde.push(c.cle);
      if (!choix(c.cle).length && c.conseil) { plan[c.cle] = [{ t: nouveauLibelle(c.cle, c.conseil), qui: 0, quand: 0, perso: false }]; change = true; }
    });
    ecrire(CLE_AUTO, garde);
    if (change) sauver();
  }
  /* « Tout effacer » de l'autoévaluation efface aussi le plan d'action (mesures, nom, signatures) */
  var effacementEnCours = false;
  (function () {
    var raz = document.getElementById("sim-raz");
    if (raz) raz.addEventListener("click", function () {
      if (effacementEnCours) return;
      effacementEnCours = true;
      try { toutEffacer(); } finally { effacementEnCours = false; }
    });
  })();
  function toutEffacer(avis) {
    plan = {}; effacements++; signaturesEnregistrees = null;
    if (fermerSignature) fermerSignature();   /* grande fenêtre de signature restée ouverte */
    padsSig.forEach(function (vider) { if (vider) vider(); });
    carteOuverte = undefined; plusOuvert = {};
    /* les deux langues : le travailleur suivant peut ouvrir l'autre version */
    ["tms-plan-fr", "tms-plan-en", "tms-plan-auto-fr", "tms-plan-auto-en", CLE_COCHES, CLE_REF].forEach(oublier);
    var s = sessionSite();
    sessionFinie = s && !sessionRecente(s) ? s.since : null;
    identite = { name: "", empId: "", manual: false, anonyme: true }; ecrire(CLE_IDENT, identite);
    if (champNom) champNom.value = "";
    majAideNom();
    if (zoneEnvoi) delete zoneEnvoi.dataset.enreg;
    dernierPDF = null; fermerApercu();
    /* décocher l'évaluation : app.js recalcule et publie une évaluation vide (tms:evaluation) */
    var raz = document.getElementById("sim-raz"), f = formEval();
    if (raz && effacementEnCours) { /* on vient de « Tout effacer » : les cases sont déjà décochées */ }
    else if (raz) { effacementEnCours = true; try { raz.click(); } finally { effacementEnCours = false; } }
    else if (f) { f.querySelectorAll("input:checked").forEach(function (i) { i.checked = false; }); f.dispatchEvent(new Event("change")); }
    evalEnCours = window.TMS_EVAL && window.TMS_EVAL.coches && !window.TMS_EVAL.coches.length ? window.TMS_EVAL : { coches: [] };
    rendre();
    /* plan pas encore parti : dire comment il partira. Gardé seulement par la page : il faut la laisser ouverte. */
    if (avis === T.avisFini && aEnvoyer(lireFile()).length) avis = fileVolatile ? T.avisVolatil : T.avisFini + T.avisReste;
    if (zoneAvis) { zoneAvis.textContent = avis || ""; zoneAvis.hidden = !avis; }
    noterActivite();
  }

  /* ---- La session du site dit à qui est l'appareil ----
     La personne identifiée sur le site retrouve son nom ici. Si quelqu'un d'autre a utilisé l'app avant
     elle, elle trouve une app vide : les réponses restées à l'écran ne sont pas les siennes, et son plan
     ne remplace pas celui de la personne précédente. Un nom tapé ici après l'ouverture de la session reste. */
  var sessionFinie = null;   /* session terminée dans cette page (« J'ai fini ») : son nom ne revient pas aussitôt */
  var avisSession = null;    /* message affiché quand les réponses d'avant ont été effacées */
  function sessionSite() { var s = lire("tms_session", null); return s && s.name ? s : null; }
  function sessionRecente(s) { return Date.parse(s.since) > dernierUsage(); }   /* ouverte après le dernier geste fait dans l'app */
  function suivreSession() {
    var s = sessionSite();
    if (!s || (s.since && s.since === sessionFinie)) return;
    var avant = { name: identite.name, employeeId: identite.empId }, lui = { name: s.name, employeeId: s.empId };
    /* app vidée, puis nom repris d'une session plus ancienne que le dernier geste : à vérifier avant d'enregistrer */
    var averifier = !sessionRecente(s) && (!identite.name || !!identite.averifier);
    if (identite.name && memePersonne(avant, lui)) {
      /* même personne : le dossier choisi ou le nom corrigé ensuite sur le site est repris, sauf si son plan est déjà enregistré */
      if (identite.empId || lireFile()[lire(CLE_REF, "")] || !(s.empId || identite.session && s.name !== identite.name)) return;
    }
    else if (identite.name ? !identite.session && !sessionRecente(s) : identite.anonyme && aDesReponses() && !sessionRecente(s)) return;
    else if ((identite.name || sessionRecente(s)) && aDesDonnees()) {
      var reponses = aDesReponses();
      toutEffacer();
      if (reponses) avisSession = bandeau(T.avisSession);
    }
    identite = { name: String(s.name), empId: String(s.empId || ""), manual: !s.empId, session: s.since || "site" };
    if (averifier) identite.averifier = true;
    ecrire(CLE_IDENT, identite);
    if (champNom) champNom.value = identite.name;
    majAideNom(); rendreEnvoi();
  }
  /* Ce que cette page sait de la session : « Passer au prochain travailleur » ou une autre identification le change */
  function cleSession() { return [lire("tms_session", null), brut("tms_session_epoch")].map(function (x) { return JSON.stringify(x); }).join("|"); }
  function brut(cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } }
  var sessionVue = cleSession();
  /* Page rouverte telle quelle par le bouton Retour, ou restée derrière : elle n'a pas toujours été prévenue.
     Si l'appareil a changé de mains, elle se recharge et repart de ce qu'il garde, comme le site (session.js). */
  function reveil() {
    if (cleSession() !== sessionVue && !(fileVolatile && aEnvoyer(lireFile()).length)) { signatures = [null, null]; location.reload(); return; }
    verifierInactivite();
  }

  function verifierInactivite() {
    if (inactif() && aDesDonnees()) { toutEffacer(T.avisInactif); window.scrollTo(0, 0); return true; }
    return false;
  }

  ["pointerdown", "keydown", "input", "touchstart", "wheel"].forEach(function (t) {
    document.addEventListener(t, function () { if (!verifierInactivite()) noterActivite(); }, { capture: true, passive: true });
  });
  window.addEventListener("scroll", function () { if (Date.now() - derniereActivite > 10000) noterActivite(); }, { passive: true });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") reveil(); else garderActivite(); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) reveil(); });
  /* Dans un autre onglet : « Passer au prochain travailleur », ou quelqu'un s'identifie sur le site (session.js) */
  window.addEventListener("storage", function (e) {
    if (e.key === "tms_session_epoch") { if (aDesDonnees() || identite.name) toutEffacer(); }
    else if (e.key === "tms_session") suivreSession();
    else { if (e.key === CLE_ENVOI) rendreEnvoi(); return; }   /* plan parti depuis une page du site */
    sessionVue = cleSession();
  });
  /* un autre onglet a pu servir plus récemment : garder la date la plus récente */
  function garderActivite() { ecrire(CLE_ACTIVITE, dernierUsage() || Date.now()); }
  window.addEventListener("pagehide", garderActivite);
  setInterval(verifierInactivite, 30000);

  /* ---- Branchement sur l'évaluation ---- */
  construire();
  document.addEventListener("tms:evaluation", function (e) {
    evalEnCours = e.detail || { coches: [] };
    ecrire(CLE_COCHES, evalEnCours.coches.map(function (c) { return c.cle; }));
    if (evalEnCours.coches.length && zoneAvis) zoneAvis.hidden = true;   /* le travailleur suivant commence */
    if (evalEnCours.coches.length && avisSession) { avisSession.remove(); avisSession = null; }
    ajoutAuto();
    rendre();
  });
  /* Ouverture après une longue absence : rien du travailleur précédent. Ensuite seulement, le nom de la
     personne identifiée sur le site : il n'a pas à s'effacer, il vient d'arriver. */
  verifierInactivite();
  sessionFinie = null;
  suivreSession();
  noterActivite(); garderActivite();
  rendre();

  /* Reprendre l'évaluation là où le travailleur l'avait laissée (cases cochées mémorisées sur l'appareil) */
  var form = document.getElementById("form-sim");
  var memo = lire(CLE_COCHES, []);
  if (form && Array.isArray(memo) && memo.length && !form.querySelector("input:checked")) {
    memo.forEach(function (k) { var i = form.querySelector("input[data-cle='" + k + "']"); if (i) i.checked = true; });
    form.dispatchEvent(new Event("change"));
  }

  /* Un plan enregistré hors ligne part dès que l'app retrouve le réseau */
  envoyer();
  /* Une attestation de formation signée sous terre attend peut-être sur cet appareil : l'app la fait partir aussi */
  if (lire("tms_fg_file", []).length) {
    var fileAttestations = document.createElement("script");
    fileAttestations.src = "formation-attestation.js";
    fileAttestations.onload = function () { window.TMSAttestation.duSite(ENDPOINT); };
    document.head.appendChild(fileAttestations);
  }
})();
