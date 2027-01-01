// GEOMAGNI · cálculos del análisis de decisiones (WEB-058).
//
// Solo matemáticas: sin pantalla, sin red y sin Firebase, para que se puedan probar con Node y usar
// igual desde la página o desde cualquier producto de GEOMAGNI (TRAMA es el primero). Cada función valida lo que recibe y lanza Error con un texto
// en español que se puede mostrar tal cual.
//
//   · ahp            proceso analítico jerárquico (Saaty): pesos, consistencia y ranking
//   · pareto         regla 80/20: categorías ordenadas con su porcentaje acumulado
//   · pert           estimación de tres puntos: media y desviación
//   · montecarlo     simulación del total de varias partidas con tres puntos (suma en serie)
//   · tornado        qué partida mueve más el total (sensibilidad de una en una)
//   · matrizPI       riesgos por probabilidad e impacto, con su nivel
//   · arbolDecision  valor monetario esperado de cada alternativa
//   · valorGanado    EVM: variaciones, índices CPI y SPI y pronósticos al terminar
//   · rutaCritica    método de la ruta crítica: fechas tempranas y tardías, holguras y ruta
//   · poderInteres   cuadrante de cada interesado según su poder y su interés
//   · raci           matriz de responsabilidades con sus reglas (un solo A por actividad)
//   · causaEfecto    espina de pescado: causas por categoría (6M)
//   · avanceAcumulado  curva de avance con la línea de alcance (burnup) y lo que falta (burndown)
//
// Límite a propósito: Monte Carlo suma las partidas en serie (costos, o actividades una tras otra).
// La red de un cronograma con actividades en paralelo la calcula el producto que tiene las dependencias
// (hoy TRAMA) y publica el resultado (ver CONTRATO_PRODUCTOS_DECISIONES.md en el repositorio de gestión).

// ---------------------------------------------------------------- utilidades

