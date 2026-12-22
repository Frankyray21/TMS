/* ─────────────────────────────────────────────────────────────────────────
   Worker Cloudflare · Attestations TMS (web)
   ---------------------------------------------------------------------------
   Reçoit les attestations de la formation « Prévention TMS » terminées sur le
   site, et les enregistre automatiquement dans Airtable. Relie aussi chaque
   attestation au bon employé (recherche au fil de la frappe sur le site).

   • Base Airtable   : « Formations »                       → appmq82YjvEUglYZU
   • Table attest.   : « Attestations TMS (web) »           → tblSNMDt0yj7nBxXm
   • Liste employés  : « Liste employé (registre formation) »→ tbllKuNePDWZMr1cz

   SECRET REQUIS (Cloudflare → Settings → Variables and Secrets) :
   • AIRTABLE_TOKEN  = jeton d'accès personnel Airtable (Personal Access Token)
                       avec : data.records:read + data.records:write
                       et l'accès à la base « Formations ».

   ENDPOINTS :
   • GET  /?q=<texte>  → recherche d'employés (autocomplétion). Renvoie
                         { ok:true, results:[{ id, name }, ...] }
   • GET  /            → page d'état { ok:true, service:"attestations-tms" }
   • POST /            → enregistre une attestation. Corps JSON :
       { "name":"...", "lang":"FR"|"EN", "date":"AAAA-MM-JJ",
         "score":"5/5 modules", "mine":"(opt)", "employeeId":"rec...(opt)",
         "image":"data:image/png;base64,… (attestation DÉTAILLÉE)",
         "timeTotal":"24 min 30 s", "timeDetail":"temps par section…",
         "appRating":4, "appComment":"(sondage d'appréciation de l'app, facultatif)",
         "manualName":true (opt : nom absent de la liste, entré à la main → case « Nom saisi manuellement »),
         "signature":"data:image/png;base64,… (signature tracée, obligatoire côté site)" }
       Même nom, même date et même score → la ligne existante est RETROUVÉE (pas de
       doublon) : { ok:true, id, duplicate:true, … }. Le travailleur peut réessayer
       sans risque quand la réponse s'est perdue en route.
   • GET  /plan        → { ok:true, plans:true } : l'app vérifie que ce Worker sait
                         recevoir les plans avant d'en envoyer un.
   • POST /plan        → plan d'action de l'app « Autoévaluation TMS »,
                         table « Plans d'action TMS (web) ». Corps JSON :
       { "ref":"pa-…(identifiant du plan sur l'appareil)", "name":"...(opt : sans nom → « Anonyme »)", "employeeId":"rec…(opt)",
         "manualName":true(opt), "lang":"FR"|"EN", "date":"AAAA-MM-JJ", "score":42,
         "niveau":"faible"|"modere"|"eleve"|"tres-eleve", "contraintes":["…"],
         "mesures":[{ "t":"…", "contrainte":"…", "perso":false }],   (« qui » / « quand » acceptés : anciens plans)
         "pdf":"data:application/pdf;base64,…", "filename":"plan-….pdf" }
       Même « ref » renvoyée → la ligne existante est MISE À JOUR (pas de doublon) :
       l'app peut réessayer sans risque après une coupure.
   • POST /feedback    → retour sur une question de quiz (pouce + commentaire),
                         table « Retours quiz TMS (web) ». Corps JSON :
       { "key":"fg:m1:0", "rating":"up"|"down", "comment":"(opt)",
         "quiz":"Formation guidée · Module 1", "question":"énoncé…",
         "lang":"FR"|"EN", "authorName":"(opt)", "authorId":"(opt)", "date":"AAAA-MM-JJ" }

   DEUX VERSIONS DE L'ATTESTATION : le travailleur imprime/enregistre une
   version propre (côté site) ; la version téléversée ICI (champ « Attestation »)
   est la version DÉTAILLÉE qui montre le temps passé par section. Le temps est
   aussi écrit dans deux colonnes : « Temps total » et « Détail du temps ».
   → Créer ces 2 champs (texte) dans la table si absents. S'ils manquent, le
     Worker réessaie sans eux : l'attestation est enregistrée quand même.
   ───────────────────────────────────────────────────────────────────────── */

