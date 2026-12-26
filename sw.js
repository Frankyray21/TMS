/* Service worker · Prévention TMS · hors ligne complet */
/* VERSION remplacée automatiquement au déploiement par le hash du commit (.github/workflows/deploy-pages.yml) */
const VERSION = "tms-auto";
const CORE = [
  "./",
  "index.html",
  "index.en.html",
  "404.html",
  "formation.html",
  "formation.en.html",
  "formation-2.html", "formation-3.html", "formation-4.html", "formation-5.html",
  "formation-2.en.html", "formation-3.en.html", "formation-4.en.html", "formation-5.en.html",
  "formation-guidee.html",
  "formation-guidee.en.html",
  "evaluation-poste.html",
  "evaluation-poste.en.html",
  /* App autonome « Autoévaluation TMS » (evaluation/) : installable à part, utilisable hors ligne */
  "evaluation/",
  "evaluation/index.en.html",
  "evaluation/affiche.html",
  "evaluation/evaluation.css",
  "evaluation/evaluation.js",
  "evaluation/plan.js",
  "evaluation/plan-envoi.js",
  "evaluation/bilan.js",
  "evaluation/parcours.js",
  "echauffement.js",
  "images/echauffement/epaules-rotation.webp",
  "images/echauffement/dos-lateral.webp",
  "images/echauffement/deltoide-posterieur.webp",
  "images/echauffement/deltoide-anterieur.webp",
  "images/echauffement/poignets.webp",
  "images/echauffement/cou.webp",
  "images/echauffement/elevateur-omoplate.webp",
  "evaluation/manifest.webmanifest",
  "evaluation/manifest.en.webmanifest",
  "images/eval-icon-180.png",
  "images/eval-icon-192.png",
  "images/eval-icon-512.png",
  "images/eval-icon-maskable-512.png",
  "images/qr-evaluation.svg",
  "images/qr-evaluation.png",
  "diapos.js",
  "formation-guidee.js",
  "formation-guidee.en.js",
  "formation-attestation.js",
  "formation-parcours.css",
  "session.js",
  "retour.js",
  "quiz-feedback.js",
  "interactif.html",
  "manifest.webmanifest",
  "manifest.en.webmanifest",
  "vendor/model-viewer.min.js",
  "vendor/modern-screenshot.umd.js",
  "vendor/jspdf.umd.min.js",
  "vendor/pdfjs/pdf.min.mjs",
  "vendor/pdfjs/pdf.worker.min.mjs",
  /* Corps 3D de l'app (récit au défilement + carte interactive) : modèle léger + décodeur Draco,
     préchargés pour que l'app marche sous terre dès la première visite (~2,8 Mo). */
  "models/corps-anatomie-mobile.glb",
  "vendor/draco/draco_wasm_wrapper.js",
  "vendor/draco/draco_decoder.wasm",
  "images/assis_basdudos.jpg",
  "images/icon-180.png",
  "images/icon-192.png",
  "images/icon-512.png",
  "images/icon-maskable-512.png",
  "images/info_micro_ab.jpg",
  "images/info_micro_ab_en.jpg",
  "images/logo_roger.png",
  "images/og.jpg",
  /* dessins sans mots des diapos (diapos.js) */
  "images/posture-1-oui.webp",
  "images/posture-1-non.webp",
  "images/posture-2-oui.webp",
  "images/posture-2-non.webp",
  "images/posture-2-courbes.webp",
  "images/posture-3-oui.webp",
  "images/posture-3-non.webp",
  "images/posture-4-oui.webp",
  "images/posture-4-non.webp",
  "images/statique-muscle.webp",
  "images/disque-bouge.webp",
  "images/disque-fige.webp",
  "images/position-bras-loin.webp",
  "images/position-bras-leve.webp",
  "images/position-tronc.webp",
  "images/position-doigts.webp",
  "images/moyens-controle.svg",
  "images/sd_circulation.jpg",
  "images/sd_circulation_en.jpg",
  "images/sd_compression.jpg",
  "images/sd_compression_en.jpg",
  "images/sd_tubes_dynamique.jpg",
  "images/sd_tubes_dynamique_en.jpg",
  "images/sd_tubes_statique.jpg",
  "images/sd_tubes_statique_en.jpg",
  "images/tms_bursite.jpeg",
  "images/tms_carpien.jpeg",
  "images/tms_lombalgie.jpeg",
  "images/tms_tendinite.jpeg",
  "images/zone_cou.jpeg",
  "images/zone_coudes.jpeg",
  "images/zone_dos.jpeg",
  "images/zone_epaules.jpeg",
  "images/zone_genoux.jpeg",
  "images/zone_poignets.jpeg",
  "images/zones_corps.webp",
  "images/zones_corps_en.webp",
  "images/hero-anatomy.webp",
  "images/hero-corps.webp",
  "videos/preserver-son-corps-affiche.jpg"
];
/* pages + manifeste : doivent rester frais a chaque deploiement */
const PAGES = ["./", "index.html", "index.en.html",
  "partie-2.html", "partie-3.html", "partie-4.html", "partie-5.html",
  "partie-2.en.html", "partie-3.en.html", "partie-4.en.html", "partie-5.en.html",
  "formation.html", "formation.en.html",
  "formation-2.html", "formation-3.html", "formation-4.html", "formation-5.html",
  "formation-2.en.html", "formation-3.en.html", "formation-4.en.html", "formation-5.en.html",
  "formation-guidee.html", "formation-guidee.en.html",
  "evaluation-poste.html", "evaluation-poste.en.html",
  "evaluation/", "evaluation/index.en.html", "evaluation/evaluation.css", "evaluation/evaluation.js", "evaluation/plan.js", "evaluation/plan-envoi.js", "evaluation/bilan.js", "evaluation/parcours.js", "echauffement.js",
  "evaluation/manifest.webmanifest", "evaluation/manifest.en.webmanifest",
  "interactif.html", "manifest.webmanifest", "manifest.en.webmanifest",
  "styles.css", "app.js", "app.en.js", "formation.js", "diapos.js", "formation-guidee.js", "formation-guidee.en.js", "formation-attestation.js", "formation-parcours.css", "session.js", "retour.js", "quiz-feedback.js", "gsap.min.js", "hero-anim.js", "anatomy-hero-model.js"];

