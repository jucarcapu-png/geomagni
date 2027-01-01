// GEOMAGNI · textos y destinatarios de los avisos por correo (WEB-054, WEB-053, WEB-056).
// Sin dependencias: lo usa avisos.js y se puede probar con node a secas.

const SITIO = "https://jucarcapu-png.github.io/geomagni/";
const FUNCIONES = { admins: "administrador", editores: "editor", lectores: "lector" };
const TIPOS_DOC = { informe_diario: "Informe diario", informe_semanal: "Informe semanal",
                    plano: "Plano", foto: "Fotografía", otro: "Documento" };

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const minus = (c) => String(c || "").trim().toLowerCase();
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Sin casilla se entiende que sí recibe avisos, igual que en planos.js.
const recibeAvisos = (p, correo) => ((p && p.avisos) || {})[correo] !== false;

// Quiénes reciben el aviso: están en la lista, son miembros del proyecto, no apagaron sus avisos y
// no son quien hizo el cambio. Sin repetir y con correos válidos.
function destinatarios(proyecto, lista, excluir) {
  const miembros = new Set((proyecto.correos || []).map(minus));
  const fuera = minus(excluir);
  return [...new Set((lista || []).map(minus))]
    .filter((c) => CORREO.test(c) && c !== fuera && miembros.has(c) && recibeAvisos(proyecto, c));
}

// Correos que entraron al proyecto en este cambio.
function nuevosMiembros(antes, despues) {
  const habia = new Set(((antes && antes.correos) || []).map(minus));
  return [...new Set(((despues && despues.correos) || []).map(minus))].filter((c) => CORREO.test(c) && !habia.has(c));
}

function funcionDe(p, correo) {
  return Object.keys(FUNCIONES).find((k) => ((p && p[k]) || []).map(minus).includes(correo)) || null;
}

function armar(asunto, parrafos, enlace, boton) {
  const text = parrafos.join("\n\n") + (enlace ? "\n\n" + boton + ": " + enlace : "")
    + "\n\nGEOMAGNI TECNOLOGÍAS S.A.S.\nPuede dejar de recibir estos avisos desde el proyecto, en «Planos».";
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#262329;max-width:560px">
  ${parrafos.map((p) => `<p>${esc(p)}</p>`).join("\n  ")}
  ${enlace ? `<p><a href="${esc(enlace)}" style="display:inline-block;background:#5B2A86;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${esc(boton)}</a></p>` : ""}
  <p style="font-size:12px;color:#6B6470">GEOMAGNI TECNOLOGÍAS S.A.S. · Puede dejar de recibir estos avisos desde el proyecto, en «Planos».</p>
</div>`;
  return { subject: asunto, text, html };
}

function correoDocumento({ proyecto, carpeta, doc }) {
  const tipo = TIPOS_DOC[doc.tipo] || "Documento";
  return armar(`${proyecto.nombre}: ${tipo.toLowerCase()} nuevo en «${carpeta.nombre}»`, [
    `${doc.subidoPor || "Alguien del proyecto"} subió «${doc.nombre}» a la carpeta «${carpeta.nombre}» del proyecto «${proyecto.nombre}».`,
    "Lo puede abrir desde la plataforma con su cuenta GEOMAGNI."
  ], SITIO + "planos.html", "Abrir el proyecto");
}

function correoIncidencia({ proyecto, inc }) {
  const limite = inc.fechaLimite ? ` La fecha límite es el ${inc.fechaLimite}.` : "";
  return armar(`${proyecto.nombre}: le asignaron la incidencia #${inc.numero}`, [
    `Le asignaron la incidencia #${inc.numero}, «${inc.titulo}», en la hoja ${inc.hojaNumero || ""} del proyecto «${proyecto.nombre}».${limite}`,
    inc.descripcion ? "Descripción: " + String(inc.descripcion).slice(0, 500) : "Ábrala en la plataforma para ver el punto marcado sobre el plano."
  ], SITIO + "planos.html", "Ver la incidencia");
}

function correoInvitacion({ proyecto, correo }) {
  const f = FUNCIONES[funcionDe(proyecto, correo)] || "miembro";
  return armar(`Lo invitaron al proyecto «${proyecto.nombre}»`, [
    `${proyecto.propietarioCorreo || "El administrador"} lo agregó como ${f} del proyecto «${proyecto.nombre}» en la plataforma de GEOMAGNI.`,
    "Para verlo, ingrese con una cuenta GEOMAGNI de este mismo correo, ya confirmado. Si todavía no tiene cuenta, la inscripción no tiene costo."
  ], SITIO + "planos.html", "Ir a Planos");
}

module.exports = { SITIO, esc, minus, recibeAvisos, destinatarios, nuevosMiembros, funcionDe,
  correoDocumento, correoIncidencia, correoInvitacion };
