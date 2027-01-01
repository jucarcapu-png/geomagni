// WEB-066 — Control de cambios en ejecución: cálculos sin pantalla ni red.
// Lo usa cambios-ui.js en la página de cada proyecto y lo prueba el banco cambios_WEB066.mjs.
// Sirve para cualquier producto de GEOMAGNI (TRAMA es el primero).
//
//   · estadoSolicitud   estado de un memorando u otrosí según radicación, jurídica y área
//   · resumenContrato   valor y plazo vigentes, variación, ítems activados o añadidos, avisos
//   · periodo           clave del periodo de seguimiento (diario, semanal, quincenal o mensual)
//   · seguimiento       bitácora por periodo, días y costo afectados por responsable, periodos sin registro
//   · paraInforme       lo que pasó entre dos fechas, para pegar en los informes
//   · compromisos       compromisos de las actas de reunión: vencidos e incumplidos por parte responsable
//
// Flujo (pedido del usuario): la coordinación pide la solicitud, la interventoría la radica y jurídica y
// el área la aceptan o la rechazan. La plataforma deja constancia; no reemplaza la revisión jurídica.

export const TIPOS_CONTRATO = { ods: "Orden de servicio (ODS)", individual: "Contrato individual", marco: "Contrato marco" };
export const TIPOS_DOCUMENTO = { memorando: "Memorando", otrosi: "Otrosí" };
export const TIPOS_CAMBIO = { activar_items: "Activar ítems del contrato marco", anadir_items: "Añadir ítems nuevos", plazo: "Más plazo", presupuesto: "Más presupuesto" };
export const CLASES = { imprevisto: "Imprevisto", no_previsible: "No previsible", interferencia: "Interferencia", falla_planeacion: "Falla de planeación",
  cambio_dueno: "Cambio pedido por el dueño", otra: "Otra" };
export const ORIGENES = { inicial: "Alcance inicial", marco: "Disponible en el contrato marco", anadido: "Añadido por cambio" };
export const PERIODICIDADES = { diaria: "Diaria", semanal: "Semanal", quincenal: "Quincenal", mensual: "Mensual" };
export const TIPOS_EVENTO = { interferencia: "Interferencia", desviacion: "Desviación", alerta: "Alerta", avance: "Avance",
  acta: "Acta de reunión", otro: "Otro" };
export const PARTES = { propietario: "Propietario (dueño)", contratista: "Contratista", interventoria: "Interventoría", tercero: "Tercero" };
export const ESTADOS_COMPROMISO = { pendiente: "Pendiente", cumplido: "Cumplido", incumplido: "Incumplido" };
export const RESPONSABLES = { propietario: "Propietario", contratista: "Contratista", tercero: "Tercero", fuerza_mayor: "Fuerza mayor o caso fortuito", sin_definir: "Sin definir" };
export const ESTADOS_EVENTO = { abierto: "Por verificar", verificado: "Verificado", descartado: "Descartado" };

const finito = (x) => typeof x === "number" && Number.isFinite(x);
function exigir(cond, texto) { if (!cond) throw new Error(texto); }
const n = (x) => (finito(Number(x)) ? Number(x) : 0);
export const valorItem = (it) => n(it.cantidad) * n(it.valorUnitario);

// Estado de una solicitud: solicitada → radicada → aceptada o rechazada. Jurídica y área deciden por separado;
// basta un rechazo para rechazarla y hacen falta las dos aceptaciones para aceptarla.
export function estadoSolicitud(s) {
  if (!s.radicadoPor) return "solicitada";
  if (s.juridica === "rechazada" || s.area === "rechazada") return "rechazada";
  if (s.juridica === "aceptada" && s.area === "aceptada") return "aceptada";
  return "radicada";
}

