/* Page simulée pour les essais : juste assez de navigateur pour faire tourner un vrai script du site.
   Pas un essai lui-même (son nom ne finit pas par .test.cjs). Aucune dépendance. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const RACINE = path.join(__dirname, '..');

/* Sélecteurs utilisés par le site : balise, #id, .classe, [attribut], [attribut=valeur], :checked, descendants, enfant direct (>), :scope, virgules */
function morceau(e, s) {
  const reste = s.replace(/\[([\w-]+)(?:=(["']?)([^\]"']*)\2)?\]/g, (_, n, q, v) => (e.hasAttribute(n) && (v === undefined || e.getAttribute(n) === v) ? '' : '!'))
    .replace(/:checked/g, () => (e.checked ? '' : '!'));
  if (reste.includes('!')) return false;
  return (reste.match(/[#.]?[\w-]+/g) || []).every(m => (m[0] === '#' ? e.id === m.slice(1) : m[0] === '.' ? e.classList.contains(m.slice(1)) : e.tagName === m.toUpperCase()));
}
function correspond(e, selecteur, scope) {
  return selecteur.split(',').some(s => {
    const suite = s.trim().split(/\s+/);
    if (!morceau(e, suite.pop())) return false;
    let p = e.parentNode;
    while (suite.length) {
      const m = suite.pop();
      if (m === '>') { const parent = suite.pop(); if (!p || !(parent === ':scope' ? p === scope : p.tagName && morceau(p, parent))) return false; p = p.parentNode; continue; }
      while (p && !(p.tagName && morceau(p, m))) p = p.parentNode; if (!p) return false; p = p.parentNode;
    }
    return true;
  });
}

class Element {
  constructor(tag, document) {
    Object.assign(this, { tagName: String(tag).toUpperCase(), ownerDocument: document, childNodes: [], attributs: {}, ecoutes: {}, dataset: {}, style: {}, hidden: false, disabled: false, checked: false, value: '', parentNode: null, texte: '' });
    const noms = new Set();
    this.classList = { add: (...l) => l.forEach(x => noms.add(x)), remove: (...l) => l.forEach(x => noms.delete(x)), contains: x => noms.has(x), toggle: (x, o) => ((o === undefined ? !noms.has(x) : o) ? noms.add(x) : noms.delete(x)) };
    Object.defineProperty(this, 'className', { get: () => [...noms].join(' '), set: v => { noms.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => noms.add(x)); } });
  }
  get children() { return this.childNodes; }
  get firstChild() { return this.childNodes[0] || (this.texte ? { nodeValue: this.texte } : null); }
  get textContent() { return this.texte + this.childNodes.map(e => e.textContent).join(''); }
  set textContent(t) { this.childNodes = []; this.texte = String(t == null ? '' : t); }
  get innerHTML() { return this.html || ''; }
  set innerHTML(h) { this.childNodes = []; this.texte = ''; this.html = String(h); }
  get src() { return this.attributs.src || ''; } set src(v) { this.attributs.src = v; }
  setAttribute(n, v) { if (n === 'id') this.id = String(v); if (n === 'class') this.className = v; this.attributs[n] = String(v); }
  getAttribute(n) { if (n === 'type' && this.type) return this.type; if (n === 'id') return this.id || null; if (n.startsWith('data-') && this.dataset[n.slice(5)] !== undefined) return this.dataset[n.slice(5)]; return n in this.attributs ? this.attributs[n] : null; }
  hasAttribute(n) { return this.getAttribute(n) !== null; }
  removeAttribute(n) { delete this.attributs[n]; }
  appendChild(e) { if (e.parentNode) e.remove(); e.parentNode = this; this.childNodes.push(e); this.ownerDocument.arrivee(e); return e; }
  insertBefore(e, avant) { if (e.parentNode) e.remove(); const i = this.childNodes.indexOf(avant); e.parentNode = this; this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, e); return e; }
  removeChild(e) { this.childNodes = this.childNodes.filter(x => x !== e); e.parentNode = null; return e; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  contains(e) { for (; e; e = e.parentNode) if (e === this) return true; return false; }
  tous() { return this.childNodes.flatMap(e => (e.tagName ? [e, ...e.tous()] : [])); }
  matches(s) { return correspond(this, s); }
  closest(s) { for (let e = this; e && e.tagName; e = e.parentNode) if (correspond(e, s)) return e; return null; }
  querySelectorAll(s) { return this.tous().filter(e => correspond(e, s, this)); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  addEventListener(t, f) { (this.ecoutes[t] ||= []).push(f); }
  dispatchEvent(ev) {
    ev.target ||= this; ev.preventDefault ||= () => {};
    for (let e = this; e; e = e.parentNode) (e.ecoutes[ev.type] || []).forEach(f => f.call(e, ev));
    (this.ownerDocument.ecoutes[ev.type] || []).forEach(f => f(ev));
    return true;
  }
  click() { if (!this.disabled) this.dispatchEvent({ type: 'click' }); }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() {} setPointerCapture() {}
  getBoundingClientRect() { return { top: 0, left: 0, right: 320, bottom: 200, width: 320, height: 200 }; }
  getContext() { return new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); }
  toDataURL() { return 'data:image/png;base64,AAAA'; }
}

/* Une page ouverte. « stockage » (Map) est l'appareil : plusieurs pages le partagent, et un onglet prévient les autres.
   « horloge » : { t } en millisecondes. « scripts » : fichiers du site que la page peut charger à la demande. */
function page({ lang = 'fr', stockage = new Map(), horloge = { t: Date.now() }, reseau = { ok: true }, repondre, onglets = [], verrous, scripts = true, adresse = '/TMS/evaluation/' } = {}) {
  const document = new Element('document', null);
  Object.assign(document, { ownerDocument: document, tagName: null, activeElement: null, visibilityState: 'visible', readyState: 'complete' });
  const minuteries = [], intervalles = [], appels = [], charges = [], p = { rechargements: 0 };
  document.createElement = t => new Element(t, document);
  document.createTextNode = t => { const e = new Element('#texte', document); e.tagName = ''; e.texte = String(t); return e; };
  document.getElementById = id => document.tous().find(e => e.id === id) || null;
  document.documentElement = new Element('html', document); document.documentElement.lang = lang; document.documentElement.setAttribute('lang', lang);
  document.arrivee = () => {}; document.baseURI = 'https://exemple.test/TMS/';
  document.childNodes.push(document.documentElement); document.documentElement.parentNode = document;
  document.head = document.documentElement.appendChild(new Element('head', document));
  document.body = document.documentElement.appendChild(new Element('body', document));
  const RealDate = Date;
  class DateSimulee extends RealDate { constructor(...a) { if (a.length) super(...a); else super(horloge.t); } static now() { return horloge.t; } }
  const prevenir = (key, newValue) => onglets.forEach(o => { if (o !== p && o.ouvert) o.evenement('storage', { key, newValue }); });
  const localStorage = {
    getItem: k => (stockage.has(k) ? stockage.get(k) : null),
    setItem: (k, v) => { v = String(v); if (stockage.get(k) === v) return; stockage.set(k, v); prevenir(k, v); },
    removeItem: k => { if (stockage.delete(k)) prevenir(k, null); }
  };
  const session = new Map(), ecoutes = {};
  const window = {
    document, localStorage, sessionStorage: { getItem: k => session.get(k) ?? null, setItem: (k, v) => session.set(k, v), removeItem: k => session.delete(k) },
    location: { pathname: adresse, search: '', hash: '', reload() { p.rechargements++; } }, history: { state: null, pushState(s) { this.state = s; }, back() { this.state = null; } },
    navigator: { get onLine() { return reseau.ok; } }, scrollY: 0, innerHeight: 740, innerWidth: 390, devicePixelRatio: 1, scrollTo() {}, confirm: () => true, prompt() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener: (t, f) => (ecoutes[t] ||= []).push(f), dispatchEvent: ev => { (ecoutes[ev.type] || []).forEach(f => f(ev)); return true; },
    setTimeout: (f, ms) => { minuteries.push({ f, ms: ms || 0 }); return minuteries.length; }, clearTimeout: i => { if (minuteries[i - 1]) minuteries[i - 1].f = null; },
    setInterval: (f, ms) => { intervalles.push({ f, ms }); return intervalles.length; }, clearInterval() {}, requestAnimationFrame: f => minuteries.push({ f, ms: 16 }),
    fetch: async (url, o = {}) => {
      appels.push({ url: String(url), methode: o.method || 'GET', corps: o.body ? JSON.parse(o.body) : null });
      if (!reseau.ok) throw new TypeError('hors ligne');
      const r = repondre ? await repondre(String(url), o) : { ok: true };
      return { ok: r.http ? r.http < 400 : true, status: r.http || 200, json: async () => r };
    },
    Event: class { constructor(type) { this.type = type; } }, CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o && o.detail; } },
    Date: DateSimulee, Blob, URL: Object.assign(function (...a) { return new URL(...a); }, { createObjectURL: () => 'blob:essai', revokeObjectURL() {} }), console, btoa, AbortController, Promise
  };
  window.window = window; window.self = window;
  if (verrous) window.navigator.locks = verrous;
  const contexte = vm.createContext(window);
  const executer = f => vm.runInContext(fs.readFileSync(path.join(RACINE, f), 'utf8'), contexte, { filename: f });
  document.arrivee = e => {
    if (e.tagName !== 'SCRIPT' || !e.src) return;
    charges.push(e.src);
    Promise.resolve().then(() => { if (!scripts) { if (e.onerror) e.onerror(); return; } if (/^vendor\//.test(e.src)) { if (p.vendor) p.vendor(window, e.src); } else executer(e.src); if (e.onload) e.onload(); });
  };
  Object.assign(p, {
    window, document, stockage, horloge, appels, charges, ouvert: true, executer,
    evenement(type, detail = {}) { (ecoutes[type] || []).forEach(f => f({ type, ...detail })); (document.ecoutes[type] || []).forEach(f => f({ type, ...detail })); },
    /* laisse finir les promesses et les courtes attentes (pas les délais de garde de 10 secondes et plus) */
    async calme(tours = 12) { for (let i = 0; i < tours; i++) { await new Promise(r => setImmediate(r)); minuteries.filter(m => m.f && m.ms < 10000).forEach(m => { const f = m.f; m.f = null; f(); }); } },
    minutes(n) { for (let i = 0; i < n * 2; i++) { horloge.t += 30000; intervalles.forEach(x => { if (x.ms <= 30000 || i % 2) x.f(); }); } },
    fermer() { this.evenement('pagehide'); this.ouvert = false; }
  });
  onglets.push(p);
  return p;
}

/* L'app d'autoévaluation : vrai evaluation/plan.js, cases et bouton « Tout effacer » comme dans app.js.
   « cases » : d'autres cases, { clé: libellé }. */
const CASES_BASE = { 's-efforts': 'Efforts importants', 's-postures': 'Postures contraignantes', 's-douleur': 'Douleur déjà présente' };
function app(options = {}) {
  const p = page(options), d = p.document, w = p.window, CASES = { ...CASES_BASE, ...options.cases };
  const ajouter = (parent, tag, id) => { const e = d.createElement(tag); if (id) e.id = id; parent.appendChild(e); return e; };
  const section = ajouter(d.body, 'section', 'evaluation'), form = ajouter(section, 'form', 'form-sim');
  const cases = Object.keys(CASES).map(cle => { const c = ajouter(form, 'input'); c.type = 'checkbox'; c.dataset.cle = cle; return c; });
  const publier = () => {
    const coches = cases.filter(c => c.checked).map(c => ({ cle: c.dataset.cle, libelle: CASES[c.dataset.cle], cat: 'bio', catNom: 'La tâche', poids: 2, conseil: 'Conseil', pistes: [], fiches: [] }));
    w.TMS_EVAL = { coches, score: coches.length * 10, niveau: 'faible', niveauTexte: 'Risque faible' };
    d.dispatchEvent(new w.CustomEvent('tms:evaluation', { detail: w.TMS_EVAL }));
  };
  d.dispatchEvent = ev => { (d.ecoutes[ev.type] || []).forEach(f => f(ev)); return true; };
  form.addEventListener('change', publier);
  ajouter(section, 'button', 'sim-raz').addEventListener('click', () => { cases.forEach(c => { c.checked = false; }); publier(); });
  ajouter(ajouter(d.body, 'section', 'plan'), 'div', 'planApp');
  w.TMS_EVAL = { coches: [], score: 0, niveau: 'faible', niveauTexte: '' };
  p.pdf = [];
  p.vendor = (win, src) => { if (/jspdf/.test(src) && options.vraiPDF) { const m = { exports: {} }; new Function('module', 'exports', 'require', fs.readFileSync(path.join(RACINE, src), 'utf8'))(m, m.exports, () => ({})); win.jspdf = m.exports; } else if (/jspdf/.test(src)) win.jspdf = { jsPDF: class { constructor() { return new Proxy({}, { get: (_, k) => (k === 'output' ? () => new ArrayBuffer(8) : k === 'getTextWidth' ? () => 40 : k === 'splitTextToSize' ? t => [String(t)] : k === 'getNumberOfPages' ? () => 1 : (...a) => { if (k === 'text') p.pdf.push([].concat(a[0]).join(' ')); }) }); } } }; };
  p.executer('evaluation/plan.js');
  return Object.assign(p, {
    cocher: (...cles) => cles.forEach(k => { const c = cases.find(x => x.dataset.cle === k); c.dispatchEvent({ type: 'pointerdown' }); c.checked = true; form.dispatchEvent({ type: 'change' }); }),
    coches: () => cases.filter(c => c.checked).map(c => c.dataset.cle),
    mesures: () => { d.querySelectorAll('.pl-facteur').forEach((_, i) => { const f = d.querySelectorAll('.pl-facteur')[i], b = f.querySelector('.pl-opt') || f.querySelector('.pl-option input'); if (b.tagName === 'INPUT') { b.checked = true; b.dispatchEvent({ type: 'change' }); } else b.click(); }); },
    nom: () => d.getElementById('plNom').value, aide: () => d.getElementById('plNomAide').textContent,
    ajouterMesure(texte) { const f = d.querySelector('.pl-ajout'); f.querySelector('input').value = texte; f.dispatchEvent({ type: 'submit' }); },
    ecrireNom: v => { const c = d.getElementById('plNom'); c.value = v; c.dispatchEvent({ type: 'input' }); },
    async enregistrer() { d.querySelector('.pl-enregistrer').dispatchEvent({ type: 'pointerdown' }); d.querySelector('.pl-enregistrer').click(); await p.calme(); },
    fini: () => { const b = d.querySelector('.pl-fini'); b.dispatchEvent({ type: 'pointerdown' }); b.click(); },
    avis: () => { const a = d.querySelector('.pl-avis'); return a.hidden ? '' : a.textContent; },
    bandeau: () => { const a = d.querySelector('.sess-alerte'); return a ? a.textContent : ''; },
    envoi: () => d.querySelector('.pl-envoi').textContent
  });
}

/* Lignes de texte d'un PDF fait par jsPDF (police intégrée, alphabet occidental) */
function lignesPDF(uri) {
  const buf = Buffer.from(uri.split(',')[1], 'base64'), brut = buf.toString('latin1'), lignes = [], cp = new TextDecoder('windows-1252');
  for (const m of brut.matchAll(/stream\r?\n/g)) {
    if (brut.slice(m.index - 3, m.index) === 'end') continue;
    let page; try { page = require('node:zlib').inflateSync(buf.subarray(m.index + m[0].length)).toString('latin1'); } catch (e) { continue; }
    for (const t of page.matchAll(/\(((?:\\.|[^\\)])*)\) Tj/g)) lignes.push(cp.decode(Buffer.from(t[1].replace(/\\(\d{3}|.)/g, (_, c) => (c.length === 3 ? String.fromCharCode(parseInt(c, 8)) : c)), 'latin1')));
  }
  return lignes;
}

module.exports = { page, app, lignesPDF, Element, RACINE };
