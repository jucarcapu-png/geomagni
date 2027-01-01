// GEOMAGNI · plataforma de planos (WEB-035): proyectos y miembros.
// Usa la sesión de Firebase que abre cuenta.js (eventos «geomagni-sesion» y «geomagni-usuario»).
// La seguridad la dan las reglas de Firestore (colección «proyectos»): aquí solo se arma la vista.
// Crea proyectos quien tiene licencia de pago vigente (incluye cortesía); a los invitados les basta
// una cuenta GEOMAGNI con correo confirmado y ven el proyecto al ingresar con ese correo.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (t) => String(t || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_MIEMBROS = 50;
const FUNCIONES = { admins: "Administrador", editores: "Editor", lectores: "Lector" };
// WEB-046/WEB-051: rol del interesado segun el PMI, hermanado con GPI-001 de TRAMA.
// El rol dice quien es cada uno; el CARGO, su oficio real. Desde WEB-051 el rol de coordinador si manda:
// esa persona reparte el acceso del proyecto. Nombrar coordinador es ponerle ese rol, y solo puede el
// administrador; la pagina mantiene el campo «coordinador» del proyecto en sintonia con el rol.
const ROLES = { patrocinador: "Patrocinador", coordinador: "Coordinador", equipo: "Equipo", interesado: "Interesado" };
// WEB-055: roles de antes, que siguen guardados en proyectos ya creados. Se muestran para no mentir sobre
// lo que dice el proyecto, pero no se ofrecen al elegir: lo nuevo se reparte con los cuatro de arriba.
const ROLES_ANTERIORES = { dueno: "Dueño", residente: "Residente", ejecutor: "Ejecutor", disenador: "Diseñador" };
const nombreRol = (r) => ROLES[r] || ROLES_ANTERIORES[r] || "";
// WEB-055: la version del modelo de roles del proyecto. Sin campo = 1, que es como nacieron los de antes.
// Un proyecto v1 sigue admitiendo sus roles de siempre y tambien los nuevos, para poder avanzar; uno v2
// ya solo admite los cuatro. Aqui nunca se maquilla el rol: se muestra el que esta guardado.
const versionRoles = (p) => (p && p.versionRoles) || 1;
const tieneRolAnterior = (p) => Object.values((p && p.roles) || {}).some((r) => ROLES_ANTERIORES[r]);
const opcionesRol = (p, disponibles, rol) => {
  const base = opciones(disponibles, rol);
  if (versionRoles(p) === 2) return base;
  const antes = Object.keys(ROLES_ANTERIORES)
    .map((k) => `<option value="${k}"${k === rol ? " selected" : ""}>${ROLES_ANTERIORES[k]}</option>`).join("");
  return `${base}<optgroup label="Modelo anterior">${antes}</optgroup>`;
};
// WEB-051: oficios frecuentes, solo como sugerencia. El cargo se escribe libre: cada proyecto anade el suyo.
const CARGOS = ["Interventor", "Gerente de proyecto", "Planeador", "Profesional de costos", "Analista HSE",
                "Comprador", "Residente de obra", "Profesional de ejecución", "Diseñador", "Operario"];
const MAX_CARGO = 60;
const DISCIPLINAS = { ninguna: "Sin disciplina", arquitectura: "Arquitectura", estructura: "Estructura",
                      instalaciones: "Instalaciones", sanitaria: "Sanitaria", electrica: "Eléctrica",
                      hvac: "HVAC", voz_datos: "Voz y datos", contra_incendio: "Contra incendio",
                      gas: "Gas", agua_potable: "Agua potable" };
const rolDe = (p, correo) => (p.roles || {})[correo] || (correo === p.propietarioCorreo ? "patrocinador" : "equipo");
const discDe = (p, correo) => (p.disciplinas || {})[correo] || "ninguna";
const cargoDe = (p, correo) => (p.cargos || {})[correo] || "";
const opciones = (cat, sel) => Object.keys(cat).map((k) =>
  `<option value="${k}"${k === sel ? " selected" : ""}>${cat[k]}</option>`).join("");
const DESCRIPCION_FUNCION = {
  admins: "Invita, cambia funciones y quita miembros",
  editores: "Podrá subir y anotar planos",
  lectores: "Solo consulta los planos"
};

let S = null;           // { app, auth, db, F }
let usuario = null;
let proyectos = [];     // { id, ...datos }
let actual = null;      // id del proyecto abierto
let puedeCrear = false;

const yo = () => (usuario && usuario.email ? usuario.email.toLowerCase() : "");
const funcionDe = (p, correo) => Object.keys(FUNCIONES).find((k) => (p[k] || []).includes(correo)) || null;
const soyAdmin = (p) => (p.admins || []).includes(yo());
// WEB-051: el coordinador del proyecto reparte el acceso sin ser administrador. Uno por proyecto.
const soyCoordinador = (p) => (p.coordinador || "") === yo();
const reparteAcceso = (p) => soyAdmin(p) || soyCoordinador(p);
const puedeSubir = (p) => soyAdmin(p) || (p.editores || []).includes(yo());
const naturales = (a, b) => String(a).localeCompare(String(b), "es", { numeric: true, sensitivity: "base" });
const fecha = (t) => (t && t.toDate ? t.toDate() : t ? new Date(t) : null);

function estado(texto, clase) {
  const n = $("#estadoPlanos");
  if (!n) return;
  n.textContent = texto || "";
  n.className = "planos-estado" + (clase ? " " + clase : "");
}

function errorTexto(err) {
  if (err && err.code === "permission-denied") return "No tiene permiso para esta acción.";
  if (err && err.code === "unavailable") return "Sin conexión. Revise su internet.";
  return "No fue posible completar la operación. Inténtelo de nuevo.";
}

async function licenciaDePago() {
  try {
    const s = await S.F.getDoc(S.F.doc(S.db, "licencias", usuario.uid));
    if (!s.exists()) return false;
    const l = s.data();
    const vence = fecha(l.vence);
    return l.tipo === "pago" && !!vence && vence > new Date();
  } catch (e) { return false; }
}

async function cargar() {
  const q = S.F.query(S.F.collection(S.db, "proyectos"), S.F.where("correos", "array-contains", yo()));
  const s = await S.F.getDocs(q);
  proyectos = s.docs.map((d) => Object.assign({ id: d.id }, d.data()))
    .sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
  if (actual && !proyectos.some((p) => p.id === actual)) actual = null;
  if (!actual && proyectos.length) actual = proyectos[0].id;
}

