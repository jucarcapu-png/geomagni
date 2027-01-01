// GEOMAGNI · pantalla «Análisis de decisiones» de cada proyecto (WEB-058).
//
// Cinco herramientas sobre los cálculos de decisiones.js: AHP (varios criterios), Pareto 80/20,
// tres puntos con Monte Carlo y tornado, matriz de probabilidad e impacto y árbol de decisión.
// Cada análisis se anota en el REGISTRO DE DECISIONES del proyecto (subcolección «decisiones», el
// «decision log» del PMI): qué se decidió, en qué fase, con qué análisis, por qué, quién y cuándo.
// Un registro no se reescribe; lo ven los miembros, lo anotan quienes suben y solo lo quitan el
// administrador o el coordinador. Las entradas son genéricas: criterios, alternativas, partidas o
// columnas las pone el usuario; el Pareto agrupa por el campo o la columna que él escoja.
// planos.js la monta con montar(caja, contexto) al abrir un proyecto.

import * as D from "./decisiones.js";

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (x) => (Math.round(x * 1000) / 10).toLocaleString("es-CO") + " %";
const num = (x, d = 2) => Number(x).toLocaleString("es-CO", { maximumFractionDigits: d });
const lineas = (t) => String(t || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);

const HERRAMIENTAS = {
  ahp: "AHP, varios criterios",
  pareto: "Pareto 80/20",
  montecarlo: "Tres puntos y Monte Carlo",
  riesgos: "Probabilidad e impacto",
  arbol: "Árbol de decisión",
  evm: "Valor ganado",
  cpm: "Ruta crítica",
  poderinteres: "Poder e interés",
  raci: "Matriz RACI",
  ishikawa: "Causa y efecto",
  burnup: "Avance acumulado",
  registro: "Registro de decisiones"
};
const FASES = { inicio: "Inicio", planeacion: "Planeación", diseno: "Diseño", ejecucion: "Ejecución",
  monitoreo: "Monitoreo y control", cierre: "Cierre", demolicion: "Demolición", otra: "Otra" };
const PARA_QUE = {
  ahp: "Elegir entre alternativas cuando pesan varios criterios a la vez. Compare de dos en dos: la página calcula los pesos, revisa que los juicios sean coherentes (razón de consistencia menor de 0,10) y ordena las alternativas.",
  pareto: "Ver qué pocas causas explican la mayoría de los casos, para atacar primero esas.",
  montecarlo: "Saber qué tan probable es cumplir un plazo o un presupuesto cuando cada partida tiene un valor optimista, uno más probable y uno pesimista. Las partidas se suman una tras otra; el cronograma con actividades en paralelo lo calcula el programa que lo tiene, como TRAMA, y publica aquí su resultado.",
  riesgos: "Priorizar los riesgos por qué tan probables son y cuánto afectarían, de 1 a 5.",
  arbol: "Comparar alternativas cuando el resultado depende de eventos con probabilidad: gana la de mayor valor monetario esperado.",
  evm: "Saber si el proyecto va bien de costo y de plazo comparando lo planeado, lo hecho y lo gastado (valor ganado del PMI), y pronosticar cuánto costará al terminar.",
  cpm: "Calcular la ruta crítica: las actividades que, si se atrasan, atrasan todo el proyecto, y la holgura de las demás.",
  poderinteres: "Ubicar a cada interesado según su poder y su interés, para saber a quién gestionar de cerca, mantener satisfecho, informado o solo monitorear.",
  raci: "Dejar claro quién ejecuta (R), quién rinde cuentas (A), a quién se consulta (C) y a quién se informa (I). Cada actividad debe tener un solo A.",
  ishikawa: "Buscar las causas de un problema por categorías (espina de pescado, 6M) antes de decidir qué corregir. Se complementa con el Pareto.",
  burnup: "Ver el avance acumulado frente al alcance, cómo cambió el alcance y cuántos cortes faltan al ritmo actual, como en el tablero de la web.",
  registro: "Todas las decisiones del proyecto, con la fase, el análisis que las sustenta, quién decidió y cuándo. Queda como constancia de lo que llevó a ejecutar el proyecto así."
};

// ---------------------------------------------------------------- montaje

// contexto: { S, pid, yo, puedeGuardar, incidencias: () => [...] }
export function montar(caja, contexto) {
  if (!caja) return;
  caja.dataset.herramienta = caja.dataset.herramienta || "ahp";
  pintar(caja, contexto);
  if (!caja.dataset.enlazado) { caja.dataset.enlazado = "1"; enlazar(caja); }
  caja._contexto = contexto;
  cargarGuardados(caja);
}

function pintar(caja, ctx) {
  const h = caja.dataset.herramienta;
  caja.innerHTML = `
    <div class="decision-pestanas" role="tablist">${Object.keys(HERRAMIENTAS).map((k) => `
      <button type="button" role="tab" class="decision-pestana${k === h ? " activa" : ""}" data-herramienta="${k}" aria-selected="${k === h}">${HERRAMIENTAS[k]}</button>`).join("")}
    </div>
    <p class="planos-meta">${esc(PARA_QUE[h])}</p>
    ${h === "registro" ? registroHtml(caja, ctx) : `<form class="formulario decision-form" data-herramienta="${h}" novalidate>
      <div class="campo"><label for="decTitulo">Qué se decide</label>
        <input id="decTitulo" name="titulo" type="text" maxlength="150" placeholder="${h === "pareto" ? "Causas de las incidencias del mes" : "Sistema constructivo de la cubierta"}"></div>
      ${formulario(h, ctx)}
      <div class="planos-carpeta-form__pie">
        <button class="boton boton--morado" type="submit">Calcular</button>
        <span class="planos-meta decision-estado" role="status"></span>
      </div>
    </form>
    <div class="decision-resultado" aria-live="polite"></div>`}`;
}

