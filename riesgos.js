// WEB-059 — Registro de riesgos del proyecto: cálculos sin pantalla ni red.
// Lo usa riesgos-ui.js en la página de cada proyecto y lo prueba el banco riesgos_WEB059.mjs.
// Sirve para cualquier producto de GEOMAGNI (TRAMA es el primero).
//
//   · prioridad         puntaje P × I (1 a 25) y nivel alto, medio o bajo
//   · exposicion        costo y días esperados de un riesgo (probabilidad × impacto)
//   · resumen           matriz P×I, matriz de asignación (quién asume por categoría), avisos,
//                       sugerencia orientativa de tipo de contrato y reserva de contingencia
//
// La sugerencia de contrato es APOYO A LA DECISIÓN, no un dictamen: la decide quien dirige el proyecto.
import { montecarloRiesgos } from "./decisiones.js";

export const CATEGORIAS = { costo: "Costo", tiempo: "Tiempo", calidad: "Calidad", alcance: "Alcance", hse: "Seguridad y salud (HSE)",
  ambiental: "Ambiental", legal: "Legal o contractual", tecnico: "Técnico", otro: "Otro" };
export const RESPUESTAS = { evitar: "Evitar", mitigar: "Mitigar", transferir: "Transferir", aceptar: "Aceptar", escalar: "Escalar" };
export const ASUME = { propietario: "Propietario (nosotros)", contratista: "Contratista", proveedor: "Proveedor",
  aseguradora: "Aseguradora", compartido: "Compartido" };
export const ESTADOS = { abierto: "Abierto", seguimiento: "En seguimiento", materializado: "Materializado", cerrado: "Cerrado" };
// Probabilidad de la escala 1 a 5 cuando no se da un porcentaje.
export const PROB_POR_NIVEL = [0, 0.05, 0.2, 0.4, 0.6, 0.85];

const finito = (x) => typeof x === "number" && Number.isFinite(x);
function exigir(cond, texto) { if (!cond) throw new Error(texto); }
const activo = (r) => r.estado !== "cerrado";
const transferido = (r) => ["contratista", "proveedor", "aseguradora"].includes(r.asume);

export function prioridad(probabilidad, impacto, umbrales = { medio: 6, alto: 15 }) {
  const p = Number(probabilidad), i = Number(impacto);
  exigir(Number.isInteger(p) && p >= 1 && p <= 5 && Number.isInteger(i) && i >= 1 && i <= 5, "Probabilidad e impacto van de 1 a 5.");
  const puntaje = p * i;
  return { puntaje, nivel: puntaje >= umbrales.alto ? "alto" : puntaje >= umbrales.medio ? "medio" : "bajo" };
}

// Probabilidad entre 0 y 1: el porcentaje si lo hay; si no, la de su nivel.
export function probabilidadDe(r) {
  const pct = Number(r.probPct);
  return finito(pct) && pct > 0 ? Math.min(1, pct / 100) : PROB_POR_NIVEL[Number(r.probabilidad)] || 0;
}
const tres = (r, k) => {
  const m = Number(r[k + "Probable"]) || 0;
  const a = r[k + "Min"] === undefined || r[k + "Min"] === "" ? m : Number(r[k + "Min"]) || 0;
  const b = r[k + "Max"] === undefined || r[k + "Max"] === "" ? m : Number(r[k + "Max"]) || 0;
  return { a: Math.min(a, m), m, b: Math.max(b, m) };
};
export function exposicion(r) {
  const p = probabilidadDe(r), c = tres(r, "costo"), d = tres(r, "dias");
  return { probabilidad: p, costo: p * (c.a + 4 * c.m + c.b) / 6, dias: p * (d.a + 4 * d.m + d.b) / 6 };
}

