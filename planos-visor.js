// GEOMAGNI · plataforma de planos (WEB-038): visor de la hoja con zoom, desplazamiento y anotaciones.
// La hoja se descarga de Storage (proyectos/{pid}/conjuntos/{cid}/…) y PDF.js la dibuja en un lienzo.
// Las anotaciones (texto, nube, flecha, rectángulo) se guardan en Firestore
// proyectos/{pid}/hojas/{hid}/anotaciones con coordenadas relativas a la hoja (0 a 1):
// se ven en el mismo sitio con cualquier zoom o pantalla. Leen los miembros; anotan administradores y editores.
// WEB-039: versiones = la misma hoja (mismo número) en distintos conjuntos. Cada versión conserva sus anotaciones.
// Comparar superpone dos versiones: rojo = solo en la versión anterior, azul = solo en la nueva, negro = igual.
// WEB-040: incidencias = alfiler numerado en un punto de la hoja con título, descripción, responsable, estado y
// fecha límite. Las crean administradores y editores; el responsable (aunque sea lector) cambia su estado.

const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/";
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const BUCKET = "gs://usuarios-geomagni.firebasestorage.app";
const COLORES = ["#C0262D", "#5B2A86", "#E8730C", "#1E6FD9", "#1E7A46"];
const HERRAMIENTAS = [
  { id: "mover", nombre: "Mover", icono: '<path d="M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3"/>' },
  { id: "texto", nombre: "Texto", icono: '<path d="M5 5h14M12 5v14M9 19h6"/>' },
  { id: "nube", nombre: "Nube", icono: '<path d="M4 9a2.5 2.5 0 0 1 4-2 2.5 2.5 0 0 1 4 0 2.5 2.5 0 0 1 4 0 2.5 2.5 0 0 1 4 2 2.5 2.5 0 0 1 0 6 2.5 2.5 0 0 1-4 2 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-4 0 2.5 2.5 0 0 1-4-2 2.5 2.5 0 0 1 0-6z"/>' },
  { id: "flecha", nombre: "Flecha", icono: '<path d="M4 20L20 4M20 4h-8M20 4v8"/>' },
  { id: "rectangulo", nombre: "Rectángulo", icono: '<rect x="4" y="6" width="16" height="12" rx="1"/>' },
  { id: "incidencia", nombre: "Incidencia", icono: '<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><path d="M12 7v4M12 13.5v.5"/>' }
];
const NOMBRE_TIPO = { texto: "Texto", nube: "Nube", flecha: "Flecha", rectangulo: "Rectángulo" };
// WEB-040: incidencias en proyectos/{pid}/incidencias, ligadas a un punto (x, y relativos) de una hoja.
// WEB-058: causa opcional de la incidencia, para agrupar el Pareto del análisis de decisiones.
// La misma lista que acepta firestore.rules.
export const CAUSAS_INC = ["Diseño", "Interferencia entre disciplinas", "Especificación", "Cantidades",
  "Constructabilidad", "Cambio del dueño", "Proveedor o contratista", "Seguridad", "Ambiental", "Clima", "Otra"];
export const ESTADOS_INC = { "Abierta": "#C0262D", "En curso": "#E8730C", "Resuelta": "#1E7A46", "Cerrada": "#6B6470" };
export const vencida = (i) => !!i.fechaLimite && (i.estado === "Abierta" || i.estado === "En curso")
  && i.fechaLimite < new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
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