function pintarLista() {
  const caja = $("#listaProyectos");
  if (!proyectos.length) {
    caja.innerHTML = `<p class="planos-vacio">${puedeCrear ? "Aún no tiene proyectos. Cree el primero aquí abajo." : "Todavía no lo han invitado a ningún proyecto."}</p>`;
    return;
  }
  caja.innerHTML = proyectos.map((p) => {
    const f = funcionDe(p, yo());
    return `<button type="button" class="planos-proyecto${p.id === actual ? " activo" : ""}" data-pid="${esc(p.id)}" aria-pressed="${p.id === actual}">
      <strong>${esc(p.nombre)}</strong>
      <span>${esc(FUNCIONES[f] || "")} · ${(p.correos || []).length} ${(p.correos || []).length === 1 ? "miembro" : "miembros"}</span>
    </button>`;
  }).join("");
}

function pintarDetalle() {
  const caja = $("#detalleProyecto");
  const p = proyectos.find((x) => x.id === actual);
  if (!p) {
    caja.innerHTML = `<div class="planos-sin-seleccion"><h2>Planos</h2><p>${puedeCrear
      ? "Cree un proyecto e invite a su equipo por correo. Cada miembro tiene una función: administrador, editor o lector."
      : "Aquí verá los proyectos a los que lo inviten. Para crear sus propios proyectos necesita un plan de pago de TRAMA."}</p>
      <p class="planos-meta">¿Cómo funciona el acceso? Lea <a href="permisos.html">quién ve cada proyecto</a>.</p>
      ${puedeCrear ? "" : '<p><a class="boton boton--naranja" href="planes.html">Ver planes</a></p>'}</div>`;
    return;
  }
  const admin = soyAdmin(p);
  const reparte = reparteAcceso(p);          // WEB-051: administrador o coordinador
  const propio = p.propietario === usuario.uid;
  const miembros = Object.keys(FUNCIONES).flatMap((k) => (p[k] || []).map((c) => ({ correo: c, funcion: k })));
  const creado = fecha(p.creado);
  caja.innerHTML = `
    <div class="planos-cabeza">
      <div>
        <p class="planos-etiqueta">Proyecto</p>
        <h2>${esc(p.nombre)}</h2>
        ${p.descripcion ? `<p class="planos-descripcion">${esc(p.descripcion)}</p>` : ""}
        <p class="planos-meta">Creado por ${esc(p.propietarioCorreo)}${creado ? " el " + creado.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" }) : ""} · Su función: <strong>${esc(FUNCIONES[funcionDe(p, yo())] || "")}</strong> · Su rol: <strong>${esc(nombreRol(rolDe(p, yo())))}</strong>${p.coordinador ? ` · Coordina <strong>${esc(p.coordinador)}</strong>` : ""}</p>
      </div>
      ${admin ? '<button class="boton boton--contorno-oscuro planos-renombrar" type="button">Cambiar nombre</button>' : ""}
    </div>

    <section class="planos-hojas" aria-labelledby="tituloHojas">
      <div class="planos-hojas__cabeza">
        <h3 id="tituloHojas" class="planos-subtitulo">Hojas de planos</h3>
        ${puedeSubir(p) ? '<button class="boton boton--morado planos-subir" type="button">Subir planos</button>' : ""}
      </div>
      <div id="listaHojas"><p class="planos-vacio">Cargando hojas…</p></div>
    </section>

    <section class="planos-hojas planos-incidencias" aria-labelledby="tituloIncidencias">
      <div class="planos-hojas__cabeza"><h3 id="tituloIncidencias" class="planos-subtitulo">Incidencias</h3></div>
      <div id="listaIncidencias"><p class="planos-vacio">Cargando incidencias…</p></div>
    </section>

    <h3 class="planos-subtitulo">Miembros <span>(${miembros.length} de ${MAX_MIEMBROS})</span></h3>
    <div class="tabla-envoltura">
      <table class="tabla tabla--admin planos-miembros">
        <thead><tr><th>Correo</th><th>Función</th><th>Rol (PMI)</th><th>Cargo</th><th>Disciplina</th>${reparte ? "<th></th>" : ""}</tr></thead>
        <tbody>${miembros.map((m) => {
          const esProp = m.correo === p.propietarioCorreo;
          const rol = rolDe(p, m.correo);
          // El administrador cambia funciones y quita a cualquiera menos al propietario. El coordinador
          // reparte el acceso del resto, pero no toca a los administradores ni su propia fila.
          const editable = (admin && !esProp) || (soyCoordinador(p) && !esProp && m.funcion !== "admins" && m.correo !== yo());
          // El propietario no puede cambiarse la funcion ni el rol, pero si ponerse cargo y disciplina.
          const datosEditables = editable || (admin && esProp);
          // Solo el administrador nombra coordinador, y por eso solo el ve esa opcion.
          const rolesQuePuedeDar = admin ? ROLES : { patrocinador: ROLES.patrocinador, equipo: ROLES.equipo, interesado: ROLES.interesado };
          const rolEditable = editable && (admin || rol !== "coordinador");
          return `<tr data-correo="${esc(m.correo)}">
            <td>${esc(m.correo)}${m.correo === yo() ? " <small>(usted)</small>" : ""}${esProp ? ' <span class="insignia insignia--morada">Propietario</span>' : ""}${rol === "coordinador" ? ' <span class="insignia insignia--naranja">Coordina</span>' : ""}</td>
            <td>${editable
              ? `<select class="planos-funcion" aria-label="Función de ${esc(m.correo)}">${Object.keys(FUNCIONES).filter((k) => admin || k !== "admins").map((k) => `<option value="${k}"${k === m.funcion ? " selected" : ""}>${FUNCIONES[k]}</option>`).join("")}</select>`
              : esc(FUNCIONES[m.funcion])}</td>
            <td>${rolEditable
              ? `<select class="planos-rol" aria-label="Rol de ${esc(m.correo)}">${opcionesRol(p, rolesQuePuedeDar, rol)}</select>`
              : esc(nombreRol(rol))}</td>
            <td>${datosEditables
              ? `<input class="planos-cargo" type="text" list="cargosSugeridos" maxlength="${MAX_CARGO}" value="${esc(cargoDe(p, m.correo))}" placeholder="Sin cargo" aria-label="Cargo de ${esc(m.correo)}">`
              : esc(cargoDe(p, m.correo))}</td>
            <td>${datosEditables
              ? `<select class="planos-disciplina" aria-label="Disciplina de ${esc(m.correo)}">${opciones(DISCIPLINAS, discDe(p, m.correo))}</select>`
              : esc(DISCIPLINAS[discDe(p, m.correo)] || "")}</td>
            ${reparte ? `<td>${editable ? '<button class="boton-texto planos-quitar" type="button">Quitar</button>' : ""}</td>` : ""}
          </tr>`;
        }).join("")}</tbody>
      </table>
    </div>
    <datalist id="cargosSugeridos">${CARGOS.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
    <p class="planos-meta">${(() => {
      // WEB-051: la lista de interesados sale de los propios roles; no se lleva aparte.
      const cuenta = {};
      (p.correos || []).forEach((c) => { const r = rolDe(p, c); cuenta[r] = (cuenta[r] || 0) + 1; });
      const partes = Object.keys(cuenta).map((r) => `${cuenta[r]} ${nombreRol(r).toLowerCase()}${cuenta[r] > 1 && r !== "equipo" ? "s" : ""}`);
      return "Registro de interesados: " + esc(partes.join(" · "));
    })()}${admin && !p.coordinador ? " · Aún no hay coordinador: désele ese rol a alguien para que reparta el acceso." : ""}</p>
    ${versionRoles(p) === 1 ? `<p class="planos-meta planos-modelo">Este proyecto usa el <strong>modelo de roles anterior</strong>, y se sigue usando igual que siempre.${
      admin ? (tieneRolAnterior(p)
        ? " Cuando ningún miembro lleve un rol de antes, podrá pasarlo al modelo de ahora."
        : ` Ya ningún miembro lleva un rol de antes. <button class="boton-texto planos-subir-version" type="button">Pasarlo al modelo de ahora</button>`)
      : ""}</p>` : ""}

    ${reparte ? `
    <p class="planos-meta planos-meta--ayuda">Función, rol y cargo son tres cosas distintas: <a href="permisos.html">así se reparte el acceso</a>.</p>
    <form class="formulario planos-invitar" id="formInvitar" novalidate>
      <h3>Invitar a un miembro</h3>
      <div class="planos-fila">
        <div class="campo"><label for="invCorreo">Correo electrónico</label><input id="invCorreo" name="correo" type="email" autocomplete="off" required></div>
        <div class="campo"><label for="invFuncion">Función</label>
          <select id="invFuncion" name="funcion">${Object.keys(FUNCIONES).map((k) => `<option value="${k}"${k === "lectores" ? " selected" : ""}>${FUNCIONES[k]} · ${DESCRIPCION_FUNCION[k]}</option>`).join("")}</select></div>
        <div class="campo"><label for="invRol">Rol en el proyecto</label>
          <select id="invRol" name="rol">${opciones(admin ? ROLES : { patrocinador: ROLES.patrocinador, equipo: ROLES.equipo, interesado: ROLES.interesado }, "interesado")}</select></div>
        <div class="campo"><label for="invCargo">Cargo (opcional)</label>
          <input id="invCargo" name="cargo" type="text" list="cargosSugeridos" maxlength="${MAX_CARGO}" placeholder="Interventor, planeador…"></div>
        <div class="campo"><label for="invDisciplina">Disciplina</label>
          <select id="invDisciplina" name="disciplina">${opciones(DISCIPLINAS, "ninguna")}</select></div>
        <button class="boton boton--morado" type="submit">Invitar</button>
      </div>
      <p class="formulario__nota" role="status">La persona verá el proyecto en «Planos» al ingresar con una cuenta GEOMAGNI de ese correo, ya confirmado. Si no tiene cuenta, puede <a href="inscripcion.html">inscribirse</a> sin costo.</p>
    </form>` : ""}

    ${propio ? `<p class="planos-borrar"><button class="boton-texto planos-eliminar" type="button">Eliminar proyecto</button></p>` : ""}`;
}

