// GEOMAGNI · cuentas de usuario y licencias de TRAMA (Firebase Authentication + Firestore)
// Guía de configuración: FIREBASE.md

import { filasCompras, resumenCompras, resumenEquipos, resumenLicencia, htmlComprobante, fechaLarga,
         filasAportes, creditoDe, resumenComprasYAportes, vistaCreditos } from "./cuenta-compras.js";

// ================= CONFIGURACIÓN =================
// Pegue aquí la configuración web de su proyecto Firebase
// (Consola de Firebase › Configuración del proyecto › Tus apps › SDK de Firebase › Configuración).
// Estos valores identifican el proyecto y pueden ser públicos; la seguridad la dan las reglas de firestore.rules.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyC82TKGq1keu-hpFquCLjNoxI9GxhXT0dY",
  authDomain: "usuarios-geomagni.firebaseapp.com",
  projectId: "usuarios-geomagni",
  // Activar cuando Storage esté configurado y los instaladores subidos:
  // storageBucket: "usuarios-geomagni.firebasestorage.app",
  storageBucket: "",
  appId: "1:1008376057828:web:a7d38ebc53b046322741f1"
};
// App Check (WEB-027): pegue aquí la «clave del sitio» de reCAPTCHA v3 registrada en Firebase › App Check.
// Vacía = App Check apagado. Activar la aplicación obligatoria en la consola solo después de ver métricas «verificadas».
// Firebase ya no admite reCAPTCHA v3 clásico (07/11/2026): la clave es de Fraud Defense / reCAPTCHA Enterprise.
const RECAPTCHA_CLAVE = "6Lf10xQuAAAAAPl1nDAUSsdT9myNfJoxF5W4ivJ5";
// Descarga de TRAMA (WEB-030): false hasta el lanzamiento de la beta. El archivo se muestra, pero no se descarga.
// Al lanzarla, cambiar a true y publicar storage.rules con la lectura de «instaladores» habilitada.
const DESCARGA_HABILITADA = false;
const DIAS_PRUEBA = 7;
// Archivos de TRAMA en Firebase Storage (carpeta «instaladores»). Solo se entregan con licencia vigente (storage.rules).
const INSTALADORES = [
  { ruta: "instaladores/Instalar-TRAMA-1.5.703.exe", texto: "Descargar instalador", detalle: "Windows 10/11 · 46,5 MB" },
  { ruta: "instaladores/TRAMA-1.5.703-portable.zip", texto: "Descargar versión portátil", detalle: "Sin instalar · 46,4 MB" },
  { ruta: "instaladores/TRAMA-complemento-Revit.zip", texto: "Descargar complemento para Revit", detalle: "Requiere Revit instalado (probado con 2023)" }
];
// Dominios aceptados para la licencia estudiantil (correo institucional).
const CORREO_ACADEMICO = /\.edu(\.[a-z]{2})?$/i;
// Proveedores de correo personal: nunca valen para la licencia estudiantil.
const CORREO_PERSONAL = /@(gmail|googlemail|hotmail|outlook|live|msn|yahoo|ymail|icloud|me|mac|aol|proton|protonmail|gmx|zoho|yandex|mail)\./i;
// Pasarela de pagos (PAG-001). Mientras «iniciar» sea null los botones dicen «Pago en línea próximamente».
// Al elegir la pasarela se completa esta función: recibe el pedido ya guardado en Firestore
// ({ id, plan, nombre, periodo, valor, moneda, correo }) y lleva al cliente a pagar con «id» como referencia.
// La licencia la crea Firebase (functions/index.js) cuando la pasarela confirma el pago.
// Wompi (Bancolombia): llave PÚBLICA de Wompi › Desarrolladores (pub_test_… en pruebas, pub_prod_… en producción).
// Vacía = pago apagado. La llave de integridad y el secreto de eventos NUNCA van aquí: se guardan como
// secretos de Firebase (WOMPI_INTEGRIDAD, WOMPI_EVENTOS) y los usa functions/index.js.
// Producción (PAG-001, 02/01/2027, después de aprobar las pruebas: profesional mensual pagado, empresa
// mensual rechazado). Esta es la llave pública de producción de Wompi, comprobada el 17/11/2026 en el servicio
// público de Wompi (responde «Geomagni SAS», NIT 902113610). Si Juan la cambia en Wompi, se reemplaza aquí.
// Para volver a pruebas: pub_test_q7aN7krVPU2UYHIAi2FmRX7j2HnKUp9f (y los secretos de prueba en Firebase).
const WOMPI_LLAVE_PUBLICA = "pub_prod_jaYz8U2QJ0nXej0OBZo3zoY2RlTULxWf";
const PASARELA = { nombre: "Wompi", iniciar: WOMPI_LLAVE_PUBLICA ? iniciarWompi : null };
// Administrador del sitio (debe coincidir con la función admin() de firestore.rules).
const ADMIN_CORREO = "jucarcapu@gmail.com";
// Pruebas de pagos (opción A del usuario, 18/11/2026): mientras sea true, solo el administrador ve el
// botón de compra activo (y Firebase solo firma sus pedidos). Al pasar a producción: false.
// Producción (02/01/2027): compra abierta a todos.
const PAGOS_SOLO_ADMIN = false;
// =================================================