export async function abrirVisor({ S, proyecto, hoja: hojaInicial, versiones: listaVersiones, correo, puedeAnotar, esAdmin,
                                   incidencias = [], alCambiarIncidencias = () => {}, enfocarIncidencia = null }) {
  let hoja = hojaInicial;
  const versiones = (listaVersiones && listaVersiones.length) ? listaVersiones : [hojaInicial];
  const etiquetaVersion = (h) => `v${versiones.indexOf(h) + 1} · ${h.conjuntoNombre} · ${h.fecha}`;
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
                anotaciones: [], resolucion: 0, pagina: null, paginaB: null, comparada: null, borrador: null, panel: window.innerWidth > 860 };
  const col = () => S.F.collection(S.db, "proyectos", proyecto.id, "hojas", hoja.id, "anotaciones");

  dlg.innerHTML = `
    <div class="visor__cabeza">
      <div class="visor__titulo"><h2 id="visorTitulo"></h2><span class="visor__subtitulo"></span></div>
      ${versiones.length > 1 ? `<div class="visor__versiones">
        <label><span>Versión</span><select class="visor__version" aria-label="Versión de la hoja">${versiones.map((v, i) => `<option value="${i}">${esc(etiquetaVersion(v))}</option>`).join("")}</select></label>
        <button type="button" class="visor__herr" data-acc="anterior" title="Ver la versión anterior">Anterior</button>
        <label><span>Comparar con</span><select class="visor__comparar" aria-label="Comparar con otra versión"><option value="">Sin comparar</option>${versiones.map((v, i) => `<option value="${i}">${esc(etiquetaVersion(v))}</option>`).join("")}</select></label>
      </div>` : ""}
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
      <button type="button" class="visor__herr visor__lista-boton" data-acc="panel" aria-pressed="${est.panel}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg><span>Anotaciones (<b class="visor__cuenta">0</b>) · Incidencias (<b class="visor__cuenta-inc">0</b>)</span></button>
    </div>
    <p class="visor__leyenda" hidden></p>
    <div class="visor__cuerpo">
      <div class="visor__lienzo" data-herr-activa="mover">
        <div class="visor__hoja"><canvas></canvas><svg class="visor__capa" xmlns="http://www.w3.org/2000/svg"></svg></div>
        <p class="visor__estado" role="status">Cargando la hoja…</p>
      </div>
      <aside class="visor__panel"${est.panel ? "" : " hidden"} aria-label="Anotaciones e incidencias de la hoja"><h3>Incidencias</h3><ul class="visor__anotaciones visor__incidencias"></ul><h3>Anotaciones</h3><ul class="visor__anotaciones visor__anotaciones-lista"></ul></aside>
      <form class="visor__ficha" hidden novalidate aria-labelledby="fichaTitulo"></form>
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
    // Al comparar se procesan los píxeles de dos hojas: menos resolución para que siga siendo rápido.
    const tope = est.paginaB ? 4096 : 8192;
    const escala = Math.min(Math.min(quiere, tope) / vp1.width, tope / vp1.height);
    const vp = est.pagina.getViewport({ scale: escala });
    const ancho = Math.floor(vp.width), altoPx = Math.floor(vp.height);
    const dibujar = async (pagina) => {
      const c = document.createElement("canvas");
      c.width = ancho; c.height = altoPx;
      const ctx = c.getContext("2d", { willReadFrequently: !!est.paginaB });
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, ancho, altoPx);
      const v1 = pagina.getViewport({ scale: 1 });
      // la otra versión se ajusta al tamaño de esta hoja aunque su papel sea distinto
      const vpp = pagina.getViewport({ scale: Math.min(ancho / v1.width, altoPx / v1.height) });
      if (est.tarea) est.tarea.cancel();
      est.tarea = pagina.render({ canvasContext: ctx, viewport: vpp });
      await est.tarea.promise;
      return c;
    };
    try {
      const nueva = await dibujar(est.pagina);
      let final = nueva;
      if (est.paginaB) {
        const vieja = await dibujar(est.paginaB);
        final = componer(vieja, nueva);
      }
      canvas.width = ancho; canvas.height = altoPx;
      canvas.getContext("2d").drawImage(final, 0, 0);
      est.resolucion = ancho;
    } catch (e) { /* render cancelado por otro zoom o cambio de versión */ }
  }

  // Superposición: tinta de la versión anterior en rojo, de la nueva en azul, común en negro.
  function componer(vieja, nueva) {
    const w = nueva.width, h = nueva.height;
    const a = vieja.getContext("2d").getImageData(0, 0, w, h).data;
    const salida = nueva.getContext("2d").getImageData(0, 0, w, h);
    const b = salida.data;
    for (let i = 0; i < b.length; i += 4) {
      const ta = 1 - (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) / 255;
      const tb = 1 - (b[i] * 0.299 + b[i + 1] * 0.587 + b[i + 2] * 0.114) / 255;
      b[i] = 255 * (1 - tb);
      b[i + 1] = 255 * (1 - Math.max(ta, tb));
      b[i + 2] = 255 * (1 - ta);
      b[i + 3] = 255;
    }
    nueva.getContext("2d").putImageData(salida, 0, 0);
    return nueva;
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
  // Incidencias de la hoja visible: alfiler numerado con el color de su estado.
  const deEstaHoja = () => incidencias.filter((i) => i.hoja === hoja.id).sort((a, b) => a.numero - b.numero);
  function alfiler(i) {
    const x = i.x * W, y = i.y * alto(), c = ESTADOS_INC[i.estado] || "#C0262D";
    return `<g data-inc="${esc(i.id)}"><title>#${i.numero} ${esc(i.titulo)} · ${esc(i.estado)}</title>
      <path d="M${x} ${y} l-9 -15 a12 12 0 1 1 18 0 z" fill="${c}" stroke="#fff" stroke-width="2"/>
      <text x="${x}" y="${y - 20}" text-anchor="middle" fill="#fff" font-size="${i.numero > 99 ? 9 : 11}" font-weight="700" font-family="Inter, Arial, sans-serif">${i.numero}</text></g>`;
  }
  function pintarIncidencias() {
    const lista = $(".visor__incidencias", dlg), propias = deEstaHoja();
    $(".visor__cuenta-inc", dlg).textContent = propias.length;
    if (!propias.length) {
      lista.innerHTML = `<li class="visor__vacio">${puedeAnotar ? "Sin incidencias. Elija «Incidencia» y marque el punto sobre la hoja." : "Esta hoja no tiene incidencias."}</li>`;
      return;
    }
    lista.innerHTML = propias.map((i) => `<li data-inc-lista="${esc(i.id)}"><span class="visor__marca visor__marca--inc" style="background:${ESTADOS_INC[i.estado]}"></span>
      <div><strong>#${i.numero} ${esc(i.titulo)}</strong><small>${esc(i.estado)}${i.responsable ? " · " + esc(i.responsable) : " · Sin responsable"}${i.fechaLimite ? ` · <span class="${vencida(i) ? "visor__vence" : ""}">límite ${esc(i.fechaLimite)}</span>` : ""}</small></div></li>`).join("");
  }
  function pintarAnotaciones() {
    capa.setAttribute("viewBox", `0 0 ${W} ${alto()}`);
    capa.innerHTML = est.paginaB ? "" : est.anotaciones.map((a) => figura(a)).join("") + deEstaHoja().map(alfiler).join("")
      + (est.borrador ? figura(est.borrador, true) : "")
      + (est.fichaPunto ? `<g class="visor__borrador">${alfiler({ id: "nueva", x: est.fichaPunto[0], y: est.fichaPunto[1], numero: "+", titulo: "Nueva incidencia", estado: "Abierta" })}</g>` : "");
    $(".visor__cuenta", dlg).textContent = est.anotaciones.length;
    pintarIncidencias();
    const lista = $(".visor__anotaciones-lista", dlg);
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
    const s = await S.F.getDocs(col());
    est.anotaciones = s.docs.map((d) => Object.assign({ id: d.id }, d.data()))
      .sort((a, b) => (fecha(a.creado) || 0) - (fecha(b.creado) || 0));
    pintarAnotaciones();
  }
  async function guardarAnotacion(a) {
    const datos = { tipo: a.tipo, x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2, texto: (a.texto || "").slice(0, 500), color: a.color,
                    autor: correo, creado: S.F.serverTimestamp() };
    try {
      const ref = await S.F.addDoc(col(), datos);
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
    const g = $(`[data-${a.esIncidencia ? "inc" : "anot"}="${CSS.escape(a.id)}"]`, capa);
    if (g) { g.classList.add("visor__resalte"); setTimeout(() => g.classList.remove("visor__resalte"), 1400); }
  }
  const centrarIncidencia = (i) => centrarEn({ id: i.id, esIncidencia: true, x1: i.x, x2: i.x, y1: i.y, y2: i.y });

  // ---------- Ficha de la incidencia (crear, ver y cambiar) ----------
  const ficha = $(".visor__ficha", dlg);
  const hoyISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  function cerrarFicha() { ficha.hidden = true; ficha.innerHTML = ""; est.fichaPunto = null; pintarAnotaciones(); }
  function abrirFicha(i, punto) {
    const nueva = !i;
    const editaTodo = puedeAnotar;
    const soloEstado = !nueva && !editaTodo && i.responsable === correo;
    const lectura = !nueva && !editaTodo && !soloEstado;
    const d = i || { titulo: "", descripcion: "", responsable: "", fechaLimite: "", estado: "Abierta" };
    const dis = (campo) => (lectura || (soloEstado && campo !== "estado") || (nueva && campo === "estado")) ? " disabled" : "";
    const miembros = [...new Set([...(proyecto.correos || [])])].sort();
    const fc = (t) => { const f = fecha(t); return f ? f.toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : ""; };
    est.fichaPunto = punto || null;
    ficha.innerHTML = `
      <div class="visor__ficha-cabeza"><h3 id="fichaTitulo">${nueva ? "Nueva incidencia" : `Incidencia #${d.numero}`}</h3>
        <button type="button" class="visor__cerrar" data-ficha="cerrar" aria-label="Cerrar la ficha">×</button></div>
      ${nueva ? `<p class="visor__ficha-meta">En la hoja ${esc(hoja.numero)} · punto marcado en la hoja</p>`
              : `<p class="visor__ficha-meta">Hoja ${esc(d.hojaNumero)} · creada por ${esc(d.creadoPor)} ${esc(fc(d.creado))}${d.actualizadoPor && fc(d.actualizado) !== fc(d.creado) ? ` · actualizada por ${esc(d.actualizadoPor)} ${esc(fc(d.actualizado))}` : ""}</p>`}
      <label>Título<input name="titulo" maxlength="150" required value="${esc(d.titulo)}"${dis("titulo")}></label>
      <label>Descripción<textarea name="descripcion" maxlength="2000" rows="3"${dis("descripcion")}>${esc(d.descripcion)}</textarea></label>
      <div class="visor__ficha-fila">
        <label>Responsable<select name="responsable"${dis("responsable")}><option value="">Sin asignar</option>${miembros.map((m) => `<option${m === d.responsable ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></label>
        <label>Fecha límite<input name="fechaLimite" type="date" value="${esc(d.fechaLimite)}"${dis("fechaLimite")}></label>
      </div>
      <label>Causa<select name="causa"${dis("causa")}><option value="">Sin causa</option>${CAUSAS_INC.map((c) => `<option${c === (d.causa || "") ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></label>
      <label>Estado<select name="estado"${dis("estado")}>${Object.keys(ESTADOS_INC).map((s) => `<option${s === d.estado ? " selected" : ""}>${s}</option>`).join("")}</select></label>
      ${!nueva && vencida(d) ? `<p class="visor__vence">Venció el ${esc(d.fechaLimite)}.</p>` : ""}
      ${soloEstado ? `<p class="visor__ficha-meta">Usted es el responsable: puede cambiar el estado.</p>` : ""}
      <p class="visor__ficha-nota" role="status"></p>
      ${lectura ? "" : `<div class="visor__ficha-botones"><button type="submit" class="boton boton--morado">${nueva ? "Crear incidencia" : "Guardar cambios"}</button>
        <button type="button" class="boton-texto" data-ficha="cerrar">Cancelar</button></div>`}`;
    ficha.dataset.inc = nueva ? "" : d.id;
    // la ficha se pone del lado contrario al punto para no taparlo
    const pt = punto || (i ? [i.x, i.y] : null), rl = lienzo.getBoundingClientRect(), rh = hojaEl.getBoundingClientRect();
    ficha.classList.toggle("visor__ficha--izq", !!pt && rh.left + pt[0] * rh.width - rl.left > rl.width / 2);
    ficha.hidden = false;
    pintarAnotaciones();
    const t = $(nueva || editaTodo ? '[name="titulo"]' : '[name="estado"]', ficha);
    if (t && !t.disabled) t.focus();
  }
  ficha.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nota = $(".visor__ficha-nota", ficha), boton = $('[type="submit"]', ficha);
    const v = (n) => { const c = ficha.elements[n]; return c ? String(c.value).trim() : ""; };
    const existente = ficha.dataset.inc ? incidencias.find((x) => x.id === ficha.dataset.inc) : null;
    if (!existente && !v("titulo")) { nota.textContent = "Escriba el título de la incidencia."; nota.className = "visor__ficha-nota error"; ficha.elements.titulo.focus(); return; }
    if (existente && puedeAnotar && !v("titulo")) { nota.textContent = "El título no puede quedar vacío."; nota.className = "visor__ficha-nota error"; return; }
    if (!existente && v("fechaLimite") && v("fechaLimite") < hoyISO()
        && !confirm("La fecha límite ya pasó. ¿Crear la incidencia de todos modos?")) return;
    boton.disabled = true; nota.textContent = "Guardando…"; nota.className = "visor__ficha-nota";
    try {
      const ahora = S.F.serverTimestamp();
      if (!existente) {
        const p = est.fichaPunto;
        const numero = incidencias.reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;
        const datos = { numero, titulo: v("titulo").slice(0, 150), descripcion: v("descripcion").slice(0, 2000),
          responsable: v("responsable"), estado: "Abierta", fechaLimite: v("fechaLimite"), causa: CAUSAS_INC.includes(v("causa")) ? v("causa") : "",
          hoja: hoja.id, hojaNumero: hoja.numero,
          x: Math.min(1, Math.max(0, p[0])), y: Math.min(1, Math.max(0, p[1])),
          creadoPor: correo, creado: ahora, actualizadoPor: correo, actualizado: ahora };
        const ref = await S.F.addDoc(S.F.collection(S.db, "proyectos", proyecto.id, "incidencias"), datos);
        const ya = new Date();
        incidencias.push(Object.assign({}, datos, { id: ref.id, creado: ya, actualizado: ya }));
        aviso(`Incidencia #${numero} creada.`);
      } else {
        const cambios = puedeAnotar
          ? { titulo: v("titulo").slice(0, 150), descripcion: v("descripcion").slice(0, 2000), responsable: v("responsable"),
              fechaLimite: v("fechaLimite"), estado: v("estado"), causa: CAUSAS_INC.includes(v("causa")) ? v("causa") : "" }
          : { estado: v("estado") };
        await S.F.updateDoc(S.F.doc(S.db, "proyectos", proyecto.id, "incidencias", existente.id),
          Object.assign({}, cambios, { actualizadoPor: correo, actualizado: ahora }));
        Object.assign(existente, cambios, { actualizadoPor: correo, actualizado: new Date() });
        aviso(`Incidencia #${existente.numero} actualizada.`);
      }
      alCambiarIncidencias();
      cerrarFicha();
    } catch (err) {
      nota.textContent = err && err.code === "permission-denied" ? "No tiene permiso para este cambio." : "No se pudo guardar. Revise su conexión.";
      nota.className = "visor__ficha-nota error";
      boton.disabled = false;
    }
  });
  ficha.addEventListener("click", (e) => { if (e.target.closest('[data-ficha="cerrar"]')) cerrarFicha(); });
  // Alfiler bajo el puntero (a menos de 16 px en pantalla de su punta o de su cabeza).
  function alfilerEn(e) {
    const r = hojaEl.getBoundingClientRect();
    return deEstaHoja().find((i) => {
      const px = r.left + i.x * r.width, py = r.top + i.y * r.height, cab = 21 * r.width / W;
      return Math.hypot(e.clientX - px, e.clientY - (py - cab)) < Math.max(16, 12 * r.width / W) || Math.hypot(e.clientX - px, e.clientY - py) < 10;
    });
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
    const pin = !est.paginaB && e.button !== 1 && alfilerEn(e);
    if (pin) { arrastre = { modo: "alfiler", pin, x: e.clientX, y: e.clientY }; return; }
    const mover = est.herramienta === "mover" || e.button === 1;
    if (mover) { arrastre = { modo: "mover", x: e.clientX, y: e.clientY, tx: est.tx, ty: est.ty }; return; }
    if (est.paginaB) { aviso("Para anotar, quite la comparación: cada versión guarda sus propias anotaciones."); return; }
    const p = relativo(e);
    if (!dentro(p)) return;
    if (est.herramienta === "texto") { arrastre = { modo: "texto", p }; return; }
    if (est.herramienta === "incidencia") { arrastre = { modo: "incidencia", p }; return; }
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
    if (arrastre.modo === "alfiler" && Math.hypot(e.clientX - arrastre.x, e.clientY - arrastre.y) >= 8)
      arrastre = { modo: "mover", x: arrastre.x, y: arrastre.y, tx: est.tx, ty: est.ty }; // arrastrar sobre un alfiler mueve la hoja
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
    if (a.modo === "alfiler") {
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) < 8) abrirFicha(a.pin);
      return;
    }
    if (a.modo === "incidencia") {
      // con la ficha nueva abierta, otro clic solo cambia el punto (conserva lo escrito)
      if (!ficha.hidden && !ficha.dataset.inc && est.fichaPunto) { est.fichaPunto = a.p; pintarAnotaciones(); return; }
      abrirFicha(null, a.p);
      return;
    }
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
    const itemInc = e.target.closest("[data-inc-lista]");
    if (itemInc) {
      const i = incidencias.find((x) => x.id === itemInc.dataset.incLista);
      if (i) { if (est.paginaB) await comparar(null); centrarIncidencia(i); abrirFicha(i); }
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
    else if (acc.dataset.acc === "anterior") {
      const i = versiones.indexOf(hoja);
      if (i <= 0) { aviso("Esta es la primera versión de la hoja."); return; }
      await mostrarVersion(versiones[i - 1]);
    }
    else if (acc.dataset.acc === "panel") {
      est.panel = !est.panel;
      $(".visor__panel", dlg).hidden = !est.panel;
      acc.setAttribute("aria-pressed", est.panel ? "true" : "false");
      requestAnimationFrame(ajustar);
    }
  };
  dlg.onchange = async (e) => {
    if (e.target.matches(".visor__version")) await mostrarVersion(versiones[Number(e.target.value)]);
    else if (e.target.matches(".visor__comparar")) await comparar(e.target.value === "" ? null : versiones[Number(e.target.value)]);
  };
  dlg.onclose = () => { if (est.tarea) est.tarea.cancel(); window.removeEventListener("resize", alRedimensionar); };
  // Escape cierra primero la ficha de la incidencia y solo después el visor.
  dlg.oncancel = (e) => { if (!ficha.hidden) { e.preventDefault(); cerrarFicha(); } };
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

  const paginaDe = async (h) => (await documentoPdf(S, h.archivo)).getPage(h.pagina);
  const errorCarga = (err) => estado(err && (err.code === "storage/unauthorized" || err.code === "permission-denied")
    ? "No tiene permiso para ver esta hoja." : "No se pudo cargar la hoja. Revise su conexión e inténtelo de nuevo.", "error");

  function pintarCabecera() {
    $("#visorTitulo", dlg).textContent = `${hoja.numero} · ${hoja.titulo || "Sin título"}`;
    $(".visor__subtitulo", dlg).textContent = `${proyecto.nombre} · ${hoja.conjuntoNombre} · ${hoja.fecha}`
      + (versiones.length > 1 ? ` · versión ${versiones.indexOf(hoja) + 1} de ${versiones.length}` : "");
    const sel = $(".visor__version", dlg);
    if (sel) sel.value = String(versiones.indexOf(hoja));
    const cmp = $(".visor__comparar", dlg);
    if (cmp) {
      [...cmp.options].forEach((o) => { o.disabled = o.value !== "" && versiones[Number(o.value)] === hoja; });
      cmp.value = est.comparada ? String(versiones.indexOf(est.comparada)) : "";
    }
    const ley = $(".visor__leyenda", dlg);
    if (est.paginaB) {
      const [vieja, nueva] = versiones.indexOf(est.comparada) < versiones.indexOf(hoja) ? [est.comparada, hoja] : [hoja, est.comparada];
      ley.innerHTML = `<span class="visor__ley visor__ley--rojo"></span>Solo en ${esc(etiquetaVersion(vieja))}
        <span class="visor__ley visor__ley--azul"></span>Solo en ${esc(etiquetaVersion(nueva))}
        <span class="visor__ley visor__ley--negro"></span>Sin cambios`;
      ley.hidden = false;
    } else ley.hidden = true;
    lienzo.classList.toggle("visor__lienzo--comparando", !!est.paginaB);
  }

  // Muestra otra versión de la hoja (con sus propias anotaciones). Si se estaba comparando con ella, se deja de comparar.
  async function mostrarVersion(h) {
    if (!h || h === hoja && est.pagina) return;
    if (!ficha.hidden) cerrarFicha();
    estado("Cargando la versión…");
    try {
      est.comparada = null; est.paginaB = null;
      hoja = h;
      const [pagina] = await Promise.all([paginaDe(h), cargarAnotaciones()]);
      est.pagina = pagina;
      pintarCabecera();
      medirBase();
      ajustar();
      await renderizarNitido();
      estado("");
      pintarAnotaciones();
    } catch (err) { errorCarga(err); }
  }

  // Superpone otra versión (la más antigua en rojo, la más nueva en azul). Las anotaciones se ocultan mientras tanto.
  async function comparar(h) {
    if (h === hoja) h = null;
    if (h && !ficha.hidden) cerrarFicha();
    estado(h ? "Preparando la comparación…" : "");
    try {
      if (h) {
        const otra = await paginaDe(h);
        const anterior = versiones.indexOf(h) < versiones.indexOf(hoja);
        // est.paginaB es siempre la versión más antigua de las dos
        if (anterior) est.paginaB = otra;
        else { est.paginaB = est.pagina; est.pagina = otra; }
        est.comparada = h;
      } else {
        est.paginaB = null; est.comparada = null;
        est.pagina = await paginaDe(hoja);
      }
      pintarCabecera();
      medirBase();
      ajustar();
      await renderizarNitido();
      estado("");
      pintarAnotaciones();
    } catch (err) { errorCarga(err); }
  }

  dlg.showModal();
  pintarCabecera();
  await mostrarVersion(hoja);
  const foco = enfocarIncidencia && incidencias.find((i) => i.id === enfocarIncidencia && i.hoja === hoja.id);
  if (foco && est.pagina) { centrarIncidencia(foco); abrirFicha(foco); }
}