// contrato: { valorInicial, plazoInicialDias, fechaInicio }. items y solicitudes: los documentos.
export function resumenContrato(contrato, items = [], solicitudes = [], { limiteAdicion = 0.5 } = {}) {
  exigir(contrato && typeof contrato === "object", "Faltan los datos del contrato.");
  const iniciales = items.filter((i) => i.origen === "inicial");
  const valorItemsIniciales = iniciales.reduce((s, i) => s + valorItem(i), 0);
  const valorInicial = n(contrato.valorInicial) || valorItemsIniciales;
  const plazoInicial = n(contrato.plazoInicialDias);
  const con = solicitudes.map((s) => ({ ...s, estado: estadoSolicitud(s) }));
  const aceptadas = con.filter((s) => s.estado === "aceptada");
  const adicionValor = aceptadas.reduce((s, x) => s + n(x.valorSolicitado), 0);
  const adicionDias = aceptadas.reduce((s, x) => s + n(x.diasSolicitados), 0);
  const activados = items.filter((i) => i.origen === "marco" && i.activo);
  const anadidos = items.filter((i) => i.origen === "anadido" && i.activo);
  const porClase = {};
  for (const s of aceptadas) {
    const k = s.clase || "otra";
    porClase[k] = porClase[k] || { cuenta: 0, valor: 0, dias: 0 };
    porClase[k].cuenta++; porClase[k].valor += n(s.valorSolicitado); porClase[k].dias += n(s.diasSolicitados);
  }
  const avisos = [];
  for (const s of con) {
    const nom = `${TIPOS_DOCUMENTO[s.tipoDocumento] || "Solicitud"} ${s.numero || "?"}`;
    const tipos = s.tipos || [];
    if ((tipos.includes("activar_items") || tipos.includes("anadir_items")) && !(s.items || []).length) avisos.push(`${nom}: pide ítems pero no los señala.`);
    if (tipos.includes("plazo") && !(n(s.diasSolicitados) > 0)) avisos.push(`${nom}: pide más plazo sin indicar los días.`);
    if (tipos.includes("presupuesto") && !(n(s.valorSolicitado) > 0)) avisos.push(`${nom}: pide más presupuesto sin indicar el valor.`);
    if (!String(s.justificacion || "").trim()) avisos.push(`${nom}: no tiene justificación.`);
    if (s.estado !== "solicitada" && !(s.eventos || []).length && !String(s.soportes || "").trim()) avisos.push(`${nom}: está radicada sin soportes ni eventos de la bitácora que la respalden.`);
    if (s.clase === "falla_planeacion") avisos.push(`${nom}: se justifica como falla de planeación; conviene anotar la lección aprendida.`);
  }
  for (const i of [...activados, ...anadidos]) if (!i.cambioId) avisos.push(`Ítem ${i.codigo || "?"}: figura activo sin la solicitud aceptada que lo activó.`);
  const fraccion = valorInicial > 0 ? adicionValor / valorInicial : 0;
  if (valorInicial > 0 && fraccion > limiteAdicion)
    avisos.push(`Las adiciones aceptadas suman ${Math.round(fraccion * 1000) / 10} % del valor inicial y pasan del ${Math.round(limiteAdicion * 100)} %, límite usual en contratación estatal; verifique el de este contrato.`);
  return {
    valorInicial, valorItemsIniciales, adicionValor, valorVigente: valorInicial + adicionValor, variacionValor: fraccion,
    plazoInicial, adicionDias, plazoVigente: plazoInicial + adicionDias, variacionPlazo: plazoInicial > 0 ? adicionDias / plazoInicial : 0,
    fechaFinVigente: contrato.fechaInicio && plazoInicial ? sumarDias(contrato.fechaInicio, plazoInicial + adicionDias) : "",
    solicitudes: { total: con.length, solicitadas: con.filter((s) => s.estado === "solicitada").length, radicadas: con.filter((s) => s.estado === "radicada").length,
      aceptadas: aceptadas.length, rechazadas: con.filter((s) => s.estado === "rechazada").length },
    itemsActivados: activados.length, valorActivados: activados.reduce((s, i) => s + valorItem(i), 0),
    itemsAnadidos: anadidos.length, valorAnadidos: anadidos.reduce((s, i) => s + valorItem(i), 0),
    porClase, avisos, lista: con
  };
}

// ---------------------------------------------------------------- fechas y periodos

const aFecha = (t) => { exigir(/^\d{4}-\d{2}-\d{2}$/.test(String(t || "")), `«${t}» no es una fecha AAAA-MM-DD.`); return new Date(t + "T00:00:00Z"); };
const aTexto = (d) => d.toISOString().slice(0, 10);
export function sumarDias(fecha, dias) { const d = aFecha(fecha); d.setUTCDate(d.getUTCDate() + Math.round(dias)); return aTexto(d); }

// Clave del periodo al que pertenece una fecha. La semana empieza el lunes (ISO); la quincena es 1–15 o 16–fin.
export function periodo(fecha, periodicidad) {
  const d = aFecha(fecha);
  if (periodicidad === "diaria") return aTexto(d);
  if (periodicidad === "mensual") return aTexto(d).slice(0, 7);
  if (periodicidad === "quincenal") return aTexto(d).slice(0, 7) + (d.getUTCDate() <= 15 ? "-Q1" : "-Q2");
  exigir(periodicidad === "semanal", "La periodicidad es diaria, semanal, quincenal o mensual.");
  const dia = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dia);
  return "S " + aTexto(d);
}

