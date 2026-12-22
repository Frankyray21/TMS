/* AnatomyHeroModel — visuel 3D du hero.
   Composant réutilisable : custom element <anatomy-hero-model>, basé sur <model-viewer>
   (le moteur 3D déjà embarqué dans le projet : vendor/model-viewer.min.js).

   Deux modes :
   1) Écorché (par défaut) — modèle musculaire seul (Diego Luján García, Sketchfab, CC BY 4.0).
   2) Systèmes (attribut data-systems) — modèle multi-systèmes (Z-Anatomy, CC BY-SA) :
      révélation des couches du corps (Muscles → Os → Nerfs → Articulations).
      La révélation est pilotée au scroll (on « épluche » les couches en descendant) ET
      rejoue toute seule en boucle quand on ne scrolle pas.

   Principes communs : chargement différé, repli image fixe (petits écrans / appareils lents /
   économiseur de données / erreur / hors-ligne), rotation lente en boucle, respect de
   prefers-reduced-motion (pose fixe), arrêt de l'animation quand le hero n'est plus visible.
   Élément purement décoratif (aria-hidden, ne capte pas les clics). */
(function () {
  "use strict";

  var MV_SRC = "vendor/model-viewer.min.js";
  var mvLoading = null;

  function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  // Charge le moteur <model-viewer> une seule fois (réutilise celui de la carte du corps s'il est déjà demandé).
  function loadModelViewer() {
    if (window.customElements && customElements.get("model-viewer")) return Promise.resolve();
    if (mvLoading) return mvLoading;
    mvLoading = new Promise(function (resolve, reject) {
      if (!document.querySelector('script[data-mv]')) {
        var s = document.createElement("script");
        s.type = "module"; s.src = MV_SRC; s.setAttribute("data-mv", "");
        s.onerror = reject;
        document.head.appendChild(s);
      }
      var t0 = Date.now();
      (function wait() {
        if (window.customElements && customElements.get("model-viewer")) return resolve();
        if (Date.now() - t0 > 12000) return reject(new Error("model-viewer timeout"));
        setTimeout(wait, 120);
      })();
    });
    return mvLoading;
  }

  var RM = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── Profils de cadrage caméra (le ZOOM est piloté par le scroll : gros plan en haut
  //    de page → corps entier après avoir scrollé ; le visuel reste épinglé pendant ce temps). ──
  // Écorché : modèle à grande échelle (rayon en dizaines de mètres).
  var ECORCHE = {
    theta: 26, phi: 86, phiAmp: 2.5, fov: "30deg",
    rClose: 86, rFull: 178, tyClose: 6, tyFull: -9, tx: -0.09, tz: -0.49,
    minR: "40m", maxR: "240m", spin: 14000, exposure: "0.92"
  };
  // Multi-systèmes (Z-Anatomy) : modèle à échelle humaine (~1,7 m de haut, centre y≈0,86).
  var CORPS = {
    theta: 18, phi: 84, phiAmp: 2, fov: "30deg",
    rClose: 1.95, rFull: 3.5, tyClose: 1.25, tyFull: 0.86, tx: 0, tz: 0,
    minR: "1.2m", maxR: "5m", spin: 16000, exposure: "1.0"
  };

  var BOB_PERIOD = 9000; // ms — rythme du léger basculement vertical de la caméra

  // Révélation des systèmes : scènes successives (matériau → opacité) CHORÉGRAPHIÉES —
  // chaque système apparaît sur sa meilleure vue (theta = angle d'ancrage, en degrés,
  // croissant pour que le corps tourne toujours dans le même sens) :
  // muscles de face, squelette en 3/4, nerfs de dos (plexus et moelle), articulations
  // de profil arrière, puis FINALE « zones à risque » : retour de face (+360°, tour
  // complet bouclé) sur les muscles, où les 8 pastilles rouges s'allument une à une.
  // On garde un squelette discret en fond pour les nerfs et les articulations (sinon ils « flottent »),
  // et le squelette entier sous les muscles : sans lui, la tête n'a pas de crâne (aucun muscle ne le recouvre).
  var SYS_SCENES = [
    { theta: 18,  zones: false, alphas: { Muscles: 1, Os: 1, Nerfs: 0, Articulations: 0 } },
    { theta: 100, zones: false, alphas: { Muscles: 0, Os: 1, Nerfs: 0, Articulations: 0 } },
    { theta: 205, zones: false, alphas: { Muscles: 0, Os: 0.18, Nerfs: 1, Articulations: 0 } },
    { theta: 288, zones: false, alphas: { Muscles: 0, Os: 0.30, Nerfs: 0, Articulations: 1 } },
    { theta: 378, zones: true,  alphas: { Muscles: 1, Os: 1, Nerfs: 0, Articulations: 0 } }
  ];
  // Finale : les 8 zones TMS (positions calibrées sur ce modèle — mêmes repères que la carte du corps).
  // Clés des zones (même ordre que ZONE_DOTS) : l'app d'autoévaluation met en avant celles du travailleur (data-mine).
  var ZONE_KEYS = ["cou", "epaules", "haut-dos", "bas-dos", "coudes", "poignets-mains", "genoux", "chevilles-pieds"];
  var ZONE_DOTS = [
    "0 1.45 0.08", "-0.18 1.37 0.05", "0 1.20 -0.10", "0 0.97 -0.12",
    "-0.21 1.02 0", "-0.22 0.80 0.02", "0.10 0.46 0.10", "0.10 0.08 0.08"
  ];
  var SYS_SEG_MS = 7000;  // durée d'une étape en mode auto (sans scroll) — transition lente et contemplative
  var SYS_HOLD = 0.28;    // part de l'étape où le système reste pleinement visible AVANT le fondu
                          // (le reste — 72 % — est un fondu LINÉAIRE lent : on voit la progression couche par couche)
  var IDLE_MS = 1100;     // délai sans scroll avant que la révélation rejoue toute seule
  var SCROLL_SPAN = 1.6;  // distance de scroll (en hauteurs d'écran) pour dérouler tout le zoom + la révélation
                          // (plus la valeur est grande, plus la transition au scroll est lente/progressive)

  function orbit(theta, phi, r) { return theta + "deg " + phi + "deg " + r + "m"; }

  // Repli image fixe : petits écrans, appareils peu dotés ou économiseur de données.
  // minW : largeur minimale pour la 3D (981 px pour le hero ; 768 px — tablettes — en mode section).
  function prefersStatic(minW) {
    if (!(window.matchMedia && window.matchMedia("(min-width: " + (minW || 981) + "px)").matches)) return true;
    var c = navigator.connection;
    if (c && c.saveData) return true;
    if (navigator.deviceMemory && navigator.deviceMemory < 4) return true;
    return false;
  }

  function AnatomyHeroModel() { return Reflect.construct(HTMLElement, [], AnatomyHeroModel); }
  AnatomyHeroModel.prototype = Object.create(HTMLElement.prototype);
  AnatomyHeroModel.prototype.constructor = AnatomyHeroModel;

  AnatomyHeroModel.prototype.targetStr = function (ty) {
    var c = this.cfg;
    return c.tx + "m " + ty + "m " + c.tz + "m";
  };

  AnatomyHeroModel.prototype.connectedCallback = function () {
    if (this._init) return;
    this._init = true;
    this.setAttribute("aria-hidden", "true");

    this._src = this.getAttribute("data-src") || "models/male-full-body-ecorche-hero.glb";

    // Mode systèmes : data-systems="Muscles,Os,Nerfs,Articulations" (ordre de révélation).
    var sysAttr = this.getAttribute("data-systems");
    this._systems = sysAttr ? sysAttr.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : null;
    this.cfg = this._systems ? CORPS : ECORCHE;
    // Mode SECTION (data-scroll-root="<sélecteur d'un ancêtre>") : la révélation suit la position
    // de cette section dans l'écran (récit au défilement, une étape par couche) au lieu du haut de page,
    // sans lecture automatique au repos (le texte des étapes doit rester synchrone avec le corps).
    var rootSel = this.getAttribute("data-scroll-root");
    this._root = rootSel && this.closest ? this.closest(rootSel) : null;
    this._hold = this._root ? 0.5 : SYS_HOLD;
    this._mine = this.readMine();
    var st = parseInt(this.getAttribute("data-steps"), 10);
    this._steps = st > 0 && st < SYS_SCENES.length ? st : 0;
    // Libellés affichés (localisés) : data-labels="Muscles|Squelette|Système nerveux|Articulations".
    var lbl = this.getAttribute("data-labels");
    this._labels = lbl ? lbl.split("|") : (this._systems || []);

    // Image fixe : repli immédiat + placeholder pendant le chargement de la 3D.
    var poster = this.getAttribute("data-poster");
    if (poster) {
      var img = document.createElement("img");
      img.className = "ahm-poster";
      img.src = poster; img.alt = ""; img.decoding = "async";
      img.setAttribute("aria-hidden", "true");
      this.appendChild(img);
    }

    if (prefersStatic(this._root ? 768 : 981)) return; // on s'arrête à l'image fixe

    // Chargement différé : on n'amorce la 3D qu'à l'approche du hero.
    var self = this;
    if ("IntersectionObserver" in window) {
      this._io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; }) && !self._started) {
          self._started = true; self._io.disconnect(); self.startLoad();
        }
      }, { rootMargin: "300px 0px" });
      this._io.observe(this);
    } else { this.startLoad(); }
  };

  AnatomyHeroModel.prototype.startLoad = function () {
    var self = this;
    loadModelViewer().then(function () { self.build(); }).catch(function () { /* on garde l'image fixe */ });
  };

  AnatomyHeroModel.prototype.build = function () {
    var c = this.cfg;
    var mv = document.createElement("model-viewer");
    this.mv = mv;
    mv.className = "ahm-mv";
    mv.setAttribute("alt", "");
    mv.setAttribute("src", this._src);
    mv.setAttribute("camera-orbit", orbit(c.theta, c.phi, c.rClose)); // départ : gros plan
    mv.setAttribute("camera-target", this.targetStr(c.tyClose));
    mv.setAttribute("field-of-view", c.fov);
    // autorise le zoom au scroll (sinon model-viewer borne le rayon au cadrage auto)
    mv.setAttribute("min-camera-orbit", "auto auto " + c.minR);
    mv.setAttribute("max-camera-orbit", "auto auto " + c.maxR);
    mv.setAttribute("interaction-prompt", "none");
    // éclairage doux et neutre, sans ombre coûteuse ni post-traitement lourd
    mv.setAttribute("environment-image", "neutral");
    mv.setAttribute("tone-mapping", "neutral");
    mv.setAttribute("shadow-intensity", "0");
    mv.setAttribute("exposure", c.exposure);
    mv.setAttribute("loading", "eager");
    mv.setAttribute("reveal", "auto");
    // décoratif : pas de camera-controls (aucune interaction), ne capte pas les clics (pointer-events: none via CSS)

    // Libellé du système en cours (mode systèmes) — petit cartouche discret, décoratif.
    if (this._systems) {
      var label = document.createElement("span");
      label.className = "ahm-sys-label";
      label.setAttribute("aria-hidden", "true");
      this.appendChild(label);
      this._label = label;
      this._labelIdx = -1;

      // Ligne de scan : fine ligne lumineuse qui balaie le corps pendant chaque fondu (décorative).
      var scan = document.createElement("div");
      scan.className = "ahm-scan";
      scan.setAttribute("aria-hidden", "true");
      this.appendChild(scan);
      this._scan = scan;

      // Pastilles des 8 zones TMS (finale) : ancrées au modèle via les « hotspots » de model-viewer
      // (elles suivent la rotation ; celles derrière le corps sont atténuées par l'occlusion).
      this._dots = [];
      for (var z = 0; z < ZONE_DOTS.length; z++) {
        var dot = document.createElement("span");
        dot.className = "ahm-zone";
        dot.setAttribute("slot", "hotspot-z" + z);
        dot.setAttribute("data-zone", ZONE_KEYS[z]);
        dot.setAttribute("data-position", ZONE_DOTS[z]);
        dot.setAttribute("data-normal", "0 0 1");
        dot.setAttribute("aria-hidden", "true");
        mv.appendChild(dot);
        this._dots.push(dot);
      }
      this.markMine();
    }

    var self = this;
    mv.addEventListener("load", function () {
      if (self._systems) { self.primeSystems(); self.applyReveal(0); } // BLEND une fois, puis état initial (1er système seul, pas de flash)
      self.classList.add("ahm-ready");
      self.setupVisibility();
    });
    mv.addEventListener("error", function () {
      if (mv.parentNode) mv.parentNode.removeChild(mv); // échec décodage/réseau → on garde l'image fixe
      self.classList.remove("ahm-ready");
      self.mv = null;
    });
    this.appendChild(mv);
  };

  // Réinitialise les caches d'opacité / de mode (au chargement).
  AnatomyHeroModel.prototype.primeSystems = function () {
    this._matCache = {};
    this._modeCache = {};
  };

  // Met à jour l'opacité d'un système.
  //  - On n'utilise JAMAIS le mode MASK : il active alphaTest, ce qui force une RECOMPILATION
  //    du shader à chaque masquage/affichage → c'est la source des saccades. Un système masqué
  //    reste donc en BLEND à alpha 0 (dessiné mais invisible, sans recompilation).
  //  - OPAQUE au repos (alpha plein) : occlusion correcte (le muscle cache bien l'intérieur).
  //    OPAQUE↔BLEND ne change qu'un état de rendu (pas de recompilation) → bascule fluide.
  //  - On n'appelle setAlphaMode que lorsque le mode change réellement (cache de mode).
  AnatomyHeroModel.prototype.setAlpha = function (name, alpha) {
    var cache = this._matCache || (this._matCache = {});
    var modeC = this._modeCache || (this._modeCache = {});
    if (cache[name] !== undefined && Math.abs(cache[name] - alpha) < 0.003) return; // saute les variations imperceptibles
    var mdl = this.mv && this.mv.model;
    if (!mdl || !mdl.materials) return;
    for (var i = 0; i < mdl.materials.length; i++) {
      var m = mdl.materials[i];
      if (m && m.name === name && m.pbrMetallicRoughness) {
        var f = m.pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
        m.pbrMetallicRoughness.setBaseColorFactor([f[0], f[1], f[2], alpha]);
        var mode = alpha >= 0.999 ? "OPAQUE" : "BLEND";
        if (m.setAlphaMode && modeC[name] !== mode) { m.setAlphaMode(mode); modeC[name] = mode; }
        cache[name] = alpha;
        return;
      }
    }
  };

  // Applique la révélation à une position continue (anneau de scènes ; pos réel quelconque).
  // Retourne l'angle de caméra chorégraphié : chaque scène a son angle d'ancrage, la caméra
  // glisse de l'un à l'autre PENDANT le fondu (rotation et révélation restent synchrones,
  // au scroll comme en lecture auto). Pilote aussi la ligne de scan et les pastilles de zones.
  AnatomyHeroModel.prototype.applyReveal = function (pos) {
    var N = SYS_SCENES.length;
    var base = Math.floor(pos);
    var frac = pos - base;
    // Fondu LINÉAIRE (et non smoothstep) : le morphing avance à vitesse constante,
    // donc lentement et de façon bien visible, sans « claquer » au milieu de la transition.
    var hold = this._hold || SYS_HOLD;
    var ef = frac <= hold ? 0 : (frac - hold) / (1 - hold);
    var i0 = ((base % N) + N) % N;
    var i1 = (i0 + 1) % N;
    var s0 = SYS_SCENES[i0], s1 = SYS_SCENES[i1];
    for (var k = 0; k < this._systems.length; k++) {
      var name = this._systems[k];
      var a0 = s0.alphas[name] || 0, a1 = s1.alphas[name] || 0;
      this.setAlpha(name, a0 + (a1 - a0) * ef);
    }
    // Angle chorégraphié : ancrages croissants (+360° par tour complet, donc rotation
    // toujours dans le même sens ; finale et scène 0 partagent la vue de face → boucle invisible).
    var loop = Math.floor(pos / N);
    var th0 = s0.theta + 360 * loop;
    var th1 = (i1 === 0 ? SYS_SCENES[0].theta + 360 * (loop + 1) : s1.theta + 360 * loop);
    var theta = th0 + (th1 - th0) * ef;
    // Ligne de scan : visible seulement pendant le fondu, balaie le corps de haut en bas.
    if (this._scan) {
      if (ef > 0 && ef < 1) {
        this._scan.style.opacity = Math.min(1, 4 * Math.min(ef, 1 - ef)).toFixed(2);
        this._scan.style.transform = "translateY(" + (ef * (this._h || 600)).toFixed(1) + "px)";
      } else if (this._scan.style.opacity !== "0") { this._scan.style.opacity = "0"; }
    }
    // Finale « zones à risque » : pendant le maintien de la scène finale, les 8 pastilles
    // s'allument une à une (extinction en douceur au début du fondu de sortie).
    if (this._dots) {
      for (var d = 0; d < this._dots.length; d++) {
        var jalon = hold * (d + 1) / (this._dots.length + 1);
        this._dots[d].classList.toggle("on", !!s0.zones && frac >= jalon && ef < 0.55);
      }
    }
    // Libellé : nom du système dominant (celui vers lequel on fond).
    if (this._label) {
      var dom = ef < 0.5 ? i0 : i1;
      if (dom !== this._labelIdx) {
        this._labelIdx = dom;
        this._label.textContent = this._labels[dom] || this._systems[dom] || "";
        this._label.classList.remove("in"); void this._label.offsetWidth; this._label.classList.add("in");
      }
    }
    return theta;
  };

  AnatomyHeroModel.prototype.setupVisibility = function () {
    var self = this, c = this.cfg;
    if (RM) { // pose fixe : gros plan, sans mouvement (et 1er système en mode systèmes)
      if (this.mv) { this.mv.cameraOrbit = orbit(c.theta, c.phi, c.rClose); this.mv.cameraTarget = this.targetStr(c.tyClose); }
      if (this._root && this._systems) this.setupStepsStill();
      return;
    }

    // Zoom (et scrub de la révélation) pilotés par le scroll : gros plan (haut) → corps entier (après ~0,8 écran).
    this._scrollP = 0;
    this._lastScrollTs = -1e9; // démarre en mode auto (révélation qui rejoue toute seule dès l'ouverture)
    this._autoAnchor = 0;      // position de reprise de l'auto après un scroll
    this._clock = 0;           // horloge interne (ms) — n'avance que pendant la lecture (pause/reprise sans à-coup)
    this._autoClock = 0;       // valeur de l'horloge au début du cycle auto courant
    var ticking = false;
    function readScroll() {
      ticking = false;
      var vh = window.innerHeight || 1;
      self._scrollP = self._root ? self.sectionProgress()
        : Math.min(Math.max(window.scrollY / (vh * SCROLL_SPAN), 0), 1);
      self._h = self.clientHeight || 600; // hauteur mise en cache pour la ligne de scan (pas de lecture de layout par frame)
    }
    this._onScroll = function () {
      self._lastScrollTs = nowMs();
      if (!ticking) { ticking = true; requestAnimationFrame(readScroll); }
    };
    window.addEventListener("scroll", this._onScroll, { passive: true });
    window.addEventListener("resize", this._onScroll, { passive: true });
    readScroll();

    var visible = true;
    if ("IntersectionObserver" in window) {
      this._vio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { visible = e.isIntersecting; visible ? self.play() : self.stop(); });
      }, { threshold: 0 });
      this._vio.observe(this);
    }
    this._onVis = function () {
      if (document.hidden) self.stop(); else if (visible) self.play();
    };
    document.addEventListener("visibilitychange", this._onVis);
    this.play();
  };

  AnatomyHeroModel.prototype.play = function () {
    if (this._raf || !this.mv) return;
    var self = this, c = this.cfg;
    if (this._clock === undefined) this._clock = 0;
    if (this._entry === undefined) this._entry = 0;
    this._lastNow = null;
    function frame(now) {
      // Horloge interne accumulée : avance du delta réel entre deux frames, mais reste figée
      // pendant les pauses (hero hors écran, onglet caché) → reprise sans saut.
      if (self._lastNow === null) self._lastNow = now;
      var dt = now - self._lastNow; self._lastNow = now;
      if (dt > 100) dt = 100;         // après une pause/frame lente, on plafonne le pas : le temps
                                      // reste ~réel sur appareil lent (on saute des images, on ne ralentit pas)
      self._clock += dt;
      var ms = self._clock;

      var t = ms / BOB_PERIOD * Math.PI * 2;
      var phi = c.phi + c.phiAmp * Math.sin(t * 0.6);
      var p = self._scrollP || 0;
      var e = self._root ? 1 : p * p * (3 - 2 * p); // lissage (smoothstep) ; mode section : corps entier
      var r = c.rClose + (c.rFull - c.rClose) * e; // zoom piloté par le scroll : gros plan → corps entier
      var ty = c.tyClose + (c.tyFull - c.tyClose) * e;

      var theta;
      if (self._systems) {
        // Révélation des systèmes : suit le scroll ; rejoue toute seule en boucle dès qu'on s'arrête.
        // La rotation est CHORÉGRAPHIÉE par la révélation (chaque système sur sa meilleure vue),
        // avec un léger balancement pour garder le corps vivant pendant les maintiens.
        var scrollPos = p * (SYS_SCENES.length - 1);
        var revPos;
        if (self._root) {                           // mode section : la position dans la section décide seule
          revPos = self.sectionPos(p);
        } else if (now - self._lastScrollTs < IDLE_MS) {   // scroll récent → scrub
          revPos = scrollPos;
          self._autoAnchor = scrollPos; self._autoClock = self._clock; // mémorise le point de reprise auto
        } else {                                    // au repos → lecture automatique en boucle
          revPos = self._autoAnchor + (self._clock - self._autoClock) / SYS_SEG_MS;
        }
        theta = self.applyReveal(revPos) + 3 * Math.sin(ms / 5200 * Math.PI * 2);
      } else {
        theta = c.theta + (ms / c.spin) * 360;      // écorché : rotation 360° continue
      }

      // Entrée théâtrale (≈0,95 s au chargement) : le corps « s'allume » (exposition 0,35 → 1)
      // pendant que la caméra finit d'approcher — synchronisée avec l'arrivée du titre.
      if (self._entry < 1) {
        self._entry = Math.min(1, ms / 950);
        var ee = 1 - Math.pow(1 - self._entry, 3);
        r *= 1.06 - 0.06 * ee;
        self.mv.exposure = (0.35 + 0.65 * ee) * parseFloat(c.exposure);
      }

      var tgt = self.targetStr(ty.toFixed(2));
      if (tgt !== self._lastTarget) { self.mv.cameraTarget = tgt; self._lastTarget = tgt; } // évite une réécriture inutile
      self.mv.cameraOrbit = orbit(theta.toFixed(2), phi.toFixed(2), r.toFixed(2));
      // Applique la pose immédiatement : sans ça, model-viewer lisse vers la cible dans SA propre
      // boucle de rendu, désynchronisée de la nôtre → battement/saccade. Ici notre horloge (delta-time)
      // est la seule source du mouvement → rotation régulière.
      if (self.mv.jumpCameraToGoal) self.mv.jumpCameraToGoal();
      self._raf = requestAnimationFrame(frame);
    }
    this._raf = requestAnimationFrame(frame);
  };

  // ── Mode section ──
  // Progression 0 → 1 : du haut de la section au milieu de l'écran jusqu'à son bas en bas de l'écran
  // (chaque étape du récit occupe 1/N de la hauteur de la section).
  AnatomyHeroModel.prototype.sectionProgress = function () {
    var r = this._root.getBoundingClientRect();
    var vh = window.innerHeight || 1;
    // fin (1) quand le bas de la section atteint le bas de l'écran : le corps épinglé reste entier jusqu'au bout
    return Math.min(Math.max((vh / 2 - r.top) / Math.max(r.height - vh / 2, 1), 0), 0.9999);
  };
  // Étape k (0..N-1) au milieu de l'écran ; le fondu vers l'étape suivante occupe la 2e moitié
  // de l'étape. La dernière (zones à risque) ne reboucle pas : ses pastilles s'allument en descendant.
  AnatomyHeroModel.prototype.sectionPos = function (p) {
    var L = SYS_SCENES.length, N = this._steps || L;   // data-steps="4" : récit sans la finale des zones
    var seg = p * N, k = Math.min(N - 1, Math.floor(seg)), f = Math.min(Math.max(seg - k, 0), 1);
    if (k < N - 1) return k + f;
    return N === L ? k + f * this._hold * 0.999 : k;
  };
  // Mouvement réduit : changement de couche net à chaque étape, sans rotation animée.
  AnatomyHeroModel.prototype.setupStepsStill = function () {
    var self = this, last = -1, ticking = false;
    function upd() {
      ticking = false;
      var pos = self.sectionPos(self.sectionProgress());
      var k = Math.floor(pos);
      var still = k < SYS_SCENES.length - 1 ? k : k + self._hold * 0.999; // dernière étape : toutes les pastilles
      if (still === last) return;
      last = still;
      var th = self.applyReveal(still);
      if (self.mv) {
        self.mv.cameraOrbit = orbit(th, self.cfg.phi, self.cfg.rFull);
        self.mv.cameraTarget = self.targetStr(self.cfg.tyFull);
        if (self.mv.jumpCameraToGoal) self.mv.jumpCameraToGoal();
      }
    }
    this._onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } };
    window.addEventListener("scroll", this._onScroll, { passive: true });
    window.addEventListener("resize", this._onScroll, { passive: true });
    upd();
  };

  // Zones du travailleur (data-mine="cou,bas-dos") : à la finale, ses zones brillent,
  // les autres restent en retrait.
  AnatomyHeroModel.prototype.readMine = function () {
    var v = this.getAttribute("data-mine");
    return v ? v.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [];
  };
  AnatomyHeroModel.prototype.markMine = function () {
    if (!this._dots) return;
    var mine = this._mine || [];
    for (var d = 0; d < this._dots.length; d++) {
      var on = mine.indexOf(ZONE_KEYS[d]) !== -1;
      this._dots[d].classList.toggle("mine", on);
      this._dots[d].classList.toggle("dim", mine.length > 0 && !on);
    }
  };
  AnatomyHeroModel.observedAttributes = ["data-mine"];
  AnatomyHeroModel.prototype.attributeChangedCallback = function () {
    if (!this._init) return;
    this._mine = this.readMine();
    this.markMine();
  };

  AnatomyHeroModel.prototype.stop = function () {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
  };

  AnatomyHeroModel.prototype.disconnectedCallback = function () {
    this.stop();
    if (this._io) this._io.disconnect();
    if (this._vio) this._vio.disconnect();
    if (this._onScroll) { window.removeEventListener("scroll", this._onScroll); window.removeEventListener("resize", this._onScroll); }
    // sans ce retrait, chaque re-création de l'élément (innerHTML) laissait un listener
    // capable de ressusciter la boucle d'animation d'un élément détaché (fuite CPU/mémoire)
    if (this._onVis) { document.removeEventListener("visibilitychange", this._onVis); this._onVis = null; }
  };

  if (window.customElements && !customElements.get("anatomy-hero-model")) {
    customElements.define("anatomy-hero-model", AnatomyHeroModel);
  }
  window.AnatomyHeroModel = AnatomyHeroModel;

  /* Intro accueil : au 1er affichage on ne voit que le titre + le corps 3D ;
     le reste du contenu (.hero-more) se dévoile dès qu'on commence à descendre.
     Respecte prefers-reduced-motion et le repli no-JS (contenu visible d'office). */
  function setupHeroReveal() {
    var more = document.querySelector(".hero-more");
    if (!more) return;
    if (RM || !("IntersectionObserver" in window)) { more.classList.add("in"); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { more.classList.add("in"); io.disconnect(); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    io.observe(more);
  }
  if (document.readyState !== "loading") setupHeroReveal();
  else document.addEventListener("DOMContentLoaded", setupHeroReveal);
})();