function formulario(h, ctx) {
  if (h === "ahp") return `
    <div class="planos-fila">
      <div class="campo"><label for="decCriterios">Criterios, uno por línea</label>
        <textarea id="decCriterios" name="criterios" rows="5">Costo\nPlazo\nCalidad\nSeguridad</textarea></div>
      <div class="campo"><label for="decAlternativas">Alternativas, una por línea</label>
        <textarea id="decAlternativas" name="alternativas" rows="5"></textarea></div>
    </div>
    <button class="boton boton--contorno-oscuro decision-armar" type="button">Armar las comparaciones</button>
    <div class="decision-pares"></div>`;
  if (h === "pareto") {
    const campos = camposIncidencias(ctx);
    return `
    <div class="campo"><label for="decFuente">De dónde salen los datos</label>
      <select id="decFuente" name="fuente">
        <option value="manual">Escribirlos yo</option>
        <option value="csv">Un archivo CSV o Excel guardado como CSV</option>
        ${campos.length ? '<option value="incidencias">Las incidencias del proyecto</option>' : ""}
      </select></div>
    <div class="decision-fuente" data-fuente="manual">
      <div class="campo"><label for="decDatos">Una línea por categoría: categoría; cantidad o costo</label>
        <textarea id="decDatos" name="datos" rows="6" placeholder="Error de diseño; 18&#10;Interferencia entre disciplinas; 11&#10;Cambio del dueño; 4"></textarea></div>
    </div>
    <div class="decision-fuente" data-fuente="csv" hidden>
      <div class="campo"><label for="decArchivo">Archivo</label><input id="decArchivo" name="archivo" type="file" accept=".csv,text/csv"></div>
      <div class="planos-fila">
        <div class="campo"><label for="decColCat">Agrupar por la columna</label><select id="decColCat" name="colCategoria"></select></div>
        <div class="campo"><label for="decColVal">Sumar la columna</label><select id="decColVal" name="colValor"><option value="">No sumar: contar filas</option></select></div>
      </div>
    </div>
    <div class="decision-fuente" data-fuente="incidencias" hidden>
      <div class="campo"><label for="decCampo">Agrupar las incidencias por</label>
        <select id="decCampo" name="campo">${campos.map((c) => `<option value="${esc(c.clave)}">${esc(c.nombre)}</option>`).join("")}</select></div>
      <p class="planos-meta">Cuando las incidencias tengan una causa o categoría, aparecerá aquí para agrupar por ella.</p>
    </div>`;
  }
  if (h === "montecarlo") return `
    <div class="campo"><label for="decPartidas">Una línea por partida: nombre; optimista; más probable; pesimista</label>
      <textarea id="decPartidas" name="partidas" rows="6" placeholder="Excavación; 8; 10; 16&#10;Estructura; 20; 25; 40&#10;Acabados; 10; 12; 15"></textarea></div>
    <div class="planos-fila">
      <div class="campo"><label for="decUnidad">Unidad</label><input id="decUnidad" name="unidad" type="text" maxlength="20" value="días"></div>
      <div class="campo"><label for="decMeta">Meta (plazo o presupuesto)</label><input id="decMeta" name="meta" type="text" inputmode="decimal" placeholder="50"></div>
      <div class="campo"><label for="decDistribucion">Distribución</label>
        <select id="decDistribucion" name="distribucion"><option value="pert">PERT</option><option value="triangular">Triangular</option></select></div>
      <div class="campo"><label for="decIteraciones">Iteraciones</label>
        <select id="decIteraciones" name="iteraciones"><option>1000</option><option selected>5000</option><option>20000</option></select></div>
    </div>`;
  if (h === "riesgos") return `
    <div class="campo"><label for="decRiesgos">Una línea por riesgo: riesgo; probabilidad 1 a 5; impacto 1 a 5</label>
      <textarea id="decRiesgos" name="riesgos" rows="6" placeholder="Lluvias en la excavación; 4; 4&#10;Demora del permiso; 2; 5&#10;Ruido a vecinos; 3; 2"></textarea></div>`;
  if (h === "evm") return `
    <div class="planos-fila">
      <div class="campo"><label for="decBac">Presupuesto total (BAC)</label><input id="decBac" name="bac" type="text" inputmode="decimal"></div>
      <div class="campo"><label for="decPv">Valor planeado a la fecha (PV)</label><input id="decPv" name="pv" type="text" inputmode="decimal"></div>
      <div class="campo"><label for="decEv">Valor ganado (EV)</label><input id="decEv" name="ev" type="text" inputmode="decimal"></div>
      <div class="campo"><label for="decAc">Costo real (AC)</label><input id="decAc" name="ac" type="text" inputmode="decimal"></div>
    </div>
    <p class="planos-meta">El valor ganado es lo hecho valorado a precio del presupuesto. Cuando un producto como TRAMA publique estos valores, se llenarán solos.</p>`;
  if (h === "cpm") return `
    <div class="campo"><label for="decActividades">Una línea por actividad: actividad; duración; predecesoras separadas por comas</label>
      <textarea id="decActividades" name="actividades" rows="7" placeholder="Replanteo; 2&#10;Excavación; 5; Replanteo&#10;Cimentación; 8; Excavación&#10;Redes; 4; Excavación&#10;Estructura; 20; Cimentación, Redes"></textarea></div>`;
  if (h === "poderinteres") {
    const miembros = (ctx.miembros && ctx.miembros()) || [];
    return `
    <div class="campo"><label for="decInteresados">Una línea por interesado: nombre; poder 1 a 5; interés 1 a 5</label>
      <textarea id="decInteresados" name="interesados" rows="7">${esc(miembros.map((m) => `${m}; 3; 3`).join("\n"))}</textarea></div>
    <p class="planos-meta">Empieza con los miembros del proyecto; agregue también a quienes no tienen cuenta (vecinos, autoridades, proveedores).</p>`;
  }
  if (h === "raci") return `
    <div class="campo"><label for="decRaci">Primera línea: actividad; persona; persona… Las demás: actividad; R, A, C, I o vacío por persona</label>
      <textarea id="decRaci" name="raci" rows="7" placeholder="Actividad; Director; Residente; Interventor&#10;Aprobar planos; A; R; C&#10;Compras; A; R; I"></textarea></div>`;
  if (h === "ishikawa") return `
    <div class="campo"><label for="decEfecto">Efecto o problema</label><input id="decEfecto" name="efecto" type="text" maxlength="150" placeholder="Fisuras en la losa del piso 3"></div>
    <div class="campo"><label for="decCausas">Una línea por causa: categoría; causa (categorías sugeridas: ${esc(D.CATEGORIAS_6M.join(", "))})</label>
      <textarea id="decCausas" name="causas" rows="7" placeholder="Materiales; Concreto de baja resistencia&#10;Métodos; Curado insuficiente&#10;Mano de obra; Vibrado deficiente"></textarea></div>`;
  if (h === "burnup") return `
    <div class="campo"><label for="decCortes">Una línea por corte: fecha o sprint; hecho acumulado; alcance total</label>
      <textarea id="decCortes" name="cortes" rows="6" placeholder="Semana 1; 10; 100&#10;Semana 2; 25; 100&#10;Semana 3; 40; 120"></textarea></div>`;
  return `
    <div class="campo"><label for="decArbol">Una alternativa por línea con su costo (negativo si es gasto); debajo, con sangría, sus resultados: nombre; probabilidad; valor</label>
      <textarea id="decArbol" name="arbol" rows="8" placeholder="Reforzar la estructura; -100&#10;  Pasa la prueba; 0,6; 300&#10;  No pasa; 0,4; -50&#10;Demoler y construir; -250&#10;  Sin sorpresas; 0,9; 420&#10;  Hallazgos en el suelo; 0,1; 150"></textarea></div>`;
}