/* « Télécharger hors ligne » (bouton du pied de page) : tout ce qui n'est pas préchargé
   d'office — vidéo et modèles 3D — en plus des pages et images, pour un usage sans réseau. */
const EXTRA = ["videos/preserver-son-corps.mp4",
  "models/corps-anatomie-mobile.glb", "models/corps-anatomie-web.glb", "models/male-full-body-ecorche-hero.glb",
  "vendor/draco/draco_decoder.js", "vendor/draco/draco_decoder.wasm", "vendor/draco/draco_wasm_wrapper.js"];
const OFFLINE_ALL = Array.from(new Set(PAGES.concat(CORE, EXTRA)));

/* Polices Google du site : une adresse pour toutes les pages, une autre (avec l'italique) pour la formation
   guidée. À la toute première visite, la page n'est pas encore contrôlée par le service worker : sans
   préchargement, les polices ne seraient jamais mises en cache, et l'app ouverte depuis le code QR perdrait
   sa typographie hors ligne. */
const FONT_CSS = [
  "https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700;800&family=Barlow+Condensed:wght@600;700;800&display=swap",
  "https://fonts.googleapis.com/css2?family=Barlow:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Barlow+Condensed:wght@600;700;800&display=swap"];
async function precacheFonts(cache) {
  for (const adresse of FONT_CSS) {
    try {
      if (await cache.match(adresse, { ignoreVary: true })) continue;
      const res = await fetch(adresse, { mode: "cors" });
      if (!res.ok) continue;
      const css = await res.clone().text();
      const files = Array.from(new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || []));
      await Promise.all(files.map(async (u) => (await cache.match(u, { ignoreVary: true })) || cache.add(new Request(u, { mode: "cors" }))));
      await cache.put(adresse, res);   /* en dernier : une feuille gardée a toutes ses polices */
    } catch (_) { /* hors ligne à l'installation : les polices se mettront en cache au fil des visites */ }
  }
}

