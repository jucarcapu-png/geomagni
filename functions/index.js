// GEOMAGNI · activación automática de licencias de pago (PAG-001)
//
// Flujo: la página de planes guarda un pedido «pendiente» en Firestore (pedidos/{id}) y lleva al
// cliente a la pasarela con ese id como referencia. Cuando la pasarela confirma el resultado, su
// aviso llega a una función de este archivo, que comprueba la firma del aviso y llama a
// resolverPedido(). Esta compara el valor pagado con precios.json y, si coincide, crea o extiende
// la licencia de pago en licencias/{uid}. Las reglas de Firestore impiden hacer eso desde el
// navegador: solo este programa puede marcar un pedido como pagado.
//
// Publicación: ver FIREBASE.md, sección «Pagos».

const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp, FieldValue } = require("firebase-admin/firestore");
const logger = require("firebase-functions/logger");

initializeApp();
const db = getFirestore();

// Misma fuente de precios que muestra la página de planes.
const PRECIOS_URL = "https://jucarcapu-png.github.io/geomagni/precios.json";
// Pruebas de pagos (opción A del usuario, 18/11/2026): mientras tenga un correo, solo esa cuenta puede
// pagar y sus pedidos se marcan «prueba» (se aceptan aunque precios.json diga muestra:true).
// En producción dejarlo vacío ("") y volver a publicar las funciones.
// Producción (02/01/2027): vacío, cualquiera con correo confirmado puede pagar.
const PRUEBAS_SOLO_CORREO = "";

async function leerPrecios() {
  const r = await fetch(PRECIOS_URL, { cache: "no-store" });
  if (!r.ok) throw new Error("No se pudo leer precios.json (" + r.status + ")");
  return r.json();
}

function sumarPeriodo(desde, periodo) {
  const d = new Date(desde.getTime());
  if (periodo === "anual") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d;
}

/**
 * Aprueba o rechaza un pedido con el resultado que confirmó la pasarela. Es idempotente: si la
 * pasarela repite el aviso, un pedido ya resuelto no se vuelve a tocar.
 * @param {string} pedidoId  referencia enviada a la pasarela (id del documento pedidos/{id})
 * @param {{aprobado: boolean, valor: number, moneda: string, pasarela: string, transaccion: string}} pago
 * @returns {Promise<string>} resultado, para el registro
 */
async function resolverPedido(pedidoId, pago) {
  const precios = await leerPrecios();
  const cfgCreditos = await leerConfigCreditos(); // WEB-069: apagado mientras Juan no fije las cifras
  const refPedido = db.collection("pedidos").doc(String(pedidoId));
  const resultado = await db.runTransaction(async (tx) => {
    const sp = await tx.get(refPedido);
    if (!sp.exists) return "pedido inexistente";
    const p = sp.data();
    if (p.estado !== "pendiente") return "ya resuelto (" + p.estado + ")";
    const refLic = db.collection("licencias").doc(p.uid);
    const sl = await tx.get(refLic); // todas las lecturas antes de escribir
    const lecCred = await leerParaAbonar(db, tx, p.uid);

    const comun = { pasarela: pago.pasarela, transaccion: String(pago.transaccion || ""), resuelto: FieldValue.serverTimestamp() };
    if (!pago.aprobado) {
      tx.update(refPedido, Object.assign({ estado: "rechazado" }, comun));
      return "rechazado";
    }
    const plan = precios.planes[p.plan];
    const esperado = plan && !plan.gratis ? plan[p.periodo] : null;
    if ((precios.muestra && !p.prueba) || !esperado || p.valor !== esperado || Number(pago.valor) !== esperado || pago.moneda !== precios.moneda) {
      // Nunca se activa una licencia con un valor distinto al publicado: queda para revisión manual.
      tx.update(refPedido, Object.assign({ estado: "revisar", motivo: "El valor o el plan no coinciden con precios.json" }, comun));
      return "revisar";
    }
    // Si ya tiene un plan vigente, el periodo nuevo se suma a partir de su vencimiento.
    const ahora = new Date();
    const actual = sl.exists ? sl.data() : null;
    const base = actual && actual.tipo === "pago" && actual.vence && actual.vence.toDate() > ahora ? actual.vence.toDate() : ahora;
    // WEB-068: la fecha de corte queda también en el pedido, para «Mis compras» y el comprobante de pago.
    const corte = Timestamp.fromDate(sumarPeriodo(base, p.periodo));
    tx.set(refLic, {
      tipo: "pago",
      plan: p.plan,
      periodo: p.periodo,
      equipos: plan.equipos || 1,
      vence: corte,
      creado: FieldValue.serverTimestamp(),
      pedido: refPedido.id
    });
    escribirAbono(db, tx, p.uid, lecCred, { motivo: "compra", plan: p.plan, periodo: p.periodo, ref: refPedido.id }, cfgCreditos, FieldValue);
    tx.update(refPedido, Object.assign({ estado: "aprobado", corte }, comun));
    return "aprobado";
  });
  logger.info("Pedido " + pedidoId + ": " + resultado, { pasarela: pago.pasarela, transaccion: pago.transaccion });
  return resultado;
}