const AIRTABLE_BASE  = "appmq82YjvEUglYZU";   // base « Formations »
const AIRTABLE_TABLE = "tblSNMDt0yj7nBxXm";   // table « Attestations TMS (web) »
const FEEDBACK_TABLE = "tblHTxU78BWS513fF";   // table « Retours quiz TMS (web) » — POST /feedback
const PLAN_TABLE     = "tbl1AstxfQ4HRpCH4";   // table « Plans d'action TMS (web) » — POST /plan
const PLAN_PDF_FIELD = "fldSfwC2DfyP9dsTo";   // champ « Plan (PDF) »

/* Liste des employés, pour relier l'attestation au bon dossier. */
const EMP_TABLE      = "tbllKuNePDWZMr1cz";   // « Liste employé (registre formation) »
const EMP_NAME_FIELD = "Name";                // champ principal = nom complet

/* Champ pièce jointe qui reçoit l'image du certificat généré par le site. */
const ATTACH_FIELD   = "fldBlPonYY4pypKfT";   // champ « Attestation » (image)
const SIGN_FIELD     = "fldODv89ymncPkB9G";   // champ « Signature » (image PNG tracée)

/* Origines autorisées à appeler le Worker depuis un navigateur (CORS). */
const ALLOWED_ORIGINS = [
  "https://frankyray21.github.io",
];

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin);

    // Requête préliminaire CORS (envoyée automatiquement par le navigateur).
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const path = new URL(request.url).pathname.replace(/\/+$/, "");

    // GET : recherche d'employés (?q=...) ou simple page d'état.
    if (request.method === "GET") {
      const url = new URL(request.url);
      if (path === "/plan") return json({ ok: true, plans: true }, 200, cors);
      // Liste complète des employés : l'app la garde sur l'appareil pour
      // relier le plan au bon dossier même sans réseau (sous terre).
      if (path === "/employes") return listEmployees(env, cors);
      if (url.searchParams.has("q")) {
        return searchEmployees(url.searchParams.get("q") || "", env, cors);
      }
      return json({ ok: true, service: "attestations-tms" }, 200, cors);
    }

    if (request.method !== "POST") {
      return json({ ok: false, error: "Méthode non autorisée." }, 405, cors);
    }

    // POST /feedback : retour sur la qualité d'une question de quiz.
    // Table dédiée « Retours quiz TMS (web) » — n'a rien à voir avec les attestations.
    if (path === "/feedback") {
      return recordFeedback(request, env, cors);
    }

    // POST /plan : plan d'action de l'app « Autoévaluation TMS ».
    if (path === "/plan") {
      return recordPlan(request, env, cors);
    }

    // Lecture du corps JSON envoyé par le site.
    let body;
    try {
      body = await request.json();
    } catch (_) {
      return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);
    }
    if (!body || typeof body !== "object") return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);

    const name = clean(body.name, 120);
    if (!name) {
      return json({ ok: false, error: "Nom manquant." }, 400, cors);
    }

    const lang  = String(body.lang || "FR").toUpperCase() === "EN" ? "EN" : "FR";
    const score = clean(body.score, 20);   // ex. « 8/10 »
    const mine  = clean(body.mine, 80);     // optionnel
    const date  = isoDate(body.date);       // « AAAA-MM-JJ »
    let empId = validRecId(body.employeeId);   // lien vers la liste d'employés
    const timeTotal  = clean(body.timeTotal, 40);     // ex. « 24 min 30 s »
    const timeDetail = clean(body.timeDetail, 4000);  // temps par section (texte)
    const appRating  = Math.max(0, Math.min(5, parseInt(body.appRating, 10) || 0)); // sondage app : 1-5 (0 = non répondu)
    const appComment = clean(body.appComment, 2000);  // commentaire libre sur l'app
    const manualName = body.manualName === true;     // nom absent de la liste, entré à la main

    if (!env.AIRTABLE_TOKEN) {
      return json(
        { ok: false, error: "AIRTABLE_TOKEN non configuré sur le Worker." },
        500, cors
      );
    }

    // Repli : si aucun employé n'a été choisi explicitement dans la liste, on
    // tente une correspondance EXACTE du nom (casse/accents ignorés). Ainsi le
    // lien se fait même si la personne a tapé son nom sans cliquer la suggestion.
    if (!empId) empId = await findEmployeeByName(name, env);

    // Champs envoyés à Airtable (les noms correspondent exactement aux colonnes).
    const fields = {
      "Nom": name,
      "Formation": "Prévention TMS",
      "Date": date,
      "Langue": lang,
      "Source": "site web formation",
      // Relié à un employé → « Reçu ». Sinon → « À relier » (vérif manuelle).
      "Statut": empId ? "Reçu" : "À relier",
    };
    if (score) fields["Score quiz"] = score;
    if (mine)  fields["Mine"] = mine;
    if (empId) fields["Employé"] = [empId];

    // Champs « suivi du temps ». On les envoie d'abord ; si Airtable les refuse
    // (colonne pas encore créée), on réessaie SANS eux pour ne jamais bloquer
    // l'enregistrement de l'attestation.
    const timeFields = {};
    if (timeTotal)  timeFields["Temps total"] = timeTotal;
    if (timeDetail) timeFields["Détail du temps"] = timeDetail;
    if (appRating)  timeFields["Appréciation app"] = appRating;
    if (appComment) timeFields["Commentaire app"] = appComment;
    // Nom entré à la main et non relié à un employé → case « Nom saisi manuellement ».
    if (manualName && !empId) timeFields["Nom saisi manuellement"] = true;

    // Réponse perdue après l'écriture : le travailleur renvoie la même attestation.
    // On rend la ligne déjà créée, complétée de ce qui lui manque.
    const deja = await findAttestation({ name, date, score, empId, timeTotal }, env);
    if (deja) {
      const f = deja.fields || {};
      let lie = ((f["Employé"] || [])[0]) || "";
      if (!lie && empId) {
        const maj = await patchRecord(deja.id, { "Employé": [empId], "Statut": "Reçu" }, env);
        if (maj && maj.ok) lie = empId;
      }
      let image = (f["Attestation"] || []).length > 0, signature = (f["Signature"] || []).length > 0;
      if (!image && body.image) image = await uploadAttestationImage(deja.id, body.image, name, env);
      if (!signature && body.signature) signature = await uploadAttestationImage(deja.id, body.signature, name + " - signature", env, SIGN_FIELD);
      return json({ ok: true, id: deja.id, duplicate: true, linked: !!lie, image, signature }, 200, cors);
    }

    let at = await postRecord({ ...fields, ...timeFields }, env);
    if (at && !at.ok && Object.keys(timeFields).length) {
      at = await postRecord(fields, env);   // repli sans les colonnes de temps
    }
    // Dossier employé supprimé ou recréé depuis que l'appareil l'a mémorisé :
    // Airtable refuse le lien. On relie par le nom, sinon « À relier », plutôt
    // que de perdre l'attestation.
    if (at && at.status === 422 && validRecId(body.employeeId)) {
      const autre = await findEmployeeByName(name, env);
      empId = autre !== empId ? autre : "";
      delete fields["Employé"];
      if (empId) fields["Employé"] = [empId];
      fields["Statut"] = empId ? "Reçu" : "À relier";
      at = await postRecord({ ...fields, ...timeFields }, env);
      if (at && !at.ok && Object.keys(timeFields).length) at = await postRecord(fields, env);
    }
    if (!at) {
      return json({ ok: false, error: "Airtable injoignable." }, 502, cors);
    }
    if (!at.ok) {
      const detail = await at.text();
      return json(
        { ok: false, error: "Airtable a refusé l'enregistrement.", detail },
        502, cors
      );
    }

    const rec = await at.json();

    // Téléverse l'image du certificat (si fournie) dans le champ « Attestation ».
    let imaged = false, signed = false;
    if (rec && rec.id && body.image) {
      imaged = await uploadAttestationImage(rec.id, body.image, name, env);
    }
    // Signature tracée par le travailleur → pièce jointe dédiée « Signature ».
    if (rec && rec.id && body.signature) {
      signed = await uploadAttestationImage(rec.id, body.signature, name + " - signature", env, SIGN_FIELD);
    }
    return json({ ok: true, id: rec.id, linked: !!empId, image: imaged, signature: signed }, 200, cors);
  },
};