// Campos de las incidencias por los que tiene sentido agrupar: los conocidos con su nombre, más
// cualquier otro campo de texto corto que traigan (así una «causa» futura aparece sola).
const NOMBRES_CAMPO = { hojaNumero: "Hoja", responsable: "Responsable", estado: "Estado", causa: "Causa", categoria: "Categoría" };
const NO_AGRUPAR = new Set(["titulo", "descripcion", "hoja", "creadoPor", "actualizadoPor", "fechaLimite"]);
function camposIncidencias(ctx) {
  const lista = ctx.incidencias() || [];
  if (!lista.length) return [];
  const claves = new Set();
  lista.forEach((i) => Object.keys(i).forEach((k) => {
    if (!NO_AGRUPAR.has(k) && k !== "id" && typeof i[k] === "string" && i[k].length <= 80) claves.add(k);
  }));
  return [...claves].map((k) => ({ clave: k, nombre: NOMBRES_CAMPO[k] || k }))
    .sort((a, b) => (NOMBRES_CAMPO[b.clave] ? 1 : 0) - (NOMBRES_CAMPO[a.clave] ? 1 : 0) || a.nombre.localeCompare(b.nombre, "es"));
}

// Pestaña del registro: la tabla de decisiones, exportable, y una decisión sin análisis.
function registroHtml(caja, ctx) {
  return `
    <div class="decision-guardados"><p class="planos-vacio">Cargando el registro…</p></div>
    ${ctx.puedeGuardar ? `<form class="formulario decision-manual-form" novalidate>
      <h4 class="planos-subtitulo">Anotar una decisión sin análisis</h4>
      ${camposRegistro("")}
      <div class="campo"><label for="decQue">Qué se decidió sobre</label><input id="decQue" name="titulo" type="text" maxlength="150"></div>
      <div class="planos-carpeta-form__pie">
        <button class="boton boton--morado" type="submit">Anotar en el registro</button>
        <span class="planos-meta decision-estado" role="status"></span>
      </div>
    </form>` : ""}`;
}
function camposRegistro(decision) {
  return `<div class="planos-fila">
      <div class="campo"><label>Fase</label><select name="fase">${Object.keys(FASES).map((k) => `<option value="${k}"${k === "planeacion" ? " selected" : ""}>${FASES[k]}</option>`).join("")}</select></div>
      <div class="campo"><label>Decisión tomada</label><input name="decision" type="text" maxlength="300" value="${esc(decision)}"></div>
    </div>
    <div class="campo"><label>Por qué</label><textarea name="justificacion" rows="2" maxlength="2000" placeholder="Para qué sirve esta decisión al proyecto y por qué esta alternativa"></textarea></div>`;
}

// ---------------------------------------------------------------- AHP: comparaciones por pares

const OPCIONES_PAR = [9, 7, 5, 3, 1, 1 / 3, 1 / 5, 1 / 7, 1 / 9];
function etiquetaPar(v, a, b) {
  if (v === 1) return `${a} y ${b} pesan igual`;
  const fuerte = v > 1 ? a : b, debil = v > 1 ? b : a;
  const k = v > 1 ? v : 1 / v;
  const t = D.ESCALA_SAATY.find((e) => e.valor === Math.round(k)).texto;
  return `${fuerte} es ${t} que ${debil} (${Math.round(k)})`;
}
function selectPar(nombre, a, b, valor = 1) {
  return `<label class="decision-par"><span>${esc(a)} frente a ${esc(b)}</span>
    <select name="${nombre}">${OPCIONES_PAR.map((v) => `<option value="${v}"${Math.abs(v - valor) < 1e-9 ? " selected" : ""}>${esc(etiquetaPar(v, a, b))}</option>`).join("")}</select></label>`;
}
function armarPares(form) {
  const criterios = lineas(form.criterios.value), alternativas = lineas(form.alternativas.value);
  const caja = form.querySelector(".decision-pares");
  if (criterios.length < 2 || alternativas.length < 2) {
    caja.innerHTML = '<p class="planos-meta">Escriba al menos dos criterios y dos alternativas.</p>';
    return;
  }
  if (criterios.length > 10 || alternativas.length > 10) {
    caja.innerHTML = '<p class="planos-meta">Son máximo diez criterios y diez alternativas.</p>';
    return;
  }
  const pares = (lista, prefijo) => {
    const out = [];
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++) out.push(selectPar(`${prefijo}-${i}-${j}`, lista[i], lista[j]));
    return out.join("");
  };
  caja.innerHTML = `
    <fieldset class="decision-grupo"><legend>¿Qué criterio pesa más?</legend>${pares(criterios, "c")}</fieldset>
    ${criterios.map((c, k) => `<fieldset class="decision-grupo"><legend>En «${esc(c)}», ¿qué alternativa es mejor?</legend>${pares(alternativas, "a" + k)}</fieldset>`).join("")}`;
  caja.dataset.criterios = JSON.stringify(criterios);
  caja.dataset.alternativas = JSON.stringify(alternativas);
}
function juicios(form, prefijo, n) {
  const out = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const s = form.querySelector(`select[name="${prefijo}-${i}-${j}"]`);
    if (!s) throw new Error("Pulse «Armar las comparaciones» y complételas.");
    out.push(Number(s.value));
  }
  return out;
}