const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const configurado = !!(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

const ERRORES = {
  "auth/email-already-in-use": "Ya existe una cuenta con ese correo. Inicie sesión o recupere su contraseña.",
  "auth/invalid-email": "El correo no es válido.",
  "auth/weak-password": "La contraseña debe tener al menos 8 caracteres.",
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/wrong-password": "Correo o contraseña incorrectos.",
  "auth/user-not-found": "Correo o contraseña incorrectos.",
  "auth/too-many-requests": "Demasiados intentos. Espere unos minutos e inténtelo de nuevo.",
  "auth/network-request-failed": "Sin conexión. Revise su internet.",
  // WEB-048: entrar con Google.
  "auth/popup-closed-by-user": "Cerró la ventana de Google antes de terminar. Vuelva a intentarlo.",
  "auth/cancelled-popup-request": "Se abrió otra ventana de Google. Cierre las demás e inténtelo de nuevo.",
  "auth/popup-blocked": "Su navegador bloqueó la ventana de Google. Permita las ventanas emergentes de este sitio e inténtelo de nuevo.",
  "auth/operation-not-allowed": "Entrar con Google todavía no está habilitado en este sitio. Use su correo y contraseña, o escríbanos.",
  "auth/unauthorized-domain": "Este dominio aún no está autorizado para entrar con Google. Use su correo y contraseña, o escríbanos.",
  "auth/account-exists-with-different-credential": "Ya hay una cuenta con ese correo creada con contraseña. Entre con su correo y contraseña.",
  "permission-denied": "La solicitud no cumple las condiciones de la licencia."
};
const mensajeError = (e) => ERRORES[e && e.code] || "No fue posible completar la operación. Inténtelo de nuevo.";

function avisar(form, texto, clase) {
  const n = $(".formulario__nota", form) || $("#estadoCuenta");
  if (!n) return;
  n.textContent = texto;
  n.className = (n.id === "estadoCuenta" ? "" : "formulario__nota") + (clase ? " " + clase : "");
}
function ocupado(form, si) { $$("button", form).forEach((b) => (b.disabled = si)); }

function validar(form) {
  let primero = null;
  const correo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  $$("[required]", form).forEach((c) => {
    let malo = c.type === "checkbox" ? !c.checked : c.type === "email" ? !correo.test(c.value.trim()) : !c.value.trim();
    if (!malo && c.name === "clave" && c.value.length < 8) malo = true;
    if (!malo && c.name === "clave2") malo = c.value !== form.clave.value;
    c.classList.toggle("invalido", malo);
    c.setAttribute("aria-invalid", malo ? "true" : "false");
    if (malo && !primero) primero = c;
  });
  if (primero) {
    const t = primero.type === "checkbox"
      ? (primero.name === "terminos" ? "Debe aceptar los términos y condiciones de uso." : "Debe aceptar la política de tratamiento de datos.")
      : primero.name === "clave" ? "La contraseña debe tener al menos 8 caracteres."
      : primero.name === "clave2" ? "Las contraseñas no coinciden." : "Revise los campos marcados.";
    avisar(form, t, "error");
    primero.focus();
    return false;
  }
  return true;
}

// Fecha de vencimiento de una licencia (misma regla que aplica TRAMA)
export function vencimiento(lic) {
  if (lic.tipo === "pago") return lic.vence && lic.vence.toDate ? lic.vence.toDate() : new Date(lic.vence);
  const creado = lic.creado && lic.creado.toDate ? lic.creado.toDate() : new Date(lic.creado);
  if (lic.tipo === "estudiante") {
    const ini = lic.inicio.toDate ? lic.inicio.toDate() : new Date(lic.inicio);
    const v = new Date(ini);
    v.setFullYear(v.getFullYear() + Number(lic.duracionAnios));
    return v;
  }
  return new Date(creado.getTime() + DIAS_PRUEBA * 86400000);
}

function sinConfigurar() {
  $$("[data-cuenta]").forEach((el) => (el.hidden = el.dataset.cuenta !== "pronto"));
}

async function iniciar() {
  if (!configurado) { sinConfigurar(); return; }
  const [{ initializeApp }, A, F] = await Promise.all([
    import(SDK + "firebase-app.js"), import(SDK + "firebase-auth.js"), import(SDK + "firebase-firestore.js")
  ]);
  const app = initializeApp(FIREBASE_CONFIG);
  if (RECAPTCHA_CLAVE) {
    try {
      const C = await import(SDK + "firebase-app-check.js");
      C.initializeAppCheck(app, { provider: new C.ReCaptchaEnterpriseProvider(RECAPTCHA_CLAVE), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn("App Check no disponible", e); }
  }
  const auth = A.getAuth(app);
  auth.languageCode = "es";
  const db = F.getFirestore(app);
  sesion = { app, auth, db, F };
  // Otras páginas privadas (planos.js, WEB-035) usan la misma sesión.
  window.geomagniSesion = sesion;
  window.dispatchEvent(new CustomEvent("geomagni-sesion", { detail: sesion }));

  // La lista publica de ideas no depende del resto del arranque (WEB-044).
  pintarIdeas();

  // Formularios de contacto, postulación y lista de interesados (WEB-010, WEB-014).
  // Los lee solo el administrador (firestore.rules, colección «mensajes»).
  const CAMPOS_MENSAJE = ["nombre", "correo", "telefono", "organizacion", "servicio", "area", "plan", "mensaje"];
  window.geomagniGuardarMensaje = (tipo, asunto, datos) => {
    const m = { tipo, asunto: String(asunto).slice(0, 160), pagina: location.pathname.split("/").pop() || "index.html",
                estado: "nuevo", creado: F.serverTimestamp() };
    CAMPOS_MENSAJE.forEach((k) => { if (datos[k]) m[k] = String(datos[k]).slice(0, k === "mensaje" ? 4000 : 200); });
    if (m.correo) m.correo = m.correo.toLowerCase();
    return F.addDoc(F.collection(db, "mensajes"), m);
  };
  const urlCuenta = new URL("cuenta.html", location.href).href;

  // ---------- Inscripción ----------
  const fIns = $("#formInscripcion");
  if (fIns) {
    const esEst = () => fIns.perfil.value === "estudiante";
    const bloqueEst = $("#bloqueEstudiante");
    const actualizar = () => {
      bloqueEst.hidden = !esEst();
      $$("input, select", bloqueEst).forEach((c) => (c.required = esEst()));
      $("#ayudaCorreo").textContent = esEst()
        ? "Use su correo institucional (termina en .edu o .edu.co): así validamos que es estudiante."
        : "Le enviaremos un enlace para confirmarlo.";
    };
    $$('[name="perfil"]', fIns).forEach((r) => r.addEventListener("change", actualizar));
    if (new URLSearchParams(location.search).get("perfil") === "estudiante") fIns.perfil.value = "estudiante";
    actualizar();

    fIns.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validar(fIns)) return;
      const d = Object.fromEntries(new FormData(fIns));
      if (d.sitio_web) { avisar(fIns, "Creando su cuenta…"); return; } // WEB-022: campo trampa
      d.correo = d.correo.trim().toLowerCase();
      if (esEst()) {
        if (CORREO_PERSONAL.test(d.correo)) { avisar(fIns, "Como estudiante no puede inscribirse con un correo personal. Use el correo institucional que le asignó su universidad (.edu o .edu.co).", "error"); fIns.correo.focus(); return; }
        if (!CORREO_ACADEMICO.test(d.correo)) { avisar(fIns, "Para la licencia estudiantil use su correo institucional (.edu o .edu.co).", "error"); fIns.correo.focus(); return; }
        const fin = new Date(d.inicio); fin.setFullYear(fin.getFullYear() + Number(d.duracion));
        if (fin <= new Date()) { avisar(fIns, "Según la fecha de inicio y la duración, la carrera ya terminó.", "error"); return; }
      }
      ocupado(fIns, true);
      avisar(fIns, "Creando su cuenta…");
      try {
        const { user } = await A.createUserWithEmailAndPassword(auth, d.correo, d.clave);
        await A.updateProfile(user, { displayName: d.nombre.trim() });
        const perfil = {
          nombre: d.nombre.trim(), correo: d.correo, empresa: (d.empresa || "").trim(), cargo: (d.cargo || "").trim(),
          telefono: (d.telefono || "").trim(), pais: d.pais.trim(), ciudad: d.ciudad.trim(), perfil: d.perfil,
          creado: F.serverTimestamp()
        };
        if (esEst()) Object.assign(perfil, {
          universidad: d.universidad.trim(), programa: d.programa.trim(),
          inicio: F.Timestamp.fromDate(new Date(d.inicio + "T00:00:00")), duracionAnios: Number(d.duracion)
        });
        await F.setDoc(F.doc(db, "usuarios", user.uid), perfil);
        await A.sendEmailVerification(user, { url: urlCuenta });
        location.href = "cuenta.html?nueva=1";
      } catch (err) {
        avisar(fIns, mensajeError(err), "error");
        ocupado(fIns, false);
      }
    });
  }

  // ---------- WEB-056: dispositivos autorizados ----------
  // Cada quien decide desde que aparatos quiere ver su informacion. El codigo de seis cifras se
  // escribe en el aparato; hasta que su dueño lo confirma aqui, el dispositivo queda pendiente.
  // El QR y el enlace por correo no estan: el correo exige facturacion y el QR, otra libreria.
  const TIPOS_DISP = { computador: "Computador", celular: "Celular", tableta: "Tableta" };

  // ---------- WEB-068: secciones plegables de «Mi cuenta» ----------
  // Cada sección recuerda en este navegador si se dejó abierta o cerrada. La licencia empieza abierta;
  // «Mis compras» se abre sola al volver de la pasarela de pago.
  const ABIERTAS_POR_DEFECTO = { licencia: true };
  $$("details.plegable[data-plegable]").forEach((d) => {
    const clave = "geomagni.plegable." + d.dataset.plegable;
    let guardado = null;
    try { guardado = localStorage.getItem(clave); } catch (e) { /* sin almacenamiento */ }
    d.open = guardado === null ? !!ABIERTAS_POR_DEFECTO[d.dataset.plegable] : guardado === "1";
    if (d.dataset.plegable === "compras" && new URLSearchParams(location.search).get("pago")) d.open = true;
    d.addEventListener("toggle", () => { try { localStorage.setItem(clave, d.open ? "1" : "0"); } catch (e) { /* sin almacenamiento */ } });
  });
  const resumen = (id, texto) => { const el = $("#" + id); if (el) el.textContent = texto; };
  const conteoEquipos = { trama: 0, autorizados: 0, pendientes: 0 };
  const pintarResumenEquipos = () => resumen("resumenEquipos", resumenEquipos(conteoEquipos.trama, conteoEquipos.autorizados, conteoEquipos.pendientes));

  // «+ Añadir» abre el formulario en una ventana pequeña, en vez de ocupar la página.
  const dlgDisp = $("#dialogoDispositivo");
  const abrirDisp = $("#abrirAnadirDisp");
  if (dlgDisp && abrirDisp) {
    abrirDisp.addEventListener("click", () => {
      if (typeof dlgDisp.showModal === "function") dlgDisp.showModal(); else dlgDisp.setAttribute("open", "");
      const n = $("#dispNombre"); if (n) n.focus();
    });
    dlgDisp.addEventListener("click", (e) => {
      if (e.target.closest("[data-cerrar-disp]") || e.target === dlgDisp) cerrarDialogoDisp();
    });
  }
  function cerrarDialogoDisp() {
    if (!dlgDisp) return;
    if (typeof dlgDisp.close === "function") dlgDisp.close(); else dlgDisp.removeAttribute("open");
  }

  async function pintarDispositivos(uid) {
    const caja = $("#listaDispositivos");
    if (!caja) return;
    try {
      const r = await F.getDocs(F.collection(db, "usuarios", uid, "dispositivos"));
      const lista = r.docs.map((d) => Object.assign({ id: d.id }, d.data()))
        .sort((a, b) => (b.creado && b.creado.toMillis ? b.creado.toMillis() : 0) - (a.creado && a.creado.toMillis ? a.creado.toMillis() : 0));
      conteoEquipos.autorizados = lista.filter((d) => d.estado === "autorizado").length;
      conteoEquipos.pendientes = lista.filter((d) => d.estado !== "autorizado").length;
      pintarResumenEquipos();
      caja.innerHTML = lista.length ? `<ul class="lista-equipos">${lista.map((d) => `
        <li><span><strong>${esc(d.nombre)}</strong> · ${esc(TIPOS_DISP[d.tipo] || d.tipo)}<br>
          <small>${d.estado === "autorizado" ? "Autorizado" : "Pendiente · código " + esc(d.codigo)}</small></span>
          <span class="lista-equipos__acciones">
            ${d.estado === "pendiente" ? `<button class="boton-texto disp-confirmar" data-id="${esc(d.id)}" type="button">Ya lo escribí</button>` : ""}
            <button class="boton-texto disp-quitar" data-id="${esc(d.id)}" type="button">Retirar</button>
          </span></li>`).join("")}</ul>`
        : '<p class="ayuda">Todavía no ha autorizado ningún dispositivo. Use «+ Añadir».</p>';
    } catch (err) { caja.innerHTML = "<p>No se pudieron leer sus dispositivos.</p>"; }
  }

  const fDisp = $("#formDispositivo");
  if (fDisp) {
    fDisp.addEventListener("submit", async (e) => {
      e.preventDefault();
      const user = auth.currentUser;
      if (!user) return;
      const nombre = fDisp.nombre.value.trim().slice(0, 60);
      if (nombre.length < 2) { avisar(fDisp, "Escriba cómo llama a ese dispositivo.", "error"); return; }
      ocupado(fDisp, true);
      try {
        // Seis cifras al azar, con ceros a la izquierda si hacen falta.
        const codigo = String(Math.floor(Math.random() * 1000000)).padStart(6, "0");
        await F.addDoc(F.collection(db, "usuarios", user.uid, "dispositivos"), {
          nombre, tipo: fDisp.tipo.value, codigo, estado: "pendiente", creado: F.serverTimestamp() });
        fDisp.reset();
        cerrarDialogoDisp();
        await pintarDispositivos(user.uid);
        const est = $("#estadoCuenta");
        if (est) est.textContent = "Dispositivo registrado. Escriba en el aparato el código que aparece en «Equipos conectados» y pulse «Ya lo escribí».";
      } catch (err) { avisar(fDisp, mensajeError(err), "error"); }
      ocupado(fDisp, false);
    });
  }
  const cajaDisp = $("#listaDispositivos");
  if (cajaDisp) cajaDisp.addEventListener("click", async (e) => {
    const b = e.target.closest(".disp-confirmar, .disp-quitar");
    if (!b) return;
    const user = auth.currentUser;
    if (!user) return;
    const ref = F.doc(db, "usuarios", user.uid, "dispositivos", b.dataset.id);
    b.disabled = true;
    try {
      if (b.classList.contains("disp-confirmar")) {
        await F.updateDoc(ref, { estado: "autorizado", autorizado: F.serverTimestamp() });
      } else {
        await F.deleteDoc(ref);
      }
      await pintarDispositivos(user.uid);
    } catch (err) { b.disabled = false; }
  });

  // ---------- WEB-048: entrar o inscribirse con Google ----------
  // Una sola puerta para los dos formularios. Si es la primera vez, se crea la ficha con lo que
  // Google entrega —nombre y correo— y el resto queda en blanco para completarlo en «Mi cuenta».
  // El perfil nace como «profesional»: la licencia de estudiante pide correo institucional y
  // fechas, que Google no da, así que esa sigue yendo por el formulario largo.
  async function entrarConGoogle(form, destino) {
    ocupado(form, true);
    avisar(form, "Abriendo la ventana de Google…");
    try {
      const prov = new A.GoogleAuthProvider();
      prov.setCustomParameters({ prompt: "select_account" });
      const { user } = await A.signInWithPopup(auth, prov);
      const correo = (user.email || "").trim().toLowerCase();
      if (!correo) throw { code: "auth/invalid-email" };
      const ref = F.doc(db, "usuarios", user.uid);
      const ficha = await F.getDoc(ref);
      if (!ficha.exists()) {
        let nombre = (user.displayName || "").trim().slice(0, 120);
        if (nombre.length < 2) nombre = correo.split("@")[0].slice(0, 120);
        if (nombre.length < 2) nombre = "Usuario";
        await F.setDoc(ref, { nombre, correo, empresa: "", cargo: "", telefono: "", pais: "", ciudad: "",
                              perfil: "profesional", creado: F.serverTimestamp() });
      }
      const volver = new URLSearchParams(location.search).get("volver");
      location.href = volver === "planes" ? "planes.html" : volver === "planos" ? "planos.html"
        : volver === "admin" ? "admin.html" : (destino || "cuenta.html");
    } catch (err) {
      avisar(form, mensajeError(err), "error");
      ocupado(form, false);
    }
  }
  const bIng = $("#googleIngresar"), fIngG = $("#formIngresar");
  if (bIng && fIngG) bIng.addEventListener("click", () => entrarConGoogle(fIngG));
  const bIns = $("#googleInscripcion"), fInsG = $("#formInscripcion");
  if (bIns && fInsG) bIns.addEventListener("click", () => entrarConGoogle(fInsG, "cuenta.html?nueva=1"));

  // ---------- Inicio de sesión ----------
  const fIng = $("#formIngresar");
  if (fIng) {
    fIng.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validar(fIng)) return;
      ocupado(fIng, true);
      avisar(fIng, "Ingresando…");
      try {
        await A.signInWithEmailAndPassword(auth, fIng.correo.value.trim(), fIng.clave.value);
        const volver = new URLSearchParams(location.search).get("volver");
        location.href = volver === "planes" ? "planes.html" : volver === "planos" ? "planos.html" : volver === "admin" ? "admin.html" : "cuenta.html";
      } catch (err) { avisar(fIng, mensajeError(err), "error"); ocupado(fIng, false); }
    });
    const olvido = $("#olvideClave");
    if (olvido) olvido.addEventListener("click", async () => {
      const c = fIng.correo.value.trim();
      if (!c) { avisar(fIng, "Escriba su correo y vuelva a pulsar «Olvidé mi contraseña».", "error"); fIng.correo.focus(); return; }
      try { await A.sendPasswordResetEmail(auth, c, { url: new URL("ingresar.html", location.href).href }); }
      catch (err) { /* no revelar si la cuenta existe */ }
      avisar(fIng, "Si el correo está inscrito, recibirá un enlace para crear una contraseña nueva.", "exito");
    });
  }

  // ---------- Panel de la cuenta ----------
  const panel = $("#panelCuenta");
  A.onAuthStateChanged(auth, async (user) => {
    $$("[data-cuenta]").forEach((el) => (el.hidden = el.dataset.cuenta !== (user ? "dentro" : "fuera")));
    $$(".enlace-cuenta").forEach((a) => (a.textContent = user ? "Mi cuenta" : "Ingresar"));
    if (PRECIOS && $(".planes")) pintarPlanes();
    window.geomagniUsuario = user || null;
    window.dispatchEvent(new CustomEvent("geomagni-usuario", { detail: user }));
    if (user && $("#panelAdmin")) { await panelAdmin(user); return; }
    if (!panel || !user) return;
    $("#cuentaNombre").textContent = user.displayName || user.email;
    $("#cuentaCorreo").textContent = user.email;
    const est = $("#estadoCuenta");

    if (!user.emailVerified) {
      $("#bloqueVerificar").hidden = false;
      $("#bloqueLicencia").hidden = true;
      if (new URLSearchParams(location.search).get("nueva")) est.textContent = "Cuenta creada. Le enviamos un correo para confirmar su dirección.";
      return;
    }
    $("#bloqueVerificar").hidden = true;
    $("#bloqueLicencia").hidden = false;
    await avisoAporte(user);
    await pintarDispositivos(user.uid);
    await pintarLicencia(user);
    await bloqueSugerencias(user);
  });

  // ---------- Sugerencias, ideas y quejas (WEB-044) ----------
  // Escribir exige cuenta con correo confirmado. El autor pide que se publique o la deja privada.
  // Decision del usuario (31/12/2026): ninguna sale a la pagina sin que el la apruebe antes, asi que
  // se guarda con publica en falso y pidePublica con lo que pidio el autor; aprobarla pone publica en
  // cierto desde la bandeja. Aun asi, TODO lo que escribe una persona se pinta con textContent, nunca
  // como HTML: la revision es de contenido, no de seguridad.
  const PERFIL_NOMBRE = { profesional: "Profesional", empresa: "Empresa", estudiante: "Estudiante" };
  const TIPO_NOMBRE = { idea: "Idea", sugerencia: "Sugerencia", queja: "Queja" };
  const PRODUCTO_NOMBRE = { trama: "TRAMA", servicios: "Servicios de ingeniería",
                            sitio: "El sitio web", ninguno: "Ninguno en particular" };

  function firma(d) {
    const partes = [];
    if (d.cargo) partes.push(d.cargo);
    if (d.empresa) partes.push(d.empresa);
    if (!partes.length) partes.push(PERFIL_NOMBRE[d.perfil] || "Profesional");
    return partes.join(" · ");
  }

  function tarjetaIdea(d, propia) {
    const art = document.createElement("article");
    art.className = "idea" + (propia ? " idea--propia" : "");
    const cab = document.createElement("div");
    cab.className = "idea__cab";
    const tipo = document.createElement("span");
    tipo.className = "idea__tipo idea__tipo--" + d.tipo;
    tipo.textContent = TIPO_NOMBRE[d.tipo] || "Idea";
    const quien = document.createElement("strong");
    quien.textContent = d.nombre || "Alguien";
    const rol = document.createElement("span");
    rol.className = "idea__rol";
    rol.textContent = firma(d);
    cab.append(tipo, quien, rol);
    if (d.producto && d.producto !== "ninguno") {
      const pr = document.createElement("span");
      pr.className = "idea__producto";
      pr.textContent = PRODUCTO_NOMBRE[d.producto] || d.producto;
      cab.append(pr);
    }
    // Sin publicar: o espera la aprobacion, o el autor la dejo privada. Las de antes del
    // cambio no tienen pidePublica y eran privadas.
    if (!d.publica) {
      const marca = document.createElement("span");
      marca.className = d.pidePublica ? "idea__revision" : "idea__privada";
      marca.textContent = d.pidePublica ? "En revisión" : "Privada";
      cab.append(marca);
    }
    const txt = document.createElement("p");
    txt.className = "idea__texto";
    txt.textContent = d.texto;
    art.append(cab, txt);
    if (d.respondida && d.respuesta) {
      const res = document.createElement("p");
      res.className = "idea__respuesta";
      const et = document.createElement("strong");
      et.textContent = "GEOMAGNI: ";
      res.append(et, document.createTextNode(d.respuesta));
      art.append(res);
    }
    return art;
  }

  function porFecha(a, b) {
    const x = a.creada && a.creada.seconds ? a.creada.seconds : 0;
    const y = b.creada && b.creada.seconds ? b.creada.seconds : 0;
    return y - x;
  }

  // Lista publica de ideas (ideas.html). No exige sesion.
  async function pintarIdeas() {
    const lista = $("#listaIdeas");
    if (!lista) return;
    try {
      // Sin orderBy a proposito: un where de igualdad mas un orden pediria indice
      // compuesto en Firestore. Se ordena aqui, que con este volumen sobra.
      const q = F.query(F.collection(db, "sugerencias"), F.where("publica", "==", true), F.limit(80));
      const docs = [];
      (await F.getDocs(q)).forEach((s) => docs.push(s.data()));
      lista.textContent = "";
      if (!docs.length) {
        const p = document.createElement("p");
        p.className = "nota-centro";
        p.textContent = "Todavía no hay ideas publicadas. La suya puede ser la primera.";
        lista.append(p);
        return;
      }
      docs.sort(porFecha).forEach((d) => lista.append(tarjetaIdea(d, false)));
    } catch (e) {
      lista.textContent = "";
      const p = document.createElement("p");
      p.className = "nota-centro";
      p.textContent = "No fue posible cargar las ideas en este momento.";
      lista.append(p);
    }
  }

  async function misSugerencias(user) {
    const caja = $("#misSugerencias");
    if (!caja) return;
    try {
      const q = F.query(F.collection(db, "sugerencias"), F.where("uid", "==", user.uid), F.limit(50));
      const docs = [];
      (await F.getDocs(q)).forEach((s) => docs.push(s.data()));
      caja.textContent = "";
      resumen("resumenIdeas", !docs.length ? "Sin enviar" : docs.length === 1 ? "1 enviada" : docs.length + " enviadas");
      if (!docs.length) {
        const p = document.createElement("p");
        p.className = "nota";
        p.textContent = "Aún no nos ha escrito nada.";
        caja.append(p);
        return;
      }
      docs.sort(porFecha).forEach((d) => caja.append(tarjetaIdea(d, true)));
    } catch (e) { /* la lista es un extra: si falla, el formulario sigue sirviendo */ }
  }

  async function bloqueSugerencias(user) {
    const caja = $("#bloqueSugerencias");
    const form = $("#formSugerencia");
    if (!caja || !form) return;
    caja.hidden = false;
    let quien = { nombre: user.displayName || user.email, cargo: "", empresa: "", perfil: "profesional" };
    try {
      const d = await F.getDoc(F.doc(db, "usuarios", user.uid));
      if (d.exists()) {
        const u = d.data();
        quien = { nombre: u.nombre || quien.nombre, cargo: u.cargo || "", empresa: u.empresa || "",
                  perfil: u.perfil || "profesional" };
      }
    } catch (e) { /* si no se puede leer el perfil, se firma con lo que da la sesión */ }

    if (!form.dataset.listo) {
      form.dataset.listo = "1";
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const texto = $("#sugTexto", form).value.trim();
        if (texto.length < 10) { avisar(form, "Escriba al menos diez caracteres.", "error"); return; }
        if (texto.length > 2000) { avisar(form, "El texto no puede pasar de 2000 caracteres.", "error"); return; }
        ocupado(form, true);
        try {
          await F.addDoc(F.collection(db, "sugerencias"), {
            uid: user.uid, nombre: quien.nombre, cargo: quien.cargo, empresa: quien.empresa,
            perfil: quien.perfil, tipo: $("#sugTipo", form).value,
            producto: $("#sugProducto", form).value, texto: texto,
            publica: false, pidePublica: $("#sugPublica", form).checked, creada: F.serverTimestamp(),
            respuesta: "", respondida: false
          });
          const pidio = $("#sugPublica", form).checked;
          form.reset();
          avisar(form, pidio
            ? "Gracias. La revisamos y, si la aprobamos, saldrá en Ideas con su nombre."
            : "Gracias. Nos llega solo a nosotros; la leemos y le respondemos.", "exito");
          await misSugerencias(user);
        } catch (e) {
          avisar(form, mensajeError(e), "error");
        } finally { ocupado(form, false); }
      });
    }
    await misSugerencias(user);
  }

  // ---------- Panel de administración (WEB-012) ----------
  // La seguridad la dan las reglas de Firestore (función admin()); aquí solo se arma la vista.
  async function panelAdmin(user) {
    const est = $("#estadoAdmin");
    if (user.email !== ADMIN_CORREO || !user.emailVerified) { est.textContent = "Esta página es solo para el administrador del sitio."; return; }
    let datos;
    try {
      const leerTodo = async (c) => (await F.getDocs(F.collection(db, c))).docs.map((d) => Object.assign({ id: d.id }, d.data()));
      const [usuarios, licencias, equipos, pedidos, mensajes, sugerencias, proyectos] = await Promise.all(
        ["usuarios", "licencias", "equipos", "pedidos", "mensajes", "sugerencias", "proyectos"].map(leerTodo));
      const porId = (l) => Object.fromEntries(l.map((x) => [x.id, x]));
      datos = { usuarios, lic: porId(licencias), eq: porId(equipos), pedidos, mensajes, sugerencias, proyectos };
    } catch (err) {
      est.textContent = "No se pudieron leer los datos. Revise que las reglas de Firestore con la función admin() estén publicadas.";
      est.className = "error";
      return;
    }
    est.textContent = "";
    $("#contenidoAdmin").hidden = false;
    const fecha = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "");
    const hoy = new Date();
    const vigentes = datos.usuarios.filter((u) => datos.lic[u.id] && vencimiento(datos.lic[u.id]) > hoy).length;
    const nuevos = datos.mensajes.filter((m) => m.estado === "nuevo").length;
    const sinResponder = datos.sugerencias.filter((s) => !s.respondida).length;
    // Quien pidio que se publicara su idea y espera la aprobacion (WEB-044).
    const porAprobar = datos.sugerencias.filter((s) => s.pidePublica && !s.publica).length;
    // WEB-053: cuantos administran un proyecto, que no es lo mismo que cuantos estan inscritos.
    const administradores = new Set();
    datos.proyectos.forEach((p) => (p.admins || []).forEach((c) => administradores.add(c)));
    $("#cifrasAdmin").innerHTML = [["Inscritos", datos.usuarios.length], ["Licencias vigentes", vigentes],
      ["Proyectos", datos.proyectos.length], ["Administradores", administradores.size],
      ["Mensajes nuevos", nuevos], ["Ideas por aprobar", porAprobar], ["Ideas sin responder", sinResponder],
      ["Compras", datos.pedidos.length]]
      .map(([t, n]) => `<div><strong>${n}</strong><span>${t}</span></div>`).join("");
    let vista = "inscritos";
    const pintar = () => {
      const q = $("#buscarAdmin").value.trim().toLowerCase();
      const coincide = (...v) => !q || v.join(" ").toLowerCase().includes(q);
      const caja = $("#vistaAdmin");
      if (vista === "inscritos") {
        const filas = datos.usuarios.filter((u) => coincide(u.nombre, u.correo, u.ciudad, u.pais, u.empresa))
          .sort((a, b) => (b.creado ? b.creado.toMillis() : 0) - (a.creado ? a.creado.toMillis() : 0));
        caja.innerHTML = filas.length ? `<div class="tabla-envoltura"><table class="tabla tabla--admin"><thead><tr>
          <th>Inscrito</th><th>Perfil</th><th>Licencia</th><th>Equipos</th><th>Asignar licencia de cortesía</th></tr></thead><tbody>
          ${filas.map((u) => {
            const l = datos.lic[u.id], e = datos.eq[u.id];
            const v = l ? vencimiento(l) : null;
            const tipo = !l ? "Sin licencia" : l.tipo === "pago" ? "Plan " + nombrePlan(l.plan) : l.tipo === "estudiante" ? "Estudiantil" : "Prueba";
            const nEq = e && e.huellas ? e.huellas.split(";").length : 0;
            const sugerida = new Date(Math.max(hoy, v || 0) + 30 * 86400000).toISOString().slice(0, 10);
            return `<tr><td><strong>${esc(u.nombre)}</strong><br><small>${esc(u.correo)} · ${esc(u.ciudad)}, ${esc(u.pais)} · ${fecha(u.creado)}</small></td>
              <td>${esc(u.perfil)}${u.empresa ? "<br><small>" + esc(u.empresa) + "</small>" : ""}${u.universidad ? "<br><small>" + esc(u.universidad) + "</small>" : ""}</td>
              <td>${tipo}${v ? `<br><small class="${v > hoy ? "" : "vencida"}">${v > hoy ? "Vence" : "Venció"} el ${v.toLocaleDateString("es-CO")}</small>` : ""}</td>
              <td>${nEq} de ${l && l.equipos ? l.equipos : 1}<br><small>${e && e.nombres ? esc(e.nombres.split(";").join(", ")) : ""}</small></td>
              <td><div class="admin-acciones" data-uid="${u.id}">
                <input type="date" value="${sugerida}" aria-label="Nuevo vencimiento">
                <select aria-label="Equipos">${[1, 2, 3, 5, 10].map((n) => `<option ${n === (l && l.equipos ? l.equipos : 1) ? "selected" : ""}>${n}</option>`).join("")}</select>
                <button class="boton boton--morado admin-asignar" type="button">Asignar</button>
                ${l && v > hoy ? '<button class="boton-texto admin-desactivar" type="button">Desactivar</button>' : ""}
              </div></td></tr>`;
          }).join("")}</tbody></table></div>` : '<p class="ayuda">No hay inscritos que coincidan.</p>';
      } else if (vista === "proyectos") {
        vistaProyectos(caja, coincide);
      } else if (vista === "mensajes") {
        const filas = datos.mensajes.filter((m) => coincide(m.nombre, m.correo, m.asunto, m.mensaje, m.tipo))
          .sort((a, b) => (b.creado ? b.creado.toMillis() : 0) - (a.creado ? a.creado.toMillis() : 0));
        const tipos = { contacto: "Contacto", postulacion: "Postulación", interes: "Interesado" };
        caja.innerHTML = filas.length ? `<ul class="lista-equipos">${filas.map((m) => `<li><span>
          <strong>${tipos[m.tipo] || esc(m.tipo)} · ${esc(m.nombre)}</strong>
          <small>${fecha(m.creado)} · <a href="mailto:${esc(m.correo)}">${esc(m.correo)}</a>${m.telefono ? " · " + esc(m.telefono) : ""}${m.plan ? " · plan " + esc(m.plan) : ""}${m.organizacion ? " · " + esc(m.organizacion) : ""}</small>
          <small>${esc(m.asunto)}</small>${m.mensaje ? `<p style="margin:6px 0 0">${esc(m.mensaje)}</p>` : ""}</span>
          ${m.estado === "nuevo" ? `<button class="boton boton--contorno-oscuro admin-atendido" type="button" data-id="${m.id}">Marcar atendido</button>` : '<span class="insignia insignia--morada">Atendido</span>'}</li>`).join("")}</ul>`
          : '<p class="ayuda">No hay mensajes.</p>';
      } else if (vista === "sugerencias") {
        const TN = { idea: "Idea", sugerencia: "Sugerencia", queja: "Queja" };
        const PN = { trama: "TRAMA", servicios: "Servicios", sitio: "Sitio web", ninguno: "Ninguno" };
        const filas = datos.sugerencias.filter((s) => coincide(s.nombre, s.texto, s.tipo, s.producto, s.cargo, s.empresa))
          .sort((a, b) => (b.creada ? b.creada.toMillis() : 0) - (a.creada ? a.creada.toMillis() : 0));
        caja.innerHTML = filas.length ? `<ul class="lista-equipos">${filas.map((s) => `<li><span>
          <strong>${TN[s.tipo] || esc(s.tipo)} · ${esc(s.nombre)}</strong>
          <small>${fecha(s.creada)} · ${esc([s.cargo, s.empresa].filter(Boolean).join(" · ") || "—")} · sobre ${PN[s.producto] || "—"} · ${s.publica ? "publicada" : (s.pidePublica ? "pidió publicarse" : "privada")}</small>
          <p style="margin:6px 0 0">${esc(s.texto)}</p>
          ${s.respondida && s.respuesta ? `<p class="idea__respuesta" style="margin:8px 0 0">${esc(s.respuesta)}</p>` : ""}
          <details style="margin-top:8px"><summary>${s.respondida ? "Cambiar la respuesta" : "Responder"}</summary>
            <textarea class="admin-respuesta" data-id="${s.id}" rows="3" maxlength="2000" style="width:100%;margin-top:6px">${esc(s.respuesta || "")}</textarea>
            <button class="boton boton--morado admin-responder" type="button" data-id="${s.id}">Guardar respuesta</button>
          </details></span>
          <button class="boton ${s.publica ? "boton--contorno-oscuro" : "boton--morado"} admin-publica" type="button" data-id="${s.id}">${s.publica ? "Quitar de Ideas" : (s.pidePublica ? "Aprobar y publicar" : "Publicar en Ideas")}</button>
          </li>`).join("")}</ul>`
          : '<p class="ayuda">Todavía nadie ha escrito.</p>';
      } else if (vista === "visitas") {
        caja.innerHTML = '<p class="ayuda">Cargando visitas…</p>';
        pintarVisitas(caja);
      } else {
        const filas = datos.pedidos.filter((p) => coincide(p.correo, p.plan, p.estado))
          .sort((a, b) => (b.creado ? b.creado.toMillis() : 0) - (a.creado ? a.creado.toMillis() : 0));
        caja.innerHTML = filas.length ? `<ul class="lista-equipos">${filas.map((p) => `<li><span><strong>${esc(p.correo)} · Plan ${esc(nombrePlan(p.plan))} ${esc(p.periodo)}</strong>
          <small>${fecha(p.creado)} · ${pesos(p.valor)} ${esc(p.moneda)} · Pedido ${esc(p.id.slice(0, 8).toUpperCase())}</small></span>
          <span class="insignia ${p.estado === "aprobado" ? "insignia--morada" : "insignia--naranja"}">${esc(p.estado)}</span></li>`).join("")}</ul>`
          : '<p class="ayuda">Todavía no hay compras.</p>';
      }
    };
    // Visitas de los últimos 30 días (WEB-024), agrupadas en el navegador.
    let visitas = null;
    async function pintarVisitas(caja) {
      try {
        if (!visitas) {
          const desde = F.Timestamp.fromDate(new Date(Date.now() - 30 * 86400000));
          const s = await F.getDocs(F.query(F.collection(db, "visitas"), F.where("creado", ">=", desde)));
          visitas = s.docs.map((d) => d.data());
        }
      } catch (err) { caja.innerHTML = '<p class="ayuda">No se pudieron leer las visitas. Revise que las reglas de «visitas» estén publicadas.</p>'; return; }
      if (vista !== "visitas") return;
      const contar = (campo) => Object.entries(visitas.reduce((m, v) => { const k = v[campo] || "(directo)"; m[k] = (m[k] || 0) + 1; return m; }, {}))
        .sort((a, b) => b[1] - a[1]);
      const barras = (lista, max) => lista.slice(0, 12).map(([k, n]) =>
        `<li><span class="barra__nombre">${esc(k)}</span><span class="barra"><span style="width:${Math.max(4, 100 * n / max)}%"></span></span><b>${n}</b></li>`).join("");
      const dias = contar("dia").sort((a, b) => a[0] < b[0] ? 1 : -1);
      const paginas = contar("pagina"), origenes = contar("origen"), disp = contar("dispositivo");
      const max = (l) => Math.max(1, ...l.map((x) => x[1]));
      caja.innerHTML = !visitas.length ? '<p class="ayuda">Todavía no hay visitas registradas en los últimos 30 días.</p>' : `
        <p><strong>${visitas.length}</strong> páginas vistas en los últimos 30 días · ${disp.map(([k, n]) => esc(k) + " " + Math.round(100 * n / visitas.length) + " %").join(" · ")}</p>
        <div class="visitas-grid">
          <div><h3>Por día</h3><ul class="barras">${barras(dias, max(dias))}</ul></div>
          <div><h3>Páginas</h3><ul class="barras">${barras(paginas, max(paginas))}</ul></div>
          <div><h3>De dónde llegan</h3><ul class="barras">${barras(origenes, max(origenes))}</ul></div>
        </div>`;
    }

    // WEB-053: la ficha de cada proyecto. GEOMAGNI ve quien lo administra, quien lo coordina y quien
    // esta dentro con su rol y su cargo. Es solo lectura: desde aqui no se toca ningun proyecto.
    const vistaProyectos = (caja, coincide) => {
      const ROL = { patrocinador: "Patrocinador", coordinador: "Coordinador", equipo: "Equipo", interesado: "Interesado",
                    dueno: "Dueño", residente: "Residente", ejecutor: "Ejecutor", disenador: "Diseñador" };
      const filas = datos.proyectos
        .filter((p) => coincide(p.nombre, p.propietarioCorreo, (p.correos || []).join(" "), p.coordinador))
        .sort((a, b) => (b.creado ? b.creado.toMillis() : 0) - (a.creado ? a.creado.toMillis() : 0));
      caja.innerHTML = filas.length ? `<div class="tabla-envoltura"><table class="tabla tabla--admin"><thead><tr>
        <th>Proyecto</th><th>Quién lo administra</th><th>Coordinador</th><th>Miembros</th><th>Modelo de roles</th></tr></thead><tbody>
        ${filas.map((p) => {
          const miembros = (p.correos || []).map((c) => {
            const rol = (p.roles || {})[c] || (c === p.propietarioCorreo ? "patrocinador" : "equipo");
            const cargo = (p.cargos || {})[c];
            return `${esc(c)} — ${esc(ROL[rol] || rol)}${cargo ? " · " + esc(cargo) : ""}`;
          });
          return `<tr>
            <td><strong>${esc(p.nombre)}</strong><br><small>${esc(p.descripcion || "")}</small><br><small>${fecha(p.creado)}</small></td>
            <td>${(p.admins || []).map(esc).join("<br>")}<br><small>Propietario: ${esc(p.propietarioCorreo || "")}</small></td>
            <td>${p.coordinador ? esc(p.coordinador) : "<small>Sin coordinador</small>"}</td>
            <td>${(p.correos || []).length}
              <details><summary>Ver la ficha</summary><small>${miembros.join("<br>")}</small></details></td>
            <td>${(p.versionRoles || 1) === 2 ? "Actual (PMI)" : "Anterior"}</td></tr>`;
        }).join("")}</tbody></table></div>
        <p class="ayuda">Bloquear o eliminar una cuenta exige una función con el Admin SDK y la facturación activa del proyecto; todavía no está disponible.</p>`
        : '<p class="ayuda">No hay proyectos que coincidan.</p>';
    };

    $$("[data-admin]").forEach((b) => b.addEventListener("click", () => {
      vista = b.dataset.admin;
      $$("[data-admin]").forEach((o) => o.setAttribute("aria-selected", o === b ? "true" : "false"));
      pintar();
    }));
    $("#buscarAdmin").addEventListener("input", () => { if (vista !== "visitas") pintar(); });
    $("#vistaAdmin").addEventListener("click", async (ev) => {
      const b = ev.target.closest("button");
      if (!b) return;
      if (b.classList.contains("admin-responder")) {
        const ta = $(`.admin-respuesta[data-id="${b.dataset.id}"]`);
        const texto = ta ? ta.value.trim().slice(0, 2000) : "";
        b.disabled = true;
        try {
          await F.updateDoc(F.doc(db, "sugerencias", b.dataset.id), { respuesta: texto, respondida: texto.length > 0 });
          const s = datos.sugerencias.find((x) => x.id === b.dataset.id);
          s.respuesta = texto; s.respondida = texto.length > 0;
          pintar();
        } catch (err) { b.disabled = false; alert("No se pudo guardar la respuesta: " + mensajeError(err)); }
        return;
      }
      if (b.classList.contains("admin-publica")) {
        const s = datos.sugerencias.find((x) => x.id === b.dataset.id);
        if (s.publica && !confirm("¿Quitar esta idea de la página pública? Dejará de verla cualquiera.")) return;
        b.disabled = true;
        try { await F.updateDoc(F.doc(db, "sugerencias", b.dataset.id), { publica: !s.publica });
              s.publica = !s.publica; pintar(); }
        catch (err) { b.disabled = false; alert("No se pudo cambiar: " + mensajeError(err)); }
        return;
      }
      if (b.classList.contains("admin-atendido")) {
        b.disabled = true;
        try { await F.updateDoc(F.doc(db, "mensajes", b.dataset.id), { estado: "atendido" });
              datos.mensajes.find((m) => m.id === b.dataset.id).estado = "atendido"; pintar(); }
        catch (err) { b.disabled = false; alert("No se pudo actualizar el mensaje."); }
        return;
      }
      const caja = b.closest(".admin-acciones");
      if (!caja) return;
      const uid = caja.dataset.uid, u = datos.usuarios.find((x) => x.id === uid);
      const desactivar = b.classList.contains("admin-desactivar");
      const vence = desactivar ? new Date() : new Date($("input", caja).value + "T23:59:59-05:00");
      const equipos = Number($("select", caja).value);
      if (!desactivar && !(vence > new Date())) { alert("Elija una fecha futura."); return; }
      const texto = desactivar ? `¿Desactivar la licencia de ${u.nombre}? TRAMA se cerrará en su próxima verificación.`
        : `¿Asignar a ${u.nombre} una licencia de cortesía hasta el ${vence.toLocaleDateString("es-CO")} con ${equipos} equipo(s)? Reemplaza su licencia actual.`;
      if (!confirm(texto)) return;
      b.disabled = true;
      const lic = { tipo: "pago", plan: "cortesia", periodo: "manual", equipos, vence: F.Timestamp.fromDate(vence),
                    creado: F.serverTimestamp(), pedido: "admin" };
      try { await F.setDoc(F.doc(db, "licencias", uid), lic); datos.lic[uid] = Object.assign({}, lic, { vence: F.Timestamp.fromDate(vence) }); pintar(); }
      catch (err) { b.disabled = false; alert("No se pudo guardar la licencia: " + mensajeError(err)); }
    });
    pintar();
  }

  async function pintarLicencia(user) {
    const caja = $("#licencia");
    const [snapU, snapL] = await Promise.all([F.getDoc(F.doc(db, "usuarios", user.uid)), F.getDoc(F.doc(db, "licencias", user.uid))]);
    const u = snapU.exists() ? snapU.data() : {};
    if (!snapL.exists()) {
      const est = u.perfil === "estudiante";
      caja.innerHTML = `<p>Su correo está confirmado. Active su licencia ${est ? "estudiantil" : "de prueba de " + DIAS_PRUEBA + " días"}.</p>
        <button class="boton boton--naranja" id="activarLicencia" type="button">Activar licencia ${est ? "estudiantil" : "de prueba"}</button>`;
      $("#activarLicencia").addEventListener("click", () => activar(user, u));
      resumen("resumenLicencia", resumenLicencia(null));
      // WEB-068: sin licencia también se ven los equipos y las compras (antes «Mis compras» quedaba oculta).
      conteoEquipos.trama = 0; pintarResumenEquipos();
      const eq = $("#equiposCuenta");
      if (eq) eq.innerHTML = '<p class="ayuda">Active una licencia para usar TRAMA en sus equipos.</p>';
      await pintarCompras(user, null);
      return;
    }
    const l = snapL.data();
    const vence = vencimiento(l), hoy = new Date();
    const dias = Math.ceil((vence - hoy) / 86400000);
    const vigente = dias > 0;
    caja.innerHTML = `
      <div class="licencia ${vigente ? "" : "licencia--vencida"}">
        <div><span class="insignia ${vigente ? "insignia--morada" : "insignia--naranja"}">${vigente ? "Vigente" : "Vencida"}</span>
          <h3>${l.tipo === "pago" ? "Plan " + esc(nombrePlan(l.plan)) : l.tipo === "estudiante" ? "Licencia estudiantil" : "Licencia de prueba"} de TRAMA</h3>
          <p>${vigente ? "Vence el " + vence.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" }) + " · quedan " + dias + " días" : "Venció el " + vence.toLocaleDateString("es-CO")}</p>
          ${l.tipo === "estudiante" && u.universidad ? "<p>" + esc(u.programa) + " · " + esc(u.universidad) + "</p>" : ""}</div>
        <dl><dt>Cuenta para TRAMA</dt><dd>${esc(user.email)}</dd><dt>Código de licencia</dt><dd class="codigo">${user.uid.slice(0, 4).toUpperCase()}-${user.uid.slice(4, 8).toUpperCase()}-${user.uid.slice(8, 12).toUpperCase()}</dd></dl>
      </div>
      ${vigente
        ? `<h3>Descargar TRAMA</h3><div class="botones-descarga">${INSTALADORES.map((f, i) =>
            (DESCARGA_HABILITADA
              ? `<button class="boton ${i ? "boton--contorno-oscuro" : "boton--morado"} descargar-trama" type="button" data-ruta="${f.ruta}">${f.texto}<small>${f.detalle}</small></button>`
              : `<button class="boton boton--bloqueado" type="button" disabled aria-disabled="true">${f.texto}<small>${f.detalle} · disponible con la beta</small></button>`)).join("")}</div>
           <p class="ayuda" id="estadoDescarga">${DESCARGA_HABILITADA ? "Al abrir TRAMA, inicie sesión con este correo y su contraseña." : "TRAMA está en etapa de pruebas: la descarga se habilitará con el lanzamiento de la versión beta. Le avisaremos a su correo."}</p>
`
        : `<p>Su licencia venció: ya no puede descargar ni usar TRAMA. ${l.tipo === "pago" ? "Renueve su plan" : "Conozca los planes"} para continuar.</p><a class="boton boton--naranja" href="planes.html">${l.tipo === "pago" ? "Renovar plan" : "Ver planes"}</a>`}
`;
    $$(".descargar-trama").forEach((b) => b.addEventListener("click", () => descargar(b)));
    resumen("resumenLicencia", resumenLicencia(l));
    await pintarEquipos(user, Number(l.equipos) || 1, vigente);
    await pintarCompras(user, Object.assign({ id: snapL.id }, l));
  }

  // Regreso desde Wompi después de un aporte voluntario (cuenta.html?aporte=<id>): aviso del resultado.
  async function avisoAporte(user, intento = 0) {
    const id = new URLSearchParams(location.search).get("aporte");
    const est = $("#estadoCuenta");
    if (!id || !est || !/^[A-Za-z0-9]{10,40}$/.test(id)) return;
    let a = null;
    try { const s = await F.getDoc(F.doc(db, "aportes", id)); a = s.exists() ? s.data() : null; } catch (e) { return; }
    if (!a || a.uid !== user.uid) return;
    const textos = { aprobado: "Recibimos su aporte voluntario de " + pesos(a.valor) + " COP. ¡Gracias por apoyar el desarrollo de TRAMA!",
                     rechazado: "El pago del aporte fue rechazado o cancelado. No se hizo ningún cobro.",
                     revisar: "Recibimos el pago de su aporte y lo estamos revisando.",
                     pendiente: "Estamos esperando la confirmación de Wompi de su aporte…" };
    est.textContent = textos[a.estado] || "";
    if (a.estado === "pendiente" && intento < 6) setTimeout(() => avisoAporte(user, intento + 1), 5000);
  }

  // Pedidos de la cuenta (PAG-001, ordenados en WEB-068). Solo los lee su dueño; los aprueba Firebase al
  // confirmarse el pago. Cada compra pagada da un comprobante de pago (no es factura electrónica).
  async function pintarCompras(user, lic) {
    const caja = $("#comprasCuenta");
    if (!caja) return;
    let pedidos = [];
    try {
      const s = await F.getDocs(F.query(F.collection(db, "pedidos"), F.where("uid", "==", user.uid)));
      pedidos = s.docs.map((d) => Object.assign({ id: d.id }, d.data()));
    } catch (err) { caja.innerHTML = '<p class="ayuda">No se pudo leer el historial de compras.</p>'; resumen("resumenCompras", ""); return; }
    const filas = filasCompras(pedidos, lic);
    // Aportes voluntarios y crédito de fundador (PAG-001): si no se pueden leer, la lista de compras sigue.
    let aportes = [], credito = creditoDe(null);
    try {
      const [sa, sc] = await Promise.all([F.getDocs(F.query(F.collection(db, "aportes"), F.where("uid", "==", user.uid))),
                                          F.getDoc(F.doc(db, "creditos", user.uid))]);
      aportes = filasAportes(sa.docs.map((d) => Object.assign({ id: d.id }, d.data())));
      credito = creditoDe(sc.exists() ? sc.data() : null);
    } catch (e) { /* sin aportes visibles */ }
    resumen("resumenCompras", resumenComprasYAportes(filas, aportes, credito));
    // WEB-069: créditos de uso. Con creditos.json apagado no se muestra ningún monto.
    let vc = null;
    try {
      const rc = await fetch("creditos.json", { cache: "no-store" });
      const cfg = rc.ok ? await rc.json() : null;
      if (cfg && cfg.activo === true) {
        const [dc, sm] = await Promise.all([F.getDoc(F.doc(db, "creditos", user.uid)), F.getDocs(F.collection(db, "creditos", user.uid, "movimientos"))]);
        vc = vistaCreditos(cfg, dc.exists() ? dc.data() : null, sm.docs.map((d) => d.data()));
      }
    } catch (e) { vc = null; }
    const bloqueCreditos = vc ? `<div class="aportes-cuenta">
        <h3>Mis créditos</h3>
        <p><strong>Saldo: ${vc.saldo.toLocaleString("es-CO")} ${esc(vc.unidad)}</strong></p>
        ${vc.movimientos.length ? `<ul class="lista-equipos">${vc.movimientos.map((m) => `<li><span><strong>${esc(m.motivo)} · +${m.valor.toLocaleString("es-CO")}</strong>
          <small>${m.fecha ? fechaLarga(m.fecha) : ""}${m.vence ? " · vence el " + fechaLarga(m.vence) : ""}</small></span></li>`).join("")}</ul>` : ""}
      </div>` : "";
    const bloqueAportes = aportes.length || credito.total ? `<div class="aportes-cuenta">
        <h3>${credito.fundador ? '<span class="insignia insignia--morada sello-fundador">Fundador</span> ' : ""}Aportes voluntarios</h3>
        <p><strong>Crédito disponible: ${pesos(credito.total)} COP</strong>, para abonar a una licencia de TRAMA cuando salga.</p>
        ${aportes.length ? `<ul class="lista-equipos">${aportes.map((a) => `<li><span><strong>Aporte de ${pesos(a.valor)} ${esc(a.moneda)}</strong>
          <small>${a.fecha ? "Hecho el " + fechaLarga(a.fecha) : ""}${a.recibido ? " · Recibido el " + fechaLarga(a.recibido) : ""} · Aporte ${esc(a.codigo)}</small></span>
          <span class="insignia ${a.suma ? "insignia--morada" : "insignia--naranja"}">${esc(a.estadoTexto)}</span></li>`).join("")}</ul>` : ""}
      </div>` : "";
    if (!filas.length) { caja.innerHTML = '<p class="ayuda">Todavía no ha comprado ningún plan. <a href="planes.html">Ver planes</a>.</p>' + bloqueAportes + bloqueCreditos; return; }
    const fechas = (f) => [f.pedido ? "Pedido el " + fechaLarga(f.pedido) : "", f.pagado ? "Pagado el " + fechaLarga(f.pagado) : "",
      f.corte ? "Vigente hasta el " + fechaLarga(f.corte) : ""].filter(Boolean).join(" · ");
    caja.innerHTML = `<ul class="lista-equipos lista-compras">${filas.map((f) => `<li class="compra compra--${esc(f.estado)}">
      <span><strong>Plan ${esc(nombrePlan(f.plan))} · ${f.periodo} · ${pesos(f.valor)} ${esc(f.moneda)}${f.prueba ? " · prueba" : ""}</strong>
        <small>${esc(fechas(f))} · Pedido ${esc(f.codigo)}</small>
        ${f.aviso ? `<small class="compra__aviso">${esc(f.aviso)}${f.estado === "pendiente" ? ' <a href="planes.html">Ir a Planes</a>' : ""}</small>` : ""}</span>
      <span class="lista-equipos__acciones">
        <span class="insignia ${f.estado === "aprobado" ? "insignia--morada" : "insignia--naranja"}">${esc(f.estadoTexto)}</span>
        ${f.comprobante ? `<button class="boton-texto descargar-comprobante" type="button" data-id="${esc(f.id)}">Comprobante</button>` : ""}
      </span></li>`).join("")}</ul>` + bloqueAportes + bloqueCreditos;
    $$(".descargar-comprobante", caja).forEach((b) => b.addEventListener("click", () => abrirComprobante(user, filas, pedidos, b.dataset.id)));
    // Regreso desde Wompi (cuenta.html?pago=<pedido>): aviso del resultado. Mientras siga pendiente,
    // se vuelve a consultar unas veces, porque el aviso de Wompi a Firebase puede tardar unos segundos.
    const vuelto = new URLSearchParams(location.search).get("pago");
    const p = vuelto && pedidos.find((x) => x.id === vuelto);
    if (p) {
      const textos = { aprobado: "Pago aprobado: su licencia ya está activa. Actualice la página para ver la nueva fecha de vencimiento.",
                       rechazado: "El pago fue rechazado o cancelado. Puede intentarlo de nuevo desde Planes.",
                       revisar: "Recibimos su pago y lo estamos revisando. Le escribiremos a su correo.",
                       pendiente: "Estamos esperando la confirmación de Wompi. Esta página se actualizará sola en unos segundos." };
      caja.insertAdjacentHTML("afterbegin", `<p class="nota-pago nota-pago--${esc(p.estado)}" role="status">${textos[p.estado] || ""}</p>`);
      let intentos = 0;
      try { intentos = Number(sessionStorage.getItem("intentosPago") || 0); } catch (e) { intentos = 6; }
      if (p.estado === "pendiente" && intentos < 6) {
        try { sessionStorage.setItem("intentosPago", String(intentos + 1)); } catch (e) { /* sin almacenamiento */ }
        setTimeout(() => pintarCompras(user, lic), 5000);
      } else {
        try { sessionStorage.removeItem("intentosPago"); } catch (e) { /* sin almacenamiento */ }
      }
    }
  }

  // Comprobante de pago: se abre en otra pestaña listo para imprimir o guardar como PDF. Si el navegador
  // no deja abrir la pestaña, se descarga como archivo.
  function abrirComprobante(user, filas, pedidos, id) {
    const f = filas.find((x) => x.id === id);
    if (!f) return;
    const p = pedidos.find((x) => x.id === id) || {};
    const html = htmlComprobante(f, { nombre: user.displayName || "", correo: user.email, nombrePlan: nombrePlan(f.plan),
      pasarela: p.pasarela || "", transaccion: p.transaccion || "" });
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const ventana = window.open(url, "_blank");
    if (!ventana) {
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "comprobante-geomagni-" + f.codigo + ".html";
      document.body.appendChild(enlace);
      enlace.click();
      enlace.parentNode.removeChild(enlace);
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  // Equipos donde la cuenta usa TRAMA (los registra el programa al iniciar sesión).
  async function pintarEquipos(user, cupo, vigente = true) {
    const caja = $("#equiposCuenta");
    if (!caja) return;
    const ref = F.doc(db, "equipos", user.uid);
    let d = { huellas: "", nombres: "", desde: "" };
    try { const s = await F.getDoc(ref); if (s.exists()) d = Object.assign(d, s.data()); }
    catch (err) { caja.innerHTML = '<p class="ayuda">No se pudo leer la lista de equipos.</p>'; return; }
    const lista = (t) => (t ? String(t).split(";") : []);
    const H = lista(d.huellas), N = lista(d.nombres), D = lista(d.desde);
    conteoEquipos.trama = H.length; pintarResumenEquipos();
    const limite = vigente ? `Su licencia permite usar TRAMA en ${cupo === 1 ? "un solo equipo" : cupo + " equipos"} a la vez.`
      : "Su licencia no está vigente: TRAMA no abre en estos equipos hasta que la renueve.";
    if (!H.length) {
      caja.innerHTML = `<p>Todavía no ha abierto TRAMA en ningún equipo. ${limite}</p>`;
      return;
    }
    caja.innerHTML = `<p class="ayuda">${limite} Si abre TRAMA en otro equipo, el programa le pedirá desconectar uno.</p>
      <ul class="lista-equipos">${H.map((h, i) => {
        const f = D[i] ? new Date(D[i]).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" }) : "";
        return `<li><span><strong>${esc(N[i] || "Equipo")}</strong>${f ? "<small>Conectado desde el " + f + "</small>" : ""}</span>
          <button class="boton boton--contorno-oscuro quitar-equipo" type="button" data-i="${i}">Desconectar</button></li>`;
      }).join("")}</ul>`;
    $$(".quitar-equipo", caja).forEach((b) => b.addEventListener("click", async () => {
      const i = Number(b.dataset.i);
      if (!confirm(`¿Desconectar «${N[i]}»? Ese equipo ya no podrá abrir TRAMA con esta cuenta hasta que vuelva a iniciar sesión.`)) return;
      b.disabled = true;
      const quitar = (arr) => arr.filter((_, j) => j !== i).join(";");
      try {
        await F.setDoc(ref, { huellas: quitar(H), nombres: quitar(N), desde: quitar(D) });
        await pintarEquipos(user, cupo);
      } catch (err) { b.disabled = false; alert("No fue posible desconectar el equipo. Inténtelo de nuevo."); }
    }));
  }

  async function descargar(boton) {
    const est = $("#estadoDescarga");
    if (!DESCARGA_HABILITADA || !FIREBASE_CONFIG.storageBucket) { est.textContent = "La descarga se habilitará muy pronto. Le avisaremos a su correo."; return; }
    boton.disabled = true;
    est.textContent = "Preparando la descarga…";
    try {
      const S = await import(SDK + "firebase-storage.js");
      const url = await S.getDownloadURL(S.ref(S.getStorage(app), boton.dataset.ruta));
      location.href = url;
      est.textContent = "La descarga comenzó. Al abrir TRAMA, inicie sesión con este correo y su contraseña.";
    } catch (err) {
      est.textContent = err && err.code === "storage/unauthorized"
        ? "Su licencia no está vigente o su correo no está confirmado."
        : "No fue posible iniciar la descarga. Inténtelo de nuevo en unos minutos.";
    } finally { boton.disabled = false; }
  }

  async function activar(user, u) {
    const est = $("#estadoCuenta");
    try {
      await user.getIdToken(true); // refresca «correo verificado» en el token
      const lic = { tipo: u.perfil === "estudiante" ? "estudiante" : "prueba", creado: F.serverTimestamp() };
      if (lic.tipo === "estudiante") Object.assign(lic, { inicio: u.inicio, duracionAnios: u.duracionAnios });
      await F.setDoc(F.doc(db, "licencias", user.uid), lic);
      est.textContent = "Licencia activada.";
      await pintarLicencia(user);
    } catch (err) { est.textContent = mensajeError(err); est.className = "error"; }
  }

  const reenviar = $("#reenviarVerificacion");
  if (reenviar) reenviar.addEventListener("click", async () => {
    try { await A.sendEmailVerification(auth.currentUser, { url: urlCuenta }); $("#estadoCuenta").textContent = "Le enviamos de nuevo el correo de confirmación."; }
    catch (err) { $("#estadoCuenta").textContent = mensajeError(err); }
  });
  const yaConfirme = $("#yaConfirme");
  if (yaConfirme) yaConfirme.addEventListener("click", async () => { await auth.currentUser.reload(); location.reload(); });
  $$(".cerrar-sesion").forEach((b) => b.addEventListener("click", async () => { await A.signOut(auth); location.href = "index.html"; }));
}

function esc(t) { return String(t || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ---------- Planes y compra (PAG-001) ----------
// Los precios salen de precios.json, la misma fuente con la que Firebase comprueba cada pago.
let PRECIOS = null, periodo = "mensual", sesion = null;
const pesos = (v) => "$" + Number(v || 0).toLocaleString("es-CO");
const nombrePlan = (c) => c === "cortesia" ? "de cortesía" : (PRECIOS && PRECIOS.planes[c] && PRECIOS.planes[c].nombre) || (c ? c.charAt(0).toUpperCase() + c.slice(1) : "");

async function planes() {
  try { PRECIOS = await (await fetch("precios.json", { cache: "no-cache" })).json(); } catch (err) { return; }
  if (!$(".planes")) return;
  $$(".conmutador button").forEach((b) => b.addEventListener("click", () => {
    periodo = b.dataset.periodo;
    $$(".conmutador button").forEach((o) => o.setAttribute("aria-pressed", o === b ? "true" : "false"));
    pintarPlanes();
  }));
  $$(".boton-pago").forEach((b) => b.addEventListener("click", () => comprar(b.dataset.plan, b)));
  prepararAporte();
  pintarPlanes();
}

function pintarPlanes() {
  $$(".plan").forEach((tarjeta) => {
    const b = $(".boton-pago", tarjeta);
    const p = b && PRECIOS.planes[b.dataset.plan];
    if (!p) return;
    const precio = $(".plan__precio", tarjeta), per = $(".plan__periodo", tarjeta);
    const eq = p.equipos === 1 ? "1 equipo" : p.equipos + " equipos";
    if (p.gratis) {
      precio.textContent = "Gratis";
      per.textContent = "Con correo institucional · " + eq;
      b.disabled = false; b.textContent = "Obtener licencia estudiantil";
      return;
    }
    precio.innerHTML = pesos(p[periodo]) + " <small>" + esc(PRECIOS.moneda) + "</small>";
    per.textContent = (periodo === "anual" ? "Por año" : "Por mes") + " · " + eq + (PRECIOS.muestra ? " · valor de muestra" : "");
    const activo = puedeComprar();
    b.disabled = !activo;
    b.textContent = activo ? (PAGOS_SOLO_ADMIN ? "Comprar (prueba)" : "Comprar") : "Pago en línea próximamente";
  });
}

function esAdmin() {
  const u = sesion && sesion.auth.currentUser;
  return !!(u && u.email === ADMIN_CORREO && u.emailVerified);
}

// Durante las pruebas solo compra el administrador; en producción, cualquiera si los precios son reales.
function puedeComprar() {
  if (!PASARELA.iniciar) return false;
  return PAGOS_SOLO_ADMIN ? esAdmin() : !PRECIOS.muestra;
}

async function comprar(plan, boton) {
  const p = PRECIOS && PRECIOS.planes[plan];
  const nota = $("#notaPago");
  if (!p) return;
  if (p.gratis) { location.href = "inscripcion.html?perfil=estudiante"; return; }
  if (!PASARELA.iniciar || (PRECIOS.muestra && !PAGOS_SOLO_ADMIN)) { nota.textContent = "El pago en línea todavía no está disponible."; return; }
  if (!sesion) { nota.textContent = "Cargando su sesión… vuelva a pulsar en un momento."; return; }
  const user = sesion.auth.currentUser;
  if (!user) { location.href = "ingresar.html?volver=planes"; return; }
  if (!user.emailVerified) { nota.textContent = "Confirme primero su correo desde «Mi cuenta» para poder comprar."; return; }
  if (!puedeComprar()) { nota.textContent = "El pago en línea todavía no está disponible."; return; }
  boton.disabled = true;
  nota.textContent = "Preparando su pedido…";
  try {
    const pedido = { uid: user.uid, correo: user.email, plan, periodo, valor: p[periodo], moneda: PRECIOS.moneda,
                     estado: "pendiente", creado: sesion.F.serverTimestamp() };
    const ref = await sesion.F.addDoc(sesion.F.collection(sesion.db, "pedidos"), pedido);
    await PASARELA.iniciar({ id: ref.id, plan, nombre: p.nombre, periodo, valor: p[periodo], moneda: PRECIOS.moneda, correo: user.email });
  } catch (err) {
    nota.textContent = "No fue posible iniciar el pago. Inténtelo de nuevo.";
    boton.disabled = false;
  }
}

// ---------- Aporte voluntario (PAG-001, 02/01/2027) ----------
// La persona elige el monto; se guarda aportes/{id} «pendiente» y Firebase (firmarAporteWompi) firma ese
// monto con la referencia «APORTE-<id>», distinta de las compras: el aviso de Wompi nunca crea una licencia
// con un aporte. Exige sesión con correo confirmado, igual que comprar (ver el relevo, apartado 30).
const APORTE_MINIMO = 10000, APORTE_MAXIMO = 5000000; // pesos; deben coincidir con firestore.rules y functions

function prepararAporte() {
  const f = $("#formAporte");
  if (!f || f.dataset.listo) return;
  f.dataset.listo = "1";
  const campo = $("#aporteValor", f);
  $$("[data-monto]", f).forEach((b) => b.addEventListener("click", () => {
    campo.value = b.dataset.monto;
    $$("[data-monto]", f).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  }));
  campo.addEventListener("input", () => $$("[data-monto]", f).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.monto === campo.value))));
  f.addEventListener("submit", (e) => { e.preventDefault(); aportar(Number(campo.value), $("#botonAportar", f)); });
}

