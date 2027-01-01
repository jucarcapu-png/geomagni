// WEB-059 — Registro de riesgos dentro de la página de cada proyecto.
// Lo monta planos.js con el contexto { S, pid, yo, puedeEditar, puedeBorrar, miembros }. Los cálculos
// están en riesgos.js; la reserva usa el motor de Monte Carlo de decisiones.js (WEB-058) y se puede
// anotar en el registro de decisiones del proyecto.
import * as R from "./riesgos.js";

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (x, d = 0) => Number(x || 0).toLocaleString("es-CO", { maximumFractionDigits: d });
const pct = (x) => (Math.round(x * 1000) / 10).toLocaleString("es-CO") + " %";
const hoy = () => new Date().toISOString().slice(0, 10);
const opciones = (obj, valor) => Object.entries(obj).map(([k, t]) => `<option value="${k}"${k === valor ? " selected" : ""}>${esc(t)}</option>`).join("");
const nivelTxt = { alto: "Alto", medio: "Medio", bajo: "Bajo" };
const CONTRATO_TXT = { llave_en_mano: "Llave en mano o precio global", precios_unitarios: "Precios unitarios",
  administracion: "Administración delegada o costo reembolsable", sin_datos: "Sin datos suficientes" };

export function montar(caja, contexto) {
  if (!caja) return;
  caja._ctx = contexto;
  caja._filtro = caja._filtro || "activos";
  if (!caja.dataset.enlazado) { caja.dataset.enlazado = "1"; enlazar(caja); }
  cargar(caja);
}

async function cargar(caja) {
  const ctx = caja._ctx;
  caja.innerHTML = '<p class="planos-vacio">Cargando riesgos…</p>';
  try {
    const r = await ctx.S.F.getDocs(ctx.S.F.collection(ctx.S.db, "proyectos", ctx.pid, "riesgos"));
    caja._lista = r.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.numero || 0) - (b.numero || 0));
  } catch (err) {
    caja.innerHTML = '<p class="planos-vacio">No se pudo leer el registro de riesgos.</p>';
    return;
  }
  pintar(caja);
}

function pintar(caja, editar) {
  const ctx = caja._ctx, lista = caja._lista || [];
  let res = null, error = "";
  try { res = R.resumen(lista, { iteraciones: 5000, semilla: 1 }); } catch (e) { error = e.message; }
  const vencidas = R.vencidas(lista, hoy());
  const filtro = caja._filtro;
  const visibles = (res ? res.orden : []).filter((r) => filtro === "todos" || (filtro === "altos" ? r.nivel === "alto" : true));
  const cerrados = filtro === "todos" ? lista.filter((r) => r.estado === "cerrado") : [];
  caja.innerHTML = `
    <p class="planos-meta">Lista viva de los riesgos del proyecto: cada uno con su dueño, su respuesta, quién lo asume y su próxima revisión.
      La reserva de contingencia y la orientación de tipo de contrato salen de aquí.</p>
    ${vencidas.length ? `<p class="visor__vence">${vencidas.length} riesgo${vencidas.length > 1 ? "s tienen" : " tiene"} la revisión vencida.</p>` : ""}
    ${error ? `<p class="visor__vence">${esc(error)}</p>` : ""}
    <div class="planos-fila riesgo-barra">
      <label>Ver <select class="riesgo-filtro">
        <option value="activos"${filtro === "activos" ? " selected" : ""}>Activos</option>
        <option value="altos"${filtro === "altos" ? " selected" : ""}>Solo altos</option>
        <option value="todos"${filtro === "todos" ? " selected" : ""}>Todos, con cerrados</option></select></label>
      ${ctx.puedeEditar ? '<button type="button" class="boton boton--morado" data-riesgo="nuevo">Nuevo riesgo</button>' : ""}
      ${lista.length ? '<button type="button" class="boton" data-riesgo="csv">Exportar CSV</button>' : ""}
    </div>
    ${editar !== undefined ? formulario(caja, editar) : ""}
    ${lista.length ? tabla(visibles.concat(cerrados), ctx) : '<p class="planos-vacio">Todavía no hay riesgos registrados.</p>'}
    ${res && res.activos ? resumenHtml(res) : ""}`;
}

