// GEOMAGNI · «Mis compras» y resúmenes de las secciones plegables de «Mi cuenta» (WEB-068).
// Funciones puras, sin Firebase: reciben los pedidos y la licencia ya leídos y devuelven textos y datos,
// para poder probarlas fuera del navegador (banco pruebas/mi_cuenta_WEB068.mjs en la gestión).

export const ESTADOS_PEDIDO = { pendiente: "Pendiente de pago", aprobado: "Pagado", rechazado: "Rechazado", revisar: "En revisión" };

// Fecha de un Timestamp de Firestore, un Date o un texto ISO; null si no hay.
export function fechaDe(v) {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  const d = new Date(v);
  return isNaN(d) ? null : d;
}

export function fechaLarga(v) {
  const d = fechaDe(v);
  return d ? d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" }) : "";
}

export function pesos(v) { return "$" + Number(v || 0).toLocaleString("es-CO"); }

// Fecha de corte de un pedido pagado: la guarda la función de pagos desde WEB-068 (campo «corte»); para los
// pedidos anteriores se toma el vencimiento de la licencia si esa licencia salió de este pedido.
export function corteDe(p, lic) {
  if (p.estado !== "aprobado") return null;
  if (p.corte) return fechaDe(p.corte);
  if (lic && lic.pedido === p.id && lic.vence) return fechaDe(lic.vence);
  return null;
}

// Lo que se muestra de cada compra, de la más reciente a la más antigua.
export function filasCompras(pedidos, lic) {
  return [...(pedidos || [])]
    .sort((a, b) => (fechaDe(b.creado) || 0) - (fechaDe(a.creado) || 0))
    .map((p) => {
      const corte = corteDe(p, lic);
      const f = {
        id: p.id,
        codigo: String(p.id || "").slice(0, 8).toUpperCase(),
        plan: p.plan, periodo: p.periodo === "anual" ? "anual" : "mensual",
        valor: Number(p.valor) || 0, moneda: p.moneda || "COP",
        estado: p.estado, estadoTexto: ESTADOS_PEDIDO[p.estado] || String(p.estado || ""),
        pedido: fechaDe(p.creado), pagado: p.estado === "aprobado" ? fechaDe(p.resuelto) : null, corte,
        prueba: p.prueba === true, comprobante: p.estado === "aprobado",
        aviso: ""
      };
      if (p.estado === "pendiente") f.aviso = `Pago pendiente de ${pesos(f.valor)} ${f.moneda}. Si no terminó el pago, puede intentarlo de nuevo desde Planes.`;
      else if (p.estado === "rechazado") f.aviso = "El pago fue rechazado o cancelado. No se hizo ningún cobro por este pedido.";
      else if (p.estado === "revisar") f.aviso = "Recibimos el pago y lo estamos revisando. Le escribiremos a su correo.";
      return f;
    });
}

export function resumenCompras(filas) {
  if (!filas.length) return "Sin compras";
  const pend = filas.filter((f) => f.estado === "pendiente").length;
  const n = filas.length === 1 ? "1 compra" : filas.length + " compras";
  return pend ? `${n} · ${pend === 1 ? "1 pendiente" : pend + " pendientes"}` : n;
}

export function resumenEquipos(conTrama, autorizados, pendientes) {
  const partes = [];
  partes.push(conTrama === 1 ? "1 con TRAMA" : conTrama + " con TRAMA");
  partes.push(autorizados === 1 ? "1 autorizado" : autorizados + " autorizados");
  if (pendientes) partes.push(pendientes === 1 ? "1 por confirmar" : pendientes + " por confirmar");
  return partes.join(" · ");
}

export function resumenLicencia(lic, hoy = new Date()) {
  if (!lic) return "Sin activar";
  const vence = fechaDe(lic.vence);
  if (!vence) return "Activa";
  return vence > hoy ? "Vigente hasta el " + fechaLarga(vence) : "Vencida";
}