// ---------------------------------------------------------------- Wompi (Colombia)
// Dos funciones:
//  · firmarPagoWompi (la llama la página de planes): calcula el valor desde precios.json y la firma de
//    integridad SHA-256(referencia + centavos + moneda + secreto de integridad) que exige el checkout.
//  · avisoWompi (la llama Wompi): recibe el evento transaction.updated, verifica su checksum con el
//    secreto de eventos y resuelve el pedido. Su dirección se registra en Wompi como «URL de eventos».
// Secretos (firebase functions:secrets:set …): WOMPI_INTEGRIDAD y WOMPI_EVENTOS, de Wompi › Desarrolladores.

const crypto = require("crypto");
const { leerConfigCreditos, calcularCreditos, leerParaAbonar, escribirAbono } = require("./creditos");
const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const WOMPI_INTEGRIDAD = defineSecret("WOMPI_INTEGRIDAD");
const WOMPI_EVENTOS = defineSecret("WOMPI_EVENTOS");

const sha256 = (texto) => crypto.createHash("sha256").update(texto, "utf8").digest("hex");

function igualesSeguro(a, b) {
  const x = Buffer.from(String(a).toLowerCase()), y = Buffer.from(String(b).toLowerCase());
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

exports.firmarPagoWompi = onCall({ secrets: [WOMPI_INTEGRIDAD], enforceAppCheck: false }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Inicie sesión para comprar.");
  const id = String((req.data && req.data.pedido) || "");
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new HttpsError("invalid-argument", "Pedido no válido.");
  const sp = await db.collection("pedidos").doc(id).get();
  if (!sp.exists) throw new HttpsError("not-found", "El pedido no existe.");
  const p = sp.data();
  if (p.uid !== req.auth.uid) throw new HttpsError("permission-denied", "El pedido no es suyo.");
  if (p.estado !== "pendiente") throw new HttpsError("failed-precondition", "El pedido ya fue resuelto.");
  const enPruebas = PRUEBAS_SOLO_CORREO !== "";
  if (enPruebas && !(req.auth.token.email === PRUEBAS_SOLO_CORREO && req.auth.token.email_verified === true))
    throw new HttpsError("failed-precondition", "El pago en línea todavía no está disponible.");
  const precios = await leerPrecios();
  const plan = precios.planes[p.plan];
  const valor = plan && !plan.gratis ? plan[p.periodo] : null;
  if ((precios.muestra && !enPruebas) || !valor || p.valor !== valor || precios.moneda !== "COP")
    throw new HttpsError("failed-precondition", "El pago en línea todavía no está disponible para este plan.");
  if (enPruebas) await sp.ref.update({ prueba: true });
  const centavos = Math.round(valor * 100);
  return { centavos, moneda: "COP", firma: sha256(id + centavos + "COP" + WOMPI_INTEGRIDAD.value()) };
});

