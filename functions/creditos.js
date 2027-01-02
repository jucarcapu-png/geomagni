// GEOMAGNI · sistema de créditos de TRAMA (WEB-069, 02/01/2027).
//
// Reglas aprobadas por Juan: una compra abona los créditos de su plan; el aporte voluntario da crédito de
// fundador (ya en PAG-001, en pesos) más créditos extendidos; los registrados, con prioridad para los primeros
// 100, ganan créditos por uso, pruebas, observaciones e ideas. Las cifras las fija Juan en creditos.json: mientras
// «activo» sea false o una cifra sea null, aquí no se otorga nada (se anota el motivo en el registro).
//
// Datos: creditos/{uid} lleva «total» (crédito de fundador en pesos, PAG-001) y «creditos» (saldo de créditos de
// WEB-069); cada abono queda en creditos/{uid}/movimientos/{id}. registros/{uid} guarda el orden de registro para
// saber quién está entre los primeros 100. Todo lo escribe Firebase; nadie lo cambia desde el navegador.

const CREDITOS_URL = "https://jucarcapu-png.github.io/geomagni/creditos.json";
const APAGADO = { activo: false, estado: "por definir" };
const MOTIVOS = ["compra", "aporte", "uso", "prueba", "observacion", "idea", "primeros"];

// Lee creditos.json publicado. Para las pruebas se puede pasar la configuración en CREDITOS_CONFIG_PRUEBA.
async function leerConfigCreditos() {
  if (process.env.CREDITOS_CONFIG_PRUEBA) return JSON.parse(process.env.CREDITOS_CONFIG_PRUEBA);
  try {
    const r = await fetch(CREDITOS_URL, { cache: "no-store" });
    return r.ok ? await r.json() : APAGADO;
  } catch (e) { return APAGADO; }
}

const numero = (v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null);

/**
 * Cuántos créditos corresponden a un evento según la configuración. Devuelve { valor, motivoNo }:
 * valor null si no se otorga (sistema apagado, cifra por definir o evento desconocido).
 * @param {object} cfg  contenido de creditos.json
 * @param {{motivo: string, plan?: string, periodo?: string, pesos?: number, orden?: number, dias?: number}} ev
 */
function calcularCreditos(cfg, ev) {
  if (!cfg || cfg.activo !== true) return { valor: null, motivoNo: "sistema apagado" };
  if (!ev || !MOTIVOS.includes(ev.motivo)) return { valor: null, motivoNo: "motivo desconocido" };
  let v = null;
  if (ev.motivo === "compra") v = numero(cfg.compra && cfg.compra[ev.plan] && cfg.compra[ev.plan][ev.periodo]);
  else if (ev.motivo === "aporte") {
    const k = numero(cfg.aporte_extendido && cfg.aporte_extendido.por_cada_1000_pesos);
    v = k === null ? null : Math.floor((Number(ev.pesos) || 0) / 1000) * k;
  } else if (ev.motivo === "uso") {
    const k = numero(cfg.uso && cfg.uso.por_dia_de_uso);
    v = k === null ? null : k * Math.max(0, Math.floor(Number(ev.dias) || 0));
  } else if (ev.motivo === "prueba") v = numero(cfg.prueba);
  else if (ev.motivo === "observacion") v = numero(cfg.observacion);
  else if (ev.motivo === "idea") v = numero(cfg.idea_aceptada);
  else if (ev.motivo === "primeros") {
    const p = cfg.primeros_registrados || {};
    const cupo = numero(p.cupo);
    if (cupo === null || !(Number(ev.orden) >= 1 && Number(ev.orden) <= cupo)) return { valor: null, motivoNo: "fuera del cupo" };
    v = numero(p.bono);
  }
  if (v === null) return { valor: null, motivoNo: "cifra por definir" };
  if (v === 0) return { valor: null, motivoNo: "cero créditos" };
  return { valor: v, motivoNo: "" };
}

/** Aplica el tope por cuenta: devuelve lo que aún cabe (o todo si no hay tope). */
function aplicarTope(cfg, saldoActual, valor) {
  const tope = numero(cfg && cfg.tope_por_cuenta);
  if (tope === null) return valor;
  return Math.max(0, Math.min(valor, tope - (Number(saldoActual) || 0)));
}

/**
 * Abona créditos dentro de una transacción de Firestore ya abierta. Hace la lectura del saldo con tx.get, así
 * que debe llamarse antes de cualquier escritura de esa transacción. Devuelve los créditos abonados (0 si nada).
 * @param {FirebaseFirestore.Firestore} db
 * @param {FirebaseFirestore.Transaction} tx
 * @param {string} uid
 * @param {object} ev     evento (ver calcularCreditos) con «ref» opcional (pedido, aporte, sugerencia)
 * @param {object} cfg
 * @param {object} FieldValue
 */
async function leerParaAbonar(db, tx, uid) {
  const ref = db.collection("creditos").doc(uid);
  const s = await tx.get(ref);
  return { ref, saldo: s.exists ? Number(s.data().creditos) || 0 : 0 };
}
function escribirAbono(db, tx, uid, lectura, ev, cfg, FieldValue) {
  const { valor } = calcularCreditos(cfg, ev);
  if (valor === null) return 0;
  const abono = aplicarTope(cfg, lectura.saldo, valor);
  if (!abono) return 0;
  const vence = numero(cfg.vigencia_meses);
  const mov = { motivo: ev.motivo, valor: abono, ref: String(ev.ref || ""), creado: FieldValue.serverTimestamp(),
                unidad: String(cfg.unidad || "") };
  if (vence !== null) { const d = new Date(); d.setMonth(d.getMonth() + vence); mov.vence = d; }
  tx.set(lectura.ref, { creditos: FieldValue.increment(abono), actualizado: FieldValue.serverTimestamp() }, { merge: true });
  tx.set(lectura.ref.collection("movimientos").doc(), mov);
  return abono;
}

module.exports = { CREDITOS_URL, MOTIVOS, leerConfigCreditos, calcularCreditos, aplicarTope, leerParaAbonar, escribirAbono };