// Todos los periodos entre dos fechas, en orden.
export function periodosEntre(desde, hasta, periodicidad) {
  const fin = aFecha(hasta), out = [];
  exigir(aFecha(desde) <= fin, "La fecha inicial debe ser anterior a la final.");
  for (let d = aFecha(desde); d <= fin; d.setUTCDate(d.getUTCDate() + 1)) {
    const k = periodo(aTexto(d), periodicidad);
    if (out[out.length - 1] !== k) out.push(k);
    if (out.length > 5000) break;
  }
  return out;
}

// bitacora: [{ fecha, tipo, diasAfectados, costoAfectado, responsable, estado }].
export function seguimiento(bitacora, { periodicidad = "semanal", desde, hasta } = {}) {
  const lista = bitacora.filter((e) => e.estado !== "descartado");
  const porPeriodo = {};
  for (const e of lista) {
    const k = periodo(e.fecha, periodicidad);
    porPeriodo[k] = porPeriodo[k] || { interferencia: 0, desviacion: 0, alerta: 0, avance: 0, acta: 0, otro: 0, dias: 0 };
    porPeriodo[k][e.tipo in porPeriodo[k] ? e.tipo : "otro"]++;
    porPeriodo[k].dias += n(e.diasAfectados);
  }
  const porResponsable = {};
  for (const e of lista) {
    const k = e.responsable || "sin_definir";
    porResponsable[k] = porResponsable[k] || { eventos: 0, dias: 0, costo: 0, diasVerificados: 0, costoVerificado: 0 };
    const r = porResponsable[k];
    r.eventos++; r.dias += n(e.diasAfectados); r.costo += n(e.costoAfectado);
    if (e.estado === "verificado") { r.diasVerificados += n(e.diasAfectados); r.costoVerificado += n(e.costoAfectado); }
  }
  const sinRegistro = desde && hasta ? periodosEntre(desde, hasta, periodicidad).filter((k) => !porPeriodo[k]) : [];
  return { porPeriodo, porResponsable, porVerificar: lista.filter((e) => e.estado === "abierto").length,
    alertasAbiertas: lista.filter((e) => e.tipo === "alerta" && e.estado === "abierto").length, sinRegistro };
}

// Lo que pasó entre dos fechas (incluidas), para el informe del periodo.
export function paraInforme({ bitacora = [], solicitudes = [], compromisos: comps = [] }, desde, hasta) {
  aFecha(desde); aFecha(hasta);
  const dentro = (f) => f && f >= desde && f <= hasta;
  const fechaDe = (ts) => (ts && ts.seconds ? new Date(ts.seconds * 1000).toISOString().slice(0, 10) : typeof ts === "string" ? ts.slice(0, 10) : "");
  return {
    eventos: bitacora.filter((e) => e.estado !== "descartado" && dentro(e.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    solicitudes: solicitudes.map((s) => ({ ...s, estado: estadoSolicitud(s) }))
      .filter((s) => [s.creado, s.radicado, s.juridicaFecha, s.areaFecha].some((t) => dentro(fechaDe(t)))),
    // Compromisos que vencían en el periodo, con su estado a la fecha final.
    compromisos: comps.filter((c) => dentro(c.fechaLimite)).map((c) => ({ ...c, estado: estadoCompromiso(c, hasta) }))
  };
}

// ---------------------------------------------------------------- compromisos de las actas

// Un compromiso pendiente cuya fecha límite ya pasó cuenta como incumplido, aunque nadie lo haya marcado.
export function estadoCompromiso(c, hoy) {
  if (c.estado === "cumplido") return "cumplido";
  if (c.estado === "incumplido") return "incumplido";
  return c.fechaLimite && hoy && c.fechaLimite < hoy ? "incumplido" : "pendiente";
}

export function compromisos(lista, hoy) {
  aFecha(hoy);
  const con = lista.map((c) => ({ ...c, estado: estadoCompromiso(c, hoy) }));
  const porParte = {};
  for (const c of con) {
    const k = c.parte || "tercero";
    porParte[k] = porParte[k] || { total: 0, cumplidos: 0, incumplidos: 0, pendientes: 0 };
    porParte[k].total++;
    porParte[k][c.estado === "cumplido" ? "cumplidos" : c.estado === "incumplido" ? "incumplidos" : "pendientes"]++;
  }
  const enSieteDias = sumarDias(hoy, 7);
  return {
    porParte,
    incumplidos: con.filter((c) => c.estado === "incumplido"),
    vencenPronto: con.filter((c) => c.estado === "pendiente" && c.fechaLimite && c.fechaLimite <= enSieteDias),
    cumplimiento: con.length ? con.filter((c) => c.estado === "cumplido").length / con.length : null
  };
}