// Lee un número escrito a la colombiana o a la inglesa: «0,6», «0.6», «1.200,5», «1,200.5», «-50».
export function numero(texto) {
  if (typeof texto === "number") return texto;
  let t = String(texto == null ? "" : texto).trim().replace(/\s/g, "");
  if (!t) return NaN;
  const coma = t.lastIndexOf(","), punto = t.lastIndexOf(".");
  if (coma > -1 && punto > -1) {
    t = coma > punto ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (coma > -1) {
    t = t.replace(",", ".");
  }
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}

const finito = (x) => typeof x === "number" && Number.isFinite(x);
function exigir(cond, texto) { if (!cond) throw new Error(texto); }

// Generador pseudoaleatorio con semilla (mulberry32): la misma semilla da la misma simulación.
export function azar(semilla) {
  let a = (semilla >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- AHP

// Escala de Saaty: del 1 (igual de importante) al 9 (extremadamente más importante), y sus inversos.
export const ESCALA_SAATY = [
  { valor: 9, texto: "extremadamente más importante" },
  { valor: 7, texto: "muy fuertemente más importante" },
  { valor: 5, texto: "fuertemente más importante" },
  { valor: 3, texto: "moderadamente más importante" },
  { valor: 1, texto: "igual de importante" }
];
// Índice aleatorio de Saaty para n = 1..10.
const INDICE_ALEATORIO = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49];

// Arma la matriz recíproca de n×n a partir de los juicios del triángulo superior, en orden:
// (0,1), (0,2), …, (0,n-1), (1,2), … Cada juicio es cuánto más importa la fila que la columna.
export function matrizDesdeJuicios(n, juicios) {
  exigir(Number.isInteger(n) && n >= 2 && n <= 10, "Hacen falta entre 2 y 10 elementos para comparar.");
  exigir(Array.isArray(juicios) && juicios.length === n * (n - 1) / 2, "Faltan comparaciones entre pares.");
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const v = juicios[k++];
    exigir(finito(v) && v >= 1 / 9 - 1e-9 && v <= 9 + 1e-9, "Cada comparación va de 1/9 a 9.");
    m[i][j] = v; m[j][i] = 1 / v;
  }
  return m;
}

// Vector de prioridades por el método del autovector principal (iteración de potencias), λmax y
// consistencia. Razón de consistencia < 0,10: juicios coherentes.
export function prioridades(m) {
  const n = m.length;
  exigir(n >= 1 && m.every((f) => f.length === n && f.every((x) => finito(x) && x > 0)), "La matriz de comparaciones no es válida.");
  if (n === 1) return { pesos: [1], lambdaMax: 1, ic: 0, rc: 0, consistente: true };
  let w = Array(n).fill(1 / n);
  for (let it = 0; it < 200; it++) {
    const nuevo = m.map((fila) => fila.reduce((s, x, j) => s + x * w[j], 0));
    const suma = nuevo.reduce((a, b) => a + b, 0);
    const norm = nuevo.map((x) => x / suma);
    const dif = norm.reduce((s, x, i) => s + Math.abs(x - w[i]), 0);
    w = norm;
    if (dif < 1e-12) break;
  }
  const mw = m.map((fila) => fila.reduce((s, x, j) => s + x * w[j], 0));
  const lambdaMax = mw.reduce((s, x, i) => s + x / w[i], 0) / n;
  const ic = (lambdaMax - n) / (n - 1);
  const ia = INDICE_ALEATORIO[n] || 1.49;
  const rc = ia === 0 ? 0 : ic / ia;
  return { pesos: w, lambdaMax, ic, rc, consistente: rc < 0.1 };
}

// criterios: ["Costo", …]; alternativas: ["A", …]
// juiciosCriterios: comparaciones entre criterios (triángulo superior)
// juiciosAlternativas: una lista de comparaciones entre alternativas por cada criterio
export function ahp({ criterios, alternativas, juiciosCriterios, juiciosAlternativas }) {
  exigir(Array.isArray(criterios) && criterios.length >= 2, "Escriba al menos dos criterios.");
  exigir(Array.isArray(alternativas) && alternativas.length >= 2, "Escriba al menos dos alternativas.");
  exigir(new Set(criterios).size === criterios.length, "Hay criterios repetidos.");
  exigir(new Set(alternativas).size === alternativas.length, "Hay alternativas repetidas.");
  exigir(Array.isArray(juiciosAlternativas) && juiciosAlternativas.length === criterios.length,
    "Faltan las comparaciones de las alternativas en algún criterio.");
  const pc = prioridades(matrizDesdeJuicios(criterios.length, juiciosCriterios));
  const porCriterio = juiciosAlternativas.map((j, c) => ({ criterio: criterios[c],
    ...prioridades(matrizDesdeJuicios(alternativas.length, j)) }));
  const puntajes = alternativas.map((nombre, a) => ({
    alternativa: nombre,
    puntaje: porCriterio.reduce((s, pcr, c) => s + pcr.pesos[a] * pc.pesos[c], 0)
  }));
  const ranking = puntajes.slice().sort((x, y) => y.puntaje - x.puntaje);
  const inconsistentes = [pc.consistente ? null : "criterios",
    ...porCriterio.map((p) => (p.consistente ? null : p.criterio))].filter(Boolean);
  return {
    criterios: criterios.map((c, i) => ({ criterio: c, peso: pc.pesos[i] })),
    consistenciaCriterios: pc.rc,
    porCriterio: porCriterio.map((p) => ({ criterio: p.criterio, pesos: p.pesos, rc: p.rc })),
    ranking, inconsistentes, consistente: inconsistentes.length === 0
  };
}

// ---------------------------------------------------------------- Pareto

// items: [{ categoria, valor }] (valor = cantidad o costo). Repite categorías: se suman.
export function pareto(items, corte = 0.8) {
  exigir(Array.isArray(items) && items.length > 0, "No hay datos para el Pareto.");
  const suma = new Map();
  for (const it of items) {
    const c = String(it.categoria || "").trim() || "Sin categoría";
    const v = it.valor === undefined ? 1 : Number(it.valor);
    exigir(finito(v) && v >= 0, `El valor de «${c}» no es válido.`);
    suma.set(c, (suma.get(c) || 0) + v);
  }
  const total = [...suma.values()].reduce((a, b) => a + b, 0);
  exigir(total > 0, "Todos los valores están en cero.");
  let acum = 0, vitalesCerrados = false;
  const filas = [...suma.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es")).map(([categoria, valor]) => {
    const antes = acum;
    acum += valor;
    // Son «pocas vitales» las categorías que hacen falta para llegar al corte (la que lo cruza, incluida).
    const vital = !vitalesCerrados;
    if (acum / total >= corte - 1e-9) vitalesCerrados = true;
    return { categoria, valor, porcentaje: valor / total, acumulado: acum / total, vital, antes: antes / total };
  });
  return { total, filas, vitales: filas.filter((f) => f.vital).map((f) => f.categoria) };
}

// ---------------------------------------------------------------- tres puntos y Monte Carlo

function validarTres(p) {
  const a = Number(p.optimista), m = Number(p.probable), b = Number(p.pesimista);
  exigir([a, m, b].every(finito), `Faltan valores en «${p.nombre || "una partida"}».`);
  exigir(a <= m && m <= b, `En «${p.nombre || "una partida"}» debe ser optimista ≤ más probable ≤ pesimista.`);
  return { a, m, b };
}