// Valor de una ruta «transaction.id» dentro de data del evento.
function valorEn(obj, ruta) {
  return ruta.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

exports.avisoWompi = onRequest({ secrets: [WOMPI_EVENTOS] }, async (req, res) => {
  if (req.method !== "POST") { res.status(405).send("Método no permitido"); return; }
  const ev = req.body || {};
  const firma = ev.signature || {};
  if (!Array.isArray(firma.properties) || !firma.checksum || ev.timestamp == null || !ev.data) {
    res.status(400).send("Evento incompleto"); return;
  }
  const cadena = firma.properties.map((r) => String(valorEn(ev.data, r))).join("") + ev.timestamp + WOMPI_EVENTOS.value();
  if (!igualesSeguro(sha256(cadena), firma.checksum)) {
    logger.warn("Aviso de Wompi con firma inválida", { evento: ev.event });
    res.status(401).send("Firma inválida"); return;
  }
  const t = ev.data.transaction;
  if (ev.event !== "transaction.updated" || !t || !t.reference) { res.status(200).send("ignorado"); return; }
  if (t.status === "PENDING") { res.status(200).send("pendiente"); return; }
  // Aporte voluntario (PAG-001, 02/01/2027): su referencia empieza por «APORTE-» y nunca pasa por
  // resolverPedido: un aporte aprobado no activa ninguna licencia; suma crédito de fundador.
  if (esReferenciaAporte(t.reference)) {
    await resolverAporte(idDeAporte(t.reference), {
      aprobado: t.status === "APPROVED",
      valor: Number(t.amount_in_cents) / 100,
      moneda: t.currency,
      pasarela: "Wompi",
      transaccion: t.id
    });
    res.status(200).send("ok");
    return;
  }
  await resolverPedido(t.reference, {
    aprobado: t.status === "APPROVED",
    valor: Number(t.amount_in_cents) / 100,
    moneda: t.currency,
    pasarela: "Wompi",
    transaccion: t.id
  });
  res.status(200).send("ok");
});

// resolverPedido no se exporta: Firebase solo publica funciones con disparador.

// ---------------------------------------------------------------- Aporte voluntario (PAG-001, 02/01/2027)
// Pedido de Juan: quien quiera apoyar el desarrollo de TRAMA puede hacer un aporte voluntario. El aporte
// aprobado no activa una licencia: queda completo como crédito de fundador (creditos/{uid}) para abonar a una
// licencia cuando TRAMA salga. No es una donación deducible de impuestos.
// La persona elige el monto (entre APORTE_MINIMO y APORTE_MAXIMO), la página guarda aportes/{id} «pendiente»,
// firmarAporteWompi firma el monto guardado con la referencia «APORTE-<id>» y avisoWompi lo resuelve aquí.
const APORTE_MINIMO = 10000;     // pesos; debe coincidir con firestore.rules y cuenta.js
const APORTE_MAXIMO = 5000000;
const PREFIJO_APORTE = "APORTE-";
const esReferenciaAporte = (ref) => typeof ref === "string" && ref.startsWith(PREFIJO_APORTE);
const idDeAporte = (ref) => String(ref).slice(PREFIJO_APORTE.length);

exports.firmarAporteWompi = onCall({ secrets: [WOMPI_INTEGRIDAD], enforceAppCheck: false }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Inicie sesión para hacer su aporte.");
  if (req.auth.token.email_verified !== true) throw new HttpsError("failed-precondition", "Confirme primero su correo.");
  const id = String((req.data && req.data.aporte) || "");
  if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new HttpsError("invalid-argument", "Aporte no válido.");
  const sa = await db.collection("aportes").doc(id).get();
  if (!sa.exists) throw new HttpsError("not-found", "El aporte no existe.");
  const a = sa.data();
  if (a.uid !== req.auth.uid) throw new HttpsError("permission-denied", "El aporte no es suyo.");
  if (a.estado !== "pendiente") throw new HttpsError("failed-precondition", "El aporte ya fue resuelto.");
  if (!Number.isInteger(a.valor) || a.valor < APORTE_MINIMO || a.valor > APORTE_MAXIMO || a.moneda !== "COP")
    throw new HttpsError("failed-precondition", "El valor del aporte no es válido.");
  const referencia = PREFIJO_APORTE + id;
  const centavos = a.valor * 100;
  return { referencia, centavos, moneda: "COP", firma: sha256(referencia + centavos + "COP" + WOMPI_INTEGRIDAD.value()) };
});

/**
 * Marca un aporte como aprobado, rechazado o en revisión con el resultado de la pasarela. Idempotente.
 * No lee ni escribe licencias ni pedidos; si se aprueba, suma el valor al crédito de fundador de la cuenta.
 */