/* POST d'un enregistrement dans la table « Attestations TMS (web) ».
   Renvoie la Response Airtable, ou null en cas de panne réseau. */
async function postRecord(fields, env) {
  try {
    return await fetch(
      `https://api.airtable.com/v0/${AIRTABLE_BASE}/${AIRTABLE_TABLE}`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`,
          "Content-Type": "application/json",
        },
        // typecast: laisse Airtable convertir la date et retrouver les options.
        body: JSON.stringify({ fields, typecast: true }),
      }
    );
  } catch (e) {
    return null;
  }
}

/* Mise à jour d'une ligne existante de la même table (ou null en panne réseau). */
async function patchRecord(id, fields, env) {
  try {
    return await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE}/${AIRTABLE_TABLE}/${id}`, {
      method: "PATCH",
      headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ fields, typecast: true }),
    });
  } catch (e) {
    return null;
  }
}

/* Attestation déjà reçue : même nom, même jour, même score, depuis le site.
   Deux homonymes ne sont jamais confondus : le dossier employé doit être le même
   ou, si l'un des deux n'est pas relié, le temps de formation doit être identique.
   Renvoie null si rien n'est trouvé OU si la recherche échoue : mieux vaut un
   doublon qu'une attestation perdue. */
async function findAttestation({ name, date, score, empId, timeTotal }, env) {
  const texte = (v) => '"' + String(v).replace(/[\\"]/g, "\\$&") + '"';
  const formule = `AND({Nom}=${texte(name)},{Score quiz}=${texte(score)},{Source}="site web formation")`;
  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${AIRTABLE_TABLE}`
            + `?filterByFormula=${encodeURIComponent(formule)}`
            + `&maxRecords=20&sort%5B0%5D%5Bfield%5D=Date&sort%5B0%5D%5Bdirection%5D=desc`;
  try {
    const at = await fetch(url, { headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}` } });
    if (!at.ok) return null;
    const data = await at.json();
    return (data.records || []).find((r) => {
      const f = r.fields || {}, lie = (f["Employé"] || [])[0];
      const memePersonne = empId && lie ? lie === empId : String(f["Temps total"] || "") === timeTotal;
      return String(f["Date"] || "").slice(0, 10) === date && memePersonne;
    }) || null;
  } catch (e) {
    return null;
  }
}