async function aportar(valor, boton) {
  const nota = $("#notaAporte");
  if (!Number.isInteger(valor) || valor < APORTE_MINIMO || valor > APORTE_MAXIMO) {
    nota.textContent = "Escriba un valor entero entre " + pesos(APORTE_MINIMO) + " y " + pesos(APORTE_MAXIMO) + " pesos."; return;
  }
  if (!PASARELA.iniciar) { nota.textContent = "El pago en línea todavía no está disponible."; return; }
  if (!sesion) { nota.textContent = "Cargando su sesión… vuelva a pulsar en un momento."; return; }
  const user = sesion.auth.currentUser;
  if (!user) { location.href = "ingresar.html?volver=planes"; return; }
  if (!user.emailVerified) { nota.textContent = "Confirme primero su correo desde «Mi cuenta» para poder aportar."; return; }
  boton.disabled = true;
  nota.textContent = "Preparando su aporte…";
  try {
    const ref = await sesion.F.addDoc(sesion.F.collection(sesion.db, "aportes"),
      { uid: user.uid, correo: user.email, valor, moneda: "COP", estado: "pendiente", creado: sesion.F.serverTimestamp() });
    const Fn = await import(SDK + "firebase-functions.js");
    const { data } = await Fn.httpsCallable(Fn.getFunctions(sesion.app), "firmarAporteWompi")({ aporte: ref.id });
    const volver = new URL("cuenta.html?aporte=" + encodeURIComponent(ref.id), location.href).href;
    const q = [["public-key", WOMPI_LLAVE_PUBLICA], ["currency", data.moneda], ["amount-in-cents", data.centavos],
               ["reference", data.referencia], ["signature:integrity", data.firma], ["redirect-url", volver],
               ["customer-data:email", user.email]]
      .map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");
    location.href = "https://checkout.wompi.co/p/?" + q;
  } catch (err) {
    nota.textContent = "No fue posible iniciar el aporte. Inténtelo de nuevo.";
    boton.disabled = false;
  }
}

// Lleva al cliente al checkout de Wompi. El valor y la firma de integridad los calcula Firebase
// (firmarPagoWompi) a partir de precios.json: el navegador nunca decide cuánto se cobra.
async function iniciarWompi(p) {
  const Fn = await import(SDK + "firebase-functions.js");
  const firmar = Fn.httpsCallable(Fn.getFunctions(sesion.app), "firmarPagoWompi");
  const { data } = await firmar({ pedido: p.id });
  const volver = new URL("cuenta.html?pago=" + encodeURIComponent(p.id), location.href).href;
  const q = [["public-key", WOMPI_LLAVE_PUBLICA], ["currency", data.moneda], ["amount-in-cents", data.centavos],
             ["reference", p.id], ["signature:integrity", data.firma], ["redirect-url", volver],
             ["customer-data:email", p.correo]]
    .map(([k, v]) => k + "=" + encodeURIComponent(String(v))).join("&");
  location.href = "https://checkout.wompi.co/p/?" + q;
}

planes().then(() => { if (PRECIOS && $(".planes")) pintarPlanes(); });
iniciar().catch((e) => { console.error("GEOMAGNI: fallo al iniciar", e); sinConfigurar(); });
