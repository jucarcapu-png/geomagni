// GEOMAGNI · lector de archivos de Power BI en el navegador (WEB-050).
//
// Un .pbix o un .pbit es un ZIP. Dentro, lo que se puede leer sin Power BI:
//   · Report/Layout (JSON en UTF-16): las páginas del informe y sus visuales. Los informes guardados
//     en el formato nuevo (PBIR) lo llevan partido en Report/definition/pages/…/page.json y visual.json.
//   · DataModelSchema (solo en plantillas .pbit): las tablas, columnas y medidas con su fórmula DAX.
//   · Connections: si el informe se conecta a un modelo publicado en vez de llevar el suyo.
// Lo que NO se puede leer: DataModel, el modelo con los datos de un .pbix. Va comprimido con un
// formato propio de Microsoft (XPress9) y solo lo abren Power BI Desktop o el servicio.
// Sin librerías: el ZIP se recorre a mano y se descomprime con DecompressionStream del navegador.

const FIRMA_FIN = 0x06054b50, FIRMA_CENTRAL = 0x02014b50, FIRMA_LOCAL = 0x04034b50;

function entradasZip(buf) {
  const v = new DataView(buf);
  let fin = -1;
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) {
    if (v.getUint32(i, true) === FIRMA_FIN) { fin = i; break; }
  }
  if (fin < 0) throw new Error("El archivo no es un ZIP: no parece un informe de Power BI.");
  const total = v.getUint16(fin + 10, true);
  let p = v.getUint32(fin + 16, true);
  const dec = new TextDecoder("utf-8");
  const lista = [];
  for (let k = 0; k < total; k++) {
    if (v.getUint32(p, true) !== FIRMA_CENTRAL) throw new Error("El índice del ZIP está dañado.");
    const metodo = v.getUint16(p + 10, true);
    const comprimido = v.getUint32(p + 20, true);
    const tamano = v.getUint32(p + 24, true);
    const nLen = v.getUint16(p + 28, true), eLen = v.getUint16(p + 30, true), cLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const nombre = dec.decode(new Uint8Array(buf, p + 46, nLen));
    lista.push({ nombre, metodo, comprimido, tamano, local });
    p += 46 + nLen + eLen + cLen;
  }
  return lista;
}

async function bytesDe(buf, e) {
  const v = new DataView(buf);
  if (v.getUint32(e.local, true) !== FIRMA_LOCAL) throw new Error("Entrada del ZIP dañada: " + e.nombre);
  const inicio = e.local + 30 + v.getUint16(e.local + 26, true) + v.getUint16(e.local + 28, true);
  const datos = new Uint8Array(buf, inicio, e.comprimido);
  if (e.metodo === 0) return datos;
  if (e.metodo !== 8) throw new Error("Compresión no admitida en " + e.nombre);
  const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

// Power BI guarda sus JSON en UTF-16 LE; los de PBIR, en UTF-8.
function texto(b) {
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) return new TextDecoder("utf-8").decode(b.subarray(3));
  // Sin marca: si la mitad de los bytes impares son ceros, es UTF-16 (texto latino).
  const muestra = b.subarray(0, 400);
  const ceros = muestra.filter((x, i) => i % 2 === 1 && x === 0).length;
  return new TextDecoder(muestra.length > 1 && ceros >= muestra.length / 4 ? "utf-16le" : "utf-8").decode(b);
}
const json = (b) => JSON.parse(texto(b).replace(/^\uFEFF/, ""));

function contar(tipos) {
  const c = {};
  tipos.forEach((t) => { c[t] = (c[t] || 0) + 1; });
  return c;
}

function tipoVisual(config) {
  try {
    const c = typeof config === "string" ? JSON.parse(config) : config;
    return (c.singleVisual && c.singleVisual.visualType) || (c.visual && c.visual.visualType) || (c.singleVisualGroup ? "grupo" : "otro");
  } catch (e) { return "otro"; }
}

/**
 * Lee un .pbix o .pbit (ArrayBuffer) y devuelve lo que se puede saber de él sin Power BI.
 * @returns {Promise<{paginas: {nombre: string, visuales: Object<string, number>, total: number}[],
 *   tablas: {nombre: string, columnas: string[], medidas: {nombre: string, formula: string}[]}[],
 *   modelo: "legible"|"comprimido"|"conexion"|"ninguno", formato: "clasico"|"pbir"|"desconocido",
 *   version: string, archivos: string[]}>}
 */
