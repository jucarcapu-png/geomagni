// GEOMAGNI · avisos por correo y administración de cuentas (WEB-054, WEB-053, WEB-056).
//
// Los correos NO se envían desde aquí: cada aviso se deja como documento en la colección «mail»,
// con el formato de la extensión oficial de Firebase «Trigger Email from Firestore»
// (firestore-send-email), que es la que los envía por SMTP. Así el código no guarda contraseñas de
// correo y el remitente se cambia en la extensión sin volver a publicar funciones. Un documento por
// destinatario, para que nadie vea los correos de los demás.
//
// Todo esto necesita la facturación activa (plan Blaze): las funciones con disparadores de
// Firestore, el Admin SDK y la extensión de correo no corren en el plan gratuito.
// Publicación: ver FIREBASE.md, sección «Avisos por correo y cuentas».

const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const logger = require("firebase-functions/logger");
const { onDocumentCreated, onDocumentWritten, onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const T = require("./avisos-texto");

// La base de datos está en São Paulo (FIREBASE.md): los disparadores de Firestore deben estar en su misma
// región. Lo demás hereda las opciones globales de costo mínimo fijadas en index.js.
const REGION_BD = "southamerica-east1";

// Administrador del sitio: el mismo correo que usan firestore.rules (función admin()) y cuenta.js.
const ADMIN_SITIO = "jucarcapu@gmail.com";

const db = () => getFirestore();

async function encolar(destinos, mensaje, origen) {
  if (!destinos.length) return 0;
  const lote = db().batch();
  destinos.forEach((to) => lote.set(db().collection("mail").doc(), {
    to: [to], message: mensaje, origen, creado: FieldValue.serverTimestamp() }));
  await lote.commit();
  return destinos.length;
}

// ---------------------------------------------------------------- WEB-054: avisos del proyecto

// Documento nuevo en una carpeta: avisa a quienes están en esa carpeta (no a todo el proyecto, porque
// la carpeta decide quién ve qué) y reciben avisos, menos a quien lo subió.
exports.avisarDocumentoNuevo = onDocumentCreated({ document: "proyectos/{pid}/carpetas/{fid}/documentos/{did}", region: REGION_BD }, async (ev) => {
  const doc = ev.data && ev.data.data();
  if (!doc) return;
  const { pid, fid } = ev.params;
  const [sp, sc] = await Promise.all([db().doc(`proyectos/${pid}`).get(), db().doc(`proyectos/${pid}/carpetas/${fid}`).get()]);
  if (!sp.exists || !sc.exists) return;
  const proyecto = sp.data(), carpeta = sc.data();
  const n = await encolar(T.destinatarios(proyecto, carpeta.correos, doc.subidoPor),
    T.correoDocumento({ proyecto, carpeta, doc }), { tipo: "documento", pid, fid, did: ev.params.did });
  logger.info(`Documento nuevo en ${pid}/${fid}: ${n} aviso(s)`);
});

// Incidencia asignada: avisa al responsable cuando lo nombran o cambia, si no es quien la asignó.
exports.avisarIncidencia = onDocumentWritten({ document: "proyectos/{pid}/incidencias/{iid}", region: REGION_BD }, async (ev) => {
  const antes = ev.data && ev.data.before.exists ? ev.data.before.data() : null;
  const despues = ev.data && ev.data.after.exists ? ev.data.after.data() : null;
  if (!despues || !despues.responsable) return;
  const resp = T.minus(despues.responsable);
  if (antes && T.minus(antes.responsable) === resp) return;
  const sp = await db().doc(`proyectos/${ev.params.pid}`).get();
  if (!sp.exists) return;
  const proyecto = sp.data();
  const quien = despues.actualizadoPor || despues.creadoPor;
  const n = await encolar(T.destinatarios(proyecto, [resp], quien),
    T.correoIncidencia({ proyecto, inc: despues }), { tipo: "incidencia", pid: ev.params.pid, iid: ev.params.iid });
  logger.info(`Incidencia ${ev.params.pid}/${ev.params.iid} asignada: ${n} aviso(s)`);
});

// Invitación: a quien entra al proyecto se le avisa una vez, aunque todavía no tenga cuenta. No mira
// la casilla de avisos, porque la persona aún no ha podido decidir nada: es el aviso de que existe.
exports.avisarInvitacion = onDocumentUpdated({ document: "proyectos/{pid}", region: REGION_BD }, async (ev) => {
  const antes = ev.data.before.data(), despues = ev.data.after.data();
  const nuevos = T.nuevosMiembros(antes, despues);
  if (!nuevos.length) return;
  const lote = db().batch();
  nuevos.forEach((c) => lote.set(db().collection("mail").doc(), {
    to: [c], message: T.correoInvitacion({ proyecto: despues, correo: c }),
    origen: { tipo: "invitacion", pid: ev.params.pid }, creado: FieldValue.serverTimestamp() }));
  await lote.commit();
  logger.info(`Proyecto ${ev.params.pid}: ${nuevos.length} invitación(es)`);
});

// ---------------------------------------------------------------- WEB-053: bloquear y eliminar cuentas

function soloAdmin(req) {
  if (!req.auth || req.auth.token.email !== ADMIN_SITIO || req.auth.token.email_verified !== true)
    throw new HttpsError("permission-denied", "Solo el administrador del sitio puede hacer esto.");
}

// accion: "bloquear" (no puede entrar y se cierran sus sesiones), "desbloquear" o "eliminar" (borra la
// cuenta de acceso; su ficha queda marcada como eliminada para el registro). Cada acción deja una
// línea en «auditoria», que solo lee el administrador.
exports.administrarCuenta = onCall(async (req) => {
  soloAdmin(req);
  const uid = String((req.data && req.data.uid) || "");
  const accion = String((req.data && req.data.accion) || "");
  if (!/^[A-Za-z0-9]{10,128}$/.test(uid)) throw new HttpsError("invalid-argument", "Cuenta no válida.");
  if (!["bloquear", "desbloquear", "eliminar"].includes(accion)) throw new HttpsError("invalid-argument", "Acción no válida.");
  if (uid === req.auth.uid) throw new HttpsError("failed-precondition", "No puede aplicarse esta acción a su propia cuenta.");
  const auth = getAuth();
  let correo = "";
  try { correo = (await auth.getUser(uid)).email || ""; }
  catch (e) { if (e.code !== "auth/user-not-found") throw e; }
  const ficha = db().doc(`usuarios/${uid}`);
  if (accion === "bloquear") {
    await auth.updateUser(uid, { disabled: true });
    await auth.revokeRefreshTokens(uid);
    await ficha.set({ bloqueado: true }, { merge: true });
  } else if (accion === "desbloquear") {
    await auth.updateUser(uid, { disabled: false });
    await ficha.set({ bloqueado: false }, { merge: true });
  } else {
    if (correo) await auth.deleteUser(uid);
    await ficha.set({ eliminado: true, bloqueado: true }, { merge: true });
  }
  await db().collection("auditoria").add({ accion, uid, correo, por: req.auth.token.email, fecha: FieldValue.serverTimestamp() });
  logger.info(`Cuenta ${uid}: ${accion}`);
  return { ok: true, accion };
});

// ---------------------------------------------------------------- WEB-056: cerrar sesión a distancia

// Firebase no permite cerrar la sesión de UN aparato: revocar la credencial cierra todas las sesiones
// de la cuenta a la vez. Por eso la orden es «cerrar la sesión en todos sus dispositivos»; si trae
// un dispositivo, además lo retira de la lista. Quien la pide vuelve a ingresar después.
exports.cerrarSesiones = onCall(async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Inicie sesión primero.");
  const uid = req.auth.uid;
  const did = String((req.data && req.data.dispositivo) || "");
  if (did) {
    if (!/^[A-Za-z0-9]{10,40}$/.test(did)) throw new HttpsError("invalid-argument", "Dispositivo no válido.");
    await db().doc(`usuarios/${uid}/dispositivos/${did}`).delete();
  }
  await getAuth().revokeRefreshTokens(uid);
  logger.info(`Cuenta ${uid}: sesiones cerradas${did ? " y dispositivo retirado" : ""}`);
  return { ok: true };
});