/* ── retour sur une question de quiz → « Retours quiz TMS (web) » ─────────── */
async function recordFeedback(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);
  }
  if (!body || typeof body !== "object") return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);

  const rating = String(body.rating || "").toLowerCase();
  if (rating !== "up" && rating !== "down") {
    return json({ ok: false, error: "Avis manquant (up/down)." }, 400, cors);
  }
  if (!env.AIRTABLE_TOKEN) {
    return json({ ok: false, error: "AIRTABLE_TOKEN non configuré sur le Worker." }, 500, cors);
  }

  const lang = String(body.lang || "FR").toUpperCase() === "EN" ? "EN" : "FR";
  const voteId = clean(body.voteId, 80);   // clé stable : une par question et par appareil
  const fields = {
    "Question": clean(body.ref, 80) || clean(body.key, 120), // repère lisible (ex. « M02 · Q6 »), repli sur la clé technique
    "Avis": rating === "up" ? "👍 Bonne question" : "👎 À revoir",
    "Commentaire": clean(body.comment, 4000),
    "Quiz": clean(body.quiz, 160),
    "Énoncé": clean(body.question, 2000),
    "Nom": clean(body.authorName, 120),
    "Employé (id)": clean(body.authorId, 60),
    "Langue": lang,
    "Date": isoDate(body.date),
    "Source": "site web TMS",
    "Statut": "Nouveau",
  };
  if (voteId) fields["Réf"] = voteId;

  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${FEEDBACK_TABLE}`;
  const authH = { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" };

  // Collation : UNE seule ligne par vote. Si un enregistrement porte déjà cette
  // clé « Réf » (le travailleur a changé d'avis ou ajouté un commentaire), on le
  // MET À JOUR au lieu de créer un doublon ; sinon on crée.
  let existingId = "";
  if (voteId) {
    try {
      const q = url + "?maxRecords=1&filterByFormula=" + encodeURIComponent(`{Réf}="${voteId.replace(/"/g, "")}"`);
      const found = await fetch(q, { headers: authH });
      if (found.ok) {
        const d = await found.json();
        if (d.records && d.records[0]) existingId = d.records[0].id;
      }
    } catch (e) { /* en cas d'échec de recherche : on crée */ }
  }

  let at;
  try {
    // typecast: laisse Airtable retrouver/créer les options des sélections (Avis, Langue…).
    at = existingId
      ? await fetch(url + "/" + existingId, { method: "PATCH", headers: authH, body: JSON.stringify({ fields, typecast: true }) })
      : await fetch(url, { method: "POST", headers: authH, body: JSON.stringify({ fields, typecast: true }) });
  } catch (e) {
    return json({ ok: false, error: "Airtable injoignable." }, 502, cors);
  }
  if (!at.ok) {
    const detail = await at.text();
    return json({ ok: false, error: "Airtable a refusé le retour.", detail }, 502, cors);
  }
  const rec = await at.json();
  return json({ ok: true, id: rec.id, updated: !!existingId }, 200, cors);
}