// PERT: media = (a + 4m + b) / 6; desviación = (b − a) / 6.
export function pert(p) {
  const { a, m, b } = validarTres(p);
  return { media: (a + 4 * m + b) / 6, desviacion: (b - a) / 6 };
}

// Muestra de una triangular(a, m, b) por la inversa de su distribución.
function triangular(u, a, m, b) {
  if (b === a) return a;
  const f = (m - a) / (b - a);
  return u < f ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m));
}
// Muestra de una gamma(k, 1) para k ≥ 1 (Marsaglia y Tsang) y de una normal estándar (Box-Muller).
function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }
function gamma(k, r) {
  if (k < 1) return gamma(k + 1, r) * Math.pow(r() || 1e-12, 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x, v;
    do { x = normal(r); v = 1 + c * x; } while (v <= 0);
    v = v * v * v;
    const u = r();
    if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
// Muestra de la beta-PERT(a, m, b) con λ = 4.
function betaPert(r, a, m, b) {
  if (b === a) return a;
  const al = 1 + 4 * (m - a) / (b - a), be = 1 + 4 * (b - m) / (b - a);
  const x = gamma(al, r), y = gamma(be, r);
  return a + (x / (x + y)) * (b - a);
}

const percentil = (ordenadas, p) => {
  const i = Math.min(ordenadas.length - 1, Math.max(0, Math.ceil(p * ordenadas.length) - 1));
  return ordenadas[i];
};

// partidas: [{ nombre, optimista, probable, pesimista }]. Suma en serie.
export function montecarlo({ partidas, iteraciones = 5000, semilla = 1, distribucion = "pert", meta, barras = 20 }) {
  exigir(Array.isArray(partidas) && partidas.length > 0, "Escriba al menos una partida.");
  exigir(Number.isInteger(iteraciones) && iteraciones >= 100 && iteraciones <= 100000, "Las iteraciones van de 100 a 100 000.");
  exigir(distribucion === "pert" || distribucion === "triangular", "La distribución es PERT o triangular.");
  const tres = partidas.map(validarTres);
  const r = azar(semilla);
  const muestra = distribucion === "pert" ? betaPert : (rr, a, m, b) => triangular(rr(), a, m, b);
  const totales = new Float64Array(iteraciones);
  for (let i = 0; i < iteraciones; i++) {
    let s = 0;
    for (const t of tres) s += muestra(r, t.a, t.m, t.b);
    totales[i] = s;
  }
  const ord = Array.from(totales).sort((x, y) => x - y);
  const media = ord.reduce((a, b) => a + b, 0) / iteraciones;
  const desviacion = Math.sqrt(ord.reduce((s, x) => s + (x - media) * (x - media), 0) / (iteraciones - 1));
  const min = ord[0], max = ord[ord.length - 1];
  const ancho = (max - min) / barras || 1;
  const histograma = Array.from({ length: barras }, (_, k) => ({ desde: min + k * ancho, hasta: min + (k + 1) * ancho, cuenta: 0 }));
  for (const x of ord) histograma[Math.min(barras - 1, Math.floor((x - min) / ancho))].cuenta++;
  const sumaPert = tres.reduce((s, t) => s + (t.a + 4 * t.m + t.b) / 6, 0);
  const sumaProbable = tres.reduce((s, t) => s + t.m, 0);
  const res = {
    iteraciones, media, desviacion, min, max, histograma,
    p10: percentil(ord, 0.1), p50: percentil(ord, 0.5), p80: percentil(ord, 0.8), p90: percentil(ord, 0.9),
    sumaPert, sumaProbable,
    // Probabilidad de no pasarse del total más probable: suele ser baja, y es lo que Monte Carlo enseña.
    probabilidadDelMasProbable: ord.filter((x) => x <= sumaProbable).length / iteraciones,
    // Reserva para contingencias al 80 %: lo que hay que sumar al total más probable para tener
    // 80 % de confianza (análisis de reservas del PMI).
    reservaP80: Math.max(0, percentil(ord, 0.8) - sumaProbable)
  };
  if (meta !== undefined && meta !== null && meta !== "") {
    const m = Number(meta);
    exigir(finito(m), "La meta no es un número.");
    res.meta = m;
    res.probabilidadMeta = ord.filter((x) => x <= m).length / iteraciones;
  }
  return res;
}

// Sensibilidad de una en una: cada partida va a su optimista y a su pesimista con las demás en su
// valor más probable. La barra más larga es la partida que más mueve el total.
export function tornado(partidas) {
  exigir(Array.isArray(partidas) && partidas.length > 0, "Escriba al menos una partida.");
  const tres = partidas.map((p) => ({ nombre: p.nombre || "", ...validarTres(p) }));
  const base = tres.reduce((s, t) => s + t.m, 0);
  return {
    base,
    barras: tres.map((t) => ({ nombre: t.nombre, bajo: base - t.m + t.a, alto: base - t.m + t.b, rango: t.b - t.a }))
      .sort((x, y) => y.rango - x.rango || x.nombre.localeCompare(y.nombre, "es"))
  };
}

// ---------------------------------------------------------------- probabilidad e impacto

// riesgos: [{ nombre, probabilidad 1..5, impacto 1..5 }]. Puntaje = P × I.
// Nivel: alto desde 15, medio desde 6, bajo el resto (umbrales editables).
export function matrizPI(riesgos, umbrales = { medio: 6, alto: 15 }) {
  exigir(Array.isArray(riesgos) && riesgos.length > 0, "Escriba al menos un riesgo.");
  exigir(umbrales.medio < umbrales.alto, "El umbral medio debe ser menor que el alto.");
  const celdas = Array.from({ length: 5 }, () => Array(5).fill(0));
  const lista = riesgos.map((rg) => {
    const p = Number(rg.probabilidad), i = Number(rg.impacto);
    exigir(Number.isInteger(p) && p >= 1 && p <= 5 && Number.isInteger(i) && i >= 1 && i <= 5,
      `Probabilidad e impacto de «${rg.nombre || "un riesgo"}» van de 1 a 5.`);
    celdas[p - 1][i - 1]++;
    const puntaje = p * i;
    return { nombre: rg.nombre || "", probabilidad: p, impacto: i, puntaje,
      nivel: puntaje >= umbrales.alto ? "alto" : puntaje >= umbrales.medio ? "medio" : "bajo" };
  }).sort((a, b) => b.puntaje - a.puntaje || a.nombre.localeCompare(b.nombre, "es"));
  return { riesgos: lista, celdas, cuenta: { alto: lista.filter((x) => x.nivel === "alto").length,
    medio: lista.filter((x) => x.nivel === "medio").length, bajo: lista.filter((x) => x.nivel === "bajo").length } };
}

// ---------------------------------------------------------------- árbol de decisión

// nodo: { tipo: "decision", opciones: [{ nombre, costo?, nodo }] }
//     | { tipo: "azar", ramas: [{ nombre, probabilidad, nodo }] }
//     | { tipo: "final", valor }
// Devuelve el valor monetario esperado (VME) y, en cada decisión, la mejor opción (mayor VME).
export function arbolDecision(nodo, profundidad = 0) {
  exigir(nodo && typeof nodo === "object", "El árbol está incompleto.");
  exigir(profundidad <= 20, "El árbol tiene demasiados niveles.");
  if (nodo.tipo === "final") {
    const v = Number(nodo.valor);
    exigir(finito(v), "Un resultado no tiene valor.");
    return { vme: v };
  }
  if (nodo.tipo === "azar") {
    exigir(Array.isArray(nodo.ramas) && nodo.ramas.length > 0, "Un evento no tiene resultados.");
    const suma = nodo.ramas.reduce((s, r) => s + Number(r.probabilidad), 0);
    exigir(nodo.ramas.every((r) => finito(Number(r.probabilidad)) && Number(r.probabilidad) >= 0),
      "Las probabilidades deben ser números positivos.");
    exigir(Math.abs(suma - 1) < 1e-6, `Las probabilidades de un evento deben sumar 1 (suman ${Math.round(suma * 1000) / 1000}).`);
    const ramas = nodo.ramas.map((r) => ({ nombre: r.nombre, probabilidad: Number(r.probabilidad), ...arbolDecision(r.nodo, profundidad + 1) }));
    return { vme: ramas.reduce((s, r) => s + r.probabilidad * r.vme, 0), ramas };
  }
  if (nodo.tipo === "decision") {
    exigir(Array.isArray(nodo.opciones) && nodo.opciones.length >= 2, "Una decisión necesita al menos dos alternativas.");
    const opciones = nodo.opciones.map((o) => {
      const costo = o.costo === undefined ? 0 : Number(o.costo);
      exigir(finito(costo), `El costo de «${o.nombre}» no es un número.`);
      const sub = arbolDecision(o.nodo, profundidad + 1);
      return { nombre: o.nombre, costo, ...sub, vme: sub.vme + costo };
    });
    const mejor = opciones.reduce((m, o) => (o.vme > m.vme ? o : m), opciones[0]);
    return { vme: mejor.vme, opciones, mejor: mejor.nombre };
  }
  throw new Error("Tipo de nodo desconocido en el árbol.");
}

// Lee un árbol de una sola decisión escrito así (sangría con dos espacios o una tabulación):
//   Alternativa A; -100          ← alternativa y su costo (opcional, negativo si es un gasto)
//     Éxito; 0,6; 300            ← resultado; probabilidad; valor
//     Fracaso; 0,4; -50
//   Alternativa B; 0
//     Seguro; 1; 120
// Una alternativa sin resultados vale su costo.
export function leerArbol(texto) {
  const lineas = String(texto || "").split(/\r?\n/).filter((l) => l.trim());
  exigir(lineas.length > 0, "Escriba las alternativas del árbol.");
  const opciones = [];
  for (const l of lineas) {
    const sangria = /^(\s+)/.test(l);
    const partes = l.trim().split(";").map((x) => x.trim());
    if (!sangria) {
      const costo = partes[1] === undefined || partes[1] === "" ? 0 : numero(partes[1]);
      exigir(partes[0] && finito(costo), `No se entiende la alternativa «${l.trim()}».`);
      opciones.push({ nombre: partes[0], costo, ramas: [] });
    } else {
      exigir(opciones.length > 0, "Un resultado aparece antes de su alternativa.");
      const p = numero(partes[1]), v = numero(partes[2]);
      exigir(partes[0] && finito(p) && finito(v), `No se entiende el resultado «${l.trim()}»: nombre; probabilidad; valor.`);
      opciones[opciones.length - 1].ramas.push({ nombre: partes[0], probabilidad: p, nodo: { tipo: "final", valor: v } });
    }
  }
  return { tipo: "decision", opciones: opciones.map((o) => ({ nombre: o.nombre, costo: o.costo,
    nodo: o.ramas.length ? { tipo: "azar", ramas: o.ramas } : { tipo: "final", valor: 0 } })) };
}

// Lee líneas «nombre; a; b; c» (el separador es punto y coma) y devuelve las columnas como números.
export function leerTabla(texto, columnas) {
  return String(texto || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l, k) => {
    const p = l.split(";").map((x) => x.trim());
    exigir(p.length >= columnas.length + 1, `Faltan datos en la línea ${k + 1}: ${["nombre", ...columnas].join("; ")}.`);
    const fila = { nombre: p[0] };
    columnas.forEach((c, i) => {
      const v = numero(p[i + 1]);
      exigir(finito(v), `En la línea ${k + 1}, «${p[i + 1]}» no es un número.`);
      fila[c] = v;
    });
    return fila;
  });
}

// ---------------------------------------------------------------- CSV

// Lee un CSV exportado de Excel (separador «;» o «,», comillas dobles, BOM) y devuelve
// { columnas, filas } con cada fila como objeto por nombre de columna. Sirve para armar un Pareto
// con cualquier columna que el usuario escoja.
export function leerCSV(texto) {
  let t = String(texto || "").replace(/^\uFEFF/, "");
  exigir(t.trim(), "El archivo está vacío.");
  const primera = t.split(/\r?\n/, 1)[0];
  const sep = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ";" : ",";
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(campo); campo = "";
      if (fila.some((x) => x.trim() !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  fila.push(campo);
  if (fila.some((x) => x.trim() !== "")) filas.push(fila);
  exigir(filas.length >= 2, "El archivo necesita una fila de títulos y al menos una fila de datos.");
  exigir(filas.length <= 50001, "El archivo tiene más de 50 000 filas.");
  const columnas = filas[0].map((c, i) => c.trim() || `Columna ${i + 1}`);
  return { columnas, filas: filas.slice(1).map((f) => Object.fromEntries(columnas.map((c, i) => [c, (f[i] || "").trim()]))) };
}

// Arma los datos de un Pareto desde filas cualesquiera: agrupa por la columna «categoria» y suma la
// columna «valor» si se indica (si no, cuenta filas). Así el Pareto sirve para cualquier campo.
export function itemsPareto(filas, categoria, valor) {
  exigir(Array.isArray(filas) && filas.length > 0, "No hay filas para el Pareto.");
  exigir(categoria, "Escoja la columna por la que se agrupa.");
  return filas.map((f, k) => {
    const c = f[categoria];
    if (!valor) return { categoria: c, valor: 1 };
    const v = numero(f[valor]);
    exigir(finito(v), `En la fila ${k + 1}, «${f[valor]}» no es un número.`);
    return { categoria: c, valor: Math.max(0, v) };
  });
}


// ---------------------------------------------------------------- valor ganado (EVM)

// bac: presupuesto total; pv: valor planeado a la fecha; ev: valor ganado; ac: costo real.
export function valorGanado({ bac, pv, ev, ac }) {
  const [B, P, E, A] = [bac, pv, ev, ac].map(Number);
  exigir([B, P, E, A].every(finito), "Escriba el presupuesto total, el valor planeado, el valor ganado y el costo real.");
  exigir(B > 0 && P >= 0 && E >= 0 && A >= 0, "Los valores no pueden ser negativos y el presupuesto debe ser mayor que cero.");
  exigir(E <= B * 1.000001, "El valor ganado no puede pasar del presupuesto total.");
  const cpi = A > 0 ? E / A : null, spi = P > 0 ? E / P : null;
  const eac = cpi ? B / cpi : null;
  return {
    cv: E - A, sv: E - P, cpi, spi, eac,
    etc: eac === null ? null : eac - A,
    vac: eac === null ? null : B - eac,
    tcpi: B - A > 0 ? (B - E) / (B - A) : null,
    // Pronóstico si el plazo también arrastra el costo (CPI × SPI).
    eacCombinado: cpi && spi ? A + (B - E) / (cpi * spi) : null,
    avance: E / B, gastado: A / B,
    lectura: cpi === null || spi === null ? "Faltan datos para los índices."
      : `${cpi >= 1 ? "Dentro del presupuesto" : "Por encima del presupuesto"} y ${spi >= 1 ? "al día o adelantado" : "atrasado"}.`
  };
}

// ---------------------------------------------------------------- ruta crítica (CPM)

// actividades: [{ nombre, duracion, predecesoras: ["nombre", …] }], dependencias fin-inicio.
export function rutaCritica(actividades) {
  exigir(Array.isArray(actividades) && actividades.length > 0, "Escriba al menos una actividad.");
  exigir(actividades.length <= 500, "Son máximo 500 actividades.");
  const porNombre = new Map();
  for (const a of actividades) {
    const n = String(a.nombre || "").trim();
    exigir(n, "Hay una actividad sin nombre.");
    exigir(!porNombre.has(n), `La actividad «${n}» está repetida.`);
    const d = Number(a.duracion);
    exigir(finito(d) && d >= 0, `La duración de «${n}» no es válida.`);
    porNombre.set(n, { nombre: n, duracion: d, predecesoras: (a.predecesoras || []).map((x) => String(x).trim()).filter(Boolean) });
  }
  for (const a of porNombre.values()) for (const p of a.predecesoras) {
    exigir(porNombre.has(p), `«${a.nombre}» depende de «${p}», que no está en la lista.`);
    exigir(p !== a.nombre, `«${a.nombre}» no puede depender de sí misma.`);
  }
  // Orden topológico (Kahn); si sobra alguna, hay un ciclo.
  const entrada = new Map([...porNombre.keys()].map((k) => [k, 0]));
  const sucesoras = new Map([...porNombre.keys()].map((k) => [k, []]));
  for (const a of porNombre.values()) for (const p of a.predecesoras) { entrada.set(a.nombre, entrada.get(a.nombre) + 1); sucesoras.get(p).push(a.nombre); }
  const cola = [...porNombre.keys()].filter((k) => entrada.get(k) === 0), orden = [];
  while (cola.length) {
    const k = cola.shift(); orden.push(k);
    for (const s of sucesoras.get(k)) { entrada.set(s, entrada.get(s) - 1); if (entrada.get(s) === 0) cola.push(s); }
  }
  exigir(orden.length === porNombre.size, "Las dependencias forman un círculo: revise las predecesoras.");
  const r = new Map();
  for (const k of orden) {
    const a = porNombre.get(k);
    const ic = a.predecesoras.reduce((m, p) => Math.max(m, r.get(p).ft), 0);
    r.set(k, { ...a, it: ic, ft: ic + a.duracion });
  }
  const duracion = Math.max(...[...r.values()].map((x) => x.ft));
  for (const k of orden.slice().reverse()) {
    const x = r.get(k);
    const ftt = sucesoras.get(k).length ? Math.min(...sucesoras.get(k).map((s) => r.get(s).itt)) : duracion;
    x.ftt = ftt; x.itt = ftt - x.duracion; x.holgura = x.itt - x.it; x.critica = Math.abs(x.holgura) < 1e-9;
  }
  const lista = orden.map((k) => r.get(k));
  return { duracion, actividades: lista, ruta: lista.filter((x) => x.critica).map((x) => x.nombre) };
}

// Lee «actividad; duración; predecesora, predecesora» (las predecesoras separadas por comas).
export function leerActividades(texto) {
  return String(texto || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l, k) => {
    const p = l.split(";").map((x) => x.trim());
    exigir(p.length >= 2, `Faltan datos en la línea ${k + 1}: actividad; duración; predecesoras.`);
    const d = numero(p[1]);
    exigir(finito(d), `En la línea ${k + 1}, «${p[1]}» no es una duración.`);
    return { nombre: p[0], duracion: d, predecesoras: (p[2] || "").split(",").map((x) => x.trim()).filter(Boolean) };
  });
}

// ---------------------------------------------------------------- poder e interés

// interesados: [{ nombre, poder 1..5, interes 1..5 }]. Alto desde 3 (el centro va a «alto»).
export const CUADRANTES = {
  cerca: "Gestionar de cerca", satisfecho: "Mantener satisfecho", informado: "Mantener informado", monitorear: "Monitorear"
};
export function poderInteres(interesados) {
  exigir(Array.isArray(interesados) && interesados.length > 0, "Escriba al menos un interesado.");
  const lista = interesados.map((x) => {
    const p = Number(x.poder), i = Number(x.interes);
    exigir(Number.isInteger(p) && p >= 1 && p <= 5 && Number.isInteger(i) && i >= 1 && i <= 5,
      `Poder e interés de «${x.nombre || "un interesado"}» van de 1 a 5.`);
    const c = p >= 3 ? (i >= 3 ? "cerca" : "satisfecho") : (i >= 3 ? "informado" : "monitorear");
    return { nombre: x.nombre || "", poder: p, interes: i, cuadrante: c, accion: CUADRANTES[c] };
  }).sort((a, b) => b.poder * b.interes - a.poder * a.interes || a.nombre.localeCompare(b.nombre, "es"));
  const grupos = Object.fromEntries(Object.keys(CUADRANTES).map((k) => [k, lista.filter((x) => x.cuadrante === k).map((x) => x.nombre)]));
  return { interesados: lista, grupos };
}

// ---------------------------------------------------------------- RACI

// filas: [{ actividad, asignaciones: { persona: "R"|"A"|"C"|"I"|"" } }]
// Reglas del PMI: exactamente un A por actividad y al menos un R (el A puede ser también quien la hace).
export function raci(filas) {
  exigir(Array.isArray(filas) && filas.length > 0, "Escriba al menos una actividad.");
  const personas = new Set();
  const revision = filas.map((f) => {
    const letras = Object.entries(f.asignaciones || {}).filter(([, v]) => v);
    letras.forEach(([p, v]) => {
      exigir(["R", "A", "C", "I"].includes(v), `En «${f.actividad}», «${v}» no es R, A, C ni I.`);
      personas.add(p);
    });
    const a = letras.filter(([, v]) => v === "A").map(([p]) => p), r = letras.filter(([, v]) => v === "R").map(([p]) => p);
    const problemas = [];
    if (a.length === 0) problemas.push("no tiene quien rinda cuentas (A)");
    if (a.length > 1) problemas.push(`tiene ${a.length} personas que rinden cuentas (A); debe ser una`);
    if (r.length === 0) problemas.push("no tiene quien la ejecute (R)");
    return { actividad: f.actividad, responsables: r, rindeCuentas: a, problemas };
  });
  const carga = {};
  for (const f of filas) for (const [p, v] of Object.entries(f.asignaciones || {})) if (v === "R" || v === "A") carga[p] = (carga[p] || 0) + 1;
  return { actividades: revision, personas: [...personas], carga, valida: revision.every((x) => x.problemas.length === 0) };
}

// Lee una tabla RACI escrita así: primera línea «actividad; persona1; persona2; …»; las demás,
// «nombre de la actividad; R; A; ; I» (vacío = sin papel).
export function leerRaci(texto) {
  const ls = String(texto || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  exigir(ls.length >= 2, "Escriba la línea de personas y al menos una actividad.");
  const personas = ls[0].split(";").map((x) => x.trim()).slice(1);
  exigir(personas.length > 0 && personas.every(Boolean), "La primera línea debe ser: actividad; persona; persona…");
  exigir(new Set(personas).size === personas.length, "Hay personas repetidas en la primera línea.");
  return ls.slice(1).map((l) => {
    const p = l.split(";").map((x) => x.trim().toUpperCase());
    const nombre = l.split(";")[0].trim();
    return { actividad: nombre, asignaciones: Object.fromEntries(personas.map((pe, i) => [pe, p[i + 1] || ""])) };
  });
}

// ---------------------------------------------------------------- causa y efecto

export const CATEGORIAS_6M = ["Mano de obra", "Métodos", "Materiales", "Maquinaria", "Medición", "Medio ambiente"];
// causas: [{ categoria, causa }]. Las categorías son libres; las 6M son la plantilla de partida.
export function causaEfecto(efecto, causas) {
  exigir(String(efecto || "").trim(), "Escriba el efecto o problema que se analiza.");
  exigir(Array.isArray(causas) && causas.length > 0, "Escriba al menos una causa.");
  const grupos = new Map();
  for (const c of causas) {
    const cat = String(c.categoria || "").trim() || "Otras", txt = String(c.causa || "").trim();
    exigir(txt, `Hay una causa vacía en «${cat}».`);
    if (!grupos.has(cat)) grupos.set(cat, []);
    grupos.get(cat).push(txt);
  }
  return { efecto: String(efecto).trim(), categorias: [...grupos.entries()].map(([categoria, lista]) => ({ categoria, causas: lista })) };
}

// ---------------------------------------------------------------- avance acumulado (burnup / burndown)

// cortes: [{ fecha, hecho, alcance }] con el acumulado de puntos (o cualquier unidad) hecho y el alcance
// total en cada corte. Devuelve lo que falta en cada corte y un pronóstico lineal de cuándo se termina.
export function avanceAcumulado(cortes) {
  exigir(Array.isArray(cortes) && cortes.length >= 2, "Hacen falta al menos dos cortes.");
  const f = cortes.map((c) => {
    const h = Number(c.hecho), a = Number(c.alcance);
    exigir(String(c.fecha || "").trim(), "Hay un corte sin fecha.");
    exigir(finito(h) && finito(a) && h >= 0 && a > 0 && h <= a, `En «${c.fecha}», lo hecho debe estar entre 0 y el alcance.`);
    return { fecha: String(c.fecha).trim(), hecho: h, alcance: a, falta: a - h, avance: h / a };
  });
  const n = f.length, ritmo = (f[n - 1].hecho - f[0].hecho) / (n - 1);
  const ultimo = f[n - 1];
  return { cortes: f, ritmo, cambioAlcance: ultimo.alcance - f[0].alcance,
    cortesParaTerminar: ritmo > 0 ? Math.ceil(ultimo.falta / ritmo) : null };
}

// ---------------------------------------------------------------- Monte Carlo de riesgos (WEB-059)

// riesgos: [{ nombre, probabilidad 0..1, costo: { a, m, b }, dias: { a, m, b } }]. En cada iteración,
// cada riesgo ocurre o no según su probabilidad; si ocurre, su costo y sus días salen de una beta-PERT.
// Sirve para la reserva de contingencia de los riesgos que asume el propietario.
export function montecarloRiesgos({ riesgos, iteraciones = 5000, semilla = 1 }) {
  exigir(Array.isArray(riesgos), "Faltan los riesgos.");
  exigir(Number.isInteger(iteraciones) && iteraciones >= 100 && iteraciones <= 100000, "Las iteraciones van de 100 a 100 000.");
  const lista = riesgos.map((x) => {
    const p = Number(x.probabilidad);
    exigir(finito(p) && p >= 0 && p <= 1, `La probabilidad de «${x.nombre || "un riesgo"}» va de 0 a 1.`);
    const tres = (t) => {
      const v = { a: Number(t && t.a) || 0, m: Number(t && t.m) || 0, b: Number(t && t.b) || 0 };
      exigir(v.a >= 0 && v.a <= v.m && v.m <= v.b, `Los valores de «${x.nombre || "un riesgo"}» deben ir de menor a mayor y no ser negativos.`);
      return v;
    };
    return { p, c: tres(x.costo), d: tres(x.dias) };
  });
  const r = azar(semilla);
  const costos = new Float64Array(iteraciones), dias = new Float64Array(iteraciones);
  for (let i = 0; i < iteraciones; i++) {
    let c = 0, d = 0;
    for (const x of lista) {
      if (r() < x.p) { c += betaPert(r, x.c.a, x.c.m, x.c.b); d += betaPert(r, x.d.a, x.d.m, x.d.b); }
    }
    costos[i] = c; dias[i] = d;
  }
  const oc = Array.from(costos).sort((x, y) => x - y), od = Array.from(dias).sort((x, y) => x - y);
  const esperado = (k) => lista.reduce((s, x) => s + x.p * (x[k].a + 4 * x[k].m + x[k].b) / 6, 0);
  return {
    iteraciones,
    costo: { esperado: esperado("c"), p50: percentil(oc, 0.5), p80: percentil(oc, 0.8), p90: percentil(oc, 0.9), max: oc[oc.length - 1] },
    dias: { esperado: esperado("d"), p50: percentil(od, 0.5), p80: percentil(od, 0.8), p90: percentil(od, 0.9), max: od[od.length - 1] }
  };
}