// Hojas del proyecto abierto: lista con búsqueda, filtros, edición y suprimidas recuperables (WEB-036/WEB-037).
const DISCIPLINAS_HOJA = ["General", "Arquitectura", "Estructural", "Hidrosanitario", "Eléctrico", "Mecánico", "Paisajismo", "Topografía", "Otra"];
const hojasPorProyecto = new Map();
const filtrosHojas = new Map();   // pid -> { q, disc, conj, supr }
let hojaEditando = null;          // id de la hoja que se está editando
const sinTildes = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const filtroDe = (pid) => {
  if (!filtrosHojas.has(pid)) filtrosHojas.set(pid, { q: "", disc: "", conj: "", supr: false, ultima: true });
  return filtrosHojas.get(pid);
};
// WEB-041: los conjuntos publicados desde TRAMA llevan una etiqueta con la versión del programa.
const marcaTrama = (h) => h.origen === "trama"
  ? ` <span class="planos-origen" title="Publicado desde TRAMA${h.programa ? " " + esc(h.programa) : ""}">TRAMA</span>` : "";

// WEB-039: versiones de una hoja = hojas no suprimidas con el mismo número en distintos conjuntos,
// de la más antigua a la más nueva (por fecha del conjunto y luego por fecha de carga).
// El reparto se hace una sola vez por proyecto y queda guardado: pintar la lista pregunta por las
// versiones de cada fila, y recorrer todas las hojas en cada pregunta costaba medio segundo con mil
// hojas y segundo y medio con dos mil, en cada búsqueda o filtro. Se rehace al recargar las hojas.
const claveNumero = (h) => String(h.numero || "").trim().toUpperCase();
const seriesPorProyecto = new Map();
function seriesDe(pid) {
  if (!seriesPorProyecto.has(pid)) {
    const series = new Map();
    for (const x of hojasPorProyecto.get(pid) || []) {
      if (x.suprimida) continue;
      const k = claveNumero(x);
      if (!series.has(k)) series.set(k, []);
      series.get(k).push(x);
    }
    for (const serie of series.values()) {
      serie.sort((a, b) => naturales(a.fecha, b.fecha) || ((fecha(a.creado) || 0) - (fecha(b.creado) || 0)));
    }
    seriesPorProyecto.set(pid, series);
  }
  return seriesPorProyecto.get(pid);
}
function versionesDe(pid, h) {
  return (seriesDe(pid).get(claveNumero(h)) || []).slice();
}

async function cargarHojas(pid, forzar) {
  const caja = $("#listaHojas");
  if (!caja) return;
  try {
    if (forzar || !hojasPorProyecto.has(pid)) {
      const s = await S.F.getDocs(S.F.collection(S.db, "proyectos", pid, "hojas"));
      hojasPorProyecto.set(pid, s.docs.map((d) => Object.assign({ id: d.id }, d.data())));
      seriesPorProyecto.delete(pid);
    }
  } catch (err) { if (pid === actual && $("#listaHojas")) $("#listaHojas").innerHTML = `<p class="planos-vacio">${esc(errorTexto(err))}</p>`; return; }
  if (pid !== actual || !$("#listaHojas")) return;
  pintarHojas(pid);
}

