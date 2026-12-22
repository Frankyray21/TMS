/* Transmission des attestations.
   create() : l'envoi demandé par la personne, page ouverte. Aucun envoi au chargement,
   aucune signature dans localStorage. Le reçu appartient à une identité.
   file()   : l'attestation signée sans réseau attend sur l'appareil (IndexedDB), puis
   part toute seule. Voir plus bas.
   Un échec réseau peut survenir après enregistrement côté serveur. Réessayer ne crée
   pas de doublon : le Worker reconnaît le même nom, la même date et le même score,
   d'où la date figée au premier essai. */
(function (root) {
  'use strict';
  var RECEIPT = 'tms_fg_receipt', PENDING = 'tms_fg_pending', SENT = 'tms_fg_sent';
  function localDate(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function identity(value) {
    return { name: String(value.name || '').trim(), employeeId: String(value.employeeId || '').trim() };
  }
  function same(a, b) {
    return !!a && !!b && a.name === b.name && (a.employeeId || '') === (b.employeeId || '');
  }
  function create(options) {
    var storage = options.storage, fetcher = options.fetch, active = null, revision = 0, memory = null;
    function current(person) { try { return !options.isCurrent || options.isCurrent(person); } catch (_) { return false; } }
    function read(key) { try { return JSON.parse(storage.getItem(key) || 'null'); } catch (_) { return null; } }
    function write(key, value) { try { storage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } }
    function remove(key) { try { storage.removeItem(key); } catch (_) {} }
    function status(person) {
      person = identity(person);
      var receipt = read(RECEIPT), pending = read(PENDING);
      if (receipt && receipt.version === 1 && same(receipt, person) &&
          ['sent', 'incomplete'].indexOf(receipt.status) !== -1 && typeof receipt.recordId === 'string' && receipt.recordId) return receipt;
      if (memory && same(memory, person)) return memory;
      if (pending && pending.version === 1 && same(pending, person) && ['waiting', 'uncertain'].indexOf(pending.status) !== -1) return pending;
      // Ancienne preuve locale : son horodatage exact et l'état de la signature
      // ne sont pas connus. Ne jamais la transformer en nouveau reçu complet.
      try {
        var old = storage.getItem(SENT) || '';
        if (/^fg\|(FR|EN)\|/.test(old)) {
          var tail = old.slice(6), date = tail.slice(-10), name = tail.slice(0, -11);
          if (name === person.name && /^\d{4}-\d{2}-\d{2}$/.test(date)) return { status: 'legacy', name: name, date: date };
        }
        if (storage.getItem(PENDING)) return { status: 'unsigned', name: person.name };
      } catch (_) {}
      return { status: 'unsigned', name: person.name };
    }
    function cancel(clear) {
      revision++;
      memory = null;
      if (active) { active.abort.abort(); active = null; }
      if (clear) { remove(PENDING); remove(RECEIPT); remove(SENT); }
    }
    async function send(payload) {
      var person = identity(payload);
      if (!current(person)) return { ok: false, status: 'cancelled' };
      if (active) return { ok: false, status: 'busy' };
      if (!person.name || payload.score !== '5/5 modules' || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(payload.signature || '')) return { ok: false, status: 'invalid' };
      var previous = status(person);
      if (['sent', 'incomplete', 'legacy'].indexOf(previous.status) !== -1) return { ok: previous.status !== 'incomplete', status: previous.status, receipt: previous };
      // Reprise après une réponse perdue : garder la date du premier essai, même le
      // lendemain, pour que le service retrouve la ligne au lieu d'en créer une autre.
      if (previous.status === 'uncertain' && /^\d{4}-\d{2}-\d{2}$/.test(previous.date || '')) {
        payload = Object.assign({}, payload, { date: previous.date });
      }
      var pending = { version: 1, status: 'waiting', name: person.name, employeeId: person.employeeId,
        date: payload.date || localDate(), attemptedAt: new Date().toISOString() };
      memory = pending;
      var saved = write(PENDING, pending);
      if (options.online && !options.online()) return { ok: false, status: 'waiting', persisted: saved };
      var token = ++revision, abort = new AbortController();
      active = { abort: abort };
      var timer = setTimeout(function () { abort.abort(); }, options.timeoutMs || 20000);
      // Dès que le POST part, une réponse perdue rend le résultat incertain.
      pending.status = 'uncertain'; saved = write(PENDING, pending);
      try {
        var response = await fetcher(options.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload), signal: abort.signal });
        var body = await response.json();
        if (token !== revision || !current(person)) return { ok: false, status: 'cancelled' };
        if (abort.signal.aborted || !response.ok || !body || body.ok !== true || typeof body.id !== 'string' || !body.id) return { ok: false, status: 'uncertain', persisted: saved };
        var receipt = { version: 1, status: body.signature === true ? 'sent' : 'incomplete',
          name: person.name, employeeId: person.employeeId, date: pending.date, sentAt: new Date().toISOString(),
          recordId: body.id, signatureConfirmed: body.signature === true, imageConfirmed: body.image === true };
        memory = receipt;
        saved = write(RECEIPT, receipt);
        if (saved) remove(PENDING);
        return { ok: receipt.status === 'sent', status: receipt.status, receipt: receipt, persisted: saved };
      } catch (_) {
        return { ok: false, status: token !== revision || !current(person) ? 'cancelled' : 'uncertain', persisted: saved };
      } finally {
        clearTimeout(timer);
        if (token === revision) active = null;
      }
    }
    return { status: status, send: send, cancel: cancel, busy: function () { return !!active; } };
  }

  /* ---------- FILE D'ENVOI : formation finie sous terre ----------
     La personne signe et touche « Transmettre » sans réseau. Son attestation complète
     (signature et copie en image) est gardée sur l'appareil, puis part toute seule au
     retour du réseau. Page fermée, appareil éteint ou passé à quelqu'un d'autre : elle
     arrive quand même, à son nom, sans nouvelle signature. Dès que le service confirme
     la signature, tout est effacé de l'appareil.
     IndexedDB et non localStorage : signature et copie prendraient la place de la
     progression. localStorage garde seulement qui attend (nom, date), pour l'affichage. */
  var FILE = 'tms_fg_file', REPOS = 55000, REFUS_MAX = 5;
  function complet(p) {
    return !!identity(p).name && p.score === '5/5 modules' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(p.signature || '');
  }
  function file(options) {
    var store = options.store, storage = options.storage, maintenant = options.maintenant || Date.now;
    var verrou = options.verrou || function (action) { return action(); }, annoncer = options.annoncer || function () {};
    var suite = Promise.resolve(), encours = null, connus = [], refuse = false;
    /* Une écriture à la fois : deux ajouts rapprochés ne font jamais deux dossiers pour la même personne. */
    function aLaSuite(action) { var r = suite.then(action); suite = r.catch(function () {}); return r; }
    function relire() {
      return store.tous().then(function (liste) {
        connus = liste.map(function (d) { var p = identity(d.payload); return { name: p.name, employeeId: p.employeeId, date: d.payload.date }; });
        try { if (connus.length) storage.setItem(FILE, JSON.stringify(connus)); else storage.removeItem(FILE); refuse = false; } catch (_) { refuse = true; }
        return liste;
      });
    }
    function attente() {
      if (!refuse) { try { var l = JSON.parse(storage.getItem(FILE) || '[]'); if (Array.isArray(l)) return l; } catch (_) {} }
      return connus;
    }
    function de(person) { person = identity(person); return attente().filter(function (d) { return same(d, person); })[0] || null; }
    function dossierDe(liste, person) { return liste.filter(function (d) { return same(identity(d.payload), person); })[0]; }
    function ajouter(payload) {
      if (!complet(payload)) return Promise.resolve(null);
      return aLaSuite(function () {
        return store.tous().then(function (liste) {
          /* Un seul dossier par personne : signer de nouveau remplace le tracé, la date du premier essai reste. */
          var avant = dossierDe(liste, identity(payload)), t = maintenant();
          var dossier = { ref: avant ? avant.ref : 'at-' + t.toString(36) + '-' + Math.random().toString(36).slice(2, 8), creeLe: avant ? avant.creeLe : t,
            payload: Object.assign({}, payload, avant ? { date: avant.payload.date } : null), refus: 0, dernierEssai: options.online() ? t : 0 };
          return store.mettre(dossier).then(relire).then(function () { return dossier; });
        });
      });
    }
    function retirer(ref) { return aLaSuite(function () { return store.retirer(ref).then(relire); }); }
    /* Nom corrigé avant l'envoi. Même nom, dossier employé ajouté : la signature reste bonne.
       Autre nom : ce n'est plus ce qui a été signé, la personne signe de nouveau. */
    function corriger(avant, apres) {
      avant = identity(avant); apres = identity(apres);
      return aLaSuite(function () {
        return store.tous().then(function (liste) {
          var d = dossierDe(liste, avant);
          if (!d) return liste;
          var suivant = avant.name !== apres.name ? store.retirer(d.ref) : store.maj(d.ref, function (x) {
            x.payload.employeeId = apres.employeeId; if (apres.employeeId) delete x.payload.manualName;
          });
          return suivant.then(relire);
        });
      }).then(function () { annoncer({ name: apres.name, employeeId: apres.employeeId }); });
    }
    /* Réponse du service, null s'il refuse, 'reseau' s'il ne répond pas. */
    function poster(payload) {
      var abort = new AbortController(), minuterie = setTimeout(function () { abort.abort(); }, options.timeoutMs || 45000);
      return options.fetch(options.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: abort.signal })
        .then(function (r) { return r.json().then(function (b) { return r.ok ? b : null; }, function () { return null; }); }, function () { return 'reseau'; })
        .then(function (b) { clearTimeout(minuterie); return b; });
    }
    function envoyerUn(ref) {
      return store.maj(ref, function (d) { d.dernierEssai = maintenant(); }).then(function (dossier) {
        if (!dossier) return null;   /* retiré entre-temps : nom corrigé */
        return poster(dossier.payload).then(function (b) {
          if (b === 'reseau') return { status: 'reseau' };
          if (b && b.ok === true && typeof b.id === 'string' && b.id && b.signature === true) return retirer(ref).then(function () { return recu(dossier, b); });
          /* Réponse du service, mais ligne ou signature non confirmée : le même dossier repartira. */
          return store.maj(ref, function (d) { d.refus = (d.refus || 0) + 1; }).then(function () { return { status: 'refus' }; });
        });
      });
    }
    function recu(dossier, b) {
      var person = identity(dossier.payload);
      var receipt = { version: 1, status: 'sent', name: person.name, employeeId: person.employeeId, date: dossier.payload.date,
        sentAt: new Date(maintenant()).toISOString(), recordId: b.id, signatureConfirmed: true, imageConfirmed: b.image === true };
      /* Appareil passé à quelqu'un d'autre : l'envoi se fait, sans reçu à l'écran de la personne suivante. */
      if (options.isCurrent(person)) { try { storage.setItem(RECEIPT, JSON.stringify(receipt)); storage.removeItem(PENDING); } catch (_) {} }
      annoncer({ name: person.name, employeeId: person.employeeId, receipt: receipt });
      return { status: 'sent', receipt: receipt };
    }
    /* « minute » : essai régulier, qui laisse de côté un dossier refusé cinq fois.
       « retour » : ouverture du site ou retour du réseau. « bouton » : tout de suite.
       Sauf au bouton, attendre une minute après un essai : le service écrit peut-être encore. */
    function envoyer(mode) {
      if (encours) return encours;
      if (!attente().length || !options.online()) return Promise.resolve([]);
      encours = Promise.resolve(verrou(function () {
        return store.tous().then(function (liste) {
          var t = maintenant(), faits = [];
          return liste.filter(function (d) { return mode === 'bouton' || (t - (d.dernierEssai || 0) >= REPOS && (mode === 'retour' || (d.refus || 0) < REFUS_MAX)); })
            .sort(function (a, b) { return a.creeLe - b.creeLe; })
            .reduce(function (avant, d) {
              return avant.then(function (coupe) {
                if (coupe) return true;   /* le réseau vient de tomber : les autres attendront */
                return envoyerUn(d.ref).then(function (r) { if (r) faits.push(r); return !!r && r.status === 'reseau'; });
              });
            }, Promise.resolve(false)).then(function () { return faits; });
        });
      })).catch(function () { return []; }).then(function (r) { encours = null; return r || []; });
      return encours;
    }
    return { ajouter: ajouter, retirer: retirer, corriger: corriger, envoyer: envoyer, relire: relire, attente: attente, de: de };
  }

  /* Rangement réel de la file. Rend null si le navigateur n'a pas IndexedDB : tout marche
     alors comme avant (la page doit rester ouverte pour transmettre). */
  function magasin() {
    var idb = null;
    try { idb = root.indexedDB; } catch (_) {}
    if (!idb) return null;
    function faire(mode, action) {
      var promesse = new Promise(function (ok, ko) {
        var r = idb.open('tms-attestations', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('dossiers', { keyPath: 'ref' }); };
        r.onerror = r.onblocked = function () { ko(r.error || new Error('IndexedDB')); };
        r.onsuccess = function () {
          var base = r.result, sortie;
          try {
            var t = base.transaction('dossiers', mode);
            t.oncomplete = function () { base.close(); ok(sortie); };
            t.onerror = t.onabort = function () { base.close(); ko(t.error || new Error('IndexedDB')); };
            action(t.objectStore('dossiers'), function (v) { sortie = v; });
          } catch (e) { base.close(); ko(e); }
        };
      });
      /* Certains navigateurs n'ouvrent jamais la base et ne le disent pas. */
      return Promise.race([promesse, new Promise(function (_, ko) { setTimeout(function () { ko(new Error('délai')); }, 5000); })]);
    }
    return {
      tous: function () { return faire('readonly', function (s, rendre) { var q = s.getAll(); q.onsuccess = function () { rendre(q.result || []); }; }); },
      mettre: function (d) {
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (_) {}
        return faire('readwrite', function (s) { s.put(d); });
      },
      maj: function (ref, modif) {
        return faire('readwrite', function (s, rendre) {
          var q = s.get(ref);
          q.onsuccess = function () { if (!q.result) return; modif(q.result); s.put(q.result); rendre(q.result); };
        });
      },
      retirer: function (ref) { return faire('readwrite', function (s) { s.delete(ref); }); }
    };
  }

  /* La file du site : une seule par page. Essais à l'ouverture, au retour du réseau, au retour
     sur la page et chaque minute, tant qu'une attestation attend. */
  var site = null;
  function duSite(endpoint) {
    if (site) return site;
    var store = magasin();
    if (!store) return null;
    site = file({
      store: store, endpoint: endpoint,
      storage: { getItem: function (k) { return localStorage.getItem(k); }, setItem: function (k, v) { localStorage.setItem(k, v); }, removeItem: function (k) { localStorage.removeItem(k); } },
      fetch: function (url, o) { return fetch(url, o); },
      online: function () { return navigator.onLine !== false; },
      isCurrent: function (person) {
        try {
          var s = root.TMSSession ? root.TMSSession.get() : JSON.parse(localStorage.getItem('tms_session') || 'null');
          return !!s && s.name === person.name && (s.empId || '') === person.employeeId;
        } catch (_) { return false; }
      },
      /* Deux onglets ouverts : un seul envoie. */
      verrou: function (action) {
        if (!navigator.locks || !navigator.locks.request) return action();
        return navigator.locks.request('tms-attestations', { ifAvailable: true }, function (l) { return l ? action() : []; });
      },
      annoncer: function (detail) { try { root.dispatchEvent(new CustomEvent('tms:attestations', { detail: detail })); } catch (_) {} }
    });
    function retour() { site.envoyer('retour'); }
    site.relire().then(retour, function () {});
    root.addEventListener('online', retour);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') retour(); });
    setInterval(function () { site.envoyer('minute'); }, 60000);
    return site;
  }
  root.TMSAttestation = { create: create, localDate: localDate, file: file, duSite: duSite };
  if (typeof module === 'object' && module.exports) module.exports = root.TMSAttestation;
})(typeof window === 'object' ? window : globalThis);
