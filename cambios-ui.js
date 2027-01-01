// WEB-066 — Control de cambios en ejecución dentro de la página de cada proyecto.
// Lo monta planos.js con el contexto { S, pid, yo, puedeSubir, reparte, cargo, miembros }.
// Cálculos en cambios.js. Flujo: la coordinación pide el memorando u otrosí, la interventoría lo radica
// y jurídica y el área lo aceptan o lo rechazan. Los radicados son registros inalterables.
import * as C from "./cambios.js";

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (x, d = 0) => Number(x || 0).toLocaleString("es-CO", { maximumFractionDigits: d });
const pct = (x) => (Math.round((x || 0) * 1000) / 10).toLocaleString("es-CO") + " %";
const hoy = () => new Date().toISOString().slice(0, 10);
const opciones = (obj, valor) => Object.entries(obj).map(([k, t]) => `<option value="${k}"${k === valor ? " selected" : ""}>${esc(t)}</option>`).join("");
const fechaDe = (ts) => (ts && ts.seconds ? new Date(ts.seconds * 1000).toLocaleString("es-CO") : "");
const PESTANAS = { resumen: "Resumen", items: "Contrato e ítems", cambios: "Memorandos y otrosíes", bitacora: "Bitácora y actas",
  compromisos: "Compromisos", radicados: "Radicados" };
const ESTADO_TXT = { solicitada: "Solicitada", radicada: "Radicada", aceptada: "Aceptada", rechazada: "Rechazada" };

export function montar(caja, contexto) {
  if (!caja) return;
  caja._ctx = contexto;
  caja._pestana = caja._pestana || "resumen";
  if (!caja.dataset.enlazado) { caja.dataset.enlazado = "1"; enlazar(caja); }
  cargar(caja);
}

const esInterventor = (ctx) => /interventor/i.test(ctx.cargo() || "");
const esJuridica = (ctx) => /(juridic|jurídic|abogad)/i.test(ctx.cargo() || "");

async function cargar(caja) {
  const ctx = caja._ctx, F = ctx.S.F, db = ctx.S.db;
  caja.innerHTML = '<p class="planos-vacio">Cargando el control de cambios…</p>';
  try {
    const col = (n) => F.getDocs(F.collection(db, "proyectos", ctx.pid, n)).then((r) => r.docs.map((d) => ({ id: d.id, ...d.data() })));
    const [items, cambios, bitacora, compromisos, radicados, contrato] = await Promise.all([
      col("items"), col("cambios"), col("bitacora"), col("compromisos"), col("radicados"),
      F.getDoc(F.doc(db, "proyectos", ctx.pid, "contrato", "datos")).then((d) => (d.exists() ? d.data() : null))]);
    caja._d = { items, cambios: cambios.sort((a, b) => a.numero - b.numero), bitacora: bitacora.sort((a, b) => b.fecha.localeCompare(a.fecha)),
      compromisos: compromisos.sort((a, b) => a.fechaLimite.localeCompare(b.fechaLimite)),
      radicados: radicados.sort((a, b) => (b.creado && b.creado.seconds || 0) - (a.creado && a.creado.seconds || 0)),
      contrato: contrato || { tipo: "marco", numero: "", objeto: "", valorInicial: 0, plazoInicialDias: 0, fechaInicio: "", periodicidad: "semanal" } };
  } catch (err) {
    caja.innerHTML = '<p class="planos-vacio">No se pudo leer el control de cambios.</p>';
    return;
  }
  pintar(caja);
}

function pintar(caja, extra = "") {
  const h = caja._pestana;
  caja.innerHTML = `
    <p class="planos-meta">Ítems del contrato con su especificación, memorandos u otrosíes para activar ítems, añadir ítems, pedir plazo o presupuesto,
      y la bitácora de la interventoría con actas, compromisos, interferencias y alertas. Todo lo radicado queda como registro.</p>
    <div class="decision-pestanas" role="tablist">${Object.entries(PESTANAS).map(([k, t]) =>
      `<button type="button" role="tab" class="decision-pestana${k === h ? " activa" : ""}" data-cambio-pestana="${k}" aria-selected="${k === h}">${t}</button>`).join("")}</div>
    <div class="cambio-cuerpo">${vista(caja, h)}</div>${extra}`;
}

