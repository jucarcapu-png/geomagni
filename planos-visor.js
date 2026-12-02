// GEOMAGNI · plataforma de planos (WEB-038): visor de la hoja con zoom, desplazamiento y anotaciones.
// La hoja se descarga de Storage (proyectos/{pid}/conjuntos/{cid}/…) y PDF.js la dibuja en un lienzo.
// Las anotaciones (texto, nube, flecha, rectángulo) se guardan en Firestore
// proyectos/{pid}/hojas/{hid}/anotaciones con coordenadas relativas a la hoja (0 a 1):
// se ven en el mismo sitio con cualquier zoom o pantalla. Leen los miembros; anotan administradores y editores.

const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/";
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const BUCKET = "gs://usuarios-geomagni.firebasestorage.app";
const COLORES = ["#C0262D", "#5B2A86", "#E8730C", "#1E6FD9", "#1E7A46"];
const HERRAMIENTAS = [
  { id: "mover", nombre: "Mover", icono: '<path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/>' },
  { id: "texto", nombre: "Texto", icono: '<path d="M5 5h14M12 5v14M9 19h6"/>' },
  { id: "nube", nombre: "Nube", icono: '<path d="M4 9a2.5 2.5 0 0 1 4-2 2.5 2.5 0 0 1 4 0 2.5 2.5 0 0 1 4 0 2.5 2.5 0 0 1 4 2 2.5 2.5 0 0 1 0 6 2.5 2.5 0 0 1-4 2 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-4-2 2.5 2.5 0 0 1 0-6z"/>' },
  { id: "flecha", nombre: "Flecha", icono: '<path d="M4 20L20 4M20 4h-8M20 4v8"/>' },
  { id: "rectangulo", nombre: "Rectángulo", icono: '<rect x="4" y="6" width="16" height="12" rx="1"/>' }
];
const NOMBRE_TIPO = { texto: "Texto", nube: "Nube", flecha: "Flecha", rectangulo: "Rectángulo" };
const ZMIN = 0.2, ZMAX = 24;

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fecha = (t) => (t && t.toDate ? t.toDate() : t ? new Date(t) : null);