function tabla(filas, ctx) {
  return `<div class="tabla-envoltura"><table class="tabla riesgo-tabla"><thead><tr>
    <th>#</th><th>Riesgo</th><th>Categoría</th><th>P×I</th><th>Prioridad</th><th>Exposición $</th><th>Días</th>
    <th>Respuesta</th><th>Lo asume</th><th>Dueño</th><th>Estado</th><th>Revisión</th><th></th></tr></thead><tbody>
    ${filas.map((r) => {
      const pr = r.puntaje ? r : { ...r, ...R.prioridad(r.probabilidad, r.impacto), exposicion: R.exposicion(r) };
      const vence = r.estado !== "cerrado" && r.proximaRevision && r.proximaRevision < hoy();
      const puede = ctx.puedeEditar || (r.dueno && r.dueno === ctx.yo());
      return `<tr class="riesgo-fila riesgo-fila--${pr.nivel}${r.estado === "cerrado" ? " riesgo-fila--cerrado" : ""}">
        <td>${esc(r.numero)}</td><td><strong>${esc(r.titulo)}</strong>${r.causa ? `<br><small>Causa: ${esc(r.causa)}</small>` : ""}</td>
        <td>${esc(R.CATEGORIAS[r.categoria] || r.categoria)}</td><td>${r.probabilidad}×${r.impacto}=${pr.puntaje}</td>
        <td><span class="riesgo-nivel riesgo-nivel--${pr.nivel}">${nivelTxt[pr.nivel]}</span></td>
        <td>${num(pr.exposicion.costo)}</td><td>${num(pr.exposicion.dias, 1)}</td>
        <td>${esc(R.RESPUESTAS[r.respuesta] || "")}</td><td>${esc(R.ASUME[r.asume] || "")}${r.controla === false ? ' <small class="visor__vence">no lo controla</small>' : ""}</td>
        <td>${esc(r.dueno || "Sin dueño")}</td><td>${esc(R.ESTADOS[r.estado] || r.estado)}</td>
        <td${vence ? ' class="visor__vence"' : ""}>${esc(r.proximaRevision || "—")}</td>
        <td>${puede ? `<button type="button" class="boton boton--mini" data-riesgo="editar" data-id="${esc(r.id)}">${ctx.puedeEditar ? "Editar" : "Revisar"}</button>` : ""}
          ${ctx.puedeBorrar ? `<button type="button" class="boton boton--mini" data-riesgo="quitar" data-id="${esc(r.id)}">Quitar</button>` : ""}</td></tr>`;
    }).join("")}</tbody></table></div>`;
}