// ---------------------------------------------------------------- cálculo

function calcular(h, form, ctx) {
  if (h === "ahp") {
    const caja = form.querySelector(".decision-pares");
    if (!caja.dataset.criterios) throw new Error("Pulse «Armar las comparaciones» y complételas.");
    const criterios = JSON.parse(caja.dataset.criterios), alternativas = JSON.parse(caja.dataset.alternativas);
    if (JSON.stringify(criterios) !== JSON.stringify(lineas(form.criterios.value))
      || JSON.stringify(alternativas) !== JSON.stringify(lineas(form.alternativas.value)))
      throw new Error("Cambió los criterios o las alternativas: vuelva a armar las comparaciones.");
    const datos = { criterios, alternativas, juiciosCriterios: juicios(form, "c", criterios.length),
      juiciosAlternativas: criterios.map((_, k) => juicios(form, "a" + k, alternativas.length)) };
    return { datos, resultado: D.ahp(datos) };
  }
  if (h === "pareto") {
    const fuente = form.fuente.value;
    let items, detalle;
    if (fuente === "manual") {
      items = D.leerTabla(form.datos.value, ["valor"]).map((f) => ({ categoria: f.nombre, valor: f.valor }));
      detalle = {};
    } else if (fuente === "csv") {
      const csv = form._csv;
      if (!csv) throw new Error("Escoja el archivo CSV.");
      items = D.itemsPareto(csv.filas, form.colCategoria.value, form.colValor.value);
      detalle = { archivo: csv.nombre, columna: form.colCategoria.value, suma: form.colValor.value || null };
    } else {
      items = D.itemsPareto(ctx.incidencias() || [], form.campo.value);
      detalle = { campo: form.campo.value };
    }
    return { datos: { fuente, ...detalle, items: items.slice(0, 500) }, resultado: D.pareto(items) };
  }
  if (h === "montecarlo") {
    const partidas = D.leerTabla(form.partidas.value, ["optimista", "probable", "pesimista"]);
    const meta = form.meta.value.trim() === "" ? undefined : D.numero(form.meta.value);
    if (meta !== undefined && !Number.isFinite(meta)) throw new Error("La meta no es un número.");
    const datos = { partidas, meta: meta === undefined ? null : meta, unidad: form.unidad.value.trim().slice(0, 20),
      distribucion: form.distribucion.value, iteraciones: Number(form.iteraciones.value), semilla: Math.floor(Math.random() * 2 ** 31) };
    const mc = D.montecarlo({ ...datos, meta });
    return { datos, resultado: { montecarlo: mc, tornado: D.tornado(partidas),
      pert: partidas.map((p) => ({ nombre: p.nombre, ...D.pert(p) })) } };
  }
  if (h === "riesgos") {
    const riesgos = D.leerTabla(form.riesgos.value, ["probabilidad", "impacto"]);
    return { datos: { riesgos }, resultado: D.matrizPI(riesgos) };
  }
  if (h === "evm") {
    const datos = { bac: D.numero(form.bac.value), pv: D.numero(form.pv.value), ev: D.numero(form.ev.value), ac: D.numero(form.ac.value) };
    return { datos, resultado: D.valorGanado(datos) };
  }
  if (h === "cpm") {
    const actividades = D.leerActividades(form.actividades.value);
    return { datos: { actividades }, resultado: D.rutaCritica(actividades) };
  }
  if (h === "poderinteres") {
    const interesados = D.leerTabla(form.interesados.value, ["poder", "interes"]);
    return { datos: { interesados }, resultado: D.poderInteres(interesados) };
  }
  if (h === "raci") {
    const filas = D.leerRaci(form.raci.value);
    return { datos: { filas }, resultado: D.raci(filas) };
  }
  if (h === "ishikawa") {
    const causas = lineas(form.causas.value).map((l) => {
      const i = l.indexOf(";");
      return i < 0 ? { categoria: "Otras", causa: l } : { categoria: l.slice(0, i).trim(), causa: l.slice(i + 1).trim() };
    });
    return { datos: { efecto: form.efecto.value.trim(), causas }, resultado: D.causaEfecto(form.efecto.value, causas) };
  }
  if (h === "burnup") {
    const cortes = D.leerTabla(form.cortes.value, ["hecho", "alcance"]).map((c) => ({ fecha: c.nombre, hecho: c.hecho, alcance: c.alcance }));
    return { datos: { cortes }, resultado: D.avanceAcumulado(cortes) };
  }
  const texto = form.arbol.value;
  return { datos: { texto }, resultado: D.arbolDecision(D.leerArbol(texto)) };
}

// ---------------------------------------------------------------- resultados