/* ── plan d'action → « Plans d'action TMS (web) » ────────────────────────── */
const NIVEAUX = { "faible": "Faible", "modere": "Modéré", "eleve": "Élevé", "tres-eleve": "Très élevé" };

async function recordPlan(request, env, cors) {
  let body;
  try {
    body = await request.json();
  } catch (_) {
    return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);
  }
  if (!body || typeof body !== "object") return json({ ok: false, error: "Corps JSON invalide." }, 400, cors);
  const ref = clean(body.ref, 80);
  if (!/^pa-[A-Za-z0-9-]{6,76}$/.test(ref)) return json({ ok: false, error: "Référence de plan invalide." }, 400, cors);
  // Le nom est facultatif : sans nom (ou « anonymous »:true), le plan est gardé sous « Anonyme », sans lien à un employé.
  const anonyme = body.anonymous === true || !clean(body.name, 120);
  const name = anonyme ? "Anonyme" : clean(body.name, 120);
  const mesures = Array.isArray(body.mesures) ? body.mesures.filter((m) => m && typeof m === "object").slice(0, 120) : [];
  if (!mesures.length) return json({ ok: false, error: "Aucune mesure." }, 400, cors);
  if (!env.AIRTABLE_TOKEN) return json({ ok: false, error: "AIRTABLE_TOKEN non configuré sur le Worker." }, 500, cors);

  let empId = validRecId(body.employeeId);
  if (anonyme) empId = "";
  else if (!empId) empId = await findEmployeeByName(name, env);
  const manualName = !anonyme && body.manualName === true;
  const contraintes = (Array.isArray(body.contraintes) ? body.contraintes : []).slice(0, 40).map((c) => clean(c, 200)).filter(Boolean);
  // « qui » et « quand » ne sont plus demandés dans l'app ; un plan resté en file sur un appareil peut encore les porter.
  const quiQuand = (m) => { const q = [clean(m.qui, 60), clean(m.quand, 60)].filter(Boolean).join(", "); return q ? " — " + q : ""; };
  const ligne = (m) => "• " + clean(m.t, 300) + quiQuand(m) + (m.contrainte ? " (" + clean(m.contrainte, 200) + ")" : "");
  const perso = mesures.filter((m) => m && m.perso === true);
  const score = Math.max(0, Math.min(100, parseInt(body.score, 10) || 0));

  const fields = {
    "Nom": name,
    "Date": isoDate(body.date),
    "Statut": anonyme ? "Anonyme" : empId ? "Reçu" : "À relier",
    "Score de risque": score,
    "Contraintes": contraintes.map((c) => "• " + c).join("\n"),
    "Mesures": mesures.map(ligne).join("\n").slice(0, 90000),
    "Nombre de mesures": mesures.length,
    "Mesures ajoutées par le travailleur": perso.map(ligne).join("\n").slice(0, 20000),
    "Langue": String(body.lang || "FR").toUpperCase() === "EN" ? "EN" : "FR",
    "Nom saisi manuellement": manualName && !empId,
    "Réf": ref,
    "Source": "app Autoévaluation TMS",
  };
  const niveau = NIVEAUX[String(body.niveau || "")];
  if (niveau) fields["Niveau de risque"] = niveau;
  fields["Employé"] = empId ? [empId] : [];

  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${PLAN_TABLE}`;
  const authH = { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" };

  // Une ligne par plan : si la référence existe déjà (renvoi après coupure, ou plan
  // modifié puis réenregistré), on met à jour au lieu de créer un doublon.
  let existingId = "";
  try {
    const q = url + "?maxRecords=1&fields%5B%5D=" + encodeURIComponent("Réf") + "&filterByFormula=" + encodeURIComponent(`{Réf}="${ref}"`);
    const found = await fetch(q, { headers: authH });
    if (!found.ok) return json({ ok: false, error: "Airtable indisponible (recherche)." }, 502, cors);
    const d = await found.json();
    if (d.records && d.records[0]) existingId = d.records[0].id;
  } catch (e) {
    return json({ ok: false, error: "Airtable injoignable." }, 502, cors);
  }
  // Statut « Suivi fait » posé par le superviseur : ne pas l'écraser lors d'une mise à jour.
  if (existingId) delete fields["Statut"];
  const ecrire = () => existingId
    ? fetch(url + "/" + existingId, { method: "PATCH", headers: authH, body: JSON.stringify({ fields, typecast: true }) })
    : fetch(url, { method: "POST", headers: authH, body: JSON.stringify({ fields, typecast: true }) });
  let at;
  try {
    at = await ecrire();
    // Dossier employé supprimé ou recréé depuis la copie gardée sur l'appareil :
    // sans ce repli, le plan serait refusé à chaque essai et ne partirait jamais.
    if (at.status === 422 && !anonyme && validRecId(body.employeeId)) {
      const autre = await findEmployeeByName(name, env);
      empId = autre !== empId ? autre : "";
      fields["Employé"] = empId ? [empId] : [];
      if (!existingId) fields["Statut"] = empId ? "Reçu" : "À relier";
      at = await ecrire();
    }
  } catch (e) {
    return json({ ok: false, error: "Airtable injoignable." }, 502, cors);
  }
  if (!at.ok) {
    const detail = await at.text();
    return json({ ok: false, error: "Airtable a refusé le plan.", detail }, 502, cors);
  }
  const rec = await at.json();
  let pdf = false;
  if (rec && rec.id && body.pdf) {
    const fname = (clean(body.filename, 80).replace(/[^A-Za-z0-9 ._-]/g, "") || "plan-action-tms.pdf");
    const depot = await uploadAttachment(rec.id, body.pdf, fname, "application/pdf", PLAN_PDF_FIELD, env);
    pdf = !!depot;
    // La ligne garde seulement la dernière version du plan. L'ancien PDF n'est retiré qu'une fois
    // le nouveau déposé : un dépôt raté ne laisse jamais la ligne sans PDF ni signatures.
    const anciens = ((rec.fields && rec.fields["Plan (PDF)"]) || []).map((p) => p.id);
    const nouveaux = ((depot && depot[PLAN_PDF_FIELD]) || []).map((p) => p.id).filter((id) => id && !anciens.includes(id));
    if (anciens.length && nouveaux.length) {
      try {
        await fetch(url + "/" + rec.id, { method: "PATCH", headers: authH, body: JSON.stringify({ fields: { "Plan (PDF)": nouveaux.map((id) => ({ id })) } }) });
      } catch (_) { /* deux versions restent : rien n'est perdu */ }
    }
  }
  return json({ ok: true, id: rec.id, updated: !!existingId, linked: !!empId, pdf }, 200, cors);
}

/* Téléverse un fichier (data URL base64) dans un champ pièce jointe.
   Rend les champs renvoyés par Airtable, ou false si le dépôt a échoué. */
async function uploadAttachment(recordId, dataUrl, filename, defaultType, fieldId, env) {
  try {
    let b64 = String(dataUrl || ""), ct = defaultType;
    const m = b64.match(/^data:([^;]+);base64,(.*)$/);
    if (m) { ct = m[1]; b64 = m[2]; }
    if (!b64 || b64.length > 7000000 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return false;
    const r = await fetch(
      `https://content.airtable.com/v0/${AIRTABLE_BASE}/${recordId}/${fieldId}/uploadAttachment`,
      {
        method: "POST",
        headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ contentType: ct, file: b64, filename }),
      }
    );
    if (!r.ok) return false;
    const d = await r.json().catch(() => null);
    return (d && d.fields) || {};
  } catch (e) {
    return false;
  }
}

