// GEOMAGNI · visor de modelos de Revit con la cuenta de Autodesk de cada usuario.
//
// GEOMAGNI solo pone la puerta: cada visitante inicia sesión con SU cuenta de Autodesk y ve los
// modelos que ya tiene en Autodesk Docs / ACC / BIM 360, con sus propios permisos. No se sube ni se
// traduce nada: Autodesk ya prepara la vista de cada archivo para su propio visor, y aquí se reutiliza.
//
// Autodesk Platform Services (APS), sin servidor propio:
//   · Inicio de sesión de 3 patas con PKCE (aplicación de una sola página: sin secreto en el código).
//   · Data Management: la versión vigente del archivo (/items/{id}/tip).
//   · Viewer SDK: el visor 3D de Autodesk.
// Nada de esto cobra por llamada. Lo único de pago en APS (Model Derivative, la traducción) no se usa.
//
// Para activarlo hace falta registrar una aplicación en APS a nombre de GEOMAGNI y poner aquí su
// Client ID (ver REVIT_VISOR.md en el repositorio de gestión). Con el campo vacío, el visor avisa que
// falta configurarlo y no llama a Autodesk.

export const APS_CLIENT_ID = "";            // Client ID de la aplicación APS de GEOMAGNI (tipo «Single Page App»)
const APS = "https://developer.api.autodesk.com";
const ALCANCE = "data:read viewables:read";
const VISOR_JS = APS + "/modelderivative/v2/viewers/7.*/viewer3D.min.js";
const VISOR_CSS = APS + "/modelderivative/v2/viewers/7.*/style.min.css";
const CLAVE = "geomagni-aps";               // sessionStorage: credencial de esta pestaña, nunca en Firestore

export const configurado = () => APS_CLIENT_ID !== "";
const volver = () => location.origin + location.pathname;

// ---------------------------------------------------------------- enlace de Autodesk Docs / ACC

// Acepta el enlace de un archivo abierto en Autodesk Docs, ACC o BIM 360 y saca el proyecto y el
// elemento. El proyecto de Data Management lleva «b.» delante del id que muestra la página.
export function leerEnlaceAutodesk(texto) {
  let u;
  try { u = new URL(String(texto || "").trim()); } catch (e) { return null; }
  if (u.protocol !== "https:" || !/(^|\.)(autodesk|autodesk360)\.com$/.test(u.hostname)) return null;
  const todo = decodeURIComponent(u.href);
  const item = (todo.match(/urn:adsk\.wip[a-z]+:dm\.lineage:[A-Za-z0-9_-]{10,60}/) || [])[0];
  const pm = todo.match(/\/projects\/(b\.)?([0-9a-f-]{36})/i);
  if (!item || !pm) return null;
  return { proyecto: "b." + pm[2].toLowerCase(), item };
}

// ---------------------------------------------------------------- inicio de sesión (PKCE)

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function iniciarSesionAutodesk(estadoExtra) {
  if (!configurado()) throw new Error("El visor de Revit todavía no está configurado.");
  const verificador = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const reto = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verificador)));
  const estado = b64url(crypto.getRandomValues(new Uint8Array(16)));
  sessionStorage.setItem(CLAVE + "-pkce", JSON.stringify({ verificador, estado, extra: estadoExtra || null }));
  const q = new URLSearchParams({ response_type: "code", client_id: APS_CLIENT_ID, redirect_uri: volver(),
    scope: ALCANCE, code_challenge: reto, code_challenge_method: "S256", state: estado });
  location.href = APS + "/authentication/v2/authorize?" + q.toString();
}