function barraSvg(filas, ancho = 560) {
  // Pareto: barras con la línea del acumulado y la marca del 80 %.
  const alto = 180, pie = 36, n = filas.length, bw = Math.max(8, Math.floor((ancho - 40) / n) - 6);
  const max = Math.max(...filas.map((f) => f.valor));
  const x = (i) => 30 + i * (bw + 6);
  const linea = filas.map((f, i) => `${x(i) + bw / 2},${alto - f.acumulado * alto}`).join(" ");
  return `<svg class="decision-grafica" viewBox="0 0 ${ancho} ${alto + pie}" role="img" aria-label="Diagrama de Pareto">
    <line x1="28" y1="${alto - 0.8 * alto}" x2="${ancho}" y2="${alto - 0.8 * alto}" class="g-corte"/>
    <text x="${ancho - 4}" y="${alto - 0.8 * alto - 4}" text-anchor="end" class="g-texto">80 %</text>
    ${filas.map((f, i) => `<rect x="${x(i)}" y="${alto - (f.valor / max) * alto}" width="${bw}" height="${(f.valor / max) * alto}" class="${f.vital ? "g-vital" : "g-barra"}"><title>${esc(f.categoria)}: ${num(f.valor)}</title></rect>
      <text x="${x(i) + bw / 2}" y="${alto + 14}" text-anchor="middle" class="g-texto">${esc(String(f.categoria).slice(0, 10))}</text>`).join("")}
    <polyline points="${linea}" class="g-linea"/>
  </svg>`;
}
function histogramaSvg(mc, meta, ancho = 560) {
  const alto = 160, max = Math.max(...mc.histograma.map((h) => h.cuenta)), n = mc.histograma.length;
  const bw = (ancho - 20) / n, rango = mc.max - mc.min || 1;
  const xv = (v) => 10 + ((v - mc.min) / rango) * (ancho - 20);
  const marca = (v, clase, txt) => (v >= mc.min && v <= mc.max ? `<line x1="${xv(v)}" y1="0" x2="${xv(v)}" y2="${alto}" class="${clase}"/><text x="${xv(v) + 3}" y="12" class="g-texto">${txt}</text>` : "");
  return `<svg class="decision-grafica" viewBox="0 0 ${ancho} ${alto + 20}" role="img" aria-label="Distribución del total">
    ${mc.histograma.map((h, i) => `<rect x="${10 + i * bw}" y="${alto - (h.cuenta / max) * alto}" width="${Math.max(1, bw - 1)}" height="${(h.cuenta / max) * alto}" class="g-barra"/>`).join("")}
    ${marca(mc.p80, "g-corte", "P80")}${meta !== null && meta !== undefined ? marca(meta, "g-meta", "Meta") : ""}
    <text x="10" y="${alto + 16}" class="g-texto">${num(mc.min)}</text><text x="${ancho - 10}" y="${alto + 16}" text-anchor="end" class="g-texto">${num(mc.max)}</text>
  </svg>`;
}
function tornadoSvg(t, ancho = 560) {
  const fila = 22, alto = t.barras.length * fila + 10;
  const min = Math.min(...t.barras.map((b) => b.bajo)), max = Math.max(...t.barras.map((b) => b.alto));
  const rango = max - min || 1, izq = 150, xv = (v) => izq + ((v - min) / rango) * (ancho - izq - 10);
  return `<svg class="decision-grafica" viewBox="0 0 ${ancho} ${alto}" role="img" aria-label="Diagrama de tornado">
    <line x1="${xv(t.base)}" y1="0" x2="${xv(t.base)}" y2="${alto}" class="g-corte"/>
    ${t.barras.map((b, i) => `<text x="${izq - 6}" y="${i * fila + 15}" text-anchor="end" class="g-texto">${esc(b.nombre.slice(0, 22))}</text>
      <rect x="${xv(b.bajo)}" y="${i * fila + 4}" width="${Math.max(1, xv(b.alto) - xv(b.bajo))}" height="${fila - 8}" class="g-vital"><title>${esc(b.nombre)}: ${num(b.bajo)} a ${num(b.alto)}</title></rect>`).join("")}
  </svg>`;
}