function resumenHtml(res) {
  const quienes = Object.keys(R.ASUME);
  const filasAsig = Object.entries(res.asignacion).map(([cat, q]) => `<tr><td>${esc(R.CATEGORIAS[cat] || cat)}</td>${quienes.map((k) =>
    `<td>${q[k] ? `${q[k].cuenta} · $${num(q[k].costo)}` : "—"}</td>`).join("")}</tr>`).join("");
  const c = res.contrato, rv = res.reserva;
  return `
    <h4 class="planos-subtitulo">Matriz de probabilidad e impacto</h4>
    <div class="decision-matriz" role="img" aria-label="Matriz de probabilidad e impacto">${res.celdas.map((fila, i) => fila.map((n, j) => {
      const p = 5 - i, im = j + 1, pr = R.prioridad(p, im);
      return `<span class="decision-celda decision-celda--${pr.nivel}" title="P ${p} × I ${im}">${n || ""}</span>`;
    }).join("")).join("")}</div>
    <p class="planos-meta">Altos ${res.niveles.alto} · Medios ${res.niveles.medio} · Bajos ${res.niveles.bajo}. Filas: probabilidad de 5 a 1; columnas: impacto de 1 a 5.</p>

    <h4 class="planos-subtitulo">Matriz de asignación: quién asume cada riesgo</h4>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Categoría</th>${quienes.map((k) => `<th>${esc(R.ASUME[k])}</th>`).join("")}</tr></thead>
      <tbody>${filasAsig}</tbody></table></div>
    <p class="planos-meta">Exposición esperada total $${num(res.exposicion.total)}: transferida $${num(res.exposicion.transferida)}
      (${pct(c.fraccionTransferida)}) y retenida por el propietario $${num(res.exposicion.propia)}.</p>

    <div class="riesgo-contrato">
      <strong>Orientación de tipo de contrato: ${esc(CONTRATO_TXT[c.tipo])}</strong>
      <p>${esc(c.texto)}</p><p class="planos-meta">${esc(c.nota)}</p>
    </div>

    <h4 class="planos-subtitulo">Reserva de contingencia (lo que asume el propietario)</h4>
    ${rv ? `<p>Con Monte Carlo (${num(rv.iteraciones)} iteraciones): costo esperado $${num(rv.costo.esperado)}, al 80 % de confianza
      <strong>$${num(rv.costo.p80)}</strong>; días esperados ${num(rv.dias.esperado, 1)}, al 80 % <strong>${num(rv.dias.p80, 1)} días</strong>.</p>`
      : '<p class="planos-meta">No hay riesgos retenidos con impacto para calcular la reserva.</p>'}
    ${res.avisos.length ? `<h4 class="planos-subtitulo">Avisos</h4><ul>${res.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
    <form class="formulario riesgo-anotar" novalidate>
      <p class="planos-meta">Deje constancia en el registro de decisiones del proyecto.</p>
      <div class="planos-fila">
        <div class="campo"><label>Decisión<input name="decision" maxlength="300" value="${esc(rv ? `Reserva de contingencia: $${num(rv.costo.p80)} y ${num(rv.dias.p80, 1)} días (P80). Contrato: ${CONTRATO_TXT[c.tipo]}` : `Contrato: ${CONTRATO_TXT[c.tipo]}`)}"></label></div>
        <div class="campo"><label>Fase<select name="fase">
          <option value="planeacion">Planeación</option><option value="diseno">Diseño</option><option value="ejecucion">Ejecución</option>
          <option value="monitoreo">Monitoreo y control</option><option value="inicio">Inicio</option><option value="cierre">Cierre</option>
          <option value="demolicion">Demolición</option><option value="otra">Otra</option></select></label></div>
      </div>
      <div class="campo"><label>Por qué<textarea name="justificacion" maxlength="2000" rows="2"></textarea></label></div>
      <button class="boton" type="submit">Anotar en el registro de decisiones</button> <span class="planos-meta riesgo-nota" role="status"></span>
    </form>`;
}

function formulario(caja, id) {
  const ctx = caja._ctx, r = (caja._lista || []).find((x) => x.id === id) || {};
  const nuevo = !id, soloRevision = !nuevo && !ctx.puedeEditar;
  const dis = (campo) => soloRevision && !["estado", "proximaRevision", "notaRevision"].includes(campo) ? " disabled" : "";
  const n = (k) => (r[k] === undefined || r[k] === null ? "" : esc(r[k]));
  const miembros = (ctx.miembros && ctx.miembros()) || [];
  return `<form class="formulario riesgo-form" data-id="${esc(id || "")}" novalidate>
    <h4 class="planos-subtitulo">${nuevo ? "Nuevo riesgo" : `Riesgo #${esc(r.numero)}`}</h4>
    <div class="campo"><label>Riesgo<input name="titulo" maxlength="150" required value="${n("titulo")}"${dis("titulo")} placeholder="Lluvias durante la excavación"></label></div>
    <div class="campo"><label>Causa<input name="causa" maxlength="300" value="${n("causa")}"${dis("causa")}></label></div>
    <div class="planos-fila">
      <label>Categoría<select name="categoria"${dis("categoria")}>${opciones(R.CATEGORIAS, r.categoria || "costo")}</select></label>
      <label>Probabilidad 1 a 5<select name="probabilidad"${dis("probabilidad")}>${[1, 2, 3, 4, 5].map((v) => `<option${v === (r.probabilidad || 3) ? " selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Impacto 1 a 5<select name="impacto"${dis("impacto")}>${[1, 2, 3, 4, 5].map((v) => `<option${v === (r.impacto || 3) ? " selected" : ""}>${v}</option>`).join("")}</select></label>
      <label>Probabilidad % (opcional)<input name="probPct" type="number" min="0" max="100" step="1" value="${n("probPct")}"${dis("probPct")}></label>
    </div>
    <div class="planos-fila">
      <label>Costo mínimo $<input name="costoMin" type="number" min="0" value="${n("costoMin")}"${dis("costoMin")}></label>
      <label>Costo más probable $<input name="costoProbable" type="number" min="0" value="${n("costoProbable")}"${dis("costoProbable")}></label>
      <label>Costo máximo $<input name="costoMax" type="number" min="0" value="${n("costoMax")}"${dis("costoMax")}></label>
    </div>
    <div class="planos-fila">
      <label>Días mínimos<input name="diasMin" type="number" min="0" value="${n("diasMin")}"${dis("diasMin")}></label>
      <label>Días más probables<input name="diasProbable" type="number" min="0" value="${n("diasProbable")}"${dis("diasProbable")}></label>
      <label>Días máximos<input name="diasMax" type="number" min="0" value="${n("diasMax")}"${dis("diasMax")}></label>
    </div>
    <div class="planos-fila">
      <label>Respuesta<select name="respuesta"${dis("respuesta")}>${opciones(R.RESPUESTAS, r.respuesta || "mitigar")}</select></label>
      <label>Lo asume<select name="asume"${dis("asume")}>${opciones(R.ASUME, r.asume || "propietario")}</select></label>
      <label>¿Quien lo asume lo controla?<select name="controla"${dis("controla")}><option value="si"${r.controla !== false ? " selected" : ""}>Sí</option><option value="no"${r.controla === false ? " selected" : ""}>No</option></select></label>
      <label>Dueño<select name="dueno"${dis("dueno")}><option value="">Sin dueño</option>${miembros.map((m) => `<option${m === r.dueno ? " selected" : ""}>${esc(m)}</option>`).join("")}</select></label>
    </div>
    <div class="campo"><label>Acción de respuesta<textarea name="accion" maxlength="1000" rows="2"${dis("accion")}>${n("accion")}</textarea></label></div>
    <div class="planos-fila">
      <label>Estado<select name="estado">${opciones(R.ESTADOS, r.estado || "abierto")}</select></label>
      <label>Próxima revisión<input name="proximaRevision" type="date" value="${n("proximaRevision")}"></label>
    </div>
    <div class="campo"><label>Nota de la última revisión<textarea name="notaRevision" maxlength="1000" rows="2">${n("notaRevision")}</textarea></label></div>
    <div class="planos-carpeta-form__pie">
      <button class="boton boton--morado" type="submit">Guardar</button>
      <button class="boton" type="button" data-riesgo="cancelar">Cancelar</button>
      <span class="planos-meta riesgo-nota" role="status"></span>
    </div>
  </form>`;
}

function leerForm(f, soloRevision) {
  const v = (k) => (f.elements[k] ? String(f.elements[k].value).trim() : "");
  const nn = (k) => { const x = v(k); if (x === "") return 0; const y = Number(x); if (!Number.isFinite(y) || y < 0) throw new Error("Los valores de costo, días y porcentaje no pueden ser negativos."); return y; };
  const rev = { estado: R.ESTADOS[v("estado")] ? v("estado") : "abierto", proximaRevision: /^\d{4}-\d{2}-\d{2}$/.test(v("proximaRevision")) ? v("proximaRevision") : "",
    notaRevision: v("notaRevision").slice(0, 1000) };
  if (soloRevision) return rev;
  const d = {
    titulo: v("titulo").slice(0, 150), causa: v("causa").slice(0, 300),
    categoria: R.CATEGORIAS[v("categoria")] ? v("categoria") : "otro",
    probabilidad: Number(v("probabilidad")), impacto: Number(v("impacto")), probPct: Math.min(100, nn("probPct")),
    costoMin: nn("costoMin"), costoProbable: nn("costoProbable"), costoMax: nn("costoMax"),
    diasMin: nn("diasMin"), diasProbable: nn("diasProbable"), diasMax: nn("diasMax"),
    respuesta: R.RESPUESTAS[v("respuesta")] ? v("respuesta") : "mitigar", asume: R.ASUME[v("asume")] ? v("asume") : "propietario",
    controla: v("controla") !== "no", dueno: v("dueno"), accion: v("accion").slice(0, 1000), ...rev
  };
  // Sin mínimo o sin máximo, se toma el más probable (un solo valor).
  for (const k of ["costo", "dias"]) {
    if (v(k + "Min") === "") d[k + "Min"] = d[k + "Probable"];
    if (v(k + "Max") === "") d[k + "Max"] = d[k + "Probable"];
  }
  if (!d.titulo) throw new Error("Escriba el riesgo.");
  if (d.costoMin > d.costoProbable || d.costoMax < d.costoProbable) throw new Error("El costo mínimo no puede pasar del más probable ni el máximo quedar por debajo.");
  if (d.diasMin > d.diasProbable || d.diasMax < d.diasProbable) throw new Error("Los días mínimos no pueden pasar de los más probables ni los máximos quedar por debajo.");
  return d;
}

function exportar(lista) {
  const celda = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const filas = [["#", "Riesgo", "Causa", "Categoría", "Probabilidad", "Impacto", "P×I", "Prob. %", "Costo probable", "Días probables",
    "Respuesta", "Lo asume", "Lo controla", "Dueño", "Acción", "Estado", "Próxima revisión"]].concat(lista.map((r) => [
    r.numero, r.titulo, r.causa, R.CATEGORIAS[r.categoria] || r.categoria, r.probabilidad, r.impacto, r.probabilidad * r.impacto, r.probPct,
    r.costoProbable, r.diasProbable, R.RESPUESTAS[r.respuesta], R.ASUME[r.asume], r.controla === false ? "No" : "Sí", r.dueno, r.accion,
    R.ESTADOS[r.estado], r.proximaRevision]));
  const blob = new Blob(["\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "registro-de-riesgos.csv"; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function enlazar(caja) {
  caja.addEventListener("change", (e) => {
    if (e.target.matches(".riesgo-filtro")) { caja._filtro = e.target.value; pintar(caja); }
  });
  caja.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-riesgo]");
    if (!b) return;
    const ctx = caja._ctx, accion = b.dataset.riesgo;
    if (accion === "nuevo") pintar(caja, "");
    else if (accion === "cancelar") pintar(caja);
    else if (accion === "editar") pintar(caja, b.dataset.id);
    else if (accion === "csv") exportar(caja._lista || []);
    else if (accion === "quitar" && ctx.puedeBorrar) {
      if (!confirm("¿Quitar este riesgo del registro? No se puede deshacer.")) return;
      try { await ctx.S.F.deleteDoc(ctx.S.F.doc(ctx.S.db, "proyectos", ctx.pid, "riesgos", b.dataset.id)); await cargar(caja); }
      catch (err) { alert("No se pudo quitar el riesgo."); }
    }
  });
  caja.addEventListener("submit", async (e) => {
    const f = e.target;
    const ctx = caja._ctx, nota = f.querySelector(".riesgo-nota");
    if (!f.matches(".riesgo-form, .riesgo-anotar")) return;
    e.preventDefault();
    const boton = f.querySelector('button[type="submit"]');
    boton.disabled = true; if (nota) nota.textContent = "Guardando…";
    try {
      const ahora = ctx.S.F.serverTimestamp(), yo = ctx.yo();
      if (f.matches(".riesgo-anotar")) {
        const decision = String(f.elements.decision.value).trim().slice(0, 300);
        if (!decision) throw new Error("Escriba la decisión.");
        const res = R.resumen(caja._lista || [], { iteraciones: 5000, semilla: 1 });
        await ctx.S.F.addDoc(ctx.S.F.collection(ctx.S.db, "proyectos", ctx.pid, "decisiones"), {
          herramienta: "riesgos", titulo: "Registro de riesgos: reserva y tipo de contrato", fase: f.elements.fase.value,
          decision, justificacion: String(f.elements.justificacion.value).trim().slice(0, 2000),
          datos: JSON.stringify({ riesgos: (caja._lista || []).length }).slice(0, 20000),
          resultado: JSON.stringify({ contrato: res.contrato.tipo, fraccionTransferida: res.contrato.fraccionTransferida,
            reservaCostoP80: res.reserva && res.reserva.costo.p80, reservaDiasP80: res.reserva && res.reserva.dias.p80 }).slice(0, 5000),
          creadoPor: yo, creado: ahora });
        if (nota) nota.textContent = "Anotado en el registro de decisiones.";
        boton.disabled = false;
        return;
      }
      const id = f.dataset.id, soloRevision = !!id && !ctx.puedeEditar;
      const datos = leerForm(f, soloRevision);
      if (!id) {
        const numero = (caja._lista || []).reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;
        await ctx.S.F.addDoc(ctx.S.F.collection(ctx.S.db, "proyectos", ctx.pid, "riesgos"),
          { numero, ...datos, creadoPor: yo, creado: ahora, actualizadoPor: yo, actualizado: ahora });
      } else {
        await ctx.S.F.updateDoc(ctx.S.F.doc(ctx.S.db, "proyectos", ctx.pid, "riesgos", id), { ...datos, actualizadoPor: yo, actualizado: ahora });
      }
      await cargar(caja);
    } catch (err) {
      if (nota) nota.textContent = err.message && !/permission/i.test(err.message) ? err.message : "No se pudo guardar.";
      boton.disabled = false;
    }
  });
}