// riesgos: los documentos del registro. opciones: { iteraciones, semilla }.
export function resumen(riesgos, { iteraciones = 5000, semilla = 1 } = {}) {
  exigir(Array.isArray(riesgos), "Faltan los riesgos.");
  const act = riesgos.filter(activo);
  const celdas = Array.from({ length: 5 }, () => Array(5).fill(0));
  const niveles = { alto: 0, medio: 0, bajo: 0 };
  for (const r of act) {
    const pr = prioridad(r.probabilidad, r.impacto);
    celdas[5 - r.probabilidad][r.impacto - 1]++;
    niveles[pr.nivel]++;
  }
  // Matriz de asignación: por categoría y por quien asume, cuántos y cuánta exposición.
  const asignacion = {};
  let expTotal = 0, expTransferida = 0, expPropia = 0;
  for (const r of act) {
    const e = exposicion(r), cat = r.categoria || "otro", q = r.asume || "propietario";
    asignacion[cat] = asignacion[cat] || {};
    asignacion[cat][q] = asignacion[cat][q] || { cuenta: 0, costo: 0, dias: 0 };
    asignacion[cat][q].cuenta++; asignacion[cat][q].costo += e.costo; asignacion[cat][q].dias += e.dias;
    expTotal += e.costo;
    if (transferido(r)) expTransferida += e.costo;
    else if (r.asume === "compartido") { expTransferida += e.costo / 2; expPropia += e.costo / 2; }
    else expPropia += e.costo;
  }
  const avisos = [];
  for (const r of act) {
    const nombre = `#${r.numero || "?"} ${r.titulo || ""}`.trim();
    if (transferido(r) && r.controla === false) avisos.push(`${nombre}: se transfiere a quien no lo controla; el PMI recomienda asignar cada riesgo a quien mejor lo puede gestionar.`);
    if (r.respuesta === "transferir" && r.asume === "propietario") avisos.push(`${nombre}: la respuesta es transferir, pero lo asume el propietario.`);
    if (r.respuesta === "aceptar" && transferido(r)) avisos.push(`${nombre}: se acepta, pero figura asumido por otro; revise quién lo asume.`);
    if (!r.dueno) avisos.push(`${nombre}: no tiene dueño.`);
    if (prioridad(r.probabilidad, r.impacto).nivel === "alto" && r.respuesta === "aceptar" && !(Number(r.costoProbable) > 0 || Number(r.diasProbable) > 0))
      avisos.push(`${nombre}: riesgo alto aceptado sin impacto en plata ni en días; no entra en la reserva.`);
  }
  // Sugerencia orientativa de tipo de contrato según la parte de la exposición que se transfiere.
  const fraccion = expTotal > 0 ? expTransferida / expTotal : 0;
  const contrato = expTotal === 0 ? { tipo: "sin_datos", texto: "Sin impactos en plata no se puede orientar el tipo de contrato." }
    : fraccion >= 0.7 ? { tipo: "llave_en_mano", texto: "Se transfiere la mayor parte del riesgo: encaja con llave en mano o precio global fijo. El contratista cobrará una prima por asumirlo." }
    : fraccion >= 0.3 ? { tipo: "precios_unitarios", texto: "El riesgo se reparte: encaja con precios unitarios, donde el contratista asume rendimientos y el propietario las cantidades." }
    : { tipo: "administracion", texto: "El propietario retiene casi todo el riesgo: encaja con administración delegada o costo reembolsable; es más barato, pero exige más control propio." };
  contrato.fraccionTransferida = fraccion;
  contrato.nota = "Orientación para apoyar la decisión, no un dictamen. Entre menos ejecute el propietario, más caro suele salir.";
  // Reserva de contingencia: lo que asume el propietario (y la mitad de lo compartido), con Monte Carlo.
  const propios = act.filter((r) => !transferido(r) && r.respuesta !== "evitar")
    .map((r) => {
      const c = tres(r, "costo"), d = tres(r, "dias");
      const f = r.asume === "compartido" ? 0.5 : 1;
      return { nombre: r.titulo, probabilidad: probabilidadDe(r), costo: { a: c.a * f, m: c.m * f, b: c.b * f }, dias: { a: d.a * f, m: d.m * f, b: d.b * f } };
    });
  const reserva = propios.length ? montecarloRiesgos({ riesgos: propios, iteraciones, semilla }) : null;
  const orden = act.map((r) => ({ ...r, ...prioridad(r.probabilidad, r.impacto), exposicion: exposicion(r) }))
    .sort((a, b) => b.puntaje - a.puntaje || b.exposicion.costo - a.exposicion.costo);
  return { activos: act.length, cerrados: riesgos.length - act.length, celdas, niveles, asignacion,
    exposicion: { total: expTotal, transferida: expTransferida, propia: expPropia }, contrato, reserva, avisos, orden };
}

// Revisiones vencidas a una fecha (AAAA-MM-DD).
export function vencidas(riesgos, hoy) {
  return riesgos.filter((r) => activo(r) && r.proximaRevision && r.proximaRevision < hoy);
}