/* ── recherche d'employés (autocomplétion, insensible casse + accents) ────── */
async function searchEmployees(q, env, cors) {
  const term = deburr(clean(q, 50).toLowerCase());
  if (term.length < 2) return json({ ok: true, results: [] }, 200, cors);
  if (!env.AIRTABLE_TOKEN) {
    return json({ ok: false, error: "AIRTABLE_TOKEN non configuré." }, 500, cors);
  }

  // Le champ « Name » est mis en minuscules + accents retirés, puis comparé.
  const safe = term.replace(/["\\]/g, " ");
  const field = stripAccentsFormula(`LOWER({${EMP_NAME_FIELD}})`);
  const formula = `SEARCH("${safe}", ${field})`;
  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${EMP_TABLE}`
            + `?filterByFormula=${encodeURIComponent(formula)}`
            + `&maxRecords=8&fields%5B%5D=${encodeURIComponent(EMP_NAME_FIELD)}`;

  let at;
  try {
    at = await fetch(url, { headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}` } });
  } catch (e) {
    return json({ ok: false, results: [] }, 502, cors);
  }
  if (!at.ok) return json({ ok: false, results: [] }, 200, cors);

  const data = await at.json();
  const results = (data.records || [])
    .map((r) => ({ id: r.id, name: String((r.fields && r.fields[EMP_NAME_FIELD]) || "").trim() }))
    .filter((r) => r.name)
    .sort((a, b) => {
      // Les noms qui COMMENCENT par le terme tapé d'abord, puis alphabétique.
      const sa = deburr(a.name.toLowerCase()).startsWith(safe) ? 0 : 1;
      const sb = deburr(b.name.toLowerCase()).startsWith(safe) ? 0 : 1;
      return sa - sb || a.name.localeCompare(b.name, "fr");
    });
  return json({ ok: true, results }, 200, cors);
}