/* Mise à jour sur un réseau faible : ce qui n'a pas pu être retéléchargé (jsPDF, corps 3D, images) et les
   téléchargements volontaires (vidéo, gros modèles) sont repris de l'ancien cache avant sa suppression.
   Sans ça, une tablette « Prête hors ligne » ne l'était plus après une mise à jour. */
async function reprendreAnciens(cache, anciens) {
  let muet = false;   /* une seule attente si le réseau ne répond pas : l'activation ne doit pas traîner */
  for (const u of OFFLINE_ALL) {
    if (await cache.match(u, { ignoreSearch: true })) continue;
    for (const nom of anciens) {
      const vieux = await (await caches.open(nom)).match(u, { ignoreSearch: true });
      if (!vieux) continue;
      if (CORE.indexOf(u) === -1 && !muet) {
        /* gros fichier jamais retéléchargé d'office : on vérifie, si le réseau répond, qu'il n'a pas changé de taille */
        try {
          const tete = await avecDelai(fetch(u, { method: "HEAD", cache: "no-cache" }), DELAI_RESEAU);
          const a = tete.headers.get("content-length"), b = vieux.headers.get("content-length");
          if (tete.ok && a && b && a !== b) break;
        } catch (_) { muet = true; /* pas de réseau : la copie vaut mieux que rien */ }
      }
      await cache.put(u, vieux);
      break;
    }
  }
  if (await policesManquantes(cache)) {
    for (const nom of anciens) {
      const c = await caches.open(nom);
      for (const r of await c.keys()) if (/^https:\/\/fonts\./.test(r.url) && !(await cache.match(r, { ignoreVary: true }))) await cache.put(r, await c.match(r, { ignoreVary: true }));
    }
  }
}
async function policesManquantes(cache) {
  for (const u of FONT_CSS) if (!(await cache.match(u, { ignoreVary: true }))) return true;
  return false;
}

/* Réseau présent mais muet (wifi du chantier sans Internet) : passé DELAI_RESEAU, on sert la copie de l'appareil,
   et on retient le silence : les pages suivantes viennent tout de suite de la copie, sans attendre. Chaque page
   ouverte fait alors un petit essai en arrière-plan ; dès que le réseau répond vite, on revient au réseau d'abord.
   Une nouvelle version ne dépend pas de ce fichier-ci : le navigateur relit sw.js lui-même à chaque page, et
   l'installation prend tout au réseau, d'un bloc. */
const DELAI_RESEAU = 3000, DELAI_SANS_COPIE = 5000, DELAI_ESSAI = 2000, REPONSE_LENTE = 1000;
function avecDelai(promesse, ms) {
  return Promise.race([promesse, new Promise((_, ko) => setTimeout(() => ko(new Error("délai")), ms))]);
}
/* Par hôte : le site d'un côté, les polices Google de l'autre. Noté aussi dans le cache, parce que le navigateur
   arrête le service worker après quelques secondes sans travail. */
const SITE = new URL(self.location.href).hostname, muets = {};
const marqueMuet = (hote) => "reseau-muet/" + hote;
async function estMuet(hote) {
  if (!(hote in muets)) { const m = !!(await caches.match(marqueMuet(hote)).catch(() => 0)); if (!(hote in muets)) muets[hote] = m; }
  return muets[hote];
}
async function noterReseau(hote, muet) {
  if (muets[hote] === muet) return;
  muets[hote] = muet;
  try {
    const c = await caches.open(VERSION);
    if (muet) await c.put(marqueMuet(hote), new Response("")); else await c.delete(marqueMuet(hote));
  } catch (_) { /* stockage plein : le silence n'est retenu qu'en mémoire */ }
}
async function essayerReseau() {
  const essai = new AbortController(), fin = setTimeout(() => essai.abort(), DELAI_ESSAI);
  try { if ((await fetch("./", { method: "HEAD", cache: "no-store", signal: essai.signal })).ok) await noterReseau(SITE, false); }
  catch (_) { /* toujours muet, ou plus de réseau du tout */ }
  clearTimeout(fin);
}