async function resolverAporte(aporteId, pago) {
  const ref = db.collection("aportes").doc(String(aporteId));
  const cfgCreditos = await leerConfigCreditos(); // WEB-069: créditos extendidos, apagados hasta que Juan los fije
  const resultado = await db.runTransaction(async (tx) => {
    const sa = await tx.get(ref);
    if (!sa.exists) return "aporte inexistente";
    const a = sa.data();
    if (a.estado !== "pendiente") return "ya resuelto (" + a.estado + ")";
    const lecCred = await leerParaAbonar(db, tx, a.uid);
    const comun = { pasarela: pago.pasarela, transaccion: String(pago.transaccion || ""), resuelto: FieldValue.serverTimestamp() };
    if (!pago.aprobado) { tx.update(ref, Object.assign({ estado: "rechazado" }, comun)); return "rechazado"; }
    if (Number(pago.valor) !== a.valor || pago.moneda !== "COP") {
      tx.update(ref, Object.assign({ estado: "revisar", motivo: "El valor confirmado no coincide con el aporte" }, comun));
      return "revisar";
    }
    // Crédito de fundador (Juan, 02/01/2027): el 100 % del aporte aprobado queda como crédito abonable a una
    // licencia cuando TRAMA salga, y la cuenta lleva el sello de fundador. No se toca licencias/{uid}.
    tx.set(db.collection("creditos").doc(a.uid), {
      total: FieldValue.increment(a.valor), moneda: "COP", fundador: true,
      aportes: FieldValue.increment(1), actualizado: FieldValue.serverTimestamp()
    }, { merge: true });
    escribirAbono(db, tx, a.uid, lecCred, { motivo: "aporte", pesos: a.valor, ref: ref.id }, cfgCreditos, FieldValue);
    tx.update(ref, Object.assign({ estado: "aprobado" }, comun));
    return "aprobado";
  });
  logger.info("Aporte " + aporteId + ": " + resultado, { pasarela: pago.pasarela, transaccion: pago.transaccion });
  return resultado;
}

// ---------------------------------------------------------------- Sistema de créditos (WEB-069, 02/01/2027)
// Orden de registro: al crearse usuarios/{uid}, Firebase le asigna su número (1, 2, 3…) en registros/{uid}.
// Sirve para la prioridad de los primeros 100; el bono solo se abona si Juan activó y fijó la cifra en
// creditos.json. La base está en São Paulo: el disparador va en su misma región.
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const ADMIN_CREDITOS = "jucarcapu@gmail.com"; // debe coincidir con admin() de firestore.rules

async function registrarOrden(uid) {
  const cfg = await leerConfigCreditos();
  const refCont = db.collection("contadores").doc("registros");
  const refReg = db.collection("registros").doc(uid);
  return db.runTransaction(async (tx) => {
    const [sc, sr] = await Promise.all([tx.get(refCont), tx.get(refReg)]);
    if (sr.exists) return sr.data().orden;
    const lecCred = await leerParaAbonar(db, tx, uid);
    const orden = (sc.exists ? Number(sc.data().total) || 0 : 0) + 1;
    tx.set(refCont, { total: orden }, { merge: true });
    tx.set(refReg, { orden, creado: FieldValue.serverTimestamp() });
    escribirAbono(db, tx, uid, lecCred, { motivo: "primeros", orden, ref: "registro-" + orden }, cfg, FieldValue);
    return orden;
  });
}

exports.ordenDeRegistro = onDocumentCreated({ document: "usuarios/{uid}", region: "southamerica-east1" }, async (ev) => {
  const orden = await registrarOrden(ev.params.uid);
  logger.info("Registro " + ev.params.uid + ": número " + orden);
});

// El administrador abona créditos por uso, pruebas, observaciones o ideas aceptadas. Con el sistema apagado o la
// cifra por definir, responde que aún no está disponible y no escribe nada.
exports.otorgarCreditos = onCall({ enforceAppCheck: false }, async (req) => {
  if (!req.auth || req.auth.token.email !== ADMIN_CREDITOS || req.auth.token.email_verified !== true)
    throw new HttpsError("permission-denied", "Solo el administrador otorga créditos.");
  const d = req.data || {};
  const uid = String(d.uid || "");
  const motivo = String(d.motivo || "");
  if (!/^[A-Za-z0-9]{10,40}$/.test(uid)) throw new HttpsError("invalid-argument", "Cuenta no válida.");
  if (!["uso", "prueba", "observacion", "idea"].includes(motivo)) throw new HttpsError("invalid-argument", "Motivo no válido.");
  const cfg = await leerConfigCreditos();
  const ev = { motivo, dias: Number(d.dias) || 0, ref: String(d.ref || "").slice(0, 80) };
  const { valor, motivoNo } = calcularCreditos(cfg, ev);
  if (valor === null) throw new HttpsError("failed-precondition", "El sistema de créditos todavía no está disponible (" + motivoNo + ").");
  const abonado = await db.runTransaction(async (tx) => {
    const lec = await leerParaAbonar(db, tx, uid);
    return escribirAbono(db, tx, uid, lec, ev, cfg, FieldValue);
  });
  return { abonado };
});

// Solo para los bancos de prueba (nunca se activa al desplegar).
if (process.env.FUNCIONES_PRUEBA === "1") module.exports._pruebas = { registrarOrden, resolverAporte, resolverPedido };
