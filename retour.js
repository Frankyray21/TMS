/* Bouton « Retour » du téléphone et du navigateur.
   Retour ferme d'abord la fenêtre du dessus, puis revient à l'étape d'avant, puis quitte la page.
   Pour cela, chaque fenêtre ouverte et chaque étape de la formation guidée a son entrée dans l'historique.
   Les fenêtres restent à leurs pages : ici, on regarde lesquelles sont ouvertes, et on les ferme avec leur
   propre bouton. Chargé par toutes les pages qui ont une fenêtre, français et anglais. */
(function () {
  'use strict';
  if (window.TMSRetour || !window.history || !history.pushState || !window.MutationObserver) return;

  /* [ fenêtre ouverte, son bouton pour fermer ; sans bouton : un toucher à côté la ferme ] */
  var FENETRES = [
    ['.toc.menu-ouvert', '.toc-menu'],                    // menu du téléphone
    ['#cmdk.open', ''],                                    // recherche
    ['#modal.open', '#mclose'], ['#lb.open', '#lbclose'],  // fiche d'un TMS, image agrandie
    ['#voile.ouvert', '#fermer'], ['.voile-sim.ouvert', '[id^="fermer-"]'],
    ['.sess-ov.open', '.sess-x'], ['.tour-root.open', '.tour-skip'],   // session, visite guidée
    ['#zoneFiche:not([hidden])', '.zf-close'], ['#tmsTypeFiche:not([hidden])', '.zf-close'],
    ['#evPartage:not([hidden])', '#evPartageX'], ['.pl-sigplein', '.pl-sigplein-non'],   // autoévaluation
    ['#detailSegment:not([hidden])', '#detailFermer']      // cotation vidéo
  ];
  var fenetres = [];      // ouvertes, dans l'ordre
  var etapes = [];        // étapes ouvertes par la page (formation guidée), dans l'ordre
  var suiveur = null;     // la page montre les étapes qu'on lui redonne ; false = elle refuse
  var enRoute = null;     // déplacement demandé par ce script, pas encore arrivé
  var minuterie = 0, remettre = false;
  var ensuite = '';       // page à ouvrir quand ce déplacement est arrivé
  var depart = 0;         // la page s'en va : on attend le serveur jusqu'à cette heure-là

  /* Ce que dit une entrée : { e: étapes, f: nombre de fenêtres, y: défilement au moment d'ouvrir }.
     Le reste de l'état appartient à la page (l'autoévaluation y note sa partie). */
  function marque() { var s = history.state; return s && s.tms && s.tms.e ? s.tms : null; }
  function hauteur(m) { return m.e.length + m.f; }
  function voulue() { return etapes.length + fenetres.length; }
  function memes(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  /* Une fenêtre fige la page (body « fixed », décalé vers le haut) : la vraie position est alors dans ce décalage. */
  function position() { var b = document.body; return window.pageYOffset || (b && b.style && -parseInt(b.style.top, 10)) || 0; }
  function ecrire(n, nouvelle) {
    var s = {}, avant = history.state;
    for (var c in avant) s[c] = avant[c];
    s.tms = { e: etapes.slice(0, n), f: Math.max(0, n - etapes.length), y: position() };
    try { history[nouvelle ? 'pushState' : 'replaceState'](s, ''); } catch (e) {}   // iOS refuse au-delà de 100 par 30 secondes
  }
  /* Une fenêtre s'ouvre et se ferme sans que la page bouge : le navigateur ne doit pas la redéfiler. */
  function defilement() {
    try { history.scrollRestoration = suiveur || fenetres.length ? 'manual' : 'auto'; } catch (e) {}
  }

  function regarder() {
    var ouvertes = [];
    FENETRES.forEach(function (p) {
      [].forEach.call(document.querySelectorAll(p[0]), function (el) { ouvertes.push({ el: el, bouton: p[1] }); });
    });
    var a = function (liste, x) { return liste.some(function (y) { return y.el === x.el; }); };
    fenetres = fenetres.filter(function (x) { return a(ouvertes, x); }).concat(ouvertes.filter(function (x) { return !a(fenetres, x); }));
  }
  function fermer(f) {
    /* La page peut poser une question avant (signature tracée) : elle annule cet évènement pour rester ouverte. */
    if (!f.el.dispatchEvent(new CustomEvent('tms:retour', { cancelable: true }))) return;
    var b = f.bouton ? f.el.querySelector(f.bouton) : f.el;
    if (b) b.click();
  }

  /* L'historique suit ce qui est ouvert : une entrée par étape et par fenêtre, pas une de plus. */
  function accorder() {
    clearTimeout(minuterie); minuterie = 0;
    if (enRoute) return;
    var n = voulue(), m = marque();
    if (!m) { ecrire(etapes.length); m = marque(); if (!m) return; }
    var ici = hauteur(m);
    /* Reculer annule un changement de page tant que le serveur n'a pas répondu. La personne qui ouvre et referme le menu en
       attendant resterait là. L'entrée en trop attend : elle s'efface quand on revient, ou plus tard si la page est restée. */
    if (ici > n) { if (Date.now() < depart) planifier(1000); else aller(n - ici); return; }
    if (!memes(m.e, etapes.slice(0, ici)) || (ici < n && fenetres.length)) ecrire(ici);
    if (fenetres.length) defilement();   // avant d'empiler : l'entrée de dessous garde ce réglage
    while (ici < n) ecrire(++ici, true);
    defilement();
  }
  function planifier(ms) { clearTimeout(minuterie); minuterie = setTimeout(function () { regarder(); accorder(); }, ms); }
  /* Recule (entrées en trop) ou avance (la page a refusé de fermer : son entrée est encore là, juste après). */
  function aller(n) {
    enRoute = { vers: voulue(), garde: setTimeout(function () { enRoute = null; if (n < 0) ecrire(voulue()); else accorder(); repartir(); }, 1500) };   // rien n'est venu : le navigateur a oublié ces entrées
    history.go(n);
  }

  window.addEventListener('popstate', function () {
    var m = marque();
    depart = 0;   // un déplacement est arrivé : le changement de page qui attendait est annulé
    if (enRoute) {
      var arrive = m && hauteur(m) === enRoute.vers;
      clearTimeout(enRoute.garde); enRoute = null;
      if (arrive && repartir()) return;
      ensuite = '';
      if (arrive) { replacer(m); accorder(); } else planifier(150);   // un Retour de la personne s'est glissé là : il arrive aussi
      return;
    }
    regarder();
    if (!m) { accorder(); return; }   // lien « #… » dans la page : nouvelle entrée, rien ne se ferme
    /* Menu, puis « #section », puis Retour : l'entrée quittée avec le menu ouvert est restée « manuelle ». On remet la page où elle était. */
    try { if (!suiveur && !m.f && !fenetres.length && history.scrollRestoration === 'manual') window.scrollTo({ top: m.y || 0, behavior: 'instant' }); } catch (e) {}
    for (var n = fenetres.length; n > m.f; n--) {
      fermer(fenetres[n - 1]); regarder();
      if (fenetres.length >= n) break;   // elle est restée ouverte
    }
    if (!memes(m.e, etapes) && suiveur && suiveur(m.e.slice()) !== false) etapes = m.e.slice();
    replacer(m);
    if (voulue() > hauteur(m)) aller(voulue() - hauteur(m)); else accorder();
  });
  /* Page rechargée sur une entrée au défilement « manuel » : on la remet où elle était. */
  function replacer(m) {
    if (!remettre || m.f) return;
    remettre = false;
    var poser = function () { if (window.pageYOffset < 5) window.scrollTo({ top: m.y || 0, behavior: 'instant' }); };
    if (document.readyState === 'complete') poser(); else window.addEventListener('load', poser);
  }

  /* Une fenêtre vient de se fermer, son entrée est encore là : la garder obligerait à faire deux Retour.
     On recule d'abord, on change de page ensuite. Jamais les deux à la fois : tant que le serveur n'a pas
     répondu, un recul annule le changement de page, et le lien touché ne mène nulle part. */
  function enTrop() { regarder(); var m = marque(); return !!enRoute || (!!m && hauteur(m) > voulue()); }
  function partir(url) { ensuite = url; depart = 0; accorder(); }
  function repartir() { var url = ensuite; ensuite = ''; if (url) quitter(url); return !!url; }
  function quitter(url) { attendre(); location.href = url; }
  function attendre() { depart = Date.now() + 60000; }   // au pire, une entrée en trop pendant une minute ; trop court, le lien touché ne mènerait nulle part
  window.addEventListener('beforeunload', attendre);   // tout le reste : page rechargée, « location.href » d'un autre script
  window.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'), ici = location.href.split('#')[0] + '#';
    var suivi = a && !e.defaultPrevented && !e.button && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) &&
      (!a.target || a.target === '_self') && !a.hasAttribute('download') && /^http/.test(a.href);
    if (suivi && a.origin === location.origin && enTrop()) {
      e.preventDefault();
      if (!enRoute && a.href.indexOf(ici) === 0) location.replace(a.href);   // « #section » : tout de suite, à la place de l'entrée
      else partir(a.href);
      return;
    }
    if (suivi && a.href.indexOf(ici) !== 0) attendre();   // iPhone : il n'a pas « beforeunload »
    if (!minuterie) planifier(60);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { if (enRoute) clearTimeout(enRoute.garde); enRoute = null; ensuite = ''; depart = 0; regarder(); accorder(); } });

  new MutationObserver(function () {
    var avant = fenetres; regarder();
    if (fenetres.length > avant.length) accorder();        // ouverte : son entrée tout de suite
    else if (fenetres.length < avant.length) planifier(60); // fermée : une autre fenêtre ou un lien suit peut-être
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });

  window.TMSRetour = {
    /* La page donne ses étapes ouvertes ; Retour et Avancer les lui redonnent par « suivre ». */
    etapes: function (liste) { etapes = liste.slice(); regarder(); accorder(); },
    suivre: function (f) { suiveur = f; defilement(); },
    /* Changer de page par le code, juste après avoir fermé une fenêtre. Un « location.href » tout court serait annulé par le retour en arrière. */
    aller: function (url) { if (enTrop()) partir(url); else quitter(url); }
  };

  /* Page rechargée, ou retrouvée par Retour : rien n'est ouvert, on efface les entrées des fenêtres et des étapes d'avant. */
  var debut = marque();
  try { remettre = !!debut && history.scrollRestoration === 'manual'; } catch (e) {}
  regarder(); accorder();
  if (debut && !hauteur(debut)) replacer(debut);
})();