function vista(caja, h) {
  const ctx = caja._ctx, d = caja._d;
  if (h === "resumen") {
    const r = C.resumenContrato(d.contrato, d.items, d.cambios);
    const sg = C.seguimiento(d.bitacora, d.contrato.fechaInicio ? { periodicidad: d.contrato.periodicidad, desde: d.contrato.fechaInicio, hasta: hoy() } : { periodicidad: d.contrato.periodicidad });
    const cp = C.compromisos(d.compromisos, hoy());
    return `
      <div class="tabla-envoltura"><table class="tabla"><tbody>
        <tr><td>Contrato</td><td>${esc(C.TIPOS_CONTRATO[d.contrato.tipo] || "")} ${esc(d.contrato.numero || "")}</td></tr>
        <tr><td>Valor inicial → vigente</td><td>$${num(r.valorInicial)} → <strong>$${num(r.valorVigente)}</strong> (${pct(r.variacionValor)})</td></tr>
        <tr><td>Plazo inicial → vigente</td><td>${num(r.plazoInicial)} → <strong>${num(r.plazoVigente)} días</strong> (${pct(r.variacionPlazo)})${r.fechaFinVigente ? ` · termina el ${esc(r.fechaFinVigente)}` : ""}</td></tr>
        <tr><td>Memorandos y otrosíes</td><td>${r.solicitudes.total}: ${r.solicitudes.solicitadas} solicitados, ${r.solicitudes.radicadas} radicados, ${r.solicitudes.aceptadas} aceptados, ${r.solicitudes.rechazadas} rechazados</td></tr>
        <tr><td>Ítems activados del marco / añadidos</td><td>${r.itemsActivados} ($${num(r.valorActivados)}) / ${r.itemsAnadidos} ($${num(r.valorAnadidos)})</td></tr>
        <tr><td>Bitácora</td><td>${sg.porVerificar} eventos por verificar, ${sg.alertasAbiertas} alertas abiertas${sg.sinRegistro.length ? `, <span class="visor__vence">${sg.sinRegistro.length} periodos sin registro</span>` : ""}</td></tr>
        <tr><td>Compromisos</td><td>${cp.cumplimiento === null ? "Sin compromisos" : `Cumplimiento ${pct(cp.cumplimiento)}; ${cp.incumplidos.length} incumplidos; ${cp.vencenPronto.length} vencen en 7 días`}</td></tr>
      </tbody></table></div>
      ${Object.keys(sg.porResponsable).length ? `<h4 class="planos-subtitulo">Días y costo afectados por responsable</h4>
        <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Responsable</th><th>Eventos</th><th>Días</th><th>Días verificados</th><th>Costo</th><th>Costo verificado</th></tr></thead><tbody>
        ${Object.entries(sg.porResponsable).map(([k, v]) => `<tr><td>${esc(C.RESPONSABLES[k] || k)}</td><td>${v.eventos}</td><td>${num(v.dias, 1)}</td><td>${num(v.diasVerificados, 1)}</td><td>$${num(v.costo)}</td><td>$${num(v.costoVerificado)}</td></tr>`).join("")}
        </tbody></table></div>` : ""}
      ${Object.keys(cp.porParte).length ? `<h4 class="planos-subtitulo">Compromisos por parte</h4><ul>${Object.entries(cp.porParte).map(([k, v]) =>
        `<li>${esc(C.PARTES[k] || k)}: ${v.cumplidos} cumplidos, <strong>${v.incumplidos} incumplidos</strong>, ${v.pendientes} pendientes</li>`).join("")}</ul>` : ""}
      ${r.avisos.length ? `<h4 class="planos-subtitulo">Avisos</h4><ul>${r.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>` : ""}
      <form class="formulario cambio-informe" novalidate>
        <h4 class="planos-subtitulo">Para el informe del periodo</h4>
        <div class="planos-fila"><label>Desde<input name="desde" type="date" value="${esc(d.contrato.fechaInicio || hoy())}"></label>
          <label>Hasta<input name="hasta" type="date" value="${hoy()}"></label>
          <button class="boton" type="submit">Ver lo del periodo</button></div>
        <div class="cambio-informe__resultado"></div>
      </form>`;
  }
  if (h === "items") {
    const c = d.contrato;
    return `
      ${ctx.reparte ? `<form class="formulario cambio-contrato" novalidate>
        <div class="planos-fila">
          <label>Tipo<select name="tipo">${opciones(C.TIPOS_CONTRATO, c.tipo)}</select></label>
          <label>Número<input name="numero" maxlength="60" value="${esc(c.numero)}"></label>
          <label>Valor inicial $<input name="valorInicial" type="number" min="0" value="${esc(c.valorInicial)}"></label>
          <label>Plazo inicial (días)<input name="plazoInicialDias" type="number" min="0" value="${esc(c.plazoInicialDias)}"></label>
          <label>Inicio<input name="fechaInicio" type="date" value="${esc(c.fechaInicio)}"></label>
          <label>Seguimiento<select name="periodicidad">${opciones(C.PERIODICIDADES, c.periodicidad)}</select></label>
        </div>
        <div class="campo"><label>Objeto<textarea name="objeto" maxlength="1000" rows="2">${esc(c.objeto)}</textarea></label></div>
        <button class="boton" type="submit">Guardar datos del contrato</button> <span class="planos-meta cambio-nota" role="status"></span>
      </form>` : `<p>${esc(C.TIPOS_CONTRATO[c.tipo] || "")} ${esc(c.numero)} · ${esc(c.objeto)}</p>`}
      <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Código</th><th>Descripción</th><th>Unidad</th><th>Cantidad</th><th>Valor unitario</th><th>Valor</th><th>Origen</th><th>Activo</th><th>Especificación</th></tr></thead><tbody>
        ${d.items.map((i) => `<tr><td>${esc(i.codigo)}</td><td>${esc(i.descripcion)}</td><td>${esc(i.unidad)}</td><td>${num(i.cantidad, 2)}</td><td>$${num(i.valorUnitario)}</td>
          <td>$${num(C.valorItem(i))}</td><td>${esc(C.ORIGENES[i.origen])}</td><td>${i.activo ? "Sí" : "No"}</td><td><small>${esc((i.especificacion || "").slice(0, 120))}</small></td></tr>`).join("") || '<tr><td colspan="9">Sin ítems.</td></tr>'}
      </tbody></table></div>
      ${ctx.reparte ? `<form class="formulario cambio-item" novalidate>
        <h4 class="planos-subtitulo">Agregar ítem</h4>
        <div class="planos-fila">
          <label>Código<input name="codigo" maxlength="30" required></label><label>Unidad<input name="unidad" maxlength="20"></label>
          <label>Cantidad<input name="cantidad" type="number" min="0" step="any"></label><label>Valor unitario $<input name="valorUnitario" type="number" min="0" step="any"></label>
          <label>Origen<select name="origen">${opciones({ inicial: C.ORIGENES.inicial, marco: C.ORIGENES.marco }, "inicial")}</select></label>
        </div>
        <div class="campo"><label>Descripción<input name="descripcion" maxlength="300" required></label></div>
        <div class="campo"><label>Especificación técnica<textarea name="especificacion" maxlength="2000" rows="3"></textarea></label></div>
        <button class="boton boton--morado" type="submit">Agregar</button> <span class="planos-meta cambio-nota" role="status"></span>
        <p class="planos-meta">Los ítems del marco quedan inactivos; se activan, igual que los añadidos, solo con un memorando u otrosí aceptado.</p>
      </form>` : ""}`;
  }
  if (h === "cambios") {
    const lista = d.cambios.map((s) => ({ ...s, estado: C.estadoSolicitud(s) }));
    const puedeCrear = ctx.reparte || esInterventor(ctx);
    return `
      ${lista.map((s) => `<article class="cambio-tarjeta cambio-tarjeta--${s.estado}">
        <h4>${esc(C.TIPOS_DOCUMENTO[s.tipoDocumento])} ${esc(s.numero)} · ${esc(s.asunto)} <span class="riesgo-nivel cambio-estado--${s.estado}">${ESTADO_TXT[s.estado]}</span></h4>
        <p><strong>Pide:</strong> ${(s.tipos || []).map((t) => esc(C.TIPOS_CAMBIO[t])).join(", ")}${s.diasSolicitados ? ` · ${num(s.diasSolicitados)} días` : ""}${s.valorSolicitado ? ` · $${num(s.valorSolicitado)}` : ""}</p>
        <p><strong>Justificación (${esc(C.CLASES[s.clase])}):</strong> ${esc(s.justificacion)}</p>
        ${(s.items || []).length ? `<p><strong>Ítems:</strong> ${s.items.map((id) => esc((d.items.find((i) => i.id === id) || {}).codigo || id)).join(", ")}</p>` : ""}
        ${(s.eventos || []).length ? `<p><strong>Eventos de la bitácora:</strong> ${s.eventos.map((id) => esc((d.bitacora.find((b) => b.id === id) || {}).titulo || id)).join("; ")}</p>` : ""}
        ${s.soportes ? `<p><strong>Soportes:</strong> ${esc(s.soportes)}</p>` : ""}
        <p class="planos-meta">Pidió ${esc(s.creadoPor)} ${esc(fechaDe(s.creado))}${s.radicadoPor ? ` · radicó ${esc(s.radicadoPor)} (${esc(s.radicadoId)}) ${esc(fechaDe(s.radicado))}` : ""}
          · Jurídica: ${esc(s.juridica)}${s.juridicaPor ? ` (${esc(s.juridicaPor)})` : ""} · Área: ${esc(s.area)}${s.areaPor ? ` (${esc(s.areaPor)})` : ""}</p>
        <div class="planos-fila">
          ${s.estado === "solicitada" && esInterventor(ctx) ? `<button type="button" class="boton boton--morado" data-cambio="radicar" data-id="${esc(s.id)}">Radicar</button>` : ""}
          ${s.estado === "radicada" && esJuridica(ctx) && s.juridica === "pendiente" ? `<button type="button" class="boton" data-cambio="decidir" data-quien="juridica" data-valor="aceptada" data-id="${esc(s.id)}">Aceptar (jurídica)</button>
            <button type="button" class="boton" data-cambio="decidir" data-quien="juridica" data-valor="rechazada" data-id="${esc(s.id)}">Rechazar (jurídica)</button>` : ""}
          ${s.estado === "radicada" && ctx.reparte && s.area === "pendiente" ? `<button type="button" class="boton" data-cambio="decidir" data-quien="area" data-valor="aceptada" data-id="${esc(s.id)}">Aceptar (área)</button>
            <button type="button" class="boton" data-cambio="decidir" data-quien="area" data-valor="rechazada" data-id="${esc(s.id)}">Rechazar (área)</button>` : ""}
        </div></article>`).join("") || '<p class="planos-vacio">Todavía no hay memorandos ni otrosíes.</p>'}
      ${puedeCrear ? `<form class="formulario cambio-solicitud" novalidate>
        <h4 class="planos-subtitulo">Nueva solicitud de cambio</h4>
        <div class="planos-fila">
          <label>Documento<select name="tipoDocumento">${opciones(C.TIPOS_DOCUMENTO, "memorando")}</select></label>
          <label>Clase de justificación<select name="clase">${opciones(C.CLASES, "imprevisto")}</select></label>
          <label>Días pedidos<input name="diasSolicitados" type="number" min="0"></label>
          <label>Valor pedido $<input name="valorSolicitado" type="number" min="0"></label>
        </div>
        <fieldset class="cambio-casillas"><legend>Qué pide</legend>${Object.entries(C.TIPOS_CAMBIO).map(([k, t]) => `<label><input type="checkbox" name="tipos" value="${k}"> ${esc(t)}</label>`).join("")}</fieldset>
        <div class="campo"><label>Asunto<input name="asunto" maxlength="150" required></label></div>
        <div class="campo"><label>Justificación<textarea name="justificacion" maxlength="3000" rows="4" required></textarea></label></div>
        <div class="planos-fila">
          <label>Ítems (Ctrl para varios)<select name="items" multiple size="4">${d.items.filter((i) => !i.activo || i.origen === "anadido").map((i) => `<option value="${esc(i.id)}">${esc(i.codigo)} ${esc(i.descripcion.slice(0, 40))}</option>`).join("")}</select></label>
          <label>Eventos de la bitácora<select name="eventos" multiple size="4">${d.bitacora.filter((b) => b.estado !== "descartado").map((b) => `<option value="${esc(b.id)}">${esc(b.fecha)} ${esc(b.titulo.slice(0, 40))}</option>`).join("")}</select></label>
        </div>
        <div class="campo"><label>Soportes (radicados, actas, documentos de la carpeta)<input name="soportes" maxlength="1000"></label></div>
        <button class="boton boton--morado" type="submit">Guardar solicitud</button> <span class="planos-meta cambio-nota" role="status"></span>
      </form>` : ""}`;
  }
  if (h === "bitacora") {
    const puede = ctx.puedeSubir || esInterventor(ctx);
    const verifica = ctx.reparte || esInterventor(ctx);
    return `
      <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Fecha</th><th>Tipo</th><th>Qué pasó</th><th>Afecta</th><th>Días</th><th>Costo</th><th>Responsable</th><th>Estado</th><th></th></tr></thead><tbody>
        ${d.bitacora.map((b) => `<tr><td>${esc(b.fecha)}</td><td>${esc(C.TIPOS_EVENTO[b.tipo])}</td><td><strong>${esc(b.titulo)}</strong><br><small>${esc(b.descripcion.slice(0, 200))}</small></td>
          <td>${esc((b.afecta || []).join(", "))}</td><td>${num(b.diasAfectados, 1)}</td><td>$${num(b.costoAfectado)}</td><td>${esc(C.RESPONSABLES[b.responsable])}</td>
          <td>${esc(C.ESTADOS_EVENTO[b.estado])}</td>
          <td>${verifica && b.estado === "abierto" ? `<button type="button" class="boton boton--mini" data-cambio="verificar" data-valor="verificado" data-id="${esc(b.id)}">Verificar</button>
            <button type="button" class="boton boton--mini" data-cambio="verificar" data-valor="descartado" data-id="${esc(b.id)}">Descartar</button>` : ""}</td></tr>`).join("") || '<tr><td colspan="9">Sin registros.</td></tr>'}
      </tbody></table></div>
      ${puede ? `<form class="formulario cambio-evento" novalidate>
        <h4 class="planos-subtitulo">Nuevo registro (${esc(C.PERIODICIDADES[d.contrato.periodicidad] || "")})</h4>
        <div class="planos-fila">
          <label>Fecha<input name="fecha" type="date" value="${hoy()}"></label>
          <label>Tipo<select name="tipo">${opciones(C.TIPOS_EVENTO, "interferencia")}</select></label>
          <label>Responsable<select name="responsable">${opciones(C.RESPONSABLES, "sin_definir")}</select></label>
          <label>Días afectados<input name="diasAfectados" type="number" min="0" step="any"></label>
          <label>Costo afectado $<input name="costoAfectado" type="number" min="0"></label>
        </div>
        <fieldset class="cambio-casillas"><legend>Afecta</legend>${["plazo", "costo", "calidad", "alcance", "hse"].map((k) => `<label><input type="checkbox" name="afecta" value="${k}"> ${k}</label>`).join("")}</fieldset>
        <div class="campo"><label>Título<input name="titulo" maxlength="150" required></label></div>
        <div class="campo"><label>Descripción o acta (temas tratados y lo conversado)<textarea name="descripcion" maxlength="4000" rows="4"></textarea></label></div>
        <button class="boton boton--morado" type="submit">Guardar en la bitácora</button> <span class="planos-meta cambio-nota" role="status"></span>
        <p class="planos-meta">Lo guardado no se reescribe: la interventoría o el área lo verifica o lo descarta. Los compromisos de un acta se anotan en la pestaña Compromisos.</p>
      </form>` : ""}`;
  }
  if (h === "compromisos") {
    const verifica = ctx.reparte || esInterventor(ctx);
    const actas = d.bitacora.filter((b) => b.tipo === "acta");
    return `
      <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Compromiso</th><th>Parte</th><th>Responsable</th><th>Fecha límite</th><th>Acta</th><th>Estado</th><th></th></tr></thead><tbody>
        ${d.compromisos.map((k) => { const e = C.estadoCompromiso(k, hoy()); return `<tr class="${e === "incumplido" ? "riesgo-fila--alto" : ""}">
          <td>${esc(k.descripcion)}</td><td>${esc(C.PARTES[k.parte])}</td><td>${esc(k.responsable || "—")}</td><td>${esc(k.fechaLimite)}</td>
          <td>${esc((actas.find((a) => a.id === k.actaId) || {}).titulo || "")}</td><td>${esc(C.ESTADOS_COMPROMISO[e])}${e !== k.estado ? " (vencido)" : ""}</td>
          <td>${k.estado === "pendiente" && (verifica || k.responsable === ctx.yo()) ? `<button type="button" class="boton boton--mini" data-cambio="compromiso" data-valor="cumplido" data-id="${esc(k.id)}">Cumplido</button>` : ""}
            ${k.estado === "pendiente" && verifica ? `<button type="button" class="boton boton--mini" data-cambio="compromiso" data-valor="incumplido" data-id="${esc(k.id)}">Incumplido</button>` : ""}</td></tr>`; }).join("") || '<tr><td colspan="7">Sin compromisos.</td></tr>'}
      </tbody></table></div>
      ${ctx.puedeSubir || esInterventor(ctx) ? `<form class="formulario cambio-compromiso" novalidate>
        <div class="planos-fila">
          <label>Parte<select name="parte">${opciones(C.PARTES, "contratista")}</select></label>
          <label>Responsable<select name="responsable"><option value="">Sin cuenta</option>${(ctx.miembros() || []).map((m) => `<option>${esc(m)}</option>`).join("")}</select></label>
          <label>Fecha límite<input name="fechaLimite" type="date" required></label>
          <label>Acta<select name="actaId"><option value="">Ninguna</option>${actas.map((a) => `<option value="${esc(a.id)}">${esc(a.fecha)} ${esc(a.titulo.slice(0, 40))}</option>`).join("")}</select></label>
        </div>
        <div class="campo"><label>Compromiso<input name="descripcion" maxlength="500" required></label></div>
        <button class="boton boton--morado" type="submit">Agregar compromiso</button> <span class="planos-meta cambio-nota" role="status"></span>
      </form>` : ""}`;
  }
  // radicados
  return `
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Radicado</th><th>Fecha y hora</th><th>Asunto</th><th>Radicó</th><th>Firmantes</th><th>Corrige a</th></tr></thead><tbody>
      ${d.radicados.map((r) => `<tr><td><strong>${esc(r.id)}</strong></td><td>${esc(fechaDe(r.creado))}</td><td>${esc(r.asunto)}</td><td>${esc(r.creadoPor)}</td>
        <td>${esc((r.firmantes || []).join(", "))}</td><td>${esc(r.referencia || "")}</td></tr>`).join("") || '<tr><td colspan="6">Sin radicados.</td></tr>'}
    </tbody></table></div>
    ${d.radicados.length ? '<button type="button" class="boton" data-cambio="csv">Exportar CSV</button>' : ""}
    ${ctx.puedeSubir || esInterventor(ctx) ? `<form class="formulario cambio-radicar" novalidate>
      <h4 class="planos-subtitulo">Radicar un documento</h4>
      <div class="planos-fila">
        <label>Tipo<select name="tipo">${opciones({ acta: "Acta", bitacora: "Bitácora", informe: "Informe", otro: "Otro", ...(esInterventor(ctx) ? { memorando: "Memorando", otrosi: "Otrosí" } : {}) }, "acta")}</select></label>
        <label>Corrige a (radicado anterior)<select name="referencia"><option value="">Ninguno</option>${d.radicados.map((r) => `<option>${esc(r.id)}</option>`).join("")}</select></label>
        <label>Firmantes (Ctrl para varios)<select name="firmantes" multiple size="3">${(ctx.miembros() || []).map((m) => `<option>${esc(m)}</option>`).join("")}</select></label>
      </div>
      <div class="campo"><label>Asunto<input name="asunto" maxlength="200" required></label></div>
      <div class="campo"><label>Documento (nombre o ruta en la carpeta del proyecto)<input name="documento" maxlength="200"></label></div>
      <button class="boton boton--morado" type="submit">Radicar</button> <span class="planos-meta cambio-nota" role="status"></span>
      <p class="planos-meta">Un radicado no se modifica ni se borra. Para corregir, radique un documento nuevo que lo referencie.</p>
    </form>` : ""}`;
}

// Crea el radicado con el siguiente número del tipo; si otro se adelantó, reintenta.
async function radicar(ctx, datos, extraBatch) {
  const F = ctx.S.F, db = ctx.S.db;
  for (let intento = 0; intento < 5; intento++) {
    const r = await F.getDocs(F.collection(db, "proyectos", ctx.pid, "radicados"));
    const numero = r.docs.map((x) => x.data()).filter((x) => x.tipo === datos.tipo).reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;
    const id = `${datos.tipo}-${numero}`;
    const b = F.writeBatch(db);
    b.set(F.doc(db, "proyectos", ctx.pid, "radicados", id), { ...datos, numero, creadoPor: ctx.yo(), creado: F.serverTimestamp() });
    if (extraBatch) extraBatch(b, id);
    try { await b.commit(); return id; } catch (err) { if (intento === 4) throw err; }
  }
}

function valores(f, nombre) { return Array.from(f.querySelectorAll(`[name="${nombre}"]`)).flatMap((e) => e.type === "checkbox" ? (e.checked ? [e.value] : []) : e.multiple ? Array.from(e.selectedOptions).map((o) => o.value) : []); }
const numero = (v) => { const x = Number(String(v || "").trim() || 0); if (!Number.isFinite(x) || x < 0) throw new Error("Los valores no pueden ser negativos."); return x; };

function enlazar(caja) {
  caja.addEventListener("click", async (e) => {
    const p = e.target.closest("[data-cambio-pestana]");
    if (p) { caja._pestana = p.dataset.cambioPestana; pintar(caja); return; }
    const b = e.target.closest("[data-cambio]");
    if (!b) return;
    const ctx = caja._ctx, F = ctx.S.F, db = ctx.S.db, d = caja._d, ahora = F.serverTimestamp(), yo = ctx.yo();
    try {
      if (b.dataset.cambio === "csv") {
        const celda = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
        const filas = [["Radicado", "Fecha", "Asunto", "Documento", "Radicó", "Firmantes", "Corrige a"]].concat(d.radicados.map((r) =>
          [r.id, fechaDe(r.creado), r.asunto, r.documento, r.creadoPor, (r.firmantes || []).join(" "), r.referencia]));
        const blob = new Blob(["\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
        const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "radicados.csv"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      const id = b.dataset.id;
      if (b.dataset.cambio === "radicar") {
        const s = d.cambios.find((x) => x.id === id);
        if (!confirm(`¿Radicar ${C.TIPOS_DOCUMENTO[s.tipoDocumento]} ${s.numero}? Después no se puede modificar.`)) return;
        b.disabled = true;
        await radicar(ctx, { tipo: s.tipoDocumento, asunto: s.asunto.slice(0, 200), documento: id, referencia: "", firmantes: [] }, (batch, rid) =>
          batch.update(F.doc(db, "proyectos", ctx.pid, "cambios", id), { estado: "radicada", radicadoId: rid, radicadoPor: yo, radicado: ahora, actualizadoPor: yo, actualizado: ahora }));
      } else if (b.dataset.cambio === "decidir") {
        const s = d.cambios.find((x) => x.id === id), quien = b.dataset.quien, valor = b.dataset.valor;
        const nota = prompt(`${valor === "aceptada" ? "Aceptar" : "Rechazar"}: nota (opcional)`, "");
        if (nota === null) return;
        const siguiente = { ...s, [quien]: valor };
        await F.updateDoc(F.doc(db, "proyectos", ctx.pid, "cambios", id), { [quien]: valor, [quien + "Por"]: yo, [quien + "Fecha"]: ahora,
          [quien + "Nota"]: nota.slice(0, 1000), estado: C.estadoSolicitud(siguiente), actualizadoPor: yo, actualizado: ahora });
        // Al aceptarse, se activan los ítems que pidió (los del marco y los añadidos).
        if (C.estadoSolicitud(siguiente) === "aceptada" && ctx.reparte) {
          for (const iid of s.items || []) {
            const it = d.items.find((x) => x.id === iid);
            if (it && !it.activo) await F.updateDoc(F.doc(db, "proyectos", ctx.pid, "items", iid), { activo: true, cambioId: id, actualizadoPor: yo, actualizado: ahora });
          }
        }
      } else if (b.dataset.cambio === "verificar") {
        const nota = prompt(b.dataset.valor === "verificado" ? "Nota de verificación (opcional)" : "¿Por qué se descarta?", "");
        if (nota === null) return;
        await F.updateDoc(F.doc(db, "proyectos", ctx.pid, "bitacora", id), { estado: b.dataset.valor, verificadoPor: yo, verificado: ahora, notaVerificacion: nota.slice(0, 1000) });
      } else if (b.dataset.cambio === "compromiso") {
        await F.updateDoc(F.doc(db, "proyectos", ctx.pid, "compromisos", id), { estado: b.dataset.valor, actualizadoPor: yo, actualizado: ahora });
      }
      await cargar(caja);
    } catch (err) { alert(err.message && !/permission/i.test(err.message) ? err.message : "No se pudo guardar: revise su permiso o su cargo en el proyecto."); b.disabled = false; }
  });
  caja.addEventListener("submit", async (e) => {
    const f = e.target, ctx = caja._ctx, F = ctx.S.F, db = ctx.S.db, d = caja._d;
    if (!f.matches("form")) return;
    e.preventDefault();
    const nota = f.querySelector(".cambio-nota"), v = (k) => (f.elements[k] ? String(f.elements[k].value).trim() : "");
    const ahora = F.serverTimestamp(), yo = ctx.yo();
    try {
      if (f.matches(".cambio-informe")) {
        const r = C.paraInforme(d, v("desde"), v("hasta"));
        f.querySelector(".cambio-informe__resultado").innerHTML = `
          <h5>Eventos (${r.eventos.length})</h5><ul>${r.eventos.map((x) => `<li>${esc(x.fecha)} · ${esc(C.TIPOS_EVENTO[x.tipo])} · ${esc(x.titulo)} (${esc(C.RESPONSABLES[x.responsable])}, ${num(x.diasAfectados, 1)} días)</li>`).join("")}</ul>
          <h5>Memorandos y otrosíes (${r.solicitudes.length})</h5><ul>${r.solicitudes.map((s) => `<li>${esc(C.TIPOS_DOCUMENTO[s.tipoDocumento])} ${esc(s.numero)} · ${esc(s.asunto)} · ${ESTADO_TXT[s.estado]}</li>`).join("")}</ul>
          <h5>Compromisos que vencían (${r.compromisos.length})</h5><ul>${r.compromisos.map((k) => `<li>${esc(k.descripcion)} · ${esc(C.PARTES[k.parte])} · ${esc(C.ESTADOS_COMPROMISO[k.estado])}</li>`).join("")}</ul>`;
        return;
      }
      if (nota) nota.textContent = "Guardando…";
      if (f.matches(".cambio-contrato")) {
        await F.setDoc(F.doc(db, "proyectos", ctx.pid, "contrato", "datos"), { tipo: v("tipo"), numero: v("numero").slice(0, 60), objeto: v("objeto").slice(0, 1000),
          valorInicial: numero(v("valorInicial")), plazoInicialDias: numero(v("plazoInicialDias")), fechaInicio: v("fechaInicio"), periodicidad: v("periodicidad"),
          actualizadoPor: yo, actualizado: ahora });
      } else if (f.matches(".cambio-item")) {
        if (!v("codigo") || !v("descripcion")) throw new Error("Escriba el código y la descripción.");
        await F.addDoc(F.collection(db, "proyectos", ctx.pid, "items"), { codigo: v("codigo").slice(0, 30), descripcion: v("descripcion").slice(0, 300),
          especificacion: v("especificacion").slice(0, 2000), unidad: v("unidad").slice(0, 20), cantidad: numero(v("cantidad")), valorUnitario: numero(v("valorUnitario")),
          origen: v("origen") === "marco" ? "marco" : "inicial", activo: v("origen") !== "marco", cambioId: "", actualizadoPor: yo, actualizado: ahora });
      } else if (f.matches(".cambio-solicitud")) {
        const tipos = valores(f, "tipos");
        if (!tipos.length) throw new Error("Marque qué pide la solicitud.");
        if (!v("asunto") || !v("justificacion")) throw new Error("El asunto y la justificación son obligatorios.");
        const numeroSol = d.cambios.reduce((m, x) => Math.max(m, x.numero || 0), 0) + 1;
        await F.addDoc(F.collection(db, "proyectos", ctx.pid, "cambios"), { numero: numeroSol, tipoDocumento: v("tipoDocumento"), tipos, clase: v("clase"),
          asunto: v("asunto").slice(0, 150), justificacion: v("justificacion").slice(0, 3000), diasSolicitados: numero(v("diasSolicitados")),
          valorSolicitado: numero(v("valorSolicitado")), items: valores(f, "items").slice(0, 50), eventos: valores(f, "eventos").slice(0, 50),
          soportes: v("soportes").slice(0, 1000), estado: "solicitada", juridica: "pendiente", area: "pendiente",
          creadoPor: yo, creado: ahora, actualizadoPor: yo, actualizado: ahora });
      } else if (f.matches(".cambio-evento")) {
        if (!v("titulo")) throw new Error("Escriba el título del registro.");
        await F.addDoc(F.collection(db, "proyectos", ctx.pid, "bitacora"), { fecha: v("fecha"), tipo: v("tipo"), titulo: v("titulo").slice(0, 150),
          descripcion: v("descripcion").slice(0, 4000), afecta: valores(f, "afecta"), diasAfectados: numero(v("diasAfectados")), costoAfectado: numero(v("costoAfectado")),
          responsable: v("responsable"), estado: "abierto", creadoPor: yo, creado: ahora });
      } else if (f.matches(".cambio-compromiso")) {
        if (!v("descripcion") || !v("fechaLimite")) throw new Error("Escriba el compromiso y su fecha límite.");
        await F.addDoc(F.collection(db, "proyectos", ctx.pid, "compromisos"), { descripcion: v("descripcion").slice(0, 500), parte: v("parte"),
          responsable: v("responsable"), fechaLimite: v("fechaLimite"), actaId: v("actaId"), estado: "pendiente",
          creadoPor: yo, creado: ahora, actualizadoPor: yo, actualizado: ahora });
      } else if (f.matches(".cambio-radicar")) {
        if (!v("asunto")) throw new Error("Escriba el asunto.");
        if (!confirm("¿Radicar? Un radicado no se modifica ni se borra.")) { if (nota) nota.textContent = ""; return; }
        const id = await radicar(ctx, { tipo: v("tipo"), asunto: v("asunto").slice(0, 200), documento: v("documento").slice(0, 200),
          referencia: v("referencia"), firmantes: valores(f, "firmantes").slice(0, 20) });
        alert(`Radicado ${id}.`);
      }
      await cargar(caja);
    } catch (err) { if (nota) nota.textContent = err.message && !/permission/i.test(err.message) ? err.message : "No se pudo guardar: revise su permiso o su cargo en el proyecto."; }
  });
}