// Al volver de Autodesk con ?code=…&state=…, cambia el código por la credencial y limpia la dirección.
// Devuelve el «extra» que se pasó al iniciar (por ejemplo, qué modelo abrir), o null.
export async function completarInicioAutodesk() {
  const q = new URLSearchParams(location.search);
  const code = q.get("code"), state = q.get("state");
  const guardado = JSON.parse(sessionStorage.getItem(CLAVE + "-pkce") || "null");
  if (!code || !guardado) return null;
  sessionStorage.removeItem(CLAVE + "-pkce");
  history.replaceState(null, "", volver() + location.hash);
  if (state !== guardado.estado) throw new Error("El inicio de sesión con Autodesk no coincide. Inténtelo de nuevo.");
  const r = await fetch(APS + "/authentication/v2/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, code_verifier: guardado.verificador,
      client_id: APS_CLIENT_ID, redirect_uri: volver() })
  });
  if (!r.ok) throw new Error("Autodesk no aceptó el inicio de sesión (" + r.status + ").");
  const t = await r.json();
  sessionStorage.setItem(CLAVE, JSON.stringify({ token: t.access_token, vence: Date.now() + (t.expires_in - 60) * 1000 }));
  return guardado.extra;
}

export function credencial() {
  const t = JSON.parse(sessionStorage.getItem(CLAVE) || "null");
  return t && t.vence > Date.now() ? t : null;
}
export const cerrarSesionAutodesk = () => sessionStorage.removeItem(CLAVE);

// ---------------------------------------------------------------- versión vigente y visor

async function versionVigente(modelo, token) {
  const r = await fetch(`${APS}/data/v1/projects/${encodeURIComponent(modelo.proyecto)}/items/${encodeURIComponent(modelo.item)}/tip`,
    { headers: { Authorization: "Bearer " + token } });
  if (r.status === 403 || r.status === 404)
    throw new Error("Su cuenta de Autodesk no tiene acceso a este archivo, o la empresa dueña del proyecto no ha autorizado la aplicación de GEOMAGNI.");
  if (!r.ok) throw new Error("Autodesk no respondió (" + r.status + ").");
  const j = await r.json();
  const id = j.data && j.data.id;
  if (!id) throw new Error("No se encontró la versión vigente del archivo.");
  return { urn: b64url(new TextEncoder().encode(id)), nombre: (j.data.attributes && j.data.attributes.displayName) || "" };
}

let cargandoSdk = null;
function cargarSdk() {
  if (window.Autodesk && window.Autodesk.Viewing) return Promise.resolve();
  if (cargandoSdk) return cargandoSdk;
  cargandoSdk = new Promise((ok, mal) => {
    const css = document.createElement("link");
    css.rel = "stylesheet"; css.href = VISOR_CSS;
    document.head.appendChild(css);
    const s = document.createElement("script");
    s.src = VISOR_JS; s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar el visor de Autodesk."));
    document.head.appendChild(s);
  });
  return cargandoSdk;
}

// Monta el visor en el contenedor con la credencial del usuario. Devuelve el visor para poder cerrarlo.
export async function abrirModelo(contenedor, modelo) {
  const t = credencial();
  if (!t) throw new Error("Inicie sesión con su cuenta de Autodesk.");
  const [version] = await Promise.all([versionVigente(modelo, t.token), cargarSdk()]);
  const AV = window.Autodesk.Viewing;
  await new Promise((ok) => AV.Initializer({ env: "AutodeskProduction2", api: "streamingV2",
    getAccessToken: (listo) => { const c = credencial(); listo(c ? c.token : "", c ? Math.round((c.vence - Date.now()) / 1000) : 0); } }, ok));
  const visor = new AV.GuiViewer3D(contenedor);
  visor.start();
  await new Promise((ok, mal) => AV.Document.load("urn:" + version.urn, (doc) => {
    const vista = doc.getRoot().getDefaultGeometry();
    if (!vista) { mal(new Error("El archivo no tiene una vista 3D preparada por Autodesk.")); return; }
    visor.loadDocumentNode(doc, vista).then(ok, mal);
  }, (codigo) => mal(new Error(codigo === 4 ? "Su cuenta no tiene permiso para ver este modelo."
    : codigo === 5 ? "Autodesk todavía no ha preparado la vista de este archivo. Ábralo una vez en Autodesk Docs y vuelva a intentarlo."
    : "No se pudo abrir el modelo (código " + codigo + ")."))));
  return visor;
}