/* ── liste complète des employés (copie hors ligne de l'app) ─────────────────
   Seulement l'identifiant et le nom : rien d'autre ne quitte Airtable.
   Airtable renvoie 100 lignes par page : on suit « offset » jusqu'au bout. */
async function listEmployees(env, cors) {
  if (!env.AIRTABLE_TOKEN) {
    return json({ ok: false, error: "AIRTABLE_TOKEN non configuré." }, 500, cors);
  }
  const employes = [];
  let offset = "";
  for (let page = 0; page < 50; page++) {   // garde-fou : 5 000 noms
    const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${EMP_TABLE}`
              + `?pageSize=100&fields%5B%5D=${encodeURIComponent(EMP_NAME_FIELD)}`
              + (offset ? `&offset=${encodeURIComponent(offset)}` : "");
    let data;
    try {
      const at = await fetch(url, { headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}` } });
      if (!at.ok) return json({ ok: false, employes: [] }, 502, cors);
      data = await at.json();
    } catch (e) {
      return json({ ok: false, employes: [] }, 502, cors);
    }
    for (const r of data.records || []) {
      const name = String((r.fields && r.fields[EMP_NAME_FIELD]) || "").replace(/\s+/g, " ").trim();
      if (name && validRecId(r.id)) employes.push({ id: r.id, name });
    }
    offset = data.offset || "";
    if (!offset) break;
  }
  employes.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return json({ ok: true, employes, maj: new Date().toISOString() }, 200, cors);
}

