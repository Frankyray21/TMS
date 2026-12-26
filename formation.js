/* Ancien parcours (5 pages formation*.html), par-dessus la copie de la base de connaissances.
   (1) progression (5 parties)  (2) parcours : une sous-section à la fois
   (3) à la fin de la partie 5 : l'adresse de la formation guidée.
   Il ne délivre plus d'attestation : seule la formation guidée le fait. Ce que la personne a déjà
   fait ici reste sur l'appareil, et une attestation en file d'attente part encore (session.js).
   Chargé UNIQUEMENT sur les pages formation*.html, après app.js / app.en.js. */
(function () {
  var path = (location.pathname.split('/').pop() || 'formation.html').toLowerCase();
  if (path.indexOf('formation') !== 0) return;
  var EN = /\.en\.html$/.test(path);
  var mm = path.match(/^formation-(\d)/);
  var PART = mm ? parseInt(mm[1], 10) : 1, TOTAL = 5;
  var NEXTFILE = PART < TOTAL ? (PART === 1 ? 'formation-2' : 'formation-' + (PART + 1)) + (EN ? '.en.html' : '.html') : null;
  var PREVFILE = PART > 1 ? (PART === 2 ? 'formation' : 'formation-' + (PART - 1)) + (EN ? '.en.html' : '.html') : null;
  var GUIDEE = 'formation-guidee' + (EN ? '.en.html' : '.html');
  var KEY = 'tms_form_done', SKEY = 'tms_form_sent';
  var T = EN ? {
    lbl: 'Earlier course', prev: 'Previous', next: 'Next', nextPart: 'Next part', finish: 'Guided training',
    ey: 'What next?', h: 'Your certificate is in the guided training',
    quoi: 'Do the guided training, then sign at the end.', ouvrir: 'Open the guided training',
    garde: function (n) { return 'Parts done here: ' + n + ' of ' + TOTAL + '. This stays saved on this device, but it does not count toward the certificate.'; },
    envoyee: function (nom, le) { return 'The certificate for ' + nom + ', sent on ' + le + ', is still on record.'; }
  } : {
    lbl: 'Ancien parcours', prev: 'Précédent', next: 'Suivant', nextPart: 'Partie suivante', finish: 'Formation guidée',
    ey: 'Et maintenant ?', h: 'Ton attestation est dans la formation guidée',
    quoi: 'Fais la formation guidée, puis signe à la fin.', ouvrir: 'Ouvrir la formation guidée',
    garde: function (n) { return 'Parties faites ici : ' + n + ' sur ' + TOTAL + '. C’est gardé sur cet appareil, mais ça ne compte pas pour l’attestation.'; },
    envoyee: function (nom, le) { return 'L’attestation de ' + nom + ', envoyée le ' + le + ', reste enregistrée.'; }
  };

  function getDone() { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(function (n) { return n >= 1 && n <= TOTAL; }); } catch (e) { return []; } }
  /* Mémoire pleine ou bloquée : session.js avertit le travailleur (les 5 parties sont 5 pages). */
  function garder(k, v) { try { localStorage.setItem(k, v); } catch (e) { try { window.dispatchEvent(new Event('tms:stockage-refuse')); } catch (e2) {} } }
  function saveDone(a) { garder(KEY, JSON.stringify(a)); }
  function markPartDone() { var d = getDone(); if (d.indexOf(PART) < 0) { d.push(PART); saveDone(d); } renderProg(); }

  /* ---------- progression ---------- */
  function renderProg() {
    var el = document.getElementById('formProg'); if (!el) return;
    var n = getDone().length;
    el.querySelector('.fp-frac').textContent = n + ' / ' + TOTAL + (n >= TOTAL ? ' ✓' : '');
    var track = el.querySelector('.fp-track');
    if (track) track.setAttribute('aria-valuenow', n);
    el.querySelector('.fp-track > i').style.width = Math.round(n / TOTAL * 100) + '%';
    el.classList.toggle('done', n >= TOTAL);
  }
  function buildProg() {
    var anchor = document.querySelector('.toc .toc-brand');
    if (!anchor || document.getElementById('formProg')) return;
    var w = document.createElement('div'); w.id = 'formProg'; w.className = 'form-prog';
    w.innerHTML = '<div class="fp-top"><span class="fp-lbl">' + T.lbl + '</span><span class="fp-frac"></span></div><div class="fp-track" role="progressbar" aria-label="' + T.lbl + '" aria-valuemin="0" aria-valuemax="' + TOTAL + '"><i></i></div>';
    anchor.parentNode.insertBefore(w, anchor.nextSibling);
    renderProg();
  }

  /* ---------- la suite (fin de la dernière partie) : où faire la formation qui donne l'attestation ---------- */
  function buildSuite() {
    if (PART !== TOTAL) return;
    var main = document.querySelector('main.main') || document.querySelector('.main');
    if (!main || document.getElementById('formSuite')) return;
    var sec = document.createElement('section');
    sec.id = 'formSuite'; sec.setAttribute('tabindex', '-1');
    sec.innerHTML = '<div class="wrap"><div class="eyebrow">' + T.ey + '</div>'
      + '<h2 class="title">' + T.h + '</h2><p class="lead">' + T.quoi + '</p>'
      + '<p><a class="btn" href="' + GUIDEE + '">' + T.ouvrir + ' &rarr;</a></p>'
      + '<div class="form-garde" id="formGarde"></div></div>';
    main.appendChild(sec);
  }
  /* « Nom|2026-03-04 » : écrit seulement quand le Worker a confirmé l'enregistrement. */
  function dejaEnvoyee() {
    var v = ''; try { v = localStorage.getItem(SKEY) || ''; } catch (e) {}
    var m = v.match(/^(.+)\|(\d{4})-(\d\d)-(\d\d)$/); if (!m) return '';
    return T.envoyee(m[1], new Date(+m[2], +m[3] - 1, +m[4]).toLocaleDateString(EN ? 'en-CA' : 'fr-CA', { year: 'numeric', month: 'long', day: 'numeric' }));
  }
  /* Rien ne disparaît sans le dire : ce qui est déjà fait ici, et l'attestation déjà partie d'ici. */
  function renderSuite() {
    var g = document.getElementById('formGarde'); if (!g) return;
    g.innerHTML = '';
    [T.garde(getDone().length), dejaEnvoyee()].forEach(function (t) {
      if (!t) return;
      var p = document.createElement('p'); p.textContent = t; g.appendChild(p);
    });
  }

  /* ---------- parcours : une sous-section à la fois ---------- */
  var steps = [], cur = 0;
  function buildSteps() {
    var main = document.querySelector('main.main') || document.querySelector('.main');
    if (!main) return false;
    var sections = [].slice.call(main.children).filter(function (n) { return n.tagName === 'SECTION'; });
    if (!sections.length) return false;
    sections.forEach(function (sec) {
      var wrap = sec.querySelector(':scope > .wrap') || sec;
      var kids = [].slice.call(wrap.children);
      var subAt = [];
      kids.forEach(function (k, i) { if (k.matches && k.matches('h3.sub-h')) subAt.push(i); });
      if (!subAt.length) { steps.push({ sec: sec, wrap: wrap, prefix: [], block: kids }); return; }
      var prefix = kids.slice(0, subAt[0]);
      for (var s = 0; s < subAt.length; s++) {
        var end = (s + 1 < subAt.length) ? subAt[s + 1] : kids.length;
        steps.push({ sec: sec, wrap: wrap, prefix: prefix, block: kids.slice(subAt[s], end) });
      }
    });
    return steps.length > 0;
  }
  function show(i) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach(function (st) { st.sec.style.display = 'none'; });
    var cs = steps[cur]; cs.sec.style.display = '';
    [].slice.call(cs.wrap.children).forEach(function (c) { c.style.display = 'none'; });
    cs.prefix.forEach(function (n) { n.style.display = ''; });
    cs.block.forEach(function (n) { n.style.display = ''; });
    var fin = cs.sec.id === 'formSuite', avis = document.querySelector('.legacy-training-notice');
    if (fin) { markPartDone(); renderSuite(); }
    if (avis) avis.hidden = fin;   /* la dernière étape dit déjà la même chose */
    updateNav();
    try { window.scrollTo(0, 0); } catch (e) {}
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    if (cs.sec.querySelector('#scene')) setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 60);
  }
  function updateNav() {
    var bar = document.getElementById('fnav'); if (!bar) return;
    var last = cur === steps.length - 1;
    bar.querySelector('.fn-pos').textContent = (cur + 1) + ' / ' + steps.length;
    bar.querySelector('.fn-prev').disabled = (cur === 0 && !PREVFILE);
    var nx = bar.querySelector('.fn-next');
    nx.innerHTML = (last ? (NEXTFILE ? T.nextPart : T.finish) : T.next) + ' <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    nx.classList.toggle('fn-final', last);
  }
  function goNext() {
    if (cur < steps.length - 1) { show(cur + 1); return; }
    markPartDone();
    location.href = NEXTFILE || GUIDEE;
  }
  function goPrev() {
    if (cur > 0) { show(cur - 1); return; }
    if (PREVFILE) location.href = PREVFILE + '#last';
  }
  function buildNav() {
    if (document.getElementById('fnav')) return;
    var bar = document.createElement('div'); bar.id = 'fnav'; bar.className = 'fnav';
    bar.innerHTML = '<button type="button" class="fn-prev"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg> ' + T.prev + '</button><span class="fn-pos" aria-live="polite"></span><button type="button" class="fn-next"></button>';
    (document.querySelector('main.main') || document.querySelector('.main') || document.body).appendChild(bar);
    bar.querySelector('.fn-prev').addEventListener('click', goPrev);
    bar.querySelector('.fn-next').addEventListener('click', goNext);
  }
  /* Adresse vers une section précise (menu, « À revoir » du quiz) : l'étape qui la contient.
     Les autres étapes sont masquées, le navigateur ne peut pas y défiler tout seul. */
  function stepOfHash() {
    if (location.hash === '#last') return steps.length - 1;
    var el = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    for (var i = 0; el && i < steps.length; i++) {
      if (steps[i].sec === el || steps[i].block.some(function (n) { return n === el || n.contains(el); })) return i;
    }
    return el ? -1 : 0;
  }
  function initSteps() {
    if (!buildSteps()) return;
    document.documentElement.classList.add('fmode');
    buildNav();
    show(stepOfHash());
    window.addEventListener('hashchange', function () { var i = stepOfHash(); if (location.hash && i >= 0) show(i); });
  }

  function init() { buildProg(); buildSuite(); initSteps(); }
  if (document.readyState !== 'loading') init();
  else document.addEventListener('DOMContentLoaded', init);
})();