export async function leerPowerBI(buf) {
  const entradas = entradasZip(buf);
  const por = new Map(entradas.map((e) => [e.nombre.replace(/\\/g, "/"), e]));
  const leer = async (n) => (por.has(n) ? json(await bytesDe(buf, por.get(n))) : null);
  const r = { paginas: [], tablas: [], modelo: "ninguno", formato: "desconocido", version: "", archivos: [...por.keys()] };

  if (por.has("Version")) r.version = texto(await bytesDe(buf, por.get("Version"))).trim().slice(0, 40);

  const layout = await leer("Report/Layout");
  if (layout) {
    r.formato = "clasico";
    r.paginas = (layout.sections || [])
      .sort((a, b) => (a.ordinal || 0) - (b.ordinal || 0))
      .map((s) => {
        const tipos = (s.visualContainers || []).map((vc) => tipoVisual(vc.config));
        return { nombre: s.displayName || s.name || "Página", visuales: contar(tipos), total: tipos.length };
      });
  } else {
    // PBIR: una carpeta por página y una por visual.
    const paginas = [...por.keys()].filter((n) => /^Report\/definition\/pages\/[^/]+\/page\.json$/.test(n));
    if (paginas.length) {
      r.formato = "pbir";
      const orden = ((await leer("Report/definition/pages/pages.json")) || {}).pageOrder || [];
      for (const n of paginas) {
        const carpeta = n.slice(0, -"page.json".length);
        const pag = (await leer(n)) || {};
        const visuales = [...por.keys()].filter((x) => x.startsWith(carpeta + "visuals/") && x.endsWith("/visual.json"));
        const tipos = [];
        for (const vn of visuales) tipos.push(tipoVisual(await leer(vn)));
        r.paginas.push({ id: pag.name || carpeta, nombre: pag.displayName || "Página", visuales: contar(tipos), total: tipos.length });
      }
      r.paginas.sort((a, b) => (orden.indexOf(a.id) + 1 || 1e9) - (orden.indexOf(b.id) + 1 || 1e9));
    }
  }

  const esquema = await leer("DataModelSchema");
  if (esquema && esquema.model) {
    r.modelo = "legible";
    r.tablas = (esquema.model.tables || [])
      .filter((t) => !/^(DateTableTemplate|LocalDateTable)_/.test(t.name || ""))
      .map((t) => ({
        nombre: t.name,
        columnas: (t.columns || []).filter((c) => c.type !== "rowNumber").map((c) => c.name),
        medidas: (t.measures || []).map((m) => ({ nombre: m.name,
          formula: Array.isArray(m.expression) ? m.expression.join("\n") : String(m.expression || "") }))
      }));
  } else if (por.has("DataModel")) {
    r.modelo = "comprimido";
  } else if (por.has("Connections")) {
    r.modelo = "conexion";
  }
  return r;
}

const NOMBRES_VISUAL = { tableEx: "tabla", pivotTable: "matriz", card: "tarjeta", multiRowCard: "tarjeta de varias filas",
  clusteredColumnChart: "columnas", clusteredBarChart: "barras", columnChart: "columnas", barChart: "barras",
  lineChart: "líneas", areaChart: "áreas", pieChart: "circular", donutChart: "anillo", slicer: "segmentador",
  map: "mapa", filledMap: "mapa coroplético", gauge: "medidor", textbox: "cuadro de texto", image: "imagen",
  shape: "forma", actionButton: "botón", kpi: "KPI", waterfallChart: "cascada", scatterChart: "dispersión",
  lineClusteredColumnComboChart: "líneas y columnas", ribbonChart: "cinta", treemap: "rectángulos", funnel: "embudo",
  grupo: "grupo", otro: "otro" };

/** Resumen en HTML para la lista de documentos. esc escapa el texto. */
export function resumenHTML(r, esc) {
  const modelo = {
    legible: `Incluye el modelo: ${r.tablas.length} ${r.tablas.length === 1 ? "tabla" : "tablas"}.`,
    comprimido: "Los datos van comprimidos en un formato de Microsoft que solo abren Power BI Desktop o el servicio de Power BI. Descárguelo para verlos o editarlos.",
    conexion: "Se conecta a un modelo publicado en Power BI: no trae los datos dentro.",
    ninguno: "No trae modelo de datos."
  }[r.modelo];
  const paginas = r.paginas.length
    ? `<ol class="pbi-paginas">${r.paginas.map((p) => `<li><strong>${esc(p.nombre)}</strong> · ${p.total} ${p.total === 1 ? "visual" : "visuales"}${
        p.total ? " <small>(" + Object.entries(p.visuales).map(([t, n]) => `${n} ${esc(NOMBRES_VISUAL[t] || t)}`).join(", ") + ")</small>" : ""}</li>`).join("")}</ol>`
    : "<p>No se encontraron páginas de informe.</p>";
  const tablas = r.tablas.length
    ? `<details class="pbi-tablas"><summary>Tablas y medidas</summary>${r.tablas.map((t) => `
        <p><strong>${esc(t.nombre)}</strong> · ${t.columnas.length} ${t.columnas.length === 1 ? "columna" : "columnas"}${
          t.medidas.length ? `, ${t.medidas.length} ${t.medidas.length === 1 ? "medida" : "medidas"}` : ""}</p>
        ${t.medidas.length ? `<ul>${t.medidas.map((m) => `<li><code>${esc(m.nombre)}</code> = <code>${esc(m.formula.slice(0, 300))}</code></li>`).join("")}</ul>` : ""}`).join("")}</details>`
    : "";
  return `<div class="pbi-resumen">
    <p class="planos-meta">${r.paginas.length} ${r.paginas.length === 1 ? "página" : "páginas"} de informe${r.version ? " · versión " + esc(r.version) : ""}. ${esc(modelo)}</p>
    ${paginas}${tablas}
  </div>`;
}