function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// Comprobante de pago en HTML listo para imprimir o guardar como PDF. No es factura electrónica de venta:
// esa la expide un proveedor autorizado por la DIAN (propuesta sin abrir en el backlog).
export function htmlComprobante(f, { nombre, correo, nombrePlan, pasarela, transaccion }) {
  const fila = (t, v) => v ? `<tr><th>${esc(t)}</th><td>${esc(v)}</td></tr>` : "";
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><title>Comprobante de pago ${esc(f.codigo)} · GEOMAGNI</title>
<style>
body{font-family:Arial,Helvetica,sans-serif;color:#1a1a1a;max-width:720px;margin:32px auto;padding:0 20px}
h1{font-size:1.4rem;margin:0 0 4px;color:#5B2A86}p{margin:4px 0}
table{width:100%;border-collapse:collapse;margin:20px 0}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #ddd;vertical-align:top}
th{width:40%;color:#555;font-weight:600}.total td{font-size:1.2rem;font-weight:700}
.nota{font-size:.85rem;color:#555;border-left:4px solid #FF7400;padding:8px 12px;background:#FFF5EC}
.prueba{color:#C0262D;font-weight:700}button{margin-top:16px;padding:10px 18px;font-size:1rem;cursor:pointer}
@media print{button{display:none}}
</style></head><body>
<h1>Comprobante de pago</h1>
<p><strong>GEOMAGNI SAS</strong> · NIT 902113610 · Cartagena, Colombia</p>
${f.prueba ? '<p class="prueba">PAGO DE PRUEBA: no corresponde a un cobro real.</p>' : ""}
<table>
${fila("Pedido", f.codigo)}
${fila("Cliente", nombre)}
${fila("Correo", correo)}
${fila("Producto", "TRAMA · Plan " + nombrePlan + " · " + f.periodo)}
${fila("Fecha del pedido", fechaLarga(f.pedido))}
${fila("Fecha de pago", fechaLarga(f.pagado))}
${fila("Vigente hasta (fecha de corte)", fechaLarga(f.corte))}
${fila("Medio de pago", pasarela)}
${fila("Transacción", transaccion)}
<tr class="total"><th>Valor pagado</th><td>${esc(pesos(f.valor) + " " + f.moneda)}</td></tr>
</table>
<p class="nota">Este documento es un comprobante de pago. No es una factura electrónica de venta.</p>
<button type="button" onclick="window.print()">Imprimir o guardar como PDF</button>
</body></html>`;
}

// ---------- Aportes voluntarios y crédito de fundador (PAG-001, 02/01/2027) ----------
export const ESTADOS_APORTE = { pendiente: "Pendiente de pago", aprobado: "Recibido", rechazado: "Rechazado", revisar: "En revisión" };

export function filasAportes(aportes) {
  return [...(aportes || [])]
    .sort((a, b) => (fechaDe(b.creado) || 0) - (fechaDe(a.creado) || 0))
    .map((a) => ({
      id: a.id, codigo: String(a.id || "").slice(0, 8).toUpperCase(),
      valor: Number(a.valor) || 0, moneda: a.moneda || "COP",
      estado: a.estado, estadoTexto: ESTADOS_APORTE[a.estado] || String(a.estado || ""),
      fecha: fechaDe(a.creado), recibido: a.estado === "aprobado" ? fechaDe(a.resuelto) : null,
      suma: a.estado === "aprobado"
    }));
}

// Crédito disponible según creditos/{uid} (lo escribe Firebase). Si aún no existe, cero y sin sello.
export function creditoDe(doc) {
  const total = doc && Number.isFinite(Number(doc.total)) ? Number(doc.total) : 0;
  return { total, fundador: !!(doc && doc.fundador) && total > 0, aportes: doc ? Number(doc.aportes) || 0 : 0 };
}

export function resumenComprasYAportes(filas, aportes, credito) {
  const base = resumenCompras(filas);
  const n = aportes.length;
  if (!n) return base;
  const partes = [filas.length ? base : null, n === 1 ? "1 aporte" : n + " aportes", credito && credito.fundador ? "fundador" : null];
  return partes.filter(Boolean).join(" · ");
}

// ---------- Sistema de créditos (WEB-069) ----------
// Lo que «Mi cuenta» muestra de los créditos. Mientras creditos.json diga activo=false, devuelve null y la página
// no muestra ningún monto de créditos (solo el crédito de fundador en pesos, que ya está aprobado).
export function vistaCreditos(cfg, doc, movimientos) {
  if (!cfg || cfg.activo !== true) return null;
  const saldo = doc && Number.isFinite(Number(doc.creditos)) ? Number(doc.creditos) : 0;
  const NOMBRES = { compra: "Compra", aporte: "Aporte", uso: "Uso de TRAMA", prueba: "Prueba", observacion: "Observación", idea: "Idea aceptada", primeros: "Primeros registrados" };
  const lista = [...(movimientos || [])]
    .sort((a, b) => (fechaDe(b.creado) || 0) - (fechaDe(a.creado) || 0))
    .map((m) => ({ motivo: NOMBRES[m.motivo] || String(m.motivo || ""), valor: Number(m.valor) || 0, fecha: fechaDe(m.creado), vence: fechaDe(m.vence) }));
  return { saldo, unidad: cfg.unidad && cfg.unidad !== "por definir" ? cfg.unidad : "créditos", movimientos: lista };
}