function pintarHojas(pid) {
  const caja = $("#listaHojas");
  if (!caja || pid !== actual) return;
  const todas = hojasPorProyecto.get(pid) || [];
  const p = proyectos.find((x) => x.id === pid);
  if (!todas.length) {
    caja.innerHTML = `<p class="planos-vacio">${p && puedeSubir(p)
      ? "Todavía no hay planos. Pulse «Subir planos» para cargar un PDF y separarlo en hojas."
      : "Todavía no hay planos en este proyecto."}</p>`;
    return;
  }
  const f = filtroDe(pid);
  const conjuntos = [];
  todas.forEach((h) => { if (!conjuntos.some((c) => c.id === h.conjunto)) conjuntos.push({ id: h.conjunto, nombre: h.conjuntoNombre, fecha: h.fecha }); });
  conjuntos.sort((a, b) => naturales(b.fecha, a.fecha));
  const discs = DISCIPLINAS_HOJA.filter((d) => todas.some((h) => h.disciplina === d));
  const suprimidas = todas.filter((h) => h.suprimida).length;
  caja.innerHTML = `
    <div class="planos-filtros" role="search">
      <input type="search" data-f="q" value="${esc(f.q)}" placeholder="Buscar por número, título o etiqueta" aria-label="Buscar hojas">
      <select data-f="disc" aria-label="Filtrar por disciplina"><option value="">Todas las disciplinas</option>${discs.map((d) => `<option${d === f.disc ? " selected" : ""}>${d}</option>`).join("")}</select>
      <select data-f="conj" aria-label="Filtrar por conjunto"><option value="">Todos los conjuntos</option>${conjuntos.map((c) => `<option value="${esc(c.id)}"${c.id === f.conj ? " selected" : ""}>${esc(c.nombre)} · ${esc(c.fecha)}</option>`).join("")}</select>
      <label class="planos-filtros__casilla"><input type="checkbox" data-f="ultima"${f.ultima ? " checked" : ""}> Solo la última versión</label>
      <label class="planos-filtros__casilla"><input type="checkbox" data-f="supr"${f.supr ? " checked" : ""}> Ver suprimidas (${suprimidas})</label>
    </div>
    <div id="tablaHojas"></div>`;
  pintarTablaHojas(pid);
}

function pintarTablaHojas(pid) {
  const caja = $("#tablaHojas");
  if (!caja || pid !== actual) return;
  const todas = hojasPorProyecto.get(pid) || [];
  const p = proyectos.find((x) => x.id === pid);
  const puede = !!(p && puedeSubir(p));
  const f = filtroDe(pid);
  const q = sinTildes(f.q.trim());
  const soloUltima = f.ultima && !f.supr && !f.conj;
  const hojas = todas.filter((h) => !!h.suprimida === f.supr)
    .filter((h) => !soloUltima || versionesDe(pid, h).slice(-1)[0] === h)
    .filter((h) => !f.disc || h.disciplina === f.disc)
    .filter((h) => !f.conj || h.conjunto === f.conj)
    .filter((h) => !q || sinTildes([h.numero, h.titulo, (h.etiquetas || []).join(" ")].join(" ")).includes(q))
    .sort((a, b) => naturales(a.numero, b.numero) || naturales(b.fecha, a.fecha));
  const base = todas.filter((h) => !!h.suprimida === f.supr && (!soloUltima || versionesDe(pid, h).slice(-1)[0] === h)).length;
  const fechaCorta = (t) => { const d = fecha(t); return d ? d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : ""; };
  if (!hojas.length) {
    caja.innerHTML = `<p class="planos-vacio">${f.supr ? "No hay hojas suprimidas" : "Ninguna hoja coincide con la búsqueda o los filtros"}.</p>`;
    return;
  }
  caja.innerHTML = `<p class="planos-meta">Mostrando ${hojas.length} de ${base} ${base === 1 ? "hoja" : "hojas"}${f.supr ? " suprimidas" : ""}</p>
    <div class="tabla-envoltura"><table class="tabla tabla--admin planos-tabla-hojas">
      <thead><tr><th>Número</th><th>Título</th><th>Disciplina</th><th>Conjunto</th><th>Etiquetas</th><th>Actualizada</th></tr></thead>
      <tbody>${hojas.map((h) => {
        const quien = h.actualizadoPor || h.creadoPor || "";
        const cuando = fechaCorta(h.actualizado || h.creado);
        if (puede && hojaEditando === h.id) {
          return `<tr data-hoja="${esc(h.id)}" class="planos-hoja-editando">
            <td><input class="asistente__entrada" data-e="numero" maxlength="40" value="${esc(h.numero)}" aria-label="Número">
              <div class="planos-hoja-acciones"><button class="boton boton--morado hoja-guardar" type="button">Guardar</button> <button class="boton-texto hoja-cancelar" type="button">Cancelar</button></div></td>
            <td><input class="asistente__entrada" data-e="titulo" maxlength="200" value="${esc(h.titulo)}" aria-label="Título"></td>
            <td><select class="asistente__entrada" data-e="disciplina" aria-label="Disciplina">${DISCIPLINAS_HOJA.map((d) => `<option${d === h.disciplina ? " selected" : ""}>${d}</option>`).join("")}</select></td>
            <td>${esc(h.conjuntoNombre)}${marcaTrama(h)}<br><small>${esc(h.fecha)}</small></td>
            <td><input class="asistente__entrada" data-e="etiquetas" maxlength="300" value="${esc((h.etiquetas || []).join(", "))}" placeholder="separadas por comas" aria-label="Etiquetas"></td>
            <td><small>${esc(quien)}<br>${esc(cuando)}</small></td></tr>`;
        }
        return `<tr data-hoja="${esc(h.id)}">
          <td><button type="button" class="hoja-ver" title="Abrir la hoja"><strong>${esc(h.numero)}</strong></button>${(() => {
            if (h.suprimida) return "";
            const vs = versionesDe(pid, h);
            return vs.length > 1 ? `<span class="planos-version" title="Versiones de esta hoja">v${vs.indexOf(h) + 1} de ${vs.length}</span>` : "";
          })()}${puede ? `<div class="planos-hoja-acciones">${h.suprimida
            ? '<button class="boton-texto hoja-recuperar" type="button">Recuperar</button>'
            : '<button class="boton-texto hoja-editar" type="button">Editar</button> <button class="boton-texto hoja-suprimir" type="button">Suprimir</button>'}</div>` : ""}</td>
          <td><button type="button" class="hoja-ver hoja-ver--titulo" title="Abrir la hoja">${esc(h.titulo) || "<small>Sin título</small>"}</button></td>
          <td>${esc(h.disciplina)}</td>
          <td>${esc(h.conjuntoNombre)}${marcaTrama(h)}<br><small>${esc(h.fecha)}</small></td>
          <td>${(h.etiquetas || []).map((t) => `<span class="planos-etiqueta-hoja">${esc(t)}</span>`).join(" ")}</td>
          <td><small>${esc(quien)}<br>${esc(cuando)}</small></td>
        </tr>`;
      }).join("")}</tbody>
    </table></div>`;
}