function mostrar(h, datos, r) {
  if (h === "ahp") return `
    ${r.consistente ? "" : `<p class="decision-aviso">Los juicios no son coherentes en: ${esc(r.inconsistentes.join(", "))}. Revíselos antes de decidir (razón de consistencia de 0,10 o más).</p>`}
    <p><strong>Recomendada: ${esc(r.ranking[0].alternativa)}</strong> (${pct(r.ranking[0].puntaje)}).</p>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Alternativa</th><th>Puntaje</th></tr></thead><tbody>
      ${r.ranking.map((a) => `<tr><td>${esc(a.alternativa)}</td><td>${pct(a.puntaje)}</td></tr>`).join("")}</tbody></table></div>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Criterio</th><th>Peso</th><th>Consistencia de sus juicios</th></tr></thead><tbody>
      ${r.criterios.map((c, i) => `<tr><td>${esc(c.criterio)}</td><td>${pct(c.peso)}</td><td>${num(r.porCriterio[i].rc, 3)}</td></tr>`).join("")}</tbody></table></div>
    <p class="planos-meta">Consistencia entre criterios: ${num(r.consistenciaCriterios, 3)}. El AHP apoya la decisión; no reemplaza el criterio de quien decide.</p>`;
  if (h === "pareto") return `
    <p><strong>${r.vitales.length} de ${r.filas.length}</strong> causas explican el ${pct(r.filas.filter((f) => f.vital).slice(-1)[0].acumulado)}: ${esc(r.vitales.join(", "))}.</p>
    ${barraSvg(r.filas)}
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Causa</th><th>Valor</th><th>%</th><th>Acumulado</th></tr></thead><tbody>
      ${r.filas.map((f) => `<tr${f.vital ? ' class="decision-vital"' : ""}><td>${esc(f.categoria)}</td><td>${num(f.valor)}</td><td>${pct(f.porcentaje)}</td><td>${pct(f.acumulado)}</td></tr>`).join("")}</tbody></table></div>`;
  if (h === "montecarlo") {
    const mc = r.montecarlo, u = esc(datos.unidad || "");
    return `
    <p>${mc.probabilidadMeta !== undefined ? `<strong>Probabilidad de cumplir la meta de ${num(mc.meta)} ${u}: ${pct(mc.probabilidadMeta)}.</strong> ` : ""}
      Con 80 % de confianza el total no pasa de <strong>${num(mc.p80)} ${u}</strong>.</p>
    <p class="planos-meta">La suma de los valores más probables (${num(mc.sumaProbable)} ${u}) solo se cumple en el ${pct(mc.probabilidadDelMasProbable)} de los casos.
      Media ${num(mc.media)} · P10 ${num(mc.p10)} · P50 ${num(mc.p50)} · P90 ${num(mc.p90)} · ${mc.iteraciones} iteraciones.
      Reserva para contingencias al 80 %: <strong>${num(mc.reservaP80)} ${u}</strong>.</p>
    ${histogramaSvg(mc, mc.meta)}
    <h4 class="planos-subtitulo">Qué partida pesa más (tornado)</h4>
    ${tornadoSvg(r.tornado)}
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Partida</th><th>Media PERT</th><th>Desviación</th></tr></thead><tbody>
      ${r.pert.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${num(p.media)}</td><td>${num(p.desviacion)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  if (h === "riesgos") return `
    <p>${r.cuenta.alto} alto · ${r.cuenta.medio} medio · ${r.cuenta.bajo} bajo.</p>
    <div class="decision-matriz" role="img" aria-label="Matriz de probabilidad e impacto">
      ${[5, 4, 3, 2, 1].map((p) => [1, 2, 3, 4, 5].map((i) => {
        const s = p * i, nivel = s >= 15 ? "alto" : s >= 6 ? "medio" : "bajo";
        return `<span class="decision-celda decision-celda--${nivel}">${r.celdas[p - 1][i - 1] || ""}</span>`;
      }).join("")).join("")}
    </div>
    <p class="planos-meta">Filas: probabilidad, de 5 arriba a 1 abajo. Columnas: impacto, de 1 a 5.</p>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Riesgo</th><th>P</th><th>I</th><th>P × I</th><th>Nivel</th></tr></thead><tbody>
      ${r.riesgos.map((x) => `<tr><td>${esc(x.nombre)}</td><td>${x.probabilidad}</td><td>${x.impacto}</td><td>${x.puntaje}</td><td>${x.nivel}</td></tr>`).join("")}</tbody></table></div>`;
  if (h === "evm") {
    const f = (x, d = 2) => (x === null ? "—" : num(x, d));
    return `
    <p><strong>${esc(r.lectura)}</strong></p>
    <div class="tabla-envoltura"><table class="tabla"><tbody>
      <tr><td>Variación de costo (CV = EV − AC)</td><td>${f(r.cv)}</td></tr>
      <tr><td>Variación de plazo (SV = EV − PV)</td><td>${f(r.sv)}</td></tr>
      <tr><td>Índice de costo (CPI = EV / AC)</td><td>${f(r.cpi, 3)}</td></tr>
      <tr><td>Índice de plazo (SPI = EV / PV)</td><td>${f(r.spi, 3)}</td></tr>
      <tr><td>Costo estimado al terminar (EAC = BAC / CPI)</td><td>${f(r.eac)}</td></tr>
      <tr><td>Falta por gastar (ETC = EAC − AC)</td><td>${f(r.etc)}</td></tr>
      <tr><td>Desviación al terminar (VAC = BAC − EAC)</td><td>${f(r.vac)}</td></tr>
      <tr><td>Eficiencia necesaria para cumplir (TCPI)</td><td>${f(r.tcpi, 3)}</td></tr>
      <tr><td>Avance / gastado del presupuesto</td><td>${pct(r.avance)} / ${pct(r.gastado)}</td></tr>
    </tbody></table></div>`;
  }
  if (h === "cpm") return `
    <p><strong>Duración total: ${num(r.duracion)}.</strong> Ruta crítica: ${esc(r.ruta.join(" → "))}.</p>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Actividad</th><th>Duración</th><th>Inicio temprano</th><th>Fin temprano</th><th>Inicio tardío</th><th>Fin tardío</th><th>Holgura</th></tr></thead><tbody>
      ${r.actividades.map((a) => `<tr${a.critica ? ' class="decision-vital"' : ""}><td>${esc(a.nombre)}</td><td>${num(a.duracion)}</td><td>${num(a.it)}</td><td>${num(a.ft)}</td><td>${num(a.itt)}</td><td>${num(a.ftt)}</td><td>${num(a.holgura)}</td></tr>`).join("")}</tbody></table></div>`;
  if (h === "poderinteres") return `
    <div class="decision-cuadrantes">
      ${[["satisfecho", "Poder alto, interés bajo"], ["cerca", "Poder alto, interés alto"], ["monitorear", "Poder bajo, interés bajo"], ["informado", "Poder bajo, interés alto"]].map(([k, t]) => `
        <div class="decision-cuadrante decision-cuadrante--${k}"><strong>${esc(D.CUADRANTES[k])}</strong><small>${t}</small>
          <ul>${r.grupos[k].map((n) => `<li>${esc(n)}</li>`).join("") || "<li>—</li>"}</ul></div>`).join("")}
    </div>`;
  if (h === "raci") return `
    <p><strong>${r.valida ? "La matriz cumple las reglas." : "Hay actividades por corregir."}</strong></p>
    <ul>${r.actividades.filter((a) => a.problemas.length).map((a) => `<li>«${esc(a.actividad)}» ${esc(a.problemas.join(" y "))}.</li>`).join("")}</ul>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Persona</th><th>Actividades que ejecuta o de las que rinde cuentas</th></tr></thead><tbody>
      ${Object.entries(r.carga).sort((a, b) => b[1] - a[1]).map(([p, n]) => `<tr><td>${esc(p)}</td><td>${n}</td></tr>`).join("")}</tbody></table></div>`;
  if (h === "ishikawa") return `
    <div class="decision-espina"><div class="decision-espina__efecto">${esc(r.efecto)}</div>
      ${r.categorias.map((c) => `<div class="decision-espina__rama"><strong>${esc(c.categoria)}</strong><ul>${c.causas.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`).join("")}
    </div>
    <p class="planos-meta">Para saber cuáles pesan más, cuente cuántas veces aparece cada causa y llévelas al Pareto.</p>`;
  if (h === "burnup") {
    const ancho = 560, alto = 160, n = r.cortes.length, max = Math.max(...r.cortes.map((c) => c.alcance));
    const x = (i) => 30 + (i / Math.max(1, n - 1)) * (ancho - 40), y = (v) => alto - (v / max) * alto;
    return `
    <p><strong>Ritmo: ${num(r.ritmo)} por corte.</strong> ${r.cortesParaTerminar === null ? "Sin ritmo no se puede pronosticar el final." : `Al ritmo actual faltan unos ${r.cortesParaTerminar} cortes.`}
      ${r.cambioAlcance ? ` El alcance cambió en ${num(r.cambioAlcance)}.` : ""}</p>
    <svg class="decision-grafica" viewBox="0 0 ${ancho} ${alto + 20}" role="img" aria-label="Avance acumulado">
      <polyline points="${r.cortes.map((c, i) => `${x(i)},${y(c.alcance)}`).join(" ")}" class="g-corte"/>
      <polyline points="${r.cortes.map((c, i) => `${x(i)},${y(c.hecho)}`).join(" ")}" class="g-linea"/>
      ${r.cortes.map((c, i) => `<text x="${x(i)}" y="${alto + 14}" text-anchor="middle" class="g-texto">${esc(c.fecha.slice(0, 10))}</text>`).join("")}
    </svg>
    <p class="planos-meta">Línea punteada: alcance. Línea continua: lo hecho.</p>`;
  }
  return `
    <p><strong>Mejor valor esperado: ${esc(r.mejor)}</strong> (${num(r.vme)}).</p>
    <div class="tabla-envoltura"><table class="tabla"><thead><tr><th>Alternativa</th><th>Costo</th><th>Valor esperado</th></tr></thead><tbody>
      ${r.opciones.map((o) => `<tr${o.nombre === r.mejor ? ' class="decision-vital"' : ""}><td>${esc(o.nombre)}</td><td>${num(o.costo)}</td><td>${num(o.vme)}</td></tr>`).join("")}</tbody></table></div>`;
}

// ---------------------------------------------------------------- guardar y listar

// Lo que se guarda se recorta: el resultado de Monte Carlo sin el detalle de cada iteración.
function resumen(h, r) {
  if (h === "montecarlo") {
    const m = r.montecarlo;
    return { media: m.media, p10: m.p10, p50: m.p50, p80: m.p80, p90: m.p90, meta: m.meta ?? null,
      probabilidadMeta: m.probabilidadMeta ?? null, iteraciones: m.iteraciones };
  }
  if (h === "ahp") return { recomendada: r.ranking[0].alternativa, ranking: r.ranking, consistente: r.consistente };
  if (h === "pareto") return { vitales: r.vitales, total: r.total };
  if (h === "riesgos") return { cuenta: r.cuenta, primero: r.riesgos[0] ? r.riesgos[0].nombre : "" };
  if (h === "evm") return { cpi: r.cpi, spi: r.spi, eac: r.eac, vac: r.vac };
  if (h === "cpm") return { duracion: r.duracion, ruta: r.ruta };
  if (h === "poderinteres") return { grupos: r.grupos };
  if (h === "raci") return { valida: r.valida, carga: r.carga };
  if (h === "ishikawa") return { efecto: r.efecto, categorias: r.categorias.map((c) => c.categoria) };
  if (h === "burnup") return { ritmo: r.ritmo, cortesParaTerminar: r.cortesParaTerminar, cambioAlcance: r.cambioAlcance };
  return { mejor: r.mejor, vme: r.vme };
}

function sugerida(h, r) {
  if (h === "ahp") return r.ranking[0].alternativa;
  if (h === "arbol") return r.mejor;
  if (h === "pareto") return "Atacar primero: " + r.vitales.join(", ");
  if (h === "riesgos") return r.riesgos[0] ? "Tratar primero: " + r.riesgos[0].nombre : "";
  if (h === "cpm") return "Vigilar la ruta crítica: " + r.ruta.join(", ");
  if (h === "raci" && r.valida) return "Aprobar la matriz de responsabilidades";
  return "";
}

// Anota en el registro de decisiones. Los campos y límites son los que exigen las reglas.
async function guardar(caja, { h, titulo, fase, decision, justificacion, datos, r }) {
  const ctx = caja._contexto;
  if (!FASES[fase]) throw new Error("Escoja la fase.");
  if (!decision) throw new Error("Escriba la decisión tomada.");
  await ctx.S.F.addDoc(ctx.S.F.collection(ctx.S.db, "proyectos", ctx.pid, "decisiones"), {
    herramienta: h, titulo: titulo.slice(0, 150), fase, decision: decision.slice(0, 300), justificacion: justificacion.slice(0, 2000),
    datos: datos ? JSON.stringify(datos).slice(0, 20000) : "", resultado: r ? JSON.stringify(resumen(h, r)).slice(0, 5000) : "",
    creadoPor: ctx.yo(), creado: ctx.S.F.serverTimestamp()
  });
  await cargarGuardados(caja);
}

function exportarRegistro(lista) {
  const celda = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const filas = [["Fecha", "Fase", "Qué se decidió", "Herramienta", "Decisión", "Por qué", "Quién"]].concat(lista.map((d) => [
    d.creado && d.creado.seconds ? new Date(d.creado.seconds * 1000).toISOString().slice(0, 10) : "",
    FASES[d.fase] || d.fase || "", d.titulo, HERRAMIENTAS[d.herramienta] || "Sin análisis", d.decision, d.justificacion, d.creadoPor]));
  const blob = new Blob(["\uFEFF" + filas.map((f) => f.map(celda).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "registro-de-decisiones.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function cargarGuardados(caja) {
  const ctx = caja._contexto;
  const lugar = caja.querySelector(".decision-guardados");
  if (!lugar || !ctx) return;
  let lista = [];
  try {
    const r = await ctx.S.F.getDocs(ctx.S.F.collection(ctx.S.db, "proyectos", ctx.pid, "decisiones"));
    lista = r.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.creado && b.creado.seconds || 0) - (a.creado && a.creado.seconds || 0));
  } catch (err) { lugar.innerHTML = ""; return; }
  caja._guardados = lista;
  if (!lista.length) { lugar.innerHTML = '<p class="planos-vacio">Todavía no hay decisiones anotadas.</p>'; return; }
  const enRegistro = caja.dataset.herramienta === "registro";
  const filas = enRegistro ? lista : lista.filter((d) => d.herramienta === caja.dataset.herramienta).slice(0, 5);
  if (!filas.length) { lugar.innerHTML = ""; return; }
  lugar.innerHTML = `<h4 class="planos-subtitulo">${enRegistro ? "Registro de decisiones" : "Últimas decisiones con esta herramienta"}</h4>
    <div class="tabla-envoltura"><table class="tabla decision-registro"><thead><tr><th>Fecha</th><th>Fase</th><th>Qué</th><th>Decisión</th><th>Con</th><th>Quién</th>${ctx.puedeBorrar ? "<th></th>" : ""}</tr></thead><tbody>
    ${filas.map((d) => {
      const fecha = d.creado && d.creado.seconds ? new Date(d.creado.seconds * 1000).toLocaleDateString("es-CO") : "";
      return `<tr data-decision="${esc(d.id)}"><td>${esc(fecha)}</td><td>${esc(FASES[d.fase] || d.fase || "")}</td>
        <td>${esc(d.titulo)}${d.justificacion ? `<br><small>${esc(d.justificacion)}</small>` : ""}</td><td>${esc(d.decision)}</td>
        <td>${esc(HERRAMIENTAS[d.herramienta] || "Sin análisis")}</td><td>${esc(d.creadoPor || "")}</td>
        ${ctx.puedeBorrar ? '<td><button class="boton-texto decision-borrar" type="button">Quitar</button></td>' : ""}</tr>`;
    }).join("")}</tbody></table></div>
    ${enRegistro ? '<p><button class="boton-texto decision-exportar" type="button">Exportar el registro (CSV)</button></p>' : ""}`;
}

// ---------------------------------------------------------------- eventos

function enlazar(caja) {
  caja.addEventListener("click", async (e) => {
    const pest = e.target.closest(".decision-pestana");
    if (pest) { caja.dataset.herramienta = pest.dataset.herramienta; pintar(caja, caja._contexto); cargarGuardados(caja); return; }
    if (e.target.closest(".decision-armar")) { armarPares(e.target.closest("form")); return; }
    if (e.target.closest(".decision-exportar")) { exportarRegistro(caja._guardados || []); return; }
    const guardarB = e.target.closest(".decision-guardar");
    if (guardarB) {
      const u = caja._ultimo, f = guardarB.closest(".decision-anotar");
      if (!u || !f) return;
      guardarB.disabled = true;
      try {
        await guardar(caja, { h: u.h, titulo: u.titulo, fase: f.fase.value, decision: f.decision.value.trim(),
          justificacion: f.justificacion.value.trim(), datos: u.datos, r: u.resultado });
        guardarB.textContent = "Anotado en el registro de decisiones";
      } catch (err) { guardarB.disabled = false; f.querySelector(".decision-estado").textContent = "No se pudo anotar: " + (err.message || err); }
      return;
    }
    const borrar = e.target.closest(".decision-borrar");
    if (borrar) {
      const ctx = caja._contexto, id = borrar.closest("tr").dataset.decision;
      if (!confirm("¿Quitar esta decisión del registro? Quedará sin constancia.")) return;
      borrar.disabled = true;
      try { await ctx.S.F.deleteDoc(ctx.S.F.doc(ctx.S.db, "proyectos", ctx.pid, "decisiones", id)); await cargarGuardados(caja); }
      catch (err) { borrar.disabled = false; }
    }
  });
  caja.addEventListener("change", async (e) => {
    if (e.target.name === "fuente") {
      caja.querySelectorAll(".decision-fuente").forEach((d) => { d.hidden = d.dataset.fuente !== e.target.value; });
      return;
    }
    if (e.target.name === "archivo") {
      const form = e.target.closest("form"), archivo = e.target.files[0];
      const estado = form.querySelector(".decision-estado");
      form._csv = null;
      if (!archivo) return;
      if (archivo.size > 5 * 1024 * 1024) { estado.textContent = "El archivo pasa de 5 MB."; return; }
      try {
        const csv = D.leerCSV(await archivo.text());
        form._csv = { ...csv, nombre: archivo.name.slice(0, 120) };
        const op = csv.columnas.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
        form.colCategoria.innerHTML = op;
        form.colValor.innerHTML = '<option value="">No sumar: contar filas</option>' + op;
        estado.textContent = `${csv.filas.length} filas leídas.`;
      } catch (err) { estado.textContent = err.message; }
    }
  });
  caja.addEventListener("submit", async (e) => {
    const manual = e.target.closest(".decision-manual-form");
    if (manual) {
      e.preventDefault();
      const estado = manual.querySelector(".decision-estado");
      const titulo = manual.titulo.value.trim(), decision = manual.decision.value.trim();
      if (!titulo || !decision) { estado.textContent = "Escriba qué se decidió y la decisión tomada."; return; }
      try {
        await guardar(caja, { h: "ninguna", titulo, fase: manual.fase.value, decision, justificacion: manual.justificacion.value.trim() });
        manual.reset();
        estado.textContent = "Anotada.";
      } catch (err) { estado.textContent = "No se pudo anotar: " + (err.message || err); }
      return;
    }
    if (e.target.closest(".decision-anotar")) { e.preventDefault(); return; }
    const form = e.target.closest(".decision-form");
    if (!form) return;
    e.preventDefault();
    const h = form.dataset.herramienta, estado = form.querySelector(".decision-estado");
    const salida = caja.querySelector(".decision-resultado");
    estado.textContent = "";
    try {
      const { datos, resultado } = calcular(h, form, caja._contexto);
      const titulo = form.titulo.value.trim().slice(0, 150) || HERRAMIENTAS[h];
      caja._ultimo = { h, titulo, datos, resultado };
      salida.innerHTML = mostrar(h, datos, resultado) + (caja._contexto.puedeGuardar ? `
        <form class="formulario decision-anotar" novalidate>
          <h4 class="planos-subtitulo">Anotar en el registro de decisiones</h4>
          ${camposRegistro(sugerida(h, resultado))}
          <div class="planos-carpeta-form__pie">
            <button class="boton boton--contorno-oscuro decision-guardar" type="button">Anotar en el registro</button>
            <span class="planos-meta decision-estado" role="status"></span>
          </div>
        </form>` : "");
    } catch (err) {
      salida.innerHTML = "";
      estado.textContent = err.message || String(err);
    }
  });
}