let pdfjs = null;
async function cargarPdfjs() {
  if (pdfjs) return pdfjs;
  pdfjs = await import(PDFJS + "pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.mjs";
  return pdfjs;
}
const documentos = new Map(); // ruta del PDF -> promesa del documento PDF.js (se reutiliza entre hojas del mismo archivo)

async function documentoPdf(S, ruta) {
  if (!documentos.has(ruta)) {
    documentos.set(ruta, (async () => {
      const St = window.geomagniStoragePrueba || await import(SDK + "firebase-storage.js");
      const bytes = await St.getBytes(St.ref(St.getStorage(S.app, BUCKET), ruta));
      const pdf = await cargarPdfjs();
      return pdf.getDocument({ data: new Uint8Array(bytes) }).promise;
    })());
    documentos.get(ruta).catch(() => documentos.delete(ruta));
  }
  return documentos.get(ruta);
}

// Nube de revisión alrededor de un rectángulo: arcos que abultan hacia afuera (recorrido en sentido horario).
function caminoNube(x1, y1, x2, y2, paso) {
  const xa = Math.min(x1, x2), xb = Math.max(x1, x2), ya = Math.min(y1, y2), yb = Math.max(y1, y2);
  const pts = [[xa, ya], [xb, ya], [xb, yb], [xa, yb], [xa, ya]];
  let d = `M${xa.toFixed(2)} ${ya.toFixed(2)}`;
  for (let i = 0; i < 4; i++) {
    const [p, q] = [pts[i], pts[i + 1]];
    const largo = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.round(largo / paso));
    const r = (largo / n) * 0.62;
    for (let k = 1; k <= n; k++) {
      const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n;
      d += ` A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
    }
  }
  return d + "Z";
}

export async function abrirVisor({ S, proyecto, hoja, correo, puedeAnotar, esAdmin }) {
  let dlg = $("#visorPlanos");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.id = "visorPlanos";
    dlg.className = "visor";
    dlg.setAttribute("aria-labelledby", "visorTitulo");
    document.body.appendChild(dlg);
  }
  const herramientas = puedeAnotar ? HERRAMIENTAS : HERRAMIENTAS.slice(0, 1);
  const est = { herramienta: "mover", color: COLORES[0], z: 1, tx: 0, ty: 0, anchoBase: 0, altoBase: 0, relacion: 1,
                anotaciones: [], resolucion: 0, pagina: null, borrador: null, panel: window.innerWidth > 860 };
  const col = S.F.collection(S.db, "proyectos", proyecto.id, "hojas", hoja.id, "anotaciones");

  dlg.innerHTML = `
    <div class="visor__cabeza">
      <div class="visor__titulo"><h2 id="visorTitulo">${esc(hoja.numero)} · ${esc(hoja.titulo || "Sin título")}</h2>
        <span>${esc(proyecto.nombre)} · ${esc(hoja.conjuntoNombre)} · ${esc(hoja.fecha)}</span></div>
      <button type="button" class="visor__cerrar" data-acc="cerrar" aria-label="Cerrar visor">×</button>
    </div>
    <div class="visor__barra" role="toolbar" aria-label="Herramientas del visor">
      <div class="visor__grupo">${herramientas.map((h) => `<button type="button" class="visor__herr" data-herr="${h.id}" aria-pressed="${h.id === est.herramienta}" title="${h.nombre}"><svg viewBox="0 0 24 24" aria-hidden="true">${h.icono}</svg><span>${h.nombre}</span></button>`).join("")}</div>
      ${puedeAnotar ? `<div class="visor__grupo visor__colores" aria-label="Color">${COLORES.map((c) => `<button type="button" class="visor__color" data-color="${c}" style="--c:${c}" aria-pressed="${c === est.color}" aria-label="Color ${c}"></button>`).join("")}</div>` : ""}
      <div class="visor__grupo">
        <button type="button" class="visor__herr" data-acc="alejar" title="Alejar" aria-label="Alejar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button>
        <span class="visor__zoom" aria-live="polite">100 %</span>
        <button type="button" class="visor__herr" data-acc="acercar" title="Acercar" aria-label="Acercar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14"/></svg></button>
        <button type="button" class="visor__herr" data-acc="ajustar" title="Ajustar a la pantalla"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Ajustar</span></button>
      </div>
      <button type="button" class="visor__herr visor__lista-boton" data-acc="panel" aria-pressed="${est.panel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg><span>Anotaciones (<b class="visor__cuenta">0</b>)</span></button>
    </div>
    <div class="visor__cuerpo">
      <div class="visor__lienzo" data-herr-activa="mover">
        <div class="visor__hoja"><canvas></canvas><svg class="visor__capa" xmlns="http://www.w3.org/2000/svg"></svg></div>
        <p class="visor__estado" role="status">Cargando la hoja…</p>
      </div>
      <aside class="visor__panel"${est.panel ? "" : " hidden"} aria-label="Anotaciones de la hoja"><h3>Anotaciones</h3><ul class="visor__anotaciones"></ul></aside>
    </div>`;

  const lienzo = $(".visor__lienzo", dlg), hojaEl = $(".visor__hoja", dlg), canvas = $("canvas", dlg), capa = $(".visor__capa", dlg);
  const estado = (t, clase) => { const n = $(".visor__estado", dlg); n.textContent = t || ""; n.hidden = !t; n.className = "visor__estado" + (clase ? " " + clase : ""); };
  const aviso = (t) => { const n = $(".visor__estado", dlg); n.textContent = t; n.hidden = false; n.className = "visor__estado visor__estado--aviso"; clearTimeout(aviso.t); aviso.t = setTimeout(() => (n.hidden = true), 2600); };

  // ---------- Transformación (zoom y desplazamiento) ----------
  function aplicar() {
    hojaEl.style.transform = `translate(${est.tx}px, ${est.ty}px) scale(${est.z})`;
    $(".visor__zoom", dlg).textContent = Math.round(est.z * 100) + " %";
    clearTimeout(aplicar.t);
    aplicar.t = setTimeout(renderizarNitido, 220);
  }
  function ajustar() {
    const r = lienzo.getBoundingClientRect();
    est.z = 1;
    est.tx = Math.round((r.width - est.anchoBase) / 2);
    est.ty = Math.round((r.height - est.altoBase) / 2);
    aplicar();
  }
  function zoomEn(factor, cx, cy) {
    const r = lienzo.getBoundingClientRect();
    if (cx === undefined) { cx = r.width / 2; cy = r.height / 2; }
    const z = Math.min(ZMAX, Math.max(ZMIN, est.z * factor));
    est.tx = cx - (cx - est.tx) * z / est.z;
    est.ty = cy - (cy - est.ty) * z / est.z;
    est.z = z;
    aplicar();
  }
  // Vuelve a dibujar el PDF con la resolución que pide el zoom actual (con tope para no agotar la memoria).
  async function renderizarNitido() {
    if (!est.pagina) return;
    const dpr = window.devicePixelRatio || 1;
    const quiere = Math.min(8192, est.anchoBase * est.z * dpr);
    if (est.resolucion && quiere <= est.resolucion * 1.15 && quiere >= est.resolucion * 0.5) return;
    const vp1 = est.pagina.getViewport({ scale: 1 });
    const escala = Math.min(quiere / vp1.width, 8192 / vp1.height);
    const vp = est.pagina.getViewport({ scale: escala });
    const tmp = document.createElement("canvas");
    tmp.width = Math.floor(vp.width); tmp.height = Math.floor(vp.height);
    try {
      if (est.tarea) est.tarea.cancel();
      est.tarea = est.pagina.render({ canvasContext: tmp.getContext("2d"), viewport: vp });
      await est.tarea.promise;
      canvas.width = tmp.width; canvas.height = tmp.height;
      canvas.getContext("2d").drawImage(tmp, 0, 0);
      est.resolucion = tmp.width;
    } catch (e) { /* render cancelado por otro zoom */ }
  }

  // ---------- Anotaciones ----------
  const W = 1000;
  const alto = () => W * est.relacion;
  const grosor = 2.4;
  function figura(a, borrador) {
    const H = alto(), x1 = a.x1 * W, y1 = a.y1 * H, x2 = a.x2 * W, y2 = a.y2 * H;
    const c = esc(a.color);
    const titulo = borrador ? "" : `<title>${esc(NOMBRE_TIPO[a.tipo])}${a.texto ? ": " + esc(a.texto) : ""} — ${esc(a.autor)}${fecha(a.creado) ? ", " + fecha(a.creado).toLocaleString("es-CO") : ""}</title>`;
    const extra = borrador ? ' class="visor__borrador"' : ` data-anot="${esc(a.id)}"`;
    if (a.tipo === "rectangulo")
      return `<g${extra}>${titulo}<rect x="${Math.min(x1, x2)}" y="${Math.min(y1, y2)}" width="${Math.abs(x2 - x1)}" height="${Math.abs(y2 - y1)}" fill="none" stroke="${c}" stroke-width="${grosor}"/></g>`;
    if (a.tipo === "nube")
      return `<g${extra}>${titulo}<path d="${caminoNube(x1, y1, x2, y2, 18)}" fill="none" stroke="${c}" stroke-width="${grosor}" stroke-linejoin="round"/></g>`;
    if (a.tipo === "flecha") {
      const ang = Math.atan2(y2 - y1, x2 - x1), L = 16, ab = 0.45;
      const p1 = [x2 - L * Math.cos(ang - ab), y2 - L * Math.sin(ang - ab)], p2 = [x2 - L * Math.cos(ang + ab), y2 - L * Math.sin(ang + ab)];
      return `<g${extra}>${titulo}<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${grosor}" stroke-linecap="round"/><polygon points="${x2},${y2} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}" fill="${c}"/></g>`;
    }
    // texto: marcador y etiqueta
    return `<g${extra}>${titulo}<circle cx="${x1}" cy="${y1}" r="5" fill="${c}"/><text x="${x1 + 9}" y="${y1 + 5}" fill="${c}" font-size="15" font-family="Inter, Arial, sans-serif" font-weight="600" stroke="#fff" stroke-width="3.5" paint-order="stroke">${esc(a.texto || "")}</text></g>`;
  }
  function pintarAnotaciones() {
    capa.setAttribute("viewBox", `0 0 ${W} ${alto()}`);
    capa.innerHTML = est.anotaciones.map((a) => figura(a)).join("") + (est.borrador ? figura(est.borrador, true) : "");
    $(".visor__cuenta", dlg).textContent = est.anotaciones.length;
    const lista = $(".visor__anotaciones", dlg);
    if (!est.anotaciones.length) {
      lista.innerHTML = `<li class="visor__vacio">${puedeAnotar ? "Sin anotaciones. Elija Texto, Nube, Flecha o Rectángulo y marque sobre la hoja." : "Esta hoja no tiene anotaciones."}</li>`;
      return;
    }
    lista.innerHTML = est.anotaciones.map((a) => {
      const f = fecha(a.creado);
      const puedeBorrar = puedeAnotar && (a.autor === correo || esAdmin);
      return `<li data-anot-lista="${esc(a.id)}"><span class="visor__marca" style="background:${esc(a.color)}"></span>
        <div><strong>${esc(NOMBRE_TIPO[a.tipo])}</strong>${a.texto ? `<p>${esc(a.texto)}</p>` : ""}
        <small>${esc(a.autor)}${f ? " · " + f.toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}</small></div>
        ${puedeBorrar ? `<button type="button" class="boton-texto" data-borrar="${esc(a.id)}">Borrar</button>` : ""}</li>`;
    }).join("");
  }
  async function cargarAnotaciones() {
    const s = await S.F.getDocs(col);
    est.anotaciones = s.docs.map((d) => Object.assign({ id: d.id }, d.data()))
      .sort((a, b) => (fecha(a.creado) || 0) - (fecha(b.creado) || 0));
    pintarAnotaciones();
  }
  async function guardarAnotacion(a) {
    const datos = { tipo: a.tipo, x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, texto: (a.texto || "").slice(0, 500), color: a.color,
                    autor: correo, creado: S.F.serverTimestamp() };
    try {
      const ref = await S.F.addDoc(col, datos);
      est.anotaciones.push(Object.assign({}, datos, { id: ref.id, creado: new Date() }));
    } catch (err) {
      aviso(err && err.code === "permission-denied" ? "No tiene permiso para anotar en este proyecto." : "No se pudo guardar la anotación. Revise su conexión.");
    }
    est.borrador = null;
    pintarAnotaciones();
  }
  function centrarEn(a) {
    const r = lienzo.getBoundingClientRect();
    const cx = ((a.x1 + a.x2) / 2) * est.anchoBase, cy = ((a.y1 + a.y2) / 2) * est.altoBase;
    est.z = Math.max(est.z, 2);
    est.tx = r.width / 2 - cx * est.z;
    est.ty = r.height / 2 - cy * est.z;
    aplicar();
    const g = $(`[data-anot="${CSS.escape(a.id)}"]`, capa);
    if (g) { g.classList.add("visor__resalte"); setTimeout(() => g.classList.remove("visor__resalte"), 1400); }
  }

  // ---------- Gestos ----------
  const punteros = new Map();
  let arrastre = null, pellizco = null;
  const relativo = (e) => {
    const r = hojaEl.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const dentro = ([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1;
  const limitar = (v) => Math.min(1.05, Math.max(-0.05, v));

  lienzo.addEventListener("pointerdown", (e) => {
    if (!est.pagina) return;
    try { lienzo.setPointerCapture(e.pointerId); } catch (err) { /* puntero sin captura disponible */ }
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.size === 2) {
      // dos dedos: pellizco (cancela el dibujo en curso)
      est.borrador = null; arrastre = null; pintarAnotaciones();
      const [a, b] = [...punteros.values()];
      pellizco = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      return;
    }
    const mover = est.herramienta === "mover" || e.button === 1;
    if (mover) { arrastre = { modo: "mover", x: e.clientX, y: e.clientY, tx: est.tx, ty: est.ty }; return; }
    const p = relativo(e);
    if (!dentro(p)) return;
    if (est.herramienta === "texto") { arrastre = { modo: "texto", p }; return; }
    arrastre = { modo: "dibujo", p };
    est.borrador = { tipo: est.herramienta, x1: p[0], y1: p[1], x2: p[0], y2: p[1], color: est.color };
    pintarAnotaciones();
  });
  lienzo.addEventListener("pointermove", (e) => {
    if (!punteros.has(e.pointerId)) return;
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pellizco && punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      const r = lienzo.getBoundingClientRect();
      est.tx += cx - pellizco.cx; est.ty += cy - pellizco.cy;
      zoomEn(d / pellizco.d, cx - r.left, cy - r.top);
      pellizco = { d, cx, cy };
      return;
    }
    if (!arrastre) return;
    if (arrastre.modo === "mover") {
      est.tx = arrastre.tx + (e.clientX - arrastre.x);
      est.ty = arrastre.ty + (e.clientY - arrastre.y);
      aplicar();
    } else if (arrastre.modo === "dibujo") {
      const [x, y] = relativo(e);
      est.borrador.x2 = limitar(x); est.borrador.y2 = limitar(y);
      pintarAnotaciones();
    }
  });
  const soltar = async (e) => {
    punteros.delete(e.pointerId);
    if (pellizco) { if (punteros.size < 2) pellizco = null; arrastre = null; return; }
    const a = arrastre; arrastre = null;
    if (!a) return;
    if (a.modo === "texto") {
      const texto = (prompt("Texto de la anotación") || "").trim();
      if (!texto) return;
      await guardarAnotacion({ tipo: "texto", x1: a.p[0], y1: a.p[1], x2: a.p[0], y2: a.p[1], texto, color: est.color });
    } else if (a.modo === "dibujo" && est.borrador) {
      const b = est.borrador;
      if (Math.hypot((b.x2 - b.x1), (b.y2 - b.y1) * est.relacion) < 0.01) { est.borrador = null; pintarAnotaciones(); aviso("Arrastre sobre la hoja para dibujar la figura."); return; }
      await guardarAnotacion(b);
    }
  };
  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", (e) => { punteros.delete(e.pointerId); pellizco = null; arrastre = null; est.borrador = null; pintarAnotaciones(); });
  lienzo.addEventListener("wheel", (e) => {
    e.preventDefault();
    const r = lienzo.getBoundingClientRect();
    zoomEn(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  dlg.onclick = async (e) => {
    const h = e.target.closest("[data-herr]");
    if (h) {
      est.herramienta = h.dataset.herr;
      dlg.querySelectorAll("[data-herr]").forEach((b) => b.setAttribute("aria-pressed", b === h ? "true" : "false"));
      lienzo.dataset.herrActiva = est.herramienta;
      return;
    }
    const c = e.target.closest("[data-color]");
    if (c) {
      est.color = c.dataset.color;
      dlg.querySelectorAll("[data-color]").forEach((b) => b.setAttribute("aria-pressed", b === c ? "true" : "false"));
      return;
    }
    const borrar = e.target.closest("[data-borrar]");
    if (borrar) {
      const a = est.anotaciones.find((x) => x.id === borrar.dataset.borrar);
      if (!a || !confirm(`¿Borrar esta anotación (${NOMBRE_TIPO[a.tipo].toLowerCase()})?`)) return;
      try {
        await S.F.deleteDoc(S.F.doc(S.db, "proyectos", proyecto.id, "hojas", hoja.id, "anotaciones", a.id));
        est.anotaciones = est.anotaciones.filter((x) => x.id !== a.id);
        pintarAnotaciones();
      } catch (err) { aviso("No se pudo borrar la anotación."); }
      return;
    }
    const item = e.target.closest("[data-anot-lista]");
    if (item) { const a = est.anotaciones.find((x) => x.id === item.dataset.anotLista); if (a) centrarEn(a); return; }
    const acc = e.target.closest("[data-acc]");
    if (!acc) return;
    if (acc.dataset.acc === "cerrar") dlg.close();
    else if (acc.dataset.acc === "acercar") zoomEn(1.25);
    else if (acc.dataset.acc === "alejar") zoomEn(0.8);
    else if (acc.dataset.acc === "ajustar") ajustar();
    else if (acc.dataset.acc === "panel") {
      est.panel = !est.panel;
      $(".visor__panel", dlg).hidden = !est.panel;
      acc.setAttribute("aria-pressed", est.panel ? "true" : "false");
      requestAnimationFrame(ajustar);
    }
  };
  dlg.onclose = () => { if (est.tarea) est.tarea.cancel(); window.removeEventListener("resize", alRedimensionar); };
  const alRedimensionar = () => { clearTimeout(alRedimensionar.t); alRedimensionar.t = setTimeout(() => { medirBase(); ajustar(); }, 150); };
  window.addEventListener("resize", alRedimensionar);

  function medirBase() {
    if (!est.pagina) return;
    const r = lienzo.getBoundingClientRect();
    const vp = est.pagina.getViewport({ scale: 1 });
    est.relacion = vp.height / vp.width;
    const margen = 24;
    const k = Math.min((r.width - margen) / vp.width, (r.height - margen) / vp.height);
    est.anchoBase = Math.max(50, Math.floor(vp.width * k));
    est.altoBase = Math.max(50, Math.floor(vp.height * k));
    hojaEl.style.width = est.anchoBase + "px";
    hojaEl.style.height = est.altoBase + "px";
    est.resolucion = 0;
  }

  dlg.showModal();
  try {
    const [doc] = await Promise.all([documentoPdf(S, hoja.archivo), cargarAnotaciones()]);
    est.pagina = await doc.getPage(hoja.pagina);
    medirBase();
    ajustar();
    await renderizarNitido();
    estado("");
    pintarAnotaciones();
  } catch (err) {
    estado(err && (err.code === "storage/unauthorized" || err.code === "permission-denied")
      ? "No tiene permiso para ver esta hoja." : "No se pudo cargar la hoja. Revise su conexión e inténtelo de nuevo.", "error");
  }
}