async function guardarHoja(pid, h, cambios) {
  const datos = Object.assign({}, cambios, { actualizadoPor: yo(), actualizado: S.F.serverTimestamp() });
  await S.F.updateDoc(S.F.doc(S.db, "proyectos", pid, "hojas", h.id), datos);
  Object.assign(h, cambios, { actualizadoPor: yo(), actualizado: new Date() });
  // Cambiar el número o suprimir la hoja cambia a qué serie de versiones pertenece: hay que rehacer el reparto.
  seriesPorProyecto.delete(pid);
}

// WEB-038: abre la hoja en el visor con zoom y anotaciones (WEB-040: y sus incidencias).
async function abrirHoja(pid, h, enfocarIncidencia) {
  const p = proyectos.find((x) => x.id === pid);
  if (!p || !h) return;
  try {
    const m = await import("./planos-visor.js");
    const versiones = h.suprimida ? [h] : versionesDe(pid, h);
    if (!incidenciasPorProyecto.has(pid)) await cargarIncidencias(pid);
    await m.abrirVisor({ S, proyecto: p, hoja: h, versiones, correo: yo(), puedeAnotar: puedeSubir(p), esAdmin: soyAdmin(p),
      incidencias: incidenciasPorProyecto.get(pid) || [], alCambiarIncidencias: () => pintarIncidencias(pid), enfocarIncidencia });
  } catch (err) { estado("No se pudo abrir el visor. Revise su conexión.", "error"); }
}
async function verHoja(e) {
  const b = e.target.closest(".hoja-ver");
  if (!b || !actual) return;
  await abrirHoja(actual, (hojasPorProyecto.get(actual) || []).find((x) => x.id === b.closest("[data-hoja]").dataset.hoja));
}

// WEB-040: incidencias del proyecto. Se crean en el visor (marcando el punto sobre la hoja);
// aquí se buscan por título, ID o descripción y se filtran por estado, responsable y hoja.
const ESTADOS_INC = { "Abierta": "#C0262D", "En curso": "#E8730C", "Resuelta": "#1E7A46", "Cerrada": "#6B6470" };
const hoyISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const incVencida = (i) => !!i.fechaLimite && (i.estado === "Abierta" || i.estado === "En curso") && i.fechaLimite < hoyISO();
const incidenciasPorProyecto = new Map();
const filtrosInc = new Map();   // pid -> { q, estado, resp, hoja, vencidas }
const filtroIncDe = (pid) => {
  if (!filtrosInc.has(pid)) filtrosInc.set(pid, { q: "", estado: "pendientes", resp: "", hoja: "", vencidas: false });
  return filtrosInc.get(pid);
};

async function cargarIncidencias(pid, forzar) {
  try {
    if (forzar || !incidenciasPorProyecto.has(pid)) {
      const s = await S.F.getDocs(S.F.collection(S.db, "proyectos", pid, "incidencias"));
      const lista = incidenciasPorProyecto.get(pid) || [];
      lista.length = 0;   // se conserva el mismo arreglo: el visor abierto lo comparte
      s.docs.forEach((d) => lista.push(Object.assign({ id: d.id }, d.data())));
      incidenciasPorProyecto.set(pid, lista);
    }
  } catch (err) { if (pid === actual && $("#listaIncidencias")) $("#listaIncidencias").innerHTML = `<p class="planos-vacio">${esc(errorTexto(err))}</p>`; return; }
  pintarIncidencias(pid);
}

function pintarIncidencias(pid) {
  const caja = $("#listaIncidencias");
  if (!caja || pid !== actual) return;
  const todas = incidenciasPorProyecto.get(pid) || [];
  const p = proyectos.find((x) => x.id === pid);
  if (!todas.length) {
    caja.innerHTML = `<p class="planos-vacio">${p && puedeSubir(p)
      ? "Todavía no hay incidencias. Abra una hoja, elija «Incidencia» y marque el punto sobre el plano."
      : "Todavía no hay incidencias en este proyecto."}</p>`;
    return;
  }
  const f = filtroIncDe(pid);
  const responsables = [...new Set(todas.map((i) => i.responsable).filter(Boolean))].sort();
  const hojasInc = [...new Set(todas.map((i) => i.hojaNumero))].sort(naturales);
  const pendientes = todas.filter((i) => i.estado === "Abierta" || i.estado === "En curso").length;
  const vencidas = todas.filter(incVencida).length;
  caja.innerHTML = `
    <p class="planos-meta">${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"} de ${todas.length} · ${vencidas ? `<span class="visor__vence">${vencidas} ${vencidas === 1 ? "vencida" : "vencidas"}</span>` : "ninguna vencida"}</p>
    <div class="planos-filtros planos-filtros--inc" role="search">
      <input type="search" data-fi="q" value="${esc(f.q)}" placeholder="Buscar por título, ID (#3) o descripción" aria-label="Buscar incidencias">
      <select data-fi="estado" aria-label="Filtrar por estado">
        <option value="pendientes"${f.estado === "pendientes" ? " selected" : ""}>Pendientes</option>
        <option value=""${f.estado === "" ? " selected" : ""}>Todos los estados</option>
        ${Object.keys(ESTADOS_INC).map((s) => `<option${s === f.estado ? " selected" : ""}>${s}</option>`).join("")}</select>
      <select data-fi="resp" aria-label="Filtrar por responsable"><option value="">Todos los responsables</option>
        <option value="-"${f.resp === "-" ? " selected" : ""}>Sin asignar</option>
        ${yo() && responsables.includes(yo()) ? `<option value="${esc(yo())}"${f.resp === yo() ? " selected" : ""}>Asignadas a mí</option>` : ""}
        ${responsables.filter((r) => r !== yo()).map((r) => `<option${r === f.resp ? " selected" : ""}>${esc(r)}</option>`).join("")}</select>
      <select data-fi="hoja" aria-label="Filtrar por hoja"><option value="">Todas las hojas</option>${hojasInc.map((h) => `<option${h === f.hoja ? " selected" : ""}>${esc(h)}</option>`).join("")}</select>
      <label class="planos-filtros__casilla"><input type="checkbox" data-fi="vencidas"${f.vencidas ? " checked" : ""}> Solo vencidas</label>
    </div>
    <div id="tablaIncidencias"></div>`;
  pintarTablaIncidencias(pid);
}