/* Jamais deux versions dans la même page :
   - une page servie par la copie, ou identique à la copie, prend aussi ses scripts et ses styles dans la copie ;
   - une page plus vieille que la copie sort du cache HTTP du navigateur (10 minutes) : la copie la remplace ;
   - une page plus récente que la copie prend tout au serveur ; si un script n'arrive pas, elle se rouvre au complet
     depuis la copie ;
   - la copie installée reste entière : ce qu'on voit en ligne ne la remplace pas morceau par morceau (sauf sans
     numéro de version, « tms-auto » : là, rien d'autre ne la rafraîchirait). */
const pagesCopie = new Set(), pagesNeuves = new Map();
/* -1 : a est plus vieille que b ; 0 : même version ; 1 : a est plus récente ; undefined : le serveur n'en dit rien. */
function comparer(a, b) {
  const lire = (r, h) => (r.headers.get(h) || "").replace(/^W\//, ""), dits = ["etag", "last-modified"].filter((h) => lire(a, h) && lire(b, h));
  if (!dits.length) return undefined;
  if (dits.every((h) => lire(a, h) === lire(b, h))) return 0;
  return Date.parse(lire(a, "last-modified")) < Date.parse(lire(b, "last-modified")) ? -1 : 1;
}

/* Réseau d'abord ; la copie si le réseau échoue ou se tait ; sinon le secours. Sans rien de tout ça, on attend le réseau. */
async function reseauPuisCache(e, chercher, secours) {
  const page = e.request.mode === "navigate", id = (page ? e.resultingClientId : e.clientId) || "";
  const enCache = () => chercher().catch(() => undefined);   /* stockage illisible : le réseau doit quand même répondre */
  const copie = async () => {
    const r = await enCache(), ouverte = pagesNeuves.get(id);
    if (r && page && id) pagesCopie.add(id);
    if (r && ouverte && e.request.destination === "script" && Date.now() - ouverte < 10000) {
      e.waitUntil(noterReseau(SITE, true));   /* la page rouverte viendra de la copie, pas du réseau */
      return new Response("location.reload()", { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
    }
    return r;
  };
  const muet = await estMuet(SITE);
  if (muet && page) e.waitUntil(essayerReseau());
  if (muet || pagesCopie.has(id)) {
    const r = await copie();
    if (r) return r;
  }
  /* no-cache : le cache HTTP du navigateur tient encore les scripts de la version d'avant */
  const debut = Date.now(), connue = enCache(), init = pagesNeuves.has(id) ? { cache: "no-cache" } : undefined;
  const net = Promise.all([fetch(e.request, init), connue]).then(([r, c]) => {
    const ecart = r.ok && c && page && id && VERSION !== "tms-auto" ? comparer(r, c) : undefined;
    if (ecart === 1) pagesNeuves.set(id, Date.now());
    else if (ecart !== undefined) { pagesCopie.add(id); if (ecart) return c; }
    if (r.ok && (!c || VERSION === "tms-auto")) { /* ne pas écraser une copie saine du cache par une page d'erreur */
      const double = r.clone();
      e.waitUntil(caches.open(VERSION).then((x) => x.put(e.request, double)).catch(() => {}));
    }
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  try {
    const r = await avecDelai(net, (await connue) ? DELAI_RESEAU : DELAI_SANS_COPIE);
    if (r.status < 500) return r;
  } catch (_) {
    if (Date.now() - debut >= REPONSE_LENTE) e.waitUntil(noterReseau(SITE, true));
  }
  return (await copie()) || (secours && await secours()) || net;
}
/* La cotation vidéo ne marche qu'avec Internet : le dire, et offrir le retour au site (qui, lui, est sur l'appareil). */
function pageReseauRequis() {
  const html = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>Internet requis · Cotation vidéo</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0a0e17;color:#f1f5f9;font:18px/1.5 Barlow,system-ui,sans-serif}'
    + 'main{max-width:34rem;padding:1.5rem}h1{font-size:1.6rem;margin:0 0 .5rem}p{margin:.3rem 0}a{display:inline-block;margin:1.2rem .6rem 0 0;padding:.8rem 1.2rem;border-radius:10px;background:#a81a1c;color:#fff;font-weight:700;text-decoration:none}'
    + 'a+a{background:#111c2e;border:1px solid #64748b}.en{margin-top:1.4rem;color:#cbd5e1}</style></head><body><main>'
    + '<h1>Cet outil a besoin d\'Internet.</h1><p>Reviens avec du réseau, puis réessaie.</p><p class="en" lang="en">This tool needs the Internet. Come back with a connection, then try again.</p>'
    + '<a href="">Réessayer · Try again</a><a href="../">Retour au site · Back to the site</a></main></body></html>';
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}
/* Page demandée hors ligne : « dossier/index.html » et « dossier » valent « dossier/ » (evaluation/ est préchargé ainsi) */
async function pageEnCache(req) {
  const u = new URL(req.url);
  const essais = [u.pathname, u.pathname.replace(/index\.html$/, ""), u.pathname + "/"];
  for (const p of essais) {
    const r = await caches.match(p, { ignoreSearch: true });
    if (!r) continue;
    /* adresse sans « / » final : les liens relatifs de la page seraient faux, on redirige */
    return p === u.pathname + "/" ? Response.redirect(p, 302) : r;
  }
}
/* page inconnue : on ouvre l'accueil à SA propre adresse, sinon ses styles et liens ne se chargent pas */
async function versAccueil() {
  const racine = new URL("./", self.location.href).pathname;
  return (await caches.match(racine)) ? Response.redirect(racine, 302) : undefined;
}

/* App « Autoévaluation TMS » : tout ce qui est préchargé à l'installation (pages + CORE, dont son corps 3D).
   À l'installation, les fichiers de CORE sont pris « au mieux » : sur un réseau faible, il peut en manquer.
   L'app redemande donc cette liste à chaque ouverture (« app-download ») et affiche le résultat. */
const APP_ALL = Array.from(new Set(PAGES.concat(CORE)));
const DELAI_IMAGES = 180000, DELAI_POLICES = 10000;

/* 404.html ne compte pas : GitHub peut la servir avec le statut 404, que cache.add refuse, et « Prête hors ligne »
   n'arriverait jamais. Sans réseau, une adresse inconnue ouvre l'accueil. */
async function offlineMissing(cache, liste) {
  const out = [];
  for (const u of (liste || OFFLINE_ALL)) if (u !== "404.html" && !(await cache.match(u, { ignoreSearch: true }))) out.push(u);
  return out;
}

self.addEventListener("message", (e) => {
  const type = e.data && e.data.type;
  const reply = (m) => { if (e.source) e.source.postMessage(m); };
  if (type === "offline-status") {
    e.waitUntil((async () => {
      const missing = await offlineMissing(await caches.open(VERSION));
      reply({ type: "offline-status", ready: missing.length === 0 });
    })());
  } else if (type === "offline-download") {
    e.waitUntil((async () => {
      const cache = await caches.open(VERSION);
      const missing = await offlineMissing(cache);
      const total = OFFLINE_ALL.length;
      let done = total - missing.length, failed = 0;
      reply({ type: "offline-progress", done, total });
      for (const u of missing) {
        try { await cache.add(u); } catch (_) { failed++; }
        done++;
        reply({ type: "offline-progress", done, total });
      }
      reply({ type: "offline-done", failed });
    })());
  } else if (type === "app-download") {
    /* vérifie que tout ce qu'il faut à l'app est en cache et télécharge ce qui manque */
    e.waitUntil((async () => {
      const cache = await caches.open(VERSION);
      const missing = await offlineMissing(cache, APP_ALL);
      const total = APP_ALL.length;
      let done = total - missing.length, failed = 0;
      if (missing.length) reply({ type: "app-progress", done, total });
      for (const u of missing) {
        try { await cache.add(u); } catch (_) { failed++; }
        done++;
        reply({ type: "app-progress", done, total });
      }
      if (await policesManquantes(cache)) await avecDelai(precacheFonts(cache), DELAI_POLICES).catch(() => {});
      reply({ type: "app-done", failed, total, fetched: missing.length });
    })());
  }
});

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    /* pages : cache:"reload" pour contourner le cache HTTP et stocker des copies vraiment fraiches */
    await cache.addAll(PAGES.map((u) => new Request(u, { cache: "reload" })));
    /* images : best-effort, cache HTTP autorise (revalidation 304 peu couteuse) -> pas de re-telechargement force a chaque version.
       Attente bornée : le navigateur abandonne une installation de plus de 5 minutes, et la nouvelle version ne viendrait jamais. */
    const ASSETS = CORE.filter((u) => PAGES.indexOf(u) === -1);
    await avecDelai(Promise.allSettled(ASSETS.map((u) => cache.add(u))), DELAI_IMAGES).catch(() => {});
    await avecDelai(precacheFonts(cache), DELAI_POLICES).catch(() => {});
    /* NB : la grosse video (~26 Mo) n'est plus prechargee -> elle se charge a la lecture, ce qui allege fortement le 1er chargement / les MAJ */
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    const anciens = keys.filter((k) => k.indexOf("tms-") === 0 && k !== VERSION);
    try { await reprendreAnciens(await caches.open(VERSION), anciens.slice().reverse()); } catch (_) { /* stockage plein */ }
    /* Ne purger QUE nos propres caches (préfixe « tms- ») : l'origine
       frankyray21.github.io est partagée avec les autres sites (Wiki SST,
       Procédures MRI, RodBot…) — leurs caches hors-ligne ne doivent jamais être touchés. */
    await Promise.all(anciens.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  /* L'outil de cotation vidéo est une application distincte, servie sous
     /cotation-video/. On la laisse entièrement au réseau : sans ça, ses modules
     et surtout son modèle de pose (plusieurs mégaoctets) atterriraient dans le
     cache du site, qu'on vient justement d'assainir. */
  if (url.origin === self.location.origin && url.pathname.includes("/cotation-video/")) {
    /* Sans réseau : un message clair, pas la page d'erreur du navigateur. */
    if (req.mode === "navigate") e.respondWith(avecDelai(fetch(req), 4 * DELAI_RESEAU).catch(() => pageReseauRequis()));
    return;
  }

  /* Pages : réseau d'abord (contenu frais), cache en secours */
  if (req.mode === "navigate") {
    e.respondWith(reseauPuisCache(e, () => pageEnCache(req), versAccueil));
    return;
  }

  /* Ressources du site et polices Google */
  const sameOrigin = url.origin === self.location.origin;
  const isFont = url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";
  if (sameOrigin || isFont) {
    /* JS/CSS du site : réseau d'abord -> les mises à jour s'appliquent au prochain chargement
       (fini l'ancien code en cache dans la PWA) ; cache en secours hors ligne.
       Le reste (images, polices) : cache d'abord. */
    const freshFirst = sameOrigin && /\.(js|css)(\?|$)/i.test(url.pathname);
    e.respondWith((async () => {
      if (freshFirst) return reseauPuisCache(e, () => caches.match(req));
      /* ignoreVary : la feuille des polices est servie avec « Vary » sur des en-têtes de requête
         qui diffèrent entre le préchargement et l'appel de la page */
      const cached = await caches.match(req, isFont ? { ignoreVary: true } : undefined);
      if (cached) return cached;
      const net = fetch(req).then((r) => {
        if (r.ok || r.type === "opaque") {
          const double = r.clone();
          e.waitUntil(caches.open(VERSION).then((c) => c.put(req, double)).catch(() => {}));
        }
        if (isFont) e.waitUntil(noterReseau(url.hostname, false));
        return r;
      });
      e.waitUntil(net.catch(() => {}));
      if (!isFont) return net.catch(() => Response.error()); /* cached est forcément absent ici (déjà testé plus haut) */
      /* La feuille des polices retient l'affichage de toute la page : on ne l'attend pas longtemps, et pas deux
         fois. Sans elle, la page s'affiche avec la police de l'appareil. */
      if (await estMuet(SITE) || await estMuet(url.hostname)) return Response.error();
      const debut = Date.now();
      try { return await avecDelai(net, DELAI_RESEAU); }
      catch (_) {
        if (Date.now() - debut >= REPONSE_LENTE) e.waitUntil(noterReseau(url.hostname, true));
        return Response.error();
      }
    })());
  }
});
