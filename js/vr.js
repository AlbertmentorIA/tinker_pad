/* =====================================================================
   vr.js — Tinker Pad en realitat virtual (WebXR).

   El joc és el mateix: la física, les peces, els reptes i les regles de
   muntatge són les d'app.js. Aquest fitxer només hi afegeix:
     - Un «rig» que col·loca el tauler a mida real davant de l'alumne
       (1 px = 1,25 mm: el panell gran fa 1,70 × 1,00 m). Als reptes de
       taula, el tauler queda estirat com una taula a 85 cm d'alçada.
     - Els comandaments: el raig toca el tauler i genera els mateixos
       esdeveniments de punter que el ratolí (agafar, arrossegar, deixar,
       gomes, pinces, manovella...).
     - Tres plafons 3D: comandaments (esquerra), peces (dreta) i un plafó
       central per triar reptes i per a la reflexió en acabar un repte
       (reflecteix el contingut de la interfície HTML).

   Gallet: agafar / moure / prémer botons · Palanca ⟷: girar la peça
   A o X: juga / torna a muntar · B o Y: treu la peça seleccionada
   ===================================================================== */
(function () {
  const T = THREE;
  const K = 800 * TK.S; // unitats Three per metre (1 m = 800 px)
  const DIF = ["facil", "mitja", "dificil"];

  const TXT = {
    ca: { entra: "Entra a la realitat virtual", surt: "Surt de la RV", tanca: "Tanca", superat: "Repte superat!", marxa: "En marxa… prem «Torna a muntar» per canviar peces", taller: "Tallers", ajuda: "Gallet: agafar i moure · Palanca: girar · A/X: juga · B/Y: treu", tria: "Tria un repte", caixes: "Caixes", tornar: "Torna", neteja: "Neteja" },
    es: { entra: "Entrar en realidad virtual", surt: "Salir de la RV", tanca: "Cerrar", superat: "¡Reto superado!", marxa: "En marcha… pulsa «Volver a montar» para cambiar piezas", taller: "Talleres", ajuda: "Gatillo: coger y mover · Palanca: girar · A/X: jugar · B/Y: quitar", tria: "Elige un reto", caixes: "Cajas", tornar: "Volver", neteja: "Limpiar" },
    gl: { entra: "Entrar en realidade virtual", surt: "Saír da RV", tanca: "Pechar", superat: "Reto superado!", marxa: "En marcha… preme «Volver montar» para cambiar pezas", taller: "Obradoiros", ajuda: "Gatillo: coller e mover · Panca: xirar · A/X: xogar · B/Y: quitar", tria: "Escolle un reto", caixes: "Caixas", tornar: "Volver", neteja: "Limpar" },
    eu: { entra: "Sartu errealitate birtualean", surt: "Irten EBtik", tanca: "Itxi", superat: "Erronka gaindituta!", marxa: "Martxan… sakatu «Berriro muntatu» piezak aldatzeko", taller: "Tailerrak", ajuda: "Katua: hartu eta mugitu · Palanka: biratu · A/X: jolastu · B/Y: kendu", tria: "Aukeratu erronka bat", caixes: "Kutxak", tornar: "Itzuli", neteja: "Garbitu" },
    en: { entra: "Enter virtual reality", surt: "Exit VR", tanca: "Close", superat: "Challenge complete!", marxa: "Running… press «Rebuild» to change pieces", taller: "Workshops", ajuda: "Trigger: grab and move · Stick: rotate · A/X: play · B/Y: remove", tria: "Choose a challenge", caixes: "Boxes", tornar: "Back", neteja: "Clear" },
    fr: { entra: "Entrer en réalité virtuelle", surt: "Quitter la RV", tanca: "Fermer", superat: "Défi réussi !", marxa: "En marche… appuie sur «Remonter» pour changer les pièces", taller: "Ateliers", ajuda: "Gâchette : saisir et déplacer · Stick : tourner · A/X : jouer · B/Y : enlever", tria: "Choisis un défi", caixes: "Boîtes", tornar: "Retour", neteja: "Vider" },
  };
  const tx = (k) => (TXT[TK.idioma] || TXT.ca)[k] || TXT.ca[k];
  const tt = (k) => { try { return TK.t(k); } catch (e) { return k; } };
  const $ = (id) => document.getElementById(id);
  const visible = (el) => !!el && !el.hidden && el.getClientRects().length > 0;

  let session = null, rig = null, J = null;
  let panels = {}, controllers = [], cursor = null, floor = null;
  let mesaActual = null, pagina = null, difPagina = "facil", ultimPoll = 0;
  const raycaster = new T.Raycaster();
  const plano = new T.Plane(new T.Vector3(0, 0, 1), -TK.Z);
  const desat = {};

  /* ---------------- Botó per entrar ---------------- */
  const boto = document.createElement("button");
  boto.className = "boto-rv";
  boto.hidden = true;
  boto.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h13A2.5 2.5 0 0 1 21 7.5v8a2.5 2.5 0 0 1-2.5 2.5h-3.2a2 2 0 0 1-1.7-1l-1-1.7a.7.7 0 0 0-1.2 0l-1 1.7a2 2 0 0 1-1.7 1H5.5A2.5 2.5 0 0 1 3 15.5zM8 9.3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zm8 0a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z"/></svg><span></span>';
  const estil = document.createElement("style");
  estil.textContent = `.boto-rv{position:fixed;right:14px;bottom:14px;z-index:60;display:flex;align-items:center;gap:8px;padding:10px 16px;border:0;border-radius:999px;background:#3aa55b;color:#fff;font:700 16px/1 var(--display,system-ui);box-shadow:0 4px 14px rgba(63,44,29,.3);cursor:pointer}.boto-rv svg{width:26px;height:26px}.boto-rv:hover{background:#2a8546}`;
  document.head.appendChild(estil);
  document.body.appendChild(boto);
  boto.addEventListener("click", entrar);
  const pintarBoto = () => (boto.querySelector("span").textContent = tx("entra"));
  pintarBoto();
  if (TK.alCanviarIdioma) TK.alCanviarIdioma(pintarBoto);
  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported("immersive-vr").then((ok) => (boto.hidden = !ok)).catch(() => {});
  }

  async function entrar() {
    J = TK.juego;
    if (!J || session) return;
    try { TK.audio.activar(); } catch (e) { /* sense àudio */ }
    try {
      const s = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"] });
      iniciar(s);
    } catch (e) {
      console.error(e);
      alert("WebXR: " + e.message);
    }
  }

  /* ---------------- Sessió ---------------- */
  function iniciar(s) {
    const r = J.renderer, cam = J.camara;
    session = s;
    r.xr.enabled = true;
    r.xr.setReferenceSpaceType("local-floor");
    if (!rig) construir();
    desat.pos = cam.position.clone();
    desat.quat = cam.quaternion.clone();
    desat.near = cam.near;
    cam.near = 0.03;
    cam.updateProjectionMatrix();
    rig.add(cam);
    J.escena.add(rig);
    mesaActual = null;
    pagina = visible($("portada")) ? "reptes" : null;
    r.xr.setSession(s);
    s.addEventListener("end", sortir);
    s.addEventListener("inputsourceschange", () => controllers.forEach(assignarFont));
  }

  function sortir() {
    const cam = J.camara;
    session = null;
    J.escena.remove(rig);
    J.escena.add(cam);
    cam.position.copy(desat.pos);
    cam.quaternion.copy(desat.quat);
    cam.near = desat.near;
    cam.updateProjectionMatrix();
    controllers.forEach((c) => { c.down = false; c.pressPanel = null; });
    setTimeout(() => { J.encuadrar(); window.dispatchEvent(new Event("resize")); }, 50);
  }

  /** Col·loca el món perquè el tauler quedi davant de l'alumne (en metres de l'espai de l'usuari). */
  function situarRig(mesa) {
    rig.scale.setScalar(K);
    if (mesa) {
      // Taula: el pla del tauler (XY) queda horitzontal a 0,85 m; el costat de baix del tauler, a prop
      const alt = 0.85 - TK.Z / K, lluny = (TK.H * TK.S) / K / 2 + 0.28;
      rig.rotation.set(Math.PI / 2, 0, 0);
      rig.position.set(0, -K * lluny, -K * alt);
    } else {
      const centre = 1.32, dist = 0.95;
      rig.rotation.set(0, 0, 0);
      rig.position.set(0, -K * centre, K * dist);
    }
    rig.updateMatrixWorld(true);
    mesaActual = mesa;
  }

  /* ---------------- Construcció ---------------- */
  function construir() {
    rig = new T.Group();
    rig.name = "rig-rv";
    // Terra
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = "#d9c7a6";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(120,90,60,.25)";
    g.lineWidth = 3;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
    const tf = new T.CanvasTexture(c);
    tf.wrapS = tf.wrapT = T.RepeatWrapping;
    tf.repeat.set(8, 8);
    tf.encoding = T.sRGBEncoding;
    floor = new T.Mesh(new T.CircleGeometry(8, 48), new T.MeshStandardMaterial({ map: tf, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    rig.add(floor);

    panels.ctrl = new Panell(0.62, 0.9, 760);
    panels.ctrl.mesh.position.set(-1.18, 1.32, -0.72);
    panels.ctrl.mesh.rotation.y = 0.78;
    panels.peces = new Panell(0.62, 0.9, 760);
    panels.peces.mesh.position.set(1.18, 1.32, -0.72);
    panels.peces.mesh.rotation.y = -0.78;
    panels.modal = new Panell(0.92, 0.72, 1100);
    panels.modal.mesh.position.set(0, 1.4, -0.62);
    panels.modal.mesh.rotation.x = -0.08;
    for (const p of Object.values(panels)) rig.add(p.mesh);

    cursor = new T.Mesh(new T.RingGeometry(0.006, 0.011, 24), new T.MeshBasicMaterial({ color: "#ffcf3f", depthTest: false, transparent: true }));
    cursor.renderOrder = 10;
    cursor.visible = false;
    rig.add(cursor);

    const r = J.renderer;
    for (let i = 0; i < 2; i++) {
      const ctl = r.xr.getController(i);
      const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, -1)]);
      const line = new T.Line(geo, new T.LineBasicMaterial({ color: "#ffcf3f", transparent: true, opacity: 0.85 }));
      line.scale.z = 1;
      ctl.add(line);
      const grip = r.xr.getControllerGrip(i);
      const body = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.11, 12), new T.MeshStandardMaterial({ color: "#3f2c1d", roughness: 0.6 }));
      body.rotation.x = Math.PI / 2;
      grip.add(body);
      rig.add(ctl, grip);
      const obj = { i, ctl, line, src: null, down: false, pressPanel: null, hit: null, stick: 0, botons: [] };
      ctl.addEventListener("connected", (e) => { obj.src = e.data; });
      ctl.addEventListener("disconnected", () => { obj.src = null; });
      ctl.addEventListener("selectstart", () => selecciona(obj, true));
      ctl.addEventListener("selectend", () => selecciona(obj, false));
      controllers.push(obj);
    }
  }
  function assignarFont() { /* les fonts arriben amb l'esdeveniment «connected» */ }

  /* ---------------- Plafons de canvas ---------------- */
  class Panell {
    constructor(w, h, px) {
      this.W = px;
      this.H = Math.round((px * h) / w);
      this.canvas = document.createElement("canvas");
      this.canvas.width = this.W;
      this.canvas.height = this.H;
      this.ctx = this.canvas.getContext("2d");
      this.tex = new T.CanvasTexture(this.canvas);
      this.tex.encoding = T.sRGBEncoding;
      this.tex.anisotropy = 4;
      const mat = new T.MeshBasicMaterial({ map: this.tex, alphaTest: 0.5 });
      mat.toneMapped = false;
      this.mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
      this.mesh.userData.panell = this;
      this.items = [];
      this.hover = null;
      this.sig = "";
    }
    itemAt(uv) {
      const x = uv.x * this.W, y = (1 - uv.y) * this.H;
      return this.items.find((it) => !it.off && x >= it.x && x <= it.x + it.w && y >= it.y && y <= it.y + it.h) || null;
    }
  }

  const COL = { paper: "#fbf5ea", tinta: "#3f2c1d", suau: "#7a6450", borde: "#e2cba8", verd: "#3aa55b", taronja: "#ef8a2a", vermell: "#e2483d", sol: "#ffcf3f", blau: "#2f7fd8" };
  const FONT = '"Nunito","Segoe UI",system-ui,sans-serif', DISPLAY = '"Fredoka","Trebuchet MS",system-ui,sans-serif';
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function wrap(g, text, maxW) {
    const out = [];
    for (const para of String(text).split("\n")) {
      let line = "";
      for (const w of para.split(/\s+/)) {
        if (!w) continue;
        const t = line ? line + " " + w : w;
        if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
      }
      if (line) out.push(line);
    }
    return out;
  }
  /** Escriu text ajustat; retorna la y final. */
  function text(g, s, x, y, maxW, size, color = COL.tinta, weight = 700, font = FONT, maxLines = 99) {
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = color;
    g.textAlign = "left";
    g.textBaseline = "top";
    let lines = wrap(g, s, maxW);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += "…"; }
    lines.forEach((l, i) => g.fillText(l, x, y + i * size * 1.22));
    return y + lines.length * size * 1.22;
  }
  const imatges = {};
  function imatge(src) {
    if (!src) return null;
    if (!imatges[src]) {
      const im = new Image();
      im.onload = () => { for (const p of Object.values(panels)) p.sig = ""; };
      im.src = src;
      imatges[src] = im;
    }
    const im = imatges[src];
    return im.complete && im.naturalWidth ? im : null;
  }
  function boto3d(p, it) {
    const g = p.ctx, hov = p.hover && p.hover.id === it.id;
    const fons = it.off ? "#ece3d3" : it.actiu ? COL.sol : it.color || "#ffffff";
    rr(g, it.x, it.y, it.w, it.h, Math.min(22, it.h / 3));
    g.fillStyle = fons;
    g.fill();
    g.lineWidth = hov && !it.off ? 7 : 3;
    g.strokeStyle = hov && !it.off ? COL.blau : it.vora || COL.borde;
    g.stroke();
    const im = imatge(it.img);
    let tx0 = it.x + 18;
    const fg = it.off ? "#b9a993" : it.color && it.color !== "#ffffff" && !it.actiu ? "#ffffff" : COL.tinta;
    if (it.img && it.imgDalt) {
      const s = Math.min(it.w - 20, it.h - 58);
      if (im) g.drawImage(im, it.x + (it.w - s) / 2, it.y + 8, s, s);
      g.font = `800 ${it.size || 24}px ${FONT}`;
      g.fillStyle = fg;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const l = wrap(g, it.label, it.w - 12);
      l.slice(0, 2).forEach((s2, k) => g.fillText(s2, it.x + it.w / 2, it.y + it.h - 14 - (Math.min(l.length, 2) - 1 - k) * (it.size || 24) * 1.1));
    } else {
      if (im) {
        const s = it.h - 16;
        g.drawImage(im, it.x + 10, it.y + 8, s, s);
        tx0 = it.x + s + 22;
      }
      g.font = `800 ${it.size || 30}px ${FONT}`;
      g.fillStyle = fg;
      g.textAlign = it.centre ? "center" : "left";
      g.textBaseline = "middle";
      const l = wrap(g, it.label, it.w - (tx0 - it.x) - 12);
      const n = Math.min(l.length, 2), lh = (it.size || 30) * 1.1;
      l.slice(0, 2).forEach((s2, k) => g.fillText(s2, it.centre ? it.x + it.w / 2 : tx0, it.y + it.h / 2 + (k - (n - 1) / 2) * lh));
    }
    if (it.badge) {
      g.fillStyle = COL.taronja;
      g.beginPath();
      g.arc(it.x + it.w - 16, it.y + 16, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#fff";
      g.font = `900 20px ${FONT}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(it.badge, it.x + it.w - 16, it.y + 17);
    }
  }
  function fons(p) {
    const g = p.ctx;
    g.clearRect(0, 0, p.W, p.H);
    rr(g, 4, 4, p.W - 8, p.H - 8, 34);
    g.fillStyle = COL.paper;
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = "#c99b62";
    g.stroke();
  }

  /* ---------------- Contingut dels plafons ---------------- */
  const etiqueta = (b) => ((b.innerText || "").trim().replace(/\s+/g, " ") || b.getAttribute("aria-label") || b.getAttribute("title") || "·");

  function contingutCtrl() {
    const p = panels.ctrl, g = p.ctx, est = J.estado;
    const items = [];
    const sig = [$("nivel").textContent, $("enunciado").textContent, visible($("variante")) && $("variante").textContent, visible($("aviso")) && $("aviso").innerText,
      est.jugando, est.superado, est.pista, !!est.seleccion, $("btn-izq").disabled, $("btn-borrar").disabled, visible($("btn-pista")), TK.idioma, p.hover && p.hover.id].join("|");
    if (sig === p.sig) return;
    p.sig = sig;
    fons(p);
    const W = p.W, m = 34;
    let y = 30;
    g.font = `800 20px ${FONT}`;
    y = text(g, $("nivel").textContent || "Tinker Pad", m, y, W - 2 * m, 40, COL.tinta, 700, DISPLAY, 2) + 8;
    y = text(g, $("enunciado").textContent, m, y, W - 2 * m, 30, COL.tinta, 700, FONT, 5) + 6;
    if (visible($("variante"))) y = text(g, $("variante").textContent, m, y, W - 2 * m, 26, COL.taronja, 800, FONT, 3) + 6;
    if (visible($("modo"))) y = text(g, tt("modoTaula"), m, y, W - 2 * m, 24, COL.suau, 800, FONT, 2) + 4;
    let estat = null, col = COL.blau;
    if (est.superado) { estat = "★ " + tx("superat"); col = COL.verd; }
    else if (est.jugando) { estat = "▶ " + tx("marxa"); col = COL.taronja; }
    const avis = visible($("aviso")) ? $("aviso").innerText.trim() : "";
    const caixa = (s, c) => {
      g.font = `800 26px ${FONT}`;
      const l = wrap(g, s, W - 2 * m - 30).slice(0, 4);
      const h = l.length * 32 + 22;
      rr(g, m, y, W - 2 * m, h, 18);
      g.fillStyle = c;
      g.fill();
      g.fillStyle = "#fff";
      g.textBaseline = "top";
      l.forEach((s2, k) => g.fillText(s2, m + 15, y + 12 + k * 32));
      y += h + 10;
    };
    if (estat) caixa(estat, col);
    if (avis) caixa(avis, "#7a5a3a");
    // Botons
    const bw = (W - 2 * m - 16) / 2, bh = 74;
    let by = Math.max(y + 10, p.H - 6 * (bh + 12) - 70);
    const fila = (a, b) => {
      if (a) items.push({ ...a, x: m, y: by, w: b ? bw : W - 2 * m, h: bh });
      if (b) items.push({ ...b, x: m + bw + 16, y: by, w: bw, h: bh });
      by += bh + 12;
    };
    fila(est.jugando ? { id: "reiniciar", label: "⟲ " + tt("tornaMuntar"), color: COL.taronja } : { id: "play", label: "▶ " + tt("juga"), color: COL.verd });
    fila({ id: "izq", label: "↺ " + tt("giraEsq"), off: $("btn-izq").disabled, size: 26 }, { id: "der", label: "↻ " + tt("giraDreta"), off: $("btn-der").disabled, size: 26 });
    fila({ id: "borrar", label: "✕ " + tt("treu"), off: $("btn-borrar").disabled, size: 26 }, visible($("btn-pista")) ? { id: "pista", label: "💡 " + tt("pista"), actiu: est.pista } : { id: "neteja", label: tx("neteja") });
    fila(visible($("btn-pista")) ? { id: "neteja", label: "🧹 " + tx("neteja") } : null, null);
    fila({ id: "reptes", label: "☰ " + tt("reptes") }, { id: "surt", label: tx("surt"), color: "#7a6450" });
    text(g, tx("ajuda"), m, p.H - 58, W - 2 * m, 21, COL.suau, 700, FONT, 2);
    p.items = items.filter(Boolean);
    p.items.forEach((it) => boto3d(p, it));
    p.tex.needsUpdate = true;
  }

  function contingutPeces() {
    const p = panels.peces, g = p.ctx;
    const repo = $("repo-lista");
    const obert = visible(repo) || (!repo.hidden && repo.children.length);
    const fitxes = obert ? [...repo.querySelectorAll(".ficha")] : [];
    const caixes = [...document.querySelectorAll("#caixes-esq .caixa, #caixes-dre .caixa")];
    const sig = [obert, obert && repo.querySelector("h3") && repo.querySelector("h3").textContent, fitxes.map((f) => f.dataset.tipo + (f.classList.contains("sugerida") ? "*" : "")).join(","),
      caixes.map((c) => c.dataset.cat + (c.classList.contains("sugerida") ? "*" : "")).join(","), J.estado.jugando, TK.idioma, p.hover && p.hover.id, Object.keys(imatges).length].join("|");
    if (sig === p.sig) return;
    p.sig = sig;
    fons(p);
    const W = p.W, m = 30, items = [];
    let y = 28;
    if (obert) {
      const titol = repo.querySelector("h3") ? repo.querySelector("h3").textContent : tt("peces");
      items.push({ id: "tornarCaixes", label: "← " + tx("caixes"), x: m, y, w: 210, h: 62, size: 26 });
      text(g, titol, m + 230, y + 12, W - 2 * m - 230, 36, COL.tinta, 700, DISPLAY, 1);
      y += 84;
      const cols = 3, gap = 14, cw = (W - 2 * m - (cols - 1) * gap) / cols, ch = cw + 44;
      fitxes.forEach((f, k) => {
        const img = f.querySelector("img");
        const cnt = f.querySelector(".ficha-cuenta");
        items.push({ id: "f:" + f.dataset.tipo, label: (f.querySelector(".ficha-nombre") || f).textContent.trim(), img: img && img.src, imgDalt: true, size: 22,
          x: m + (k % cols) * (cw + gap), y: y + Math.floor(k / cols) * (ch + gap), w: cw, h: ch, actiu: f.classList.contains("sugerida"), badge: cnt ? cnt.textContent : null });
      });
    } else {
      text(g, tt("peces"), m, y, W - 2 * m, 40, COL.tinta, 700, DISPLAY, 1);
      y += 60;
      if (J.estado.jugando) y = text(g, tt("tornaMuntarAvis"), m, y, W - 2 * m, 24, COL.taronja, 800, FONT, 3) + 10;
      const cols = 2, gap = 16, cw = (W - 2 * m - gap) / cols, ch = 150;
      caixes.forEach((c, k) => {
        const img = c.querySelector("img");
        items.push({ id: "c:" + c.dataset.cat, label: (c.querySelector(".caixa-nom") || c).textContent.trim(), img: img && img.src, size: 26,
          x: m + (k % cols) * (cw + gap), y: y + Math.floor(k / cols) * (ch + gap), w: cw, h: ch, actiu: c.classList.contains("sugerida") });
      });
    }
    p.items = items;
    items.forEach((it) => boto3d(p, it));
    p.tex.needsUpdate = true;
  }

  /** Superposició HTML visible que cal mostrar al plafó central (victòria i reflexió, tutorial, visor). */
  function superposicio() {
    const tut = document.querySelector(".tutorial");
    if (tut && visible(tut)) return tut;
    if (visible($("visor"))) return $("visor");
    if (visible($("victoria"))) return $("victoria");
    return null;
  }
  function textsDe(root) {
    const out = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let last = null, cur = "";
    while (walker.nextNode()) {
      const n = walker.currentNode, el = n.parentElement;
      if (!el || el.closest("button, a, script, style, svg, [hidden]") || !el.getClientRects().length) continue;
      const s = n.textContent.replace(/\s+/g, " ").trim();
      if (!s) continue;
      const bloc = el.closest("p, h1, h2, h3, h4, li, label, div");
      if (bloc !== last && cur) { out.push(cur); cur = ""; }
      last = bloc;
      cur = cur ? cur + " " + s : s;
    }
    if (cur) out.push(cur);
    return out;
  }
  let botonsMirall = [];
  function contingutModal() {
    const p = panels.modal, g = p.ctx;
    const over = superposicio();
    const portada = visible($("portada"));
    if (portada && !pagina && !over) pagina = "reptes";
    const mostra = !!over || pagina === "reptes";
    p.mesh.visible = mostra;
    if (!mostra) { p.sig = ""; p.items = []; return; }
    if (over) {
      const lines = textsDe(over);
      botonsMirall = [...over.querySelectorAll("button, [role=button], a[href]")].filter((b) => b.getClientRects().length && !b.disabled);
      const sig = "o|" + lines.join("¶") + "|" + botonsMirall.map(etiqueta).join("¦") + "|" + botonsMirall.map((b) => b.getAttribute("aria-pressed") || b.getAttribute("aria-checked") || b.className).join(",") + (p.hover && p.hover.id);
      if (sig === p.sig) return;
      p.sig = sig;
      fons(p);
      const W = p.W, m = 40;
      let y = 34;
      lines.slice(0, 8).forEach((l, k) => { y = text(g, l, m, y, W - 2 * m, k === 0 ? 40 : 28, COL.tinta, k === 0 ? 700 : 700, k === 0 ? DISPLAY : FONT, k === 0 ? 2 : 3) + 8; });
      const n = botonsMirall.length, cols = n > 6 ? 3 : n > 2 ? 2 : Math.max(1, n), gap = 14;
      const bw = (W - 2 * m - (cols - 1) * gap) / cols, bh = n > 9 ? 62 : 80;
      const top = Math.max(y + 10, p.H - Math.ceil(n / cols) * (bh + gap) - 30);
      p.items = botonsMirall.map((b, k) => ({ id: "m:" + k, label: etiqueta(b), x: m + (k % cols) * (bw + gap), y: top + Math.floor(k / cols) * (bh + gap), w: bw, h: bh, size: 26, centre: true,
        actiu: b.getAttribute("aria-pressed") === "true" || b.getAttribute("aria-checked") === "true" || b.classList.contains("triada") || b.classList.contains("activa") }));
      p.items.forEach((it) => boto3d(p, it));
      p.tex.needsUpdate = true;
      return;
    }
    // Pàgina de reptes
    const textos = TK.TEXTOS[TK.idioma] || TK.TEXTOS.ca;
    const llista = TK.RETOS.map((q, k) => [q, k]).filter(([q]) => q.dificultat === difPagina);
    const sig = ["r", difPagina, TK.idioma, J.estado.nivel, llista.map(([q]) => (TK.Progres.superat(q.id) ? 2 : TK.Progres.intentat(q.id) ? 1 : 0)).join(""), portada, p.hover && p.hover.id].join("|");
    if (sig === p.sig) return;
    p.sig = sig;
    fons(p);
    const W = p.W, m = 36, items = [];
    text(g, tx("tria"), m, 28, W - 2 * m - 240, 40, COL.tinta, 700, DISPLAY, 1);
    if (!portada) items.push({ id: "tancaReptes", label: "✕ " + tx("tanca"), x: W - m - 220, y: 22, w: 220, h: 62, size: 26, centre: true });
    const tabs = [...DIF.map((d) => ({ id: "d:" + d, label: (textos.dificultats && textos.dificultats[d] ? textos.dificultats[d][0] : d) })), { id: "d:tallers", label: tx("taller") }];
    const tw = (W - 2 * m - 3 * 12) / 4;
    tabs.forEach((t, k) => items.push({ ...t, x: m + k * (tw + 12), y: 100, w: tw, h: 62, size: 26, centre: true, actiu: t.id === "d:" + difPagina }));
    if (difPagina === "tallers") {
      items.push({ id: "t:-1", label: tt("tallerPanell"), x: m, y: 190, w: W - 2 * m, h: 90, size: 30 });
      items.push({ id: "t:-2", label: tt("tallerTaula"), x: m, y: 296, w: W - 2 * m, h: 90, size: 30 });
    } else {
      const bw = (W - 2 * m - 14) / 2, bh = 74;
      llista.forEach(([q, k], i) => {
        const fet = TK.Progres.superat(q.id), prov = TK.Progres.intentat(q.id);
        items.push({ id: "n:" + k, label: (fet ? "✓ " : prov ? "● " : "") + TK.tituloReto(q) + (q.mesa ? " (" + tt("taula") + ")" : ""), x: m + (i % 2) * (bw + 14), y: 186 + Math.floor(i / 2) * (bh + 12), w: bw, h: bh, size: 24,
          actiu: J.estado.nivel === k, vora: fet ? COL.verd : prov ? COL.taronja : undefined });
      });
    }
    p.items = items;
    items.forEach((it) => boto3d(p, it));
    p.tex.needsUpdate = true;
  }

  /* ---------------- Accions dels plafons ---------------- */
  function accio(id) {
    try { TK.audio.clic(); } catch (e) { /* sense àudio */ }
    const clic = (el) => el && !el.disabled && el.click();
    if (id === "play") clic($("btn-play"));
    else if (id === "reiniciar") clic($("btn-reiniciar"));
    else if (id === "izq") clic($("btn-izq"));
    else if (id === "der") clic($("btn-der"));
    else if (id === "borrar") clic($("btn-borrar"));
    else if (id === "pista") clic($("btn-pista"));
    else if (id === "neteja") clic($("btn-netejar"));
    else if (id === "reptes") { const r = J.reto(); difPagina = r ? r.dificultat : "tallers"; pagina = "reptes"; }
    else if (id === "tancaReptes") pagina = null;
    else if (id === "surt") session && session.end();
    else if (id === "tornarCaixes") { const c = document.querySelector(".caixa[aria-expanded='true']"); if (c) c.click(); else $("repo-lista").hidden = true; }
    else if (id.startsWith("c:")) { const c = document.querySelector(`.caixa[data-cat="${id.slice(2)}"]`); if (c) c.click(); }
    else if (id.startsWith("f:")) {
      const f = document.querySelector(`#repo-lista .ficha[data-tipo="${id.slice(2)}"]`);
      if (f) {
        // Igual que tocar la fitxa sense arrossegar: la peça surt al mig del tauler (o comença el mode d'enganxar)
        f.dispatchEvent(evPunter("pointerdown", undefined));
        window.dispatchEvent(evPunter("pointerup", undefined));
      }
    } else if (id.startsWith("d:")) difPagina = id.slice(2);
    else if (id.startsWith("n:") || id.startsWith("t:")) {
      const k = Number(id.slice(2));
      $("portada").hidden = true;
      if (J.estado.jugando) J.reiniciar();
      J.nivel(k);
      pagina = null;
    } else if (id.startsWith("m:")) {
      const b = botonsMirall[Number(id.slice(2))];
      if (b) b.click();
    }
    for (const p of Object.values(panels)) p.sig = "";
  }

  /* ---------------- Esdeveniments de punter cap al joc ---------------- */
  function evPunter(type, pt) {
    const ev = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 77, pointerType: "mouse", isPrimary: true, clientX: 0, clientY: 0, button: 0, buttons: type === "pointerup" ? 0 : 1 });
    if (pt !== undefined) ev.vrPt = pt;
    return ev;
  }
  function enviar(type, pt) {
    const l = J.lienzo;
    // El punter dels comandaments és sintètic: el navegador no el pot «capturar»
    if (!l.__vrCaptura) {
      l.__vrCaptura = true;
      const set = l.setPointerCapture.bind(l), rel = l.releasePointerCapture.bind(l);
      l.setPointerCapture = (id) => { try { set(id); } catch (e) { /* punter de la RV */ } };
      l.releasePointerCapture = (id) => { try { rel(id); } catch (e) { /* punter de la RV */ } };
    }
    l.dispatchEvent(evPunter(type, pt));
  }

  function polsar(obj, f = 0.4, ms = 25) {
    try { const h = obj.src && obj.src.gamepad && obj.src.gamepad.hapticActuators; if (h && h[0]) h[0].pulse(f, ms); } catch (e) { /* sense vibració */ }
  }

  function selecciona(obj, premut) {
    if (!session) return;
    raig(obj);
    if (premut) {
      if (obj.hit && obj.hit.panel) {
        obj.pressPanel = obj.hit.item;
        if (obj.hit.item) { polsar(obj); accio(obj.hit.item.id); }
        return;
      }
      if (obj.hit && obj.hit.pt) {
        actiu = obj;
        obj.down = true;
        polsar(obj, 0.25, 15);
        enviar("pointerdown", obj.hit.pt);
      }
    } else {
      obj.pressPanel = null;
      if (obj.down) {
        obj.down = false;
        enviar("pointerup", obj.hit ? obj.hit.pt : null);
      }
    }
  }

  /* ---------------- Raig ---------------- */
  const tmpM = new T.Matrix4(), tmpV = new T.Vector3(), tmpP = new T.Vector3();
  let actiu = null;
  function raig(obj) {
    const c = obj.ctl;
    obj.hit = null;
    if (!obj.src) { obj.line.visible = false; return; }
    obj.line.visible = true;
    c.updateMatrixWorld(true);
    tmpM.identity().extractRotation(c.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(c.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpM).normalize();
    // Plafons
    const meshes = Object.values(panels).filter((p) => p.mesh.visible).map((p) => p.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    let best = null;
    if (hits.length) {
      const h = hits[0], p = h.object.userData.panell;
      best = { panel: p, item: p.itemAt(h.uv), dist: h.distance, point: h.point };
    }
    // Tauler
    if (raycaster.ray.intersectPlane(plano, tmpP)) {
      const d = tmpP.distanceTo(raycaster.ray.origin);
      const pt = { x: tmpP.x / TK.S + TK.W / 2, y: -tmpP.y / TK.S + TK.H / 2 };
      const dins = pt.x > -60 && pt.x < TK.W + 60 && pt.y > -60 && pt.y < TK.H + 60;
      if ((dins || obj.down) && (!best || d < best.dist)) best = { pt, dist: d, point: tmpP.clone(), dins };
    } else if (obj.down) best = { pt: null, dist: 4 * K, point: null };
    obj.hit = best;
    obj.line.scale.z = best && best.point ? best.dist / K : 1.2;
  }

  /* ---------------- Bucle (cridat des d'app.js a cada fotograma) ---------------- */
  TK.vrFrame = function () {
    if (!session) return;
    const mesa = J.esMesa();
    if (mesa !== mesaActual) situarRig(mesa);
    let cur = null;
    for (const obj of controllers) {
      raig(obj);
      // Ressaltat dels botons
      const h = obj.hit;
      if (h && h.panel && h.panel.hover !== h.item) { if (h.panel.hover) h.panel.sig = ""; h.panel.hover = h.item; h.panel.sig = ""; }
      if (h && h.pt && h.dins !== false && !cur) cur = h.point;
      gamepad(obj);
    }
    for (const p of Object.values(panels)) {
      if (p.hover && !controllers.some((o) => o.hit && o.hit.panel === p && o.hit.item === p.hover)) { p.hover = null; p.sig = ""; }
    }
    // Moviment del punter actiu (arrossegar peces, gomes, manovella...)
    if (actiu && actiu.hit !== undefined) {
      const pt = actiu.hit && "pt" in actiu.hit ? actiu.hit.pt : null;
      if (actiu.down || (actiu.hit && actiu.hit.pt)) enviar("pointermove", pt);
    }
    cursor.visible = !!cur;
    if (cur) {
      cursor.position.copy(rig.worldToLocal(cur.clone()));
      cursor.quaternion.copy(rig.quaternion).invert();
      tmpV.set(0, 0, 0.004);
      cursor.position.add(tmpV.applyQuaternion(cursor.quaternion));
    }
    const ara = performance.now();
    if (ara - ultimPoll > 200) {
      ultimPoll = ara;
      contingutCtrl();
      contingutPeces();
      contingutModal();
    } else {
      // Els canvis de ressaltat es pinten de seguida
      if (!panels.ctrl.sig) contingutCtrl();
      if (!panels.peces.sig) contingutPeces();
      if (!panels.modal.sig) contingutModal();
    }
  };

  function gamepad(obj) {
    const gp = obj.src && obj.src.gamepad;
    if (!gp) return;
    const ax = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0] || 0;
    const dir = ax > 0.65 ? 1 : ax < -0.65 ? -1 : 0;
    const ara = performance.now();
    if (dir && (dir !== obj.stick || ara - obj.stickT > 320)) {
      obj.stickT = ara;
      accio(dir > 0 ? "der" : "izq");
      polsar(obj, 0.2, 10);
    }
    obj.stick = dir;
    const b = (k) => !!(gp.buttons[k] && gp.buttons[k].pressed);
    const a = b(4), bb = b(5);
    if (a && !obj.botons[4]) accio(J.estado.jugando ? "reiniciar" : "play");
    if (bb && !obj.botons[5]) accio("borrar");
    obj.botons[4] = a;
    obj.botons[5] = bb;
  }

  // Per a proves automàtiques
  TK.vr = { entrar, panels: () => panels, accio, controllers: () => controllers, actiu: () => session };
})();