function pintarTablaIncidencias(pid) {
  const caja = $("#tablaIncidencias");
  if (!caja || pid !== actual) return;
  const todas = incidenciasPorProyecto.get(pid) || [];
  const f = filtroIncDe(pid);
  const q = sinTildes(f.q.trim()).replace(/^#/, "");
  const lista = todas
    .filter((i) => !f.estado || (f.estado === "pendientes" ? (i.estado === "Abierta" || i.estado === "En curso") : i.estado === f.estado))
    .filter((i) => !f.resp || (f.resp === "-" ? !i.responsable : i.responsable === f.resp))
    .filter((i) => !f.hoja || i.hojaNumero === f.hoja)
    .filter((i) => !f.vencidas || incVencida(i))
    .filter((i) => !q || String(i.numero) === q || sinTildes(i.titulo).includes(q) || sinTildes(i.descripcion).includes(q) || i.id.toLowerCase() === q)
    .sort((a, b) => b.numero - a.numero);
  if (!lista.length) { caja.innerHTML = `<p class="planos-vacio">Ninguna incidencia coincide con la búsqueda o los filtros.</p>`; return; }
  const fechaCorta = (t) => { const d = fecha(t); return d ? d.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : ""; };
  caja.innerHTML = `<p class="planos-meta">Mostrando ${lista.length} de ${todas.length}</p>
    <div class="tabla-envoltura"><table class="tabla tabla--admin planos-tabla-inc">
      <thead><tr><th>ID</th><th>Título</th><th>Hoja</th><th>Estado</th><th>Responsable</th><th>Fecha límite</th><th>Actualizada</th></tr></thead>
      <tbody>${lista.map((i) => `<tr data-inc="${esc(i.id)}" title="Abrir en la hoja">
        <td>#${i.numero}</td>
        <td><button type="button" class="planos-inc-ver">${esc(i.titulo)}</button>${i.descripcion ? `<br><small>${esc(i.descripcion.length > 90 ? i.descripcion.slice(0, 90) + "…" : i.descripcion)}</small>` : ""}</td>
        <td>${esc(i.hojaNumero)}</td>
        <td><span class="planos-estado-inc" style="--c:${ESTADOS_INC[i.estado] || "#999"}">${esc(i.estado)}</span></td>
        <td>${i.responsable ? esc(i.responsable) : "<small>Sin asignar</small>"}</td>
        <td>${i.fechaLimite ? `<span class="${incVencida(i) ? "visor__vence" : ""}">${esc(i.fechaLimite)}${incVencida(i) ? " · vencida" : ""}</span>` : "<small>—</small>"}</td>
        <td><small>${esc(i.actualizadoPor || i.creadoPor)}<br>${esc(fechaCorta(i.actualizado || i.creado))}</small></td>
      </tr>`).join("")}</tbody>
    </table></div>`;
}

function filtroIncidencias(e) {
  const c = e.target.closest("[data-fi]");
  if (!c || !actual) return;
  filtroIncDe(actual)[c.dataset.fi] = c.type === "checkbox" ? c.checked : c.value;
  pintarTablaIncidencias(actual);
}

async function verIncidencia(e) {
  const fila = e.target.closest("tr[data-inc]");
  if (!fila || !actual) return;
  const pid = actual;
  const i = (incidenciasPorProyecto.get(pid) || []).find((x) => x.id === fila.dataset.inc);
  if (!i) return;
  if (!hojasPorProyecto.has(pid)) await cargarHojas(pid);
  const h = (hojasPorProyecto.get(pid) || []).find((x) => x.id === i.hoja);
  if (!h) { estado(`La hoja ${i.hojaNumero} de la incidencia #${i.numero} ya no está disponible.`, "error"); return; }
  await abrirHoja(pid, h, i.id);
}

async function accionHoja(e) {
  const b = e.target.closest(".hoja-editar, .hoja-cancelar, .hoja-guardar, .hoja-suprimir, .hoja-recuperar");
  if (!b || !actual) return;
  const pid = actual;
  const fila = b.closest("[data-hoja]");
  const h = (hojasPorProyecto.get(pid) || []).find((x) => x.id === fila.dataset.hoja);
  if (!h) return;
  if (b.classList.contains("hoja-editar")) { hojaEditando = h.id; pintarTablaHojas(pid); const n = $('#tablaHojas [data-e="numero"]'); if (n) n.focus(); return; }
  if (b.classList.contains("hoja-cancelar")) { hojaEditando = null; pintarTablaHojas(pid); return; }
  try {
    if (b.classList.contains("hoja-guardar")) {
      const numero = $('[data-e="numero"]', fila).value.trim();
      const titulo = $('[data-e="titulo"]', fila).value.trim();
      const disciplina = $('[data-e="disciplina"]', fila).value;
      const etiquetas = [...new Set($('[data-e="etiquetas"]', fila).value.split(",").map((t) => t.trim().slice(0, 30)).filter(Boolean))];
      if (!numero) { estado("El número de la hoja no puede quedar vacío.", "error"); return; }
      if (etiquetas.length > 10) { estado("Máximo 10 etiquetas por hoja.", "error"); return; }
      const repetida = (hojasPorProyecto.get(pid) || []).some((x) => x.id !== h.id && !x.suprimida && x.conjunto === h.conjunto
        && String(x.numero).toUpperCase() === numero.toUpperCase());
      if (repetida) { estado(`El número «${numero}» ya existe en el conjunto «${h.conjuntoNombre}».`, "error"); return; }
      b.disabled = true;
      await guardarHoja(pid, h, { numero, titulo, disciplina, etiquetas });
      hojaEditando = null;
      estado(`Hoja ${numero} actualizada.`, "ok");
      pintarHojas(pid);
    } else if (b.classList.contains("hoja-suprimir")) {
      if (!confirm(`¿Suprimir la hoja ${h.numero}? Dejará de verse en la lista; podrá recuperarla desde «Ver suprimidas».`)) return;
      await guardarHoja(pid, h, { suprimida: true });
      estado(`Hoja ${h.numero} suprimida. Puede recuperarla desde «Ver suprimidas».`, "ok");
      pintarHojas(pid);
    } else if (b.classList.contains("hoja-recuperar")) {
      const choca = (hojasPorProyecto.get(pid) || []).some((x) => x.id !== h.id && !x.suprimida && x.conjunto === h.conjunto
        && String(x.numero).toUpperCase() === String(h.numero).toUpperCase());
      if (choca) { estado(`Ya hay otra hoja ${h.numero} en ese conjunto. Cambie primero su número.`, "error"); return; }
      await guardarHoja(pid, h, { suprimida: false });
      estado(`Hoja ${h.numero} recuperada.`, "ok");
      pintarHojas(pid);
    }
  } catch (err) { estado(errorTexto(err), "error"); b.disabled = false; }
}

function filtroHojas(e) {
  const c = e.target.closest("[data-f]");
  if (!c || !actual) return;
  const f = filtroDe(actual);
  f[c.dataset.f] = c.type === "checkbox" ? c.checked : c.value;
  hojaEditando = null;
  if (c.dataset.f === "supr") pintarHojas(actual); else pintarTablaHojas(actual);
}

async function subirPlanos(p) {
  try {
    const m = await import("./planos-subir.js");
    await m.abrirAsistente({ S, proyecto: p, correo: yo(), alTerminar: async (texto) => {
      estado(texto, "ok");
      await cargarHojas(p.id, true);
    } });
  } catch (err) { estado("No se pudo abrir el asistente. Revise su conexión.", "error"); }
}

function pintar() {
  pintarLista();
  pintarDetalle();
  if (actual) { cargarHojas(actual); cargarIncidencias(actual); }
  $("#bloqueCrear").hidden = !puedeCrear;
  $("#avisoSinPlan").hidden = puedeCrear;
}

// Guarda las listas de miembros de un proyecto. Quien puede hacerlo lo dicen las reglas: el administrador
// todo, y el coordinador el acceso del equipo y de los interesados (WEB-051).
async function guardarMiembros(p, cambios) {
  const d = Object.assign({ admins: p.admins || [], editores: p.editores || [], lectores: p.lectores || [],
                            roles: Object.assign({}, p.roles || {}), disciplinas: Object.assign({}, p.disciplinas || {}),
                            cargos: Object.assign({}, p.cargos || {}) }, cambios);
  // WEB-055: la version solo viaja cuando se esta subiendo de modelo; nunca se reescribe a la baja.
  if (!("versionRoles" in cambios)) delete d.versionRoles;
  d.correos = [...d.admins, ...d.editores, ...d.lectores];
  // quien ya no es miembro no deja rol, disciplina ni cargo detras: las reglas rechazan los huerfanos
  [d.roles, d.disciplinas, d.cargos].forEach((m) => Object.keys(m).forEach((c) => { if (!d.correos.includes(c)) delete m[c]; }));
  // WEB-051: el coordinador tiene que seguir siendo miembro y llevar ese rol. Si deja de cumplirlo, el
  // proyecto se queda sin coordinador en el mismo guardado; si no, las reglas rechazarian el cambio entero.
  if ("coordinador" in cambios || p.coordinador) {
    const c = ("coordinador" in cambios ? cambios.coordinador : p.coordinador) || "";
    d.coordinador = c && d.correos.includes(c) && d.roles[c] === "coordinador" ? c : "";
  }
  const datos = Object.assign({}, d, { actualizado: S.F.serverTimestamp() });
  await S.F.updateDoc(S.F.doc(S.db, "proyectos", p.id), datos);
  Object.assign(p, d);
}

function sinCorreo(p, correo) {
  const r = {};
  Object.keys(FUNCIONES).forEach((k) => (r[k] = (p[k] || []).filter((c) => c !== correo)));
  return r;
}

async function invitar(form) {
  const p = proyectos.find((x) => x.id === actual);
  const nota = $(".formulario__nota", form);
  const correo = form.correo.value.trim().toLowerCase();
  const funcion = form.funcion.value;
  const rol = form.rol ? form.rol.value : "equipo";
  const disciplina = form.disciplina ? form.disciplina.value : "ninguna";
  const cargo = form.cargo ? form.cargo.value.trim().slice(0, MAX_CARGO) : "";
  if (!CORREO.test(correo)) { nota.textContent = "Escriba un correo válido."; nota.className = "formulario__nota error"; form.correo.focus(); return; }
  if ((p.correos || []).includes(correo)) { nota.textContent = "Esa persona ya es miembro del proyecto."; nota.className = "formulario__nota error"; return; }
  if ((p.correos || []).length >= MAX_MIEMBROS) { nota.textContent = "El proyecto ya tiene el máximo de " + MAX_MIEMBROS + " miembros."; nota.className = "formulario__nota error"; return; }
  $$("button", form).forEach((b) => (b.disabled = true));
  try {
    const c = sinCorreo(p, correo);
    c[funcion] = [...c[funcion], correo];
    c.roles = Object.assign({}, p.roles || {}, { [correo]: rol });
    c.disciplinas = Object.assign({}, p.disciplinas || {}, { [correo]: disciplina });
    c.cargos = Object.assign({}, p.cargos || {});
    if (cargo) c.cargos[correo] = cargo; else delete c.cargos[correo];
    // invitar como coordinador nombra coordinador: el anterior pasa a equipo (uno por proyecto)
    if (rol === "coordinador") {
      const antes = p.coordinador || "";
      if (antes && antes !== correo) c.roles[antes] = "equipo";
      c.coordinador = correo;
    }
    await guardarMiembros(p, c);
    pintar();
    const n = $("#formInvitar .formulario__nota");
    if (n) { n.textContent = `Listo: ${correo} ahora es ${FUNCIONES[funcion].toLowerCase()} del proyecto.`; n.className = "formulario__nota ok"; }
  } catch (err) {
    nota.textContent = errorTexto(err); nota.className = "formulario__nota error";
    $$("button", form).forEach((b) => (b.disabled = false));
  }
}

async function crear(form) {
  const nota = $(".formulario__nota", form);
  const nombre = form.nombre.value.trim();
  const descripcion = form.descripcion.value.trim();
  if (nombre.length < 2) { nota.textContent = "Escriba el nombre del proyecto."; nota.className = "formulario__nota error"; form.nombre.focus(); return; }
  $$("button", form).forEach((b) => (b.disabled = true));
  nota.textContent = "Creando proyecto…"; nota.className = "formulario__nota";
  try {
    const ahora = S.F.serverTimestamp();
    const ref = await S.F.addDoc(S.F.collection(S.db, "proyectos"), {
      nombre: nombre.slice(0, 120), descripcion: descripcion.slice(0, 500),
      propietario: usuario.uid, propietarioCorreo: yo(),
      admins: [yo()], editores: [], lectores: [], correos: [yo()],
      roles: { [yo()]: "patrocinador" }, coordinador: "", versionRoles: 2,
      creado: ahora, actualizado: ahora
    });
    actual = ref.id;
    form.reset();
    nota.textContent = "";
    await cargar();
    pintar();
  } catch (err) {
    nota.textContent = err && err.code === "permission-denied"
      ? "Para crear proyectos necesita un plan de pago vigente." : errorTexto(err);
    nota.className = "formulario__nota error";
  }
  $$("button", form).forEach((b) => (b.disabled = false));
}

function enlazar() {
  $("#listaProyectos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pid]");
    if (!b) return;
    actual = b.dataset.pid;
    hojaEditando = null;
    pintar();
  });
  $("#formCrear").addEventListener("submit", (e) => { e.preventDefault(); crear(e.target); });
  const det = $("#detalleProyecto");
  det.addEventListener("submit", (e) => { if (e.target.id === "formInvitar") { e.preventDefault(); invitar(e.target); } });
  det.addEventListener("input", filtroHojas);
  det.addEventListener("input", filtroIncidencias);
  det.addEventListener("click", accionHoja);
  det.addEventListener("click", verHoja);
  det.addEventListener("click", verIncidencia);
  det.addEventListener("click", async (e) => {
    if (!e.target.closest(".planos-subir-version")) return;
    const p = proyectos.find((x) => x.id === actual);
    if (!p || tieneRolAnterior(p)) return;
    const b = e.target.closest(".planos-subir-version");
    b.disabled = true;
    try {
      await guardarMiembros(p, { versionRoles: 2 });
      pintarDetalle();
    } catch (err) {
      b.disabled = false;
      estado(errorTexto(err), "error");
    }
  });

  det.addEventListener("change", async (e) => {
    const campo = e.target.closest(".planos-rol, .planos-disciplina, .planos-cargo");
    if (campo) {
      const p = proyectos.find((x) => x.id === actual);
      const correo = campo.closest("tr").dataset.correo;
      const esRol = campo.classList.contains("planos-rol");
      const esCargo = campo.classList.contains("planos-cargo");
      const cambios = {};
      if (esCargo) {
        const cargos = Object.assign({}, p.cargos || {});
        const valor = campo.value.trim().slice(0, MAX_CARGO);
        if (valor) cargos[correo] = valor; else delete cargos[correo];
        cambios.cargos = cargos;
      } else if (esRol) {
        const roles = Object.assign({}, p.roles || {});
        roles[correo] = campo.value;
        // WEB-051: un solo coordinador. Darle el rol a alguien releva al anterior; quitarselo al que
        // coordina deja el proyecto sin coordinador, y ambas cosas van en el mismo guardado.
        const antes = p.coordinador || "";
        if (campo.value === "coordinador") {
          if (antes && antes !== correo) roles[antes] = "equipo";
          cambios.coordinador = correo;
        } else if (antes === correo) {
          cambios.coordinador = "";
        }
        cambios.roles = roles;
      } else {
        const disciplinas = Object.assign({}, p.disciplinas || {});
        disciplinas[correo] = campo.value;
        cambios.disciplinas = disciplinas;
      }
      campo.disabled = true;
      try {
        await guardarMiembros(p, cambios);
        estado(esCargo ? `${correo}: ${campo.value.trim() || "sin cargo"}.`
             : esRol ? `${correo}: ${nombreRol(campo.value)}.`
             : `${correo}: ${DISCIPLINAS[campo.value]}.`, "ok");
        pintar();
      } catch (err) { estado(errorTexto(err), "error"); pintar(); }
      return;
    }
    const sel = e.target.closest(".planos-funcion");
    if (!sel) return;
    const p = proyectos.find((x) => x.id === actual);
    const correo = sel.closest("tr").dataset.correo;
    const nueva = sel.value;
    sel.disabled = true;
    try {
      const c = sinCorreo(p, correo);
      c[nueva] = [...c[nueva], correo];
      await guardarMiembros(p, c);
      estado(`${correo} ahora es ${FUNCIONES[nueva].toLowerCase()}.`, "ok");
      pintar();
    } catch (err) { estado(errorTexto(err), "error"); pintar(); }
  });
  det.addEventListener("click", async (e) => {
    const p = proyectos.find((x) => x.id === actual);
    if (!p) return;
    if (e.target.closest(".planos-subir")) { subirPlanos(p); return; }
    if (e.target.closest(".planos-quitar")) {
      const correo = e.target.closest("tr").dataset.correo;
      if (!confirm(`¿Quitar a ${correo} del proyecto «${p.nombre}»? Dejará de verlo.`)) return;
      try { await guardarMiembros(p, sinCorreo(p, correo)); estado(`${correo} ya no es miembro.`, "ok"); pintar(); }
      catch (err) { estado(errorTexto(err), "error"); }
    } else if (e.target.closest(".planos-renombrar")) {
      const nombre = (prompt("Nombre del proyecto", p.nombre) || "").trim();
      if (!nombre || nombre === p.nombre) return;
      if (nombre.length < 2) { estado("El nombre debe tener al menos 2 caracteres.", "error"); return; }
      try {
        await S.F.updateDoc(S.F.doc(S.db, "proyectos", p.id), { nombre: nombre.slice(0, 120), actualizado: S.F.serverTimestamp() });
        p.nombre = nombre.slice(0, 120);
        estado("Nombre actualizado.", "ok"); pintar();
      } catch (err) { estado(errorTexto(err), "error"); }
    } else if (e.target.closest(".planos-eliminar")) {
      if (!confirm(`¿Eliminar el proyecto «${p.nombre}»? Sus miembros dejarán de verlo. Esta acción no se puede deshacer.`)) return;
      try {
        await S.F.deleteDoc(S.F.doc(S.db, "proyectos", p.id));
        actual = null; await cargar(); estado("Proyecto eliminado.", "ok"); pintar();
      } catch (err) { estado(errorTexto(err), "error"); }
    }
  });
}

let enlazado = false;
async function arrancar() {
  if (!S || !usuario || !$("#panelPlanos")) return;
  if (!usuario.emailVerified) {
    $("#contenidoPlanos").hidden = true;
    estado("Confirme primero su correo desde «Mi cuenta» para usar Planos.", "error");
    return;
  }
  estado("Cargando sus proyectos…");
  try {
    [puedeCrear] = await Promise.all([licenciaDePago(), cargar()]);
  } catch (err) {
    estado("No se pudieron leer sus proyectos. " + errorTexto(err), "error");
    return;
  }
  estado("");
  $("#contenidoPlanos").hidden = false;
  if (!enlazado) { enlazar(); enlazado = true; }
  pintar();
}

window.addEventListener("geomagni-sesion", (e) => { S = e.detail; arrancar(); });
window.addEventListener("geomagni-usuario", (e) => { usuario = e.detail; arrancar(); });
if (window.geomagniSesion) S = window.geomagniSesion;
if (window.geomagniUsuario) { usuario = window.geomagniUsuario; arrancar(); }