/* Cherche UN employé dont le nom complet correspond exactement (casse/accents
   ignorés). Renvoie son record id, ou "" si aucun / plusieurs (ambigu). */
async function findEmployeeByName(name, env) {
  const term = deburr(clean(name, 120).toLowerCase()).replace(/["\\]/g, " ").trim();
  if (term.length < 2) return "";
  const field = stripAccentsFormula(`LOWER({${EMP_NAME_FIELD}})`);
  const formula = `TRIM(${field})="${term}"`;
  const url = `https://api.airtable.com/v0/${AIRTABLE_BASE}/${EMP_TABLE}`
            + `?filterByFormula=${encodeURIComponent(formula)}`
            + `&maxRecords=2&fields%5B%5D=${encodeURIComponent(EMP_NAME_FIELD)}`;
  try {
    const at = await fetch(url, { headers: { "Authorization": `Bearer ${env.AIRTABLE_TOKEN}` } });
    if (!at.ok) return "";
    const data = await at.json();
    const recs = data.records || [];
    return recs.length === 1 ? recs[0].id : "";
  } catch (e) {
    return "";
  }
}

/* Téléverse l'image (data URL base64) du certificat dans le champ pièce jointe
   « Attestation » du nouvel enregistrement, via l'API content d'Airtable. */
async function uploadAttestationImage(recordId, dataUrl, name, env, fieldId) {
  fieldId = fieldId || ATTACH_FIELD;
  try {
    let b64 = String(dataUrl || "");
    let ct = "image/png";
    const m = b64.match(/^data:([^;]+);base64,(.*)$/);
    if (m) { ct = m[1]; b64 = m[2]; }
    if (!b64 || b64.length > 7000000) return false;   // garde-fou (~5 Mo)
    const base = clean(name, 60).replace(/[^A-Za-z0-9 _-]/g, "").trim() || "attestation";
    const r = await fetch(
      `https://content.airtable.com/v0/${AIRTABLE_BASE}/${recordId}/${fieldId}/uploadAttachment`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${env.AIRTABLE_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ contentType: ct, file: b64, filename: base + ".png" }),
      }
    );
    return r.ok;
  } catch (e) {
    return false;
  }
}

/* ── utilitaires ────────────────────────────────────────────────────────── */
function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.indexOf(origin) >= 0 ? origin : (origin || "*");
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

function clean(v, max) {
  if (v == null) return "";
  return String(v).trim().slice(0, max);
}

function isoDate(v) {
  const d = v ? new Date(v) : null;
  if (d && !isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  // Sans date lisible : le jour au Québec (« sv-SE » écrit AAAA-MM-JJ), pas celui
  // du temps universel, qui change de jour dès 19 h ou 20 h.
  return new Date().toLocaleDateString("sv-SE", { timeZone: "America/Toronto" });
}

function validRecId(v) {
  return (typeof v === "string" && /^rec[A-Za-z0-9]{14}$/.test(v)) ? v : "";
}

/* Retire les accents d'une chaîne JS (terme recherché). */
function deburr(s) {
  return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/* Construit une formule Airtable qui retire les accents FR d'une expression. */
function stripAccentsFormula(expr) {
  const map = [
    ["à", "a"], ["â", "a"], ["ä", "a"], ["á", "a"], ["ã", "a"],
    ["é", "e"], ["è", "e"], ["ê", "e"], ["ë", "e"],
    ["î", "i"], ["ï", "i"], ["í", "i"],
    ["ô", "o"], ["ö", "o"], ["ó", "o"], ["õ", "o"],
    ["ù", "u"], ["û", "u"], ["ü", "u"], ["ú", "u"],
    ["ç", "c"], ["ñ", "n"],
  ];
  let f = expr;
  for (const [a, b] of map) f = `SUBSTITUTE(${f},"${a}","${b}")`;
  return f;
}
