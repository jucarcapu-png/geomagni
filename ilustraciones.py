# -*- coding: utf-8 -*-
"""Ilustraciones propias de GEOMAGNI: grandes obras de infraestructura en línea técnica.

Cada dibujo se construye en coordenadas reales (metros) y se proyecta con una cámara
en perspectiva, como en un modelo BIM: geometría (formas y curvas) y magnitud
(ingeniería). Sin imágenes de terceros. Lo usa construir.py.
"""
import math

# Colores de marca
MORADO, MORADO_OSC, MORADO_MED, MORADO_CLARO = "#5B2A86", "#3A195B", "#7A4AA8", "#A583C2"
NARANJA, NARANJA_OSC, NARANJA_CLARO = "#FF7400", "#C54F00", "#FFB273"
TINTA, GRIS = "#262329", "#CFC8D6"
RAMPA = (1, 1)
CAM_VIADUCTO = ((-20, -240, 110), (140, 0, 10), 290, 150, 92)
CAM_INTERF = ((-30, -60, 40), (35, 30, 8), 220, 160, 92)
CAM_VENTANA = ((-20, -240, 110), (140, 0, 10), 400, 320, 165)
CAM_PORTADA = ((-150, -230, 130), (120, 140, 20), 420, 236, 236)


# ---------------------------------------------------------------- cámara en perspectiva
def _resta(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _punto(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _cruz(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def _unit(a):
    n = math.sqrt(_punto(a, a))
    return (a[0] / n, a[1] / n, a[2] / n)


class Camara:
    """Cámara de perspectiva: ojo, objetivo, distancia focal (px) y centro de la imagen."""

    def __init__(self, ojo, objetivo, focal, cx, cy):
        self.ojo = ojo
        self.f, self.cx, self.cy = focal, cx, cy
        self.adelante = _unit(_resta(objetivo, ojo))
        self.derecha = _unit(_cruz(self.adelante, (0, 0, 1)))
        self.arriba = _cruz(self.derecha, self.adelante)

    def p(self, x, y, z):
        d = _resta((x, y, z), self.ojo)
        prof = max(_punto(d, self.adelante), 0.001)
        return (self.cx + self.f * _punto(d, self.derecha) / prof,
                self.cy - self.f * _punto(d, self.arriba) / prof)

    def linea(self, puntos, cerrar=False):
        s = "M" + " L".join("%.1f %.1f" % self.p(*q) for q in puntos)
        return s + ("Z" if cerrar else "")


def _trazo(d, color, ancho=1.4, extra=""):
    return '<path d="%s" fill="none" stroke="%s" stroke-width="%s" stroke-linecap="round" stroke-linejoin="round"%s/>' % (d, color, ancho, extra)


def _cara(d, relleno, opacidad):
    return '<path d="%s" fill="%s" fill-opacity="%s"/>' % (d, relleno, opacidad)


def _dibujo(clase, d, retraso=0.0):
    """Trazo que se dibuja al cargar (CSS .trazo); pathLength=1 normaliza la longitud."""
    return ' pathLength="1" class="trazo" style="--r:%.2fs"' % retraso if clase else ""


# ---------------------------------------------------------------- elementos de obra
def tablero(cam, eje, ancho, canto, color, relleno, op_sup=.10, op_lat=.18, anim=None, pretil=True):
    """Tablero (viga cajón) a lo largo de un eje 3D; devuelve caras y aristas."""
    izq, der, infi, infd, pi, pd = [], [], [], [], [], []
    for i, (x, y, z) in enumerate(eje):
        a = eje[max(i - 1, 0)]
        b = eje[min(i + 1, len(eje) - 1)]
        t = _unit((b[0] - a[0], b[1] - a[1], 0))
        n = (-t[1], t[0], 0)
        h = ancho / 2
        izq.append((x + n[0] * h, y + n[1] * h, z))
        der.append((x - n[0] * h, y - n[1] * h, z))
        infi.append((x + n[0] * h * .7, y + n[1] * h * .7, z - canto))
        infd.append((x - n[0] * h * .7, y - n[1] * h * .7, z - canto))
        pi.append((x + n[0] * h, y + n[1] * h, z + 1.2))
        pd.append((x - n[0] * h, y - n[1] * h, z + 1.2))
    extra = _dibujo(anim is not None, None, anim or 0)
    out = [_cara(cam.linea(infi + infd[::-1], True), relleno, op_lat * .6),
           _cara(cam.linea(der + infd[::-1], True), relleno, op_lat),
           _cara(cam.linea(izq + infi[::-1], True), relleno, op_lat),
           _cara(cam.linea(izq + der[::-1], True), relleno, op_sup),
           _trazo(cam.linea(izq), color, 1.5, extra), _trazo(cam.linea(der), color, 1.5, extra),
           _trazo(cam.linea(infi), color, .8, extra), _trazo(cam.linea(infd), color, .8, extra)]
    if pretil:
        out.append(_trazo(cam.linea(pi) + " " + cam.linea(pd), color, .6, ' stroke-opacity=".7"'))
    return "".join(out)


def pila(cam, x, y, z, ancho, color, relleno, anim=None, z0=0):
    """Pila troncocónica desde el terreno (z0) hasta la cota z."""
    a, b = ancho, ancho * .7
    caras = cam.linea([(x - a, y, z0), (x - b, y, z), (x + b, y, z), (x + a, y, z0)], True)
    extra = _dibujo(anim is not None, None, anim or 0)
    return _cara(caras, relleno, .22) + _trazo(cam.linea([(x - a, y, z0), (x - b, y, z)]), color, 1.1, extra) + \
        _trazo(cam.linea([(x + a, y, z0), (x + b, y, z)]), color, 1.1, extra)


def recta(a, b, n=24):
    return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n) for i in range(n + 1)]


def cota(cam, a, b, texto, color, desfase=(0, 0), tam=12):
    """Línea de cota entre dos puntos 3D con remates y texto (magnitud, sin fórmulas)."""
    pa, pb = cam.p(*a), cam.p(*b)
    ax, ay = pa[0] + desfase[0], pa[1] + desfase[1]
    bx, by = pb[0] + desfase[0], pb[1] + desfase[1]
    dx, dy = bx - ax, by - ay
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L * 5, dx / L * 5
    ang = math.degrees(math.atan2(dy, dx))
    if ang > 90: ang -= 180
    if ang < -90: ang += 180
    mx, my = (ax + bx) / 2, (ay + by) / 2
    return ('<g class="cota-obra" stroke="%s" stroke-width="1.2" fill="none">'
            '<path d="M%.1f %.1fL%.1f %.1f"/><path d="M%.1f %.1fL%.1f %.1fM%.1f %.1fL%.1f %.1f"/></g>'
            '<text x="%.1f" y="%.1f" transform="rotate(%.1f %.1f %.1f)" text-anchor="middle" '
            'font-family="Sora,Arial,sans-serif" font-size="%s" font-weight="600" fill="%s">%s</text>') % (
        color, ax, ay, bx, by, ax - nx, ay - ny, ax + nx, ay + ny, bx - nx, by - ny, bx + nx, by + ny,
        mx + nx * 2.6, my + ny * 2.6 + 4, ang, mx + nx * 2.6, my + ny * 2.6 + 4, tam, color, texto)


def malla(cam, x0, x1, y0, y1, paso, color, opacidad):
    lineas = []
    for x in range(x0, x1 + 1, paso):
        lineas.append(cam.linea([(x, y0, 0), (x, y1, 0)]))
    for y in range(y0, y1 + 1, paso):
        lineas.append(cam.linea([(x0, y, 0), (x1, y, 0)]))
    return '<path d="%s" fill="none" stroke="%s" stroke-opacity="%s" stroke-width=".8"/>' % (" ".join(lineas), color, opacidad)


def tren(cam, eje, color, dur=9, alto=3.0):
    """Tren que recorre el eje (SMIL animateMotion; script.js lo pausa con «reducir movimiento»)."""
    camino = cam.linea([(x, y, z + alto) for x, y, z in eje])
    return ('<g class="tren"><rect x="-13" y="-2.4" width="26" height="4.8" rx="2.4" fill="%s"/>'
            '<rect x="-7" y="-1" width="16" height="2" rx="1" fill="#fff" fill-opacity=".85"/>'
            '<animateMotion dur="%ss" repeatCount="indefinite" rotate="auto" path="%s"/></g>') % (color, dur, camino)


# ---------------------------------------------------------------- PORTADA: nudo de infraestructura
def portada():
    """Viaducto ferroviario cruzado por un puente atirantado y una rampa curva, sobre fondo morado."""
    cam = Camara(*CAM_PORTADA)
    blanco, lila = "#FFFFFF", MORADO_CLARO
    s = ['<svg viewBox="0 0 480 480" class="isometria obra" role="img" aria-label="Ilustración: viaducto ferroviario cruzado por un puente atirantado y una rampa curva">']
    s.append(malla(cam, -200, 480, -120, 520, 40, blanco, .10))

    # Puente atirantado: tablero recto y pilono en A (al fondo)
    zh = 46
    h0, h1 = (380, -110, zh), (-160, 420, zh)
    eje_h = recta(h0, h1, 36)
    L = math.hypot(h1[0] - h0[0], h1[1] - h0[1])
    tx, ty = (h1[0] - h0[0]) / L, (h1[1] - h0[1]) / L
    nx, ny = -ty, tx
    px, py = 153, 116
    for t in (-170, 170, 290):
        s.append(pila(cam, px + tx * t, py + ty * t, zh - 3.5, 3.6, lila, lila, anim=.4))
    cima = (px, py, 190)
    pie_a, pie_b = (px + nx * 22, py + ny * 22, 0), (px - nx * 22, py - ny * 22, 0)
    s.append(_cara(cam.linea([pie_a, cima, pie_b], True), lila, .16))
    s.append(tablero(cam, eje_h, 26, 4, blanco, lila, .16, .30, anim=.3))
    s.append(_trazo(cam.linea([pie_a, cima, pie_b]), blanco, 3.2, _dibujo(True, None, .7)))
    s.append(_trazo(cam.linea([(px + nx * 15, py + ny * 15, zh - 2), (px - nx * 15, py - ny * 15, zh - 2)]), blanco, 2))
    tir = []
    for k in range(1, 12):
        for sgn in (-1, 1):
            t = sgn * (14 + k * 15)
            for lado in (-1, 1):
                ancla = (px + tx * t + nx * lado * 12, py + ty * t + ny * lado * 12, zh + 1)
                tope = (px, py, cima[2] - 8 - k * 4)
                tir.append(cam.linea([tope, ancla]))
    s.append('<path d="%s" fill="none" stroke="%s" stroke-opacity=".85" stroke-width=".9" pathLength="1" class="trazo" style="--r:.9s"/>' % (" ".join(tir), NARANJA_CLARO))

    # Rampa curva en primer plano, que sube hacia el puente
    ax, ay = px - tx * 120, py - ty * 120          # empalme con el tablero del puente
    rad = 125
    cx, cy = ax + RAMPA[0] * nx * rad, ay + RAMPA[0] * ny * rad
    a0 = math.degrees(math.atan2(ay - cy, ax - cx))
    eje_c = [(cx + rad * math.cos(math.radians(a0 + RAMPA[1] * k * 3)), cy + rad * math.sin(math.radians(a0 - k * 3)), zh - 42 * (k / 40) ** 1.3) for k in range(41)]
    for k in range(2, 41, 5):
        x, y, z = eje_c[k]
        s.append(pila(cam, x, y, z - 3, 2.6, lila, lila, anim=.6 + k * .02))
    s.append(tablero(cam, eje_c, 12, 3, NARANJA_CLARO, NARANJA, .20, .32, anim=.5))

    # Viaducto ferroviario de alta velocidad, que cruza por debajo del puente y llega al frente
    zr = 24
    eje_r = recta((-200, -90, zr), (460, 470, zr), 36)
    for i in range(1, 36, 3):
        x, y, z = eje_r[i]
        s.append(pila(cam, x, y, zr - 4.5, 3.8, lila, lila, anim=.2 + i * .02))
    s.append(tablero(cam, eje_r, 14, 4.5, blanco, lila, .16, .30, anim=.1))
    s.append(tren(cam, eje_r[::-1], NARANJA, dur=12))

    s.append('<circle cx="%.1f" cy="%.1f" r="5" fill="%s" class="nodo"/>' % (cam.p(*cima) + (NARANJA,)))
    s.append(cota(cam, (px - nx * 46, py - ny * 46, 0), (px - nx * 46, py - ny * 46, cima[2]), "190 m", NARANJA_CLARO, desfase=(-26, 0), tam=13))
    s.append("</svg>")
    return "".join(s)


# ---------------------------------------------------------------- tarjetas (320 × 180, fondo claro)
def _tarjeta(contenido, etiqueta):
    return '<svg viewBox="0 0 320 180" class="obra" role="img" aria-label="%s">%s</svg>' % (etiqueta, contenido)


def _escena_viaducto(cam, linea, relleno, acento, malla_color, malla_op):
    """Viaducto ferroviario alto con arcos sobre un valle, y tren en marcha."""
    s = [malla(cam, -40, 300, -80, 120, 20, malla_color, malla_op)]
    # Valle: perfil del terreno bajo el viaducto
    perfil = [(x, 0, -30 * math.exp(-((x - 130) / 70.0) ** 2)) for x in range(-40, 321, 10)]
    zr = 46
    eje = recta((-40, 0, zr), (300, 0, zr), 34)
    luces = list(range(10, 300, 34))
    arcos = []
    for k, x in enumerate(luces):
        base = -30 * math.exp(-((x - 130) / 70.0) ** 2)
        s.append(pila(cam, x, 0, zr - 3.5, 3.4 + (-base) * .03, linea, relleno, z0=base))
        if k + 1 < len(luces):
            x2 = luces[k + 1]
            arcos.append(cam.linea([(x + (x2 - x) * q / 14, -3, zr - 19 + 15 * math.sin(math.pi * q / 14)) for q in range(15)]))
    s.append(_trazo(" ".join(arcos), linea, 1.6))
    s.append(tablero(cam, eje, 11, 3.6, linea, relleno, .18, .30))
    s.append(_trazo(cam.linea([(x, 4, z) for x, _, z in perfil]), malla_color, 1.2, ' stroke-opacity=".8"'))
    s.append(tren(cam, eje, acento, dur=8, alto=2.2))
    return s


def viaducto():
    """TRAMA: viaducto ferroviario alto con arcos, modelado en 3D."""
    cam = Camara(*CAM_VIADUCTO)
    s = _escena_viaducto(cam, MORADO_OSC, MORADO_MED, NARANJA, MORADO_CLARO, .35)
    s.append(cota(cam, (310, 0, 0), (310, 0, 46), "46 m", NARANJA_OSC, desfase=(10, 0), tam=10))
    return _tarjeta("".join(s), "Ilustración: viaducto ferroviario modelado en TRAMA")


def disciplinas():
    """Modelación BIM: estación en corte con estructura, HVAC, red contra incendio e hidráulica."""
    s = []
    # Estructura: pórticos de una estación elevada
    s.append('<path d="M20 160H300" stroke="%s" stroke-width="2"/>' % GRIS)
    s.append('<path d="M40 160V46M120 160V46M200 160V46M280 160V46" stroke="%s" stroke-width="5" stroke-linecap="square"/>' % MORADO_OSC)
    s.append('<path d="M30 46H290M30 104H290" stroke="%s" stroke-width="5"/>' % MORADO)
    s.append('<path d="M30 46Q160 4 290 46" fill="none" stroke="%s" stroke-width="2.2"/>' % MORADO_MED)
    s.append('<path d="M70 46L76 24M110 46L112 16M160 46V12M210 46L208 16M250 46L244 24" stroke="%s" stroke-width="1.2"/>' % MORADO_CLARO)
    # HVAC: ductos rectangulares
    s.append('<g class="flujo-hvac"><path d="M34 60H286" stroke="%s" stroke-width="9" stroke-opacity=".9"/>'
             '<path d="M80 60V76M160 60V76M240 60V76" stroke="%s" stroke-width="6"/>'
             '<path d="M34 60H286" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 10" class="flujo"/></g>' % (NARANJA, NARANJA))
    # Red contra incendio: tubería y rociadores
    s.append('<path d="M34 88H286" stroke="%s" stroke-width="3"/>' % NARANJA_OSC)
    s.append("".join('<path d="M%d 88v6" stroke="%s" stroke-width="2"/><circle cx="%d" cy="96" r="2.4" fill="%s"/>' % (x, NARANJA_OSC, x, NARANJA_OSC) for x in range(52, 286, 28)))
    # Hidrosanitaria y eléctrica: tuberías paralelas en la losa inferior
    s.append('<path d="M34 116H286" stroke="%s" stroke-width="3"/><path d="M34 124H286" stroke="%s" stroke-width="1.6" stroke-dasharray="7 4"/>' % (MORADO_CLARO, MORADO_MED))
    # Tren en el nivel de andén
    s.append('<rect x="54" y="132" width="150" height="20" rx="8" fill="%s"/><path d="M64 140h130" stroke="#fff" stroke-width="2" stroke-dasharray="14 6"/>' % MORADO_MED)
    # Leyenda de disciplinas (sin texto: colores)
    s.append("".join('<rect x="%d" y="168" width="18" height="4" rx="2" fill="%s"/>' % (x, c) for x, c in ((214, MORADO_OSC), (236, NARANJA), (258, NARANJA_OSC), (280, MORADO_CLARO))))
    return _tarjeta("".join(s), "Ilustración: estación en corte con estructura, ventilación, red contra incendio e instalaciones")


def arco():
    """Diseño estructural: puente en arco de concreto sobre un cañón."""
    s = ['<path d="M0 150C40 150 52 92 70 92M320 150C280 150 268 92 250 92" fill="%s" fill-opacity=".14" stroke="%s" stroke-width="1.4"/>' % (MORADO_CLARO, MORADO_CLARO)]
    s.append('<path d="M0 150H320V180H0Z" fill="%s" fill-opacity=".12"/>' % MORADO_CLARO)
    # Arco principal y tablero
    s.append('<path d="M70 96Q160 -6 250 96" fill="none" stroke="%s" stroke-width="7" pathLength="1" class="trazo" style="--r:.1s"/>' % MORADO_OSC)
    s.append('<path d="M76 92Q160 6 244 92" fill="none" stroke="%s" stroke-width="1.2"/>' % MORADO_CLARO)
    s.append('<path d="M30 40H290" stroke="%s" stroke-width="6"/><path d="M30 46H290" stroke="%s" stroke-width="1.4"/>' % (MORADO, MORADO_CLARO))
    # Montantes: más cortos hacia la clave
    mont = []
    for i in range(1, 12):
        x = 70 + i * 15
        t = (x - 70) / 180
        yarc = 96 - 4 * 51 * t * (1 - t)
        mont.append("M%.1f 46V%.1f" % (x, yarc))
    s.append('<path d="%s" stroke="%s" stroke-width="2"/>' % ("".join(mont), MORADO_MED))
    # Flujo de esfuerzos por el arco (sin fórmulas: solo la dirección)
    s.append('<path d="M70 96Q160 -6 250 96" fill="none" stroke="%s" stroke-width="2" stroke-dasharray="3 9" class="flujo"/>' % NARANJA)
    s.append('<circle cx="70" cy="96" r="4" fill="%s"/><circle cx="250" cy="96" r="4" fill="%s"/>' % (NARANJA, NARANJA))
    s.append('<path d="M70 166H250M70 161v10M250 161v10" stroke="%s" stroke-width="1.2"/>' % NARANJA_OSC)
    s.append('<text x="160" y="160" text-anchor="middle" font-family="Sora,Arial,sans-serif" font-size="10" font-weight="600" fill="%s">320 m</text>' % NARANJA_OSC)
    return _tarjeta("".join(s), "Ilustración: puente en arco de concreto")


def interferencias():
    """Coordinación técnica: ductos y tuberías que se cruzan con vigas; un choque resaltado."""
    cam = Camara(*CAM_INTERF)
    s = []
    # Vigas de concreto
    for y in (0, 30, 60):
        s.append(tablero(cam, recta((-40, y, 14), (110, y, 14), 2), 3, 5, MORADO_OSC, MORADO_MED, .18, .28))
    # Ductos HVAC transversales
    s.append(tablero(cam, recta((20, -30, 11), (20, 90, 11), 2), 7, 3, NARANJA, NARANJA, .20, .32))
    # Tuberías: red contra incendio e hidráulica
    s.append(_trazo(cam.linea([(60, -30, 10), (60, 90, 10)]), NARANJA_OSC, 2.2))
    s.append(_trazo(cam.linea([(72, -30, 7), (72, 90, 7)]), MORADO_CLARO, 2.2))
    s.append(_trazo(cam.linea([(-30, 45, 5), (100, 45, 5)]), MORADO_MED, 1.6, ' stroke-dasharray="5 4"'))
    # Choque resaltado donde el ducto atraviesa la viga
    x, y = cam.p(20, 30, 12)
    s.append('<circle cx="%.1f" cy="%.1f" r="13" fill="none" stroke="%s" stroke-width="2" class="alerta"/>'
             '<circle cx="%.1f" cy="%.1f" r="3.5" fill="%s"/>' % (x, y, NARANJA, x, y, NARANJA))
    # Resueltos
    for (a, b, c) in ((60, 60, 10), (72, 0, 7)):
        u, v = cam.p(a, b, c)
        s.append('<path d="M%.1f %.1fl3 3 6-7" fill="none" stroke="%s" stroke-width="1.8" stroke-linecap="round"/>' % (u - 4, v - 10, MORADO))
    return _tarjeta("".join(s), "Ilustración: coordinación de disciplinas con una interferencia resaltada")


def alineamiento():
    """Software a la medida: una curva paramétrica genera el trazado de una autopista."""
    cam = Camara((-60, -170, 120), (60, 40, 0), 300, 160, 92)
    s = [malla(cam, -60, 200, -30, 130, 20, MORADO_CLARO, .3)]
    ctrl = [(-50, 0), (20, 100), (110, -10), (190, 90)]
    def bez(t):
        a, b, c, d = ctrl
        u = 1 - t
        return (u**3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t**3 * d[0],
                u**3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t**3 * d[1])
    eje = [bez(i / 40) + (0,) for i in range(41)]
    # Polígono de control (la geometría)
    s.append(_trazo(cam.linea([(x, y, 0) for x, y in ctrl]), MORADO_CLARO, 1, ' stroke-dasharray="3 4"'))
    for x, y in ctrl:
        u, v = cam.p(x, y, 0)
        s.append('<rect x="%.1f" y="%.1f" width="6" height="6" fill="#fff" stroke="%s" stroke-width="1.4"/>' % (u - 3, v - 3, MORADO))
    # Calzada generada (la magnitud)
    s.append(tablero(cam, eje, 16, .1, MORADO_OSC, MORADO_MED, .16, 0, anim=.1))
    s.append(_trazo(cam.linea(eje), NARANJA, 1.2, ' stroke-dasharray="6 5" class="flujo"'))
    # Secciones transversales generadas a intervalos
    sec = []
    for i in range(4, 40, 6):
        x, y, _ = eje[i]
        a, b = eje[i - 1], eje[i + 1]
        t = _unit((b[0] - a[0], b[1] - a[1], 0))
        n = (-t[1] * 12, t[0] * 12)
        sec.append(cam.linea([(x - n[0], y - n[1], 0), (x - n[0], y - n[1], 6), (x + n[0], y + n[1], 6), (x + n[0], y + n[1], 0)]))
    s.append(_trazo(" ".join(sec), NARANJA_OSC, 1.1))
    return _tarjeta("".join(s), "Ilustración: trazado de una vía generado desde una curva paramétrica")


def atirantado():
    """Gestión de proyectos: puente atirantado construido por voladizos sucesivos (avance por fases)."""
    s = ['<path d="M0 150H320" stroke="%s" stroke-width="2"/>' % GRIS]
    s.append('<path d="M0 150Q160 166 320 150V180H0Z" fill="%s" fill-opacity=".14"/>' % MORADO_CLARO)
    for px in (100, 230):
        s.append('<path d="M%d 150L%d 20L%d 150" fill="%s" fill-opacity=".14" stroke="%s" stroke-width="3" stroke-linejoin="round"/>' % (px - 8, px, px + 8, MORADO_CLARO, MORADO_OSC))
    # Tablero: tramos terminados (morado) y en avance (naranja)
    s.append('<path d="M10 104H150M180 104H310" stroke="%s" stroke-width="5"/>' % MORADO)
    s.append('<path d="M150 104H162M168 104H180" stroke="%s" stroke-width="5" class="avance"/>' % NARANJA)
    tir = []
    for px in (100, 230):
        for k in range(1, 7):
            for sgn in (-1, 1):
                x = px + sgn * k * 11
                if 150 < x < 180:
                    continue
                tir.append("M%d %dL%d 104" % (px, 26 + k * 4, x))
    s.append('<path d="%s" stroke="%s" stroke-width=".9" pathLength="1" class="trazo" style="--r:.2s"/>' % ("".join(tir), MORADO_MED))
    # Fases: barra de avance tipo cronograma
    for i, (c, w) in enumerate(((MORADO, 60), (MORADO, 60), (MORADO_MED, 60), (NARANJA, 34))):
        s.append('<rect x="%d" y="164" width="%d" height="6" rx="3" fill="%s"/>' % (40 + i * 62, w, c))
    return _tarjeta("".join(s), "Ilustración: puente atirantado en construcción por fases")


def tunel():
    """Consultoría y capacitación: túnel ferroviario en corte con anillos y equipos."""
    s = ['<path d="M0 0H320V180H0Z" fill="%s" fill-opacity=".10"/>' % MORADO_CLARO]
    anillos = []
    for k in range(7):
        r = 74 - k * 7
        cx = 120 + k * 22
        anillos.append('<circle cx="%d" cy="96" r="%d" fill="none" stroke="%s" stroke-opacity="%.2f" stroke-width="%.1f"/>' % (cx, r, MORADO, 1 - k * .12, 3.2 - k * .35))
    s.append("".join(anillos[::-1]))
    s.append('<circle cx="120" cy="96" r="66" fill="none" stroke="%s" stroke-width="1.2" stroke-dasharray="2 5"/>' % MORADO_CLARO)
    # Vía, andén y tren entrando
    s.append('<path d="M62 136H180" stroke="%s" stroke-width="3"/>' % MORADO_OSC)
    s.append('<path d="M84 112h64a10 10 0 0 1 10 10v10h-84v-10a10 10 0 0 1 10-10z" fill="%s"/>' % MORADO_MED)
    s.append('<path d="M90 120h52" stroke="#fff" stroke-width="2" stroke-dasharray="10 5"/>')
    # Ventilación (HVAC), cables y luminarias en la bóveda
    s.append('<path d="M86 46h68" stroke="%s" stroke-width="7" stroke-linecap="round"/><path d="M86 46h68" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 8" class="flujo"/>' % NARANJA)
    s.append('<path d="M66 76q-4 20 0 40M174 76q4 20 0 40" fill="none" stroke="%s" stroke-width="1.6"/>' % NARANJA_OSC)
    s.append("".join('<circle cx="%d" cy="62" r="2.2" fill="%s"/>' % (x, NARANJA_CLARO) for x in (96, 120, 144)))
    # Profundidad
    s.append('<path d="M240 30V150M235 30h10M235 150h10" stroke="%s" stroke-width="1.2"/>' % NARANJA_OSC)
    s.append('<text x="252" y="94" font-family="Sora,Arial,sans-serif" font-size="10" font-weight="600" fill="%s">−40 m</text>' % NARANJA_OSC)
    return _tarjeta("".join(s), "Ilustración: túnel ferroviario en corte con ventilación e instalaciones")


def modelo_ventana():
    """Contenido de la ventana de TRAMA: viaducto en el área de modelo (coordenadas de la ilustración 520×300)."""
    cam = Camara(*CAM_VENTANA)
    return "".join(_escena_viaducto(cam, "#FFFFFF", MORADO_CLARO, NARANJA, MORADO_CLARO, .18))


# ---------------------------------------------------------------- imágenes renderizadas (si existen)
import os as _os
_RAIZ = _os.path.dirname(_os.path.abspath(__file__))


def _busca(ranura, sufijo=""):
    for ext in ("webp", "jpg", "png"):
        ruta = "img/obras/%s%s.%s" % (ranura, sufijo, ext)
        if _os.path.exists(_os.path.join(_RAIZ, ruta)):
            return ruta
    return None


def imagen(ranura, respaldo_svg=None, alt="", ancho=1280, alto=720, clase="obra-foto", prioridad=False):
    """Manda el render. Si hay pareja <ranura>-proy, sale el barrido obra <-> proyeccion;
    si solo hay foto, sale la foto; si no hay ninguna, una lamina sobria. Nunca un dibujo."""
    foto = _busca(ranura)
    if not foto:
        return ('<div class="lamina %s"><span>%s</span></div>'
                % (clase, ranura.replace("-", " ").upper()))
    proy = _busca(ranura, "-proy")
    carga = 'fetchpriority="high"' if prioridad else 'loading="lazy" decoding="async"'
    if not proy:
        return ('<img src="%s" alt="%s" width="%d" height="%d" class="%s" %s>'
                % (foto, alt, ancho, alto, clase, carga))
    return ('<div class="duo %s" data-duo role="img" aria-label="%s">'
            '<div class="duo__c duo__c--r" style="background-image:url(%s)"></div>'
            '<div class="duo__c duo__c--p" style="background-image:url(%s)"></div>'
            '<span class="duo__filo"></span>'
            '<span class="duo__eti duo__eti--a">obra</span>'
            '<span class="duo__eti duo__eti--b">proyeccion</span></div>'
            % (clase, alt, foto, proy))
