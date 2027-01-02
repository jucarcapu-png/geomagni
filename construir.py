# -*- coding: utf-8 -*-
"""Genera las páginas del sitio de GEOMAGNI con cabecera y pie comunes.

Uso:  python construir.py
Edite aquí el menú, el pie o el contenido y vuelva a ejecutar.
"""
import os
import sys

RAIZ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, RAIZ)
import ilustraciones as IL  # ilustraciones propias de infraestructura (puentes, viaductos, túneles)
URL = "https://jucarcapu-png.github.io/geomagni/"
# Google Search Console (WEB-025): pegue aquí el valor «content» de la etiqueta meta de verificación.
GOOGLE_VERIFICACION = "4HdDgzZ_7SyuMDOe_kCQrv2M9CRD1Omf2blhxTBnKvc"
CORREO = "jucarcapu@gmail.com"
TEL = "+57 311 722 7083"
TEL_ENLACE = "+573117227083"

# ---------------------------------------------------------------- ilustraciones propias (SVG)
ICONOS = {
    "gestion": '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>',
    "bim": '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>',
    "estructura": '<path d="M4 20V8m16 12V8M2 8h20M4 14h16M8 8l4-5 4 5"/>',
    "coordinacion": '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="12" cy="18" r="3"/><path d="M8.5 7.5l2 8M15.5 7.5l-2 8M9 6h6"/>',
    "software": '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    "consultoria": '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4M7 9h4M7 12h7"/>',
    "descarga": '<path d="M12 3v12M7 10l5 5 5-5M4 19h16"/>',
    "pdf": '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5M9 13h6M9 17h6"/>',
    "marca": '<path d="M12 2 20 7v10l-8 5-8-5V7z"/><path d="M9 9h6v6H9z"/>',
    "caja": '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
    "tarjeta": '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    "banco": '<path d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
    "movil": '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    "transferencia": '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
}

def icono(nombre):
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONOS[nombre] + '</svg>'

def ventana_trama():
    """Marco de ventana con una captura real de TRAMA dentro.

    Ya no se dibuja la interfaz: si existe img/obras/trama-interfaz.* se usa esa
    captura, y si no, la ranura queda como lamina hasta que la tengamos (WEB-021).
    """
    return ('<div class="ventana"><div class="ventana__barra"><i></i><i></i><i></i></div>'
            + IL.imagen("trama-interfaz", None, "TRAMA en pantalla", 520, 300, "ventana__vista")
            + '</div>')

# ---------------------------------------------------------------- piezas comunes
SIMBOLO_BLANCO = ('<svg viewBox="0 0 512 512" width="40" height="40" aria-hidden="true">'
    '<mask id="ranurasPie" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/>'
    '<g stroke="#000" stroke-width="18"><line x1="274" y1="171" x2="302.3" y2="38.2"/><line x1="341" y1="213.5" x2="454" y2="156.9"/></g></mask>'
    '<g mask="url(#ranurasPie)"><path fill="#FFFFFF" fill-rule="evenodd" d="M298.6 55.5 439.3 164.3 442 342.2 304.6 455.2 130.7 418.3 51 259.1 125.7 97.8ZM171 171V341H341V171Z"/>'
    '<path fill="#FF7400" d="M298.6 55.5 439.3 164.3 341 213.5 274 171Z"/></g></svg>')

# Aporte voluntario (PAG-001, 02/01/2027): texto de condiciones y beneficios en un solo bloque, para cambiarlo
# en un solo lugar. Beneficios aprobados por Juan (02/01/2027): crédito del 100 % para una licencia futura y
# sello de fundador. Pendiente: revisión de un abogado, porque es una preventa. Se usa en la sección «Aporte voluntario» y en la pregunta frecuente de Planes.
# Beneficios de lanzamiento (Juan, 02/01/2027): texto sin promesas firmes, sin cifras ni fechas. El conteo de los
# primeros 100 y los créditos por uso, pruebas, observaciones e ideas no están construidos: tarjeta WEB-069 en Pendiente.
TEXTO_BENEFICIOS = ("Los primeros 100 registrados podrán recibir beneficios de lanzamiento, y quienes usen y prueben TRAMA y envíen observaciones o ideas podrán sumar créditos para seguir usándolo. Quienes hagan un aporte recibirán un beneficio mayor: su crédito de fundador.")
TEXTO_APORTE = ("Es un aporte a un software que todavía está en desarrollo. El 100 % de su aporte queda como crédito a su nombre para abonar a una licencia de TRAMA cuando salga, y su cuenta lleva el sello de fundador. Si TRAMA no llega a salir, GEOMAGNI le devuelve su aporte. Lo recibe GEOMAGNI TECNOLOGÍAS S.A.S. y no es una donación deducible de impuestos.")

AVISO_LANZAMIENTO = """
  <section class="seccion seccion--aviso">
    <div class="contenedor">
      <div class="aviso-desarrollo" role="note">
        <strong>Precios de lanzamiento · TRAMA todavía no está en operación plena</strong>
        <p>Estos son precios de lanzamiento, no definitivos. TRAMA se encuentra en etapa de pruebas: puede tener fallas, cambiar sin previo aviso y no ser compatible con su sistema operativo. La descarga se habilitará con la versión beta. Si compra ahora, su licencia queda registrada y su vigencia se cuenta desde la fecha de pago.</p>
      </div>
    </div>
  </section>"""

AVISO_TRAMA = """
  <section class="seccion seccion--aviso">
    <div class="contenedor">
      <div class="aviso-desarrollo" role="note">
        <strong>TRAMA está en desarrollo</strong>
        <p>Ya puede comprar su licencia a precio de lanzamiento, pero todavía no está en operación plena: se encuentra en etapa de pruebas y es posible que no sea compatible con su sistema operativo. Muy pronto lo lanzaremos en una versión beta.</p>
      </div>
    </div>
  </section>"""

MENU = [
    ("capacidades.html", "Capacidades"),
    ("ideas.html", "Ideas"),
    ("planes.html", "Planes"),
    ("descargas.html", "Descargas"),
    ("nosotros.html", "Nosotros"),
    ("contacto.html", "Contacto"),
]

DESPLEGABLE = """
        <div class="desplegable" id="desplegableProductos">
          <a class="destacado" href="productos.html#trama"><strong>TRAMA</strong><span>Plataforma BIM y gestión integral de proyectos</span></a>
          <p class="desplegable__titulo">Servicios</p>
          <a href="productos.html#gestion"><strong>Gestión de proyectos</strong><span>Alcance, cronograma, costos y control</span></a>
          <a href="productos.html#bim"><strong>Modelación BIM</strong><span>Modelos coordinados de arquitectura y estructura</span></a>
          <a href="productos.html#estructural"><strong>Diseño estructural</strong><span>Análisis, diseño y memorias de cálculo</span></a>
          <a href="productos.html#coordinacion"><strong>Coordinación técnica</strong><span>Interferencias, incidencias y disciplinas</span></a>
          <a href="productos.html#software"><strong>Software a la medida</strong><span>Herramientas y automatización para el sector</span></a>
          <a href="productos.html#capacitacion"><strong>Consultoría y capacitación</strong><span>Adopción de flujos digitales y BIM</span></a>
        </div>"""

def cabecera(activa):
    enlaces = []
    for href, texto in MENU:
        clase = ' class="activo" aria-current="page"' if href == activa else ''
        enlaces.append('      <a href="%s"%s>%s</a>' % (href, clase, texto))
    activo_prod = ' activo' if activa == "productos.html" else ''
    return """<div class="aviso-prueba" role="note"><strong>TRAMA está en desarrollo.</strong> Ya puede comprar su licencia a precio de lanzamiento, pero todavía no está en operación plena: está en etapa de pruebas y puede no ser compatible con su sistema operativo. Muy pronto, versión beta.</div>
<header class="cabecera" id="cabecera">
  <div class="contenedor cabecera__fila">
    <a class="marca" href="index.html" aria-label="GEOMAGNI TECNOLOGÍAS, inicio">
      <img src="img/geomagni-firma.svg" alt="GEOMAGNI TECNOLOGÍAS" width="200" height="50">
    </a>
    <button class="menu-boton" id="menuBoton" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú">
      <span></span><span></span><span></span>
    </button>
    <nav class="menu" id="menu" aria-label="Principal">
      <div class="menu__grupo">
        <button class="menu__abrir%s" id="abrirProductos" aria-expanded="false" aria-controls="desplegableProductos">Productos</button>%s
      </div>
%s
      <a class="enlace-cuenta" href="cuenta.html">Mi cuenta</a>
      <a class="boton boton--naranja" href="inscripcion.html">Inscribirse</a>
    </nav>
  </div>
</header>
""" % (activo_prod, DESPLEGABLE, "\n".join(enlaces))

PIE = """<footer class="pie">
  <div class="contenedor">
    <div class="pie__columnas">
      <div>
        <div class="pie__marca">%(simbolo)s
          <div><strong>GEOMAGNI TECNOLOGÍAS S.A.S.</strong><span>NIT 902.113.610-0</span></div>
        </div>
        <p class="pie__descripcion">Ingeniería, BIM y software para proyectos de construcción e infraestructura. Cartagena de Indias, Colombia.</p>
      </div>
      <div>
        <h2>Productos</h2>
        <ul>
          <li><a href="productos.html#trama">TRAMA</a></li>
          <li><a href="productos.html#bim">Modelación BIM</a></li>
          <li><a href="productos.html#estructural">Diseño estructural</a></li>
          <li><a href="productos.html#software">Software a la medida</a></li>
        </ul>
      </div>
      <div>
        <h2>Recursos</h2>
        <ul>
          <li><a href="planes.html">Planes y precios</a></li>
          <li><a href="planes.html#pagos">Formas de pago</a></li>
          <li><a href="descargas.html">Descargas</a></li>
          <li><a href="planes.html#preguntas">Preguntas frecuentes</a></li>
          <li><a href="inscripcion.html">Inscripción</a></li>
          <li><a href="ayuda.html">Centro de ayuda</a></li>
          <li><a href="permisos.html">Quién ve cada proyecto</a></li>
          <li><a href="novedades.html">Novedades de TRAMA</a></li>
        </ul>
      </div>
      <div>
        <h2>Empresa</h2>
        <ul>
          <li><a href="nosotros.html">Nosotros</a></li>
          <li><a href="trabaja.html">Trabaja con nosotros</a></li>
          <li><a href="linea-visual.html">Línea visual</a></li>
          <li><a href="contacto.html">Contacto</a></li>
          <li><a href="https://maps.google.com/?cid=5760429019215893004" target="_blank" rel="noopener">Ubicación en Google Maps</a></li>
          <li><a href="privacidad.html">Tratamiento de datos</a></li>
          <li><a href="terminos.html">Términos de uso</a></li>
        </ul>
      </div>
    </div>
    <div class="pie__fila">
      <p class="pie__copy" style="margin:0">© <span class="anio">2026</span> GEOMAGNI TECNOLOGÍAS S.A.S. Todos los derechos reservados. · Sitio de prueba.
        <span class="visitas-pie" hidden> · <b class="visitas-numero">0</b> visitas</span></p>
      <p class="pie__lema">La medida da forma.</p>
    </div>
    <p class="pie__recaptcha">Este sitio está protegido por reCAPTCHA; se aplican la <a href="https://policies.google.com/privacy?hl=es" target="_blank" rel="noopener">política de privacidad</a> y las <a href="https://policies.google.com/terms?hl=es" target="_blank" rel="noopener">condiciones del servicio</a> de Google.</p>
  </div>
</footer>
<a class="whatsapp" href="https://wa.me/%(wa)s?text=%(wa_texto)s" target="_blank" rel="noopener" aria-label="Escríbanos por WhatsApp">
  <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C8.8 3 3 8.6 3 15.5c0 2.5.8 4.9 2.1 6.9L3.6 29l6.8-1.7c1.7.9 3.6 1.4 5.6 1.4 7.2 0 13-5.6 13-12.5S23.2 3 16 3z" fill="currentColor"/><path d="M11.6 9.8c.3 0 .6 0 .8.6l1.1 2.6c.1.3 0 .6-.1.8l-.8 1c-.2.2-.2.5 0 .8.8 1.4 2.1 2.6 3.6 3.3.3.1.6.1.8-.1l1-1.2c.2-.3.5-.3.8-.2l2.5 1.2c.3.1.5.4.4.8-.2 1.3-1.4 2.4-2.8 2.4-4.4-.3-8.6-4.3-8.9-8.6 0-1.4 1-2.7 2.3-3h.3z" fill="#fff"/></svg>
  <span>¿Hablamos?</span>
</a>
<script src="script.js"></script>
</body>
</html>
""" % {"simbolo": SIMBOLO_BLANCO, "wa": TEL_ENLACE.lstrip("+"),
       "wa_texto": "Hola%20GEOMAGNI%2C%20quiero%20informaci%C3%B3n%20sobre%20TRAMA"}

def documento(archivo, titulo, descripcion, cuerpo, extra_head=""):
    canon = URL + ("" if archivo == "index.html" else archivo)
    html = """<!doctype html>
<html lang="es-CO">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>%(titulo)s</title>
  <meta name="description" content="%(desc)s">
  <meta name="theme-color" content="#0C0614">
  <link rel="canonical" href="%(canon)s">
  <link rel="icon" type="image/svg+xml" href="img/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="img/favicon-32.png">
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png">
  <link rel="preload" href="fuentes/Inter-Variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="fuentes/Sora-Variable.woff2" as="font" type="font/woff2" crossorigin>%(google)s
  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_CO">
  <meta property="og:site_name" content="GEOMAGNI TECNOLOGÍAS">
  <meta property="og:title" content="%(titulo)s">
  <meta property="og:description" content="%(desc)s">
  <meta property="og:url" content="%(canon)s">
  <meta property="og:image" content="%(url)simg/og-geomagni.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:alt" content="GEOMAGNI TECNOLOGÍAS · La medida da forma">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="stylesheet" href="estilos.css">
  <link rel="stylesheet" href="paginas.css">
  <link rel="stylesheet" href="dinamico.css">
  <link rel="stylesheet" href="estilo.css">%(extra)s
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
""" % {"titulo": titulo, "desc": descripcion, "canon": canon, "url": URL, "extra": extra_head,
       "google": ('\n  <meta name="google-site-verification" content="%s">' % GOOGLE_VERIFICACION) if GOOGLE_VERIFICACION else ""}
    html += cabecera(archivo) + '\n<main id="contenido">\n' + cuerpo + '\n</main>\n\n' + PIE
    with open(os.path.join(RAIZ, archivo), "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("  ", archivo)

def encabezado(miga, etiqueta, titulo, texto):
    return """  <section class="encabezado">
    <div class="contenedor">
      <p class="migas"><a href="index.html">Inicio</a> / %s</p>
      <p class="etiqueta">%s</p>
      <h1>%s</h1>
      <p>%s</p>
    </div>
  </section>
""" % (miga, etiqueta, titulo, texto)

FRANJA = """  <section class="seccion">
    <div class="contenedor">
      <div class="franja">
        <div><h2>¿Tiene un proyecto en mente?</h2><p>Cuéntenos el alcance y le enviamos una propuesta de trabajo.</p></div>
        <a class="boton boton--naranja" href="contacto.html">Hablemos</a>
      </div>
    </div>
  </section>
"""

FORM_CASILLA = """        <div class="trampa" aria-hidden="true"><label>No llene este campo <input name="sitio_web" tabindex="-1" autocomplete="off"></label></div>
        <div class="campo campo--casilla">
          <input type="checkbox" id="%(id)s" name="autorizo" required>
          <label for="%(id)s">Autorizo a GEOMAGNI TECNOLOGÍAS S.A.S. a tratar mis datos para responder esta solicitud, según su <a href="privacidad.html">política de tratamiento de datos</a>.</label>
        </div>"""

JSON_LD = """
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    "name": "GEOMAGNI TECNOLOGÍAS S.A.S.",
    "alternateName": "GEOMAGNI",
    "slogan": "La medida da forma.",
    "url": "%s",
    "logo": "%simg/geomagni-simbolo.svg",
    "taxID": "902113610-0",
    "email": "%s",
    "telephone": "%s",
    "founder": { "@type": "Person", "name": "Juan Carlos Camacho Puello", "jobTitle": "Ingeniero Civil" },
    "foundingDate": "2026-08-31",
    "address": { "@type": "PostalAddress", "addressLocality": "Cartagena", "addressRegion": "Bolívar", "addressCountry": "CO" },
    "areaServed": "CO",
    "knowsAbout": ["Gestión de proyectos", "Modelación BIM", "Análisis y diseño estructural", "Coordinación técnica", "Desarrollo de software"]
  }
  </script>""" % (URL, URL, CORREO, TEL)

# ---------------------------------------------------------------- INICIO
def p_inicio():
    tarjetas = [
        ("productos.html#trama", IL.imagen("trama", None, "Viaducto ferroviario de arcos modelado en TRAMA"), "TRAMA", "Plataforma BIM propia para modelar, documentar y gestionar el proyecto en un mismo entorno."),
        ("productos.html#bim", IL.imagen("bim", None, "Estación en corte con estructura e instalaciones por disciplina"), "Modelación BIM", "Modelos coordinados con niveles, ejes, vistas y planos listos para construir."),
        ("productos.html#estructural", IL.imagen("estructural", None, "Puente en arco de concreto de gran luz"), "Diseño estructural", "Análisis y diseño de estructuras con memorias de cálculo trazables."),
        ("productos.html#coordinacion", IL.imagen("coordinacion", None, "Coordinación de estructura, ductos y tuberías en una terminal"), "Coordinación técnica", "Disciplinas integradas e incidencias con origen, estado y responsable."),
        ("productos.html#software", IL.imagen("software", None, "Intercambio vial de varios niveles"), "Software a la medida", "Automatización e intercambio de datos CAD y BIM para su equipo."),
        ("productos.html#capacitacion", IL.imagen("capacitacion", None, "Megacolegio contemporáneo con parque"), "Consultoría y capacitación", "Acompañamiento para adoptar flujos de trabajo digitales y BIM."),
    ]
    cards = "\n".join("""        <article class="ilustrada">
          <div class="ilustrada__img">%s</div>
          <div class="ilustrada__cuerpo"><h3>%s</h3><p>%s</p><a class="enlace-flecha" href="%s">Conocer más</a></div>
        </article>""" % (svg, t, d, h) for h, svg, t, d in tarjetas)
    cuerpo = """  <section class="portadaA" id="inicio">
    %(portada)s
    <div class="portadaA__velo"></div>
    <div class="portadaA__alto"><div class="contenedor"><span>GEOMAGNI TECNOLOGÍAS</span><span>la medida da forma</span></div></div>
    <div class="portadaA__txt"><div class="contenedor">
      <p class="etiqueta">Ingeniería · BIM · software</p>
      <h1>Del modelo a la obra, <span class="rotativa" data-palabras="sin perder el hilo|con una sola verdad|con todo medido|y de vuelta">sin perder el hilo</span></h1>
      <p class="portadaA__bajada">GEOMAGNI conecta geometría, datos y decisiones para que los proyectos puedan comprenderse y gestionarse como un solo sistema.</p>
      <div class="portadaA__acciones">
        <a class="boton boton--naranja" href="productos.html">Ver productos y servicios</a>
        <a class="boton boton--contorno" href="productos.html#trama">Conozca TRAMA</a>
      </div>
    </div></div>
  </section>

  <div class="cinta" aria-hidden="true"><div class="cinta__pista">%(cinta)s</div></div>

  <section class="seccion">
    <div class="contenedor">
      <header class="seccion__cabeza">
        <p class="etiqueta etiqueta--morada">Productos y servicios</p>
        <h2>Todo lo que su proyecto necesita, conectado</h2>
        <p>Software propio y servicios de ingeniería que trabajan sobre la misma información.</p>
      </header>
      <div class="rejilla rejilla--3">
%(cards)s
      </div>
    </div>
  </section>

  <section class="seccion seccion--oscura">
    <div class="contenedor producto">
      <div>
        <img src="img/trama-invertido.svg" alt="TRAMA" class="trama__logo" width="300" height="80">
        <p class="trama__firma">Una plataforma de GEOMAGNI</p>
        <h2>El proyecto como un solo sistema</h2>
        <div class="pestanas" role="tablist" aria-label="Funciones de TRAMA">
          <button role="tab" id="t1" aria-controls="p1" data-zona="20,10,78,72">Modelado 3D</button>
          <button role="tab" id="t2" aria-controls="p2" data-zona="0,10,22,82">Vistas y niveles</button>
          <button role="tab" id="t3" aria-controls="p3" data-zona="0,0,100,14">Planos</button>
          <button role="tab" id="t4" aria-controls="p4" data-zona="84,10,15,18">Interoperabilidad</button>
        </div>
        <div class="panel-pestana" role="tabpanel" id="p1" aria-labelledby="t1"><h3>Geometría que obedece a las medidas</h3><p>Sólidos, vacíos y componentes paramétricos con cotas que gobiernan la forma.</p></div>
        <div class="panel-pestana" role="tabpanel" id="p2" aria-labelledby="t2" hidden><h3>Todo el proyecto organizado</h3><p>Niveles, ejes, plantas, alzados, secciones y cajas de sección en un navegador de vistas.</p></div>
        <div class="panel-pestana" role="tabpanel" id="p3" aria-labelledby="t3" hidden><h3>De modelo a plano</h3><p>Composición de planos con formatos, rótulos y vistas colocadas a escala.</p></div>
        <div class="panel-pestana" role="tabpanel" id="p4" aria-labelledby="t4" hidden><h3>Trabaje con lo que ya tiene</h3><p>Importación y exportación de archivos DWG y DXF, con capas y colores.</p></div>
        <div class="portada__acciones">
          <a class="boton boton--naranja" href="inscripcion.html">Pruebe 7 días gratis</a>
          <a class="boton boton--contorno" href="planes.html">Ver planes</a>
        </div>
      </div>
      <div class="producto__visual">%(ventana)s<span class="resalte" aria-hidden="true"></span></div>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor">
      <div class="cifras cifras--grandes">
        <div class="cifra"><strong><span data-fin="6">0</span></strong><span>servicios de ingeniería y tecnología</span></div>
        <div class="cifra"><strong><span data-fin="1">0</span></strong><span>plataforma BIM propia, hecha en Colombia</span></div>
        <div class="cifra"><strong><span data-fin="100">0</span><small>%%</small></strong><span>información trazable de principio a fin</span></div>
        <div class="cifra cifra--visitas" hidden><strong><span class="visitas-numero">0</span></strong><span>visitas a este sitio</span></div>
      </div>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor">
      <header class="seccion__cabeza">
        <p class="etiqueta etiqueta--morada">Para quién trabajamos</p>
        <h2>Información útil para cada responsable del proyecto</h2>
      </header>
      <div class="rejilla rejilla--4">
        <article class="publico"><h3>Propietarios y dirección</h3><p>Vea el proyecto como un sistema conectado, con información y responsabilidades identificables para decidir con confianza.</p></article>
        <article class="publico"><h3>Gerencia de proyectos y PMO</h3><p>Convierta información dispersa en una estructura común y trazable de alcance, avance, decisiones y responsables.</p></article>
        <article class="publico"><h3>Coordinación BIM</h3><p>Conecte el modelo con la información que le da contexto: datos, incidencias y disciplinas en un mismo lugar.</p></article>
        <article class="publico"><h3>Construcción y obra</h3><p>Lleve a campo la información vigente: qué cambió, qué aplica y quién responde.</p></article>
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave">
    <div class="contenedor">
      <header class="seccion__cabeza">
        <p class="etiqueta etiqueta--morada">Método</p>
        <h2>Cómo trabajamos</h2>
      </header>
      <ol class="pasos">
        <li><span class="pasos__num">01</span><h3>Entender</h3><p>Escuchamos la necesidad, revisamos la información existente y definimos alcance y criterios de aceptación.</p></li>
        <li><span class="pasos__num">02</span><h3>Estructurar</h3><p>Organizamos el proyecto: modelo, disciplinas, responsables, cronograma y entregables.</p></li>
        <li><span class="pasos__num">03</span><h3>Desarrollar</h3><p>Modelamos, calculamos y coordinamos con revisiones periódicas y control de versiones.</p></li>
        <li><span class="pasos__num">04</span><h3>Verificar y entregar</h3><p>Comprobamos contra los criterios acordados y entregamos información trazable y lista para usar.</p></li>
      </ol>
    </div>
  </section>
%(franja)s"""
    palabras = ["Modelación BIM", "Diseño estructural", "Gestión de proyectos", "Coordinación técnica", "Software a la medida", "DWG y DXF", "Planos y documentación", "Capacitación"]
    cinta = "".join("<span>%s</span>" % w for w in palabras * 2)
    cuerpo = cuerpo % {"cards": cards, "ventana": ventana_trama(), "portada": IL.imagen("portada", None, "Puente atirantado, viaducto ferroviario y rampa que se cruzan sobre el agua", 1600, 901, "portadaA__obra", True), "franja": FRANJA, "cinta": cinta}
    documento("index.html", "GEOMAGNI TECNOLOGÍAS · Ingeniería, BIM y software para proyectos",
              "GEOMAGNI TECNOLOGÍAS S.A.S., Cartagena, Colombia: gestión de proyectos, modelación BIM, diseño estructural, software a la medida y TRAMA, nuestra plataforma BIM.",
              cuerpo, JSON_LD)

# ---------------------------------------------------------------- PRODUCTOS
def p_productos():
    servicios = [
        ("gestion", "gestion", IL.imagen("gestion", None, "Puente atirantado en construcción por voladizos sucesivos"), "Consultoría y gestión de proyectos",
         "Planeación, control y seguimiento de proyectos de construcción e infraestructura con criterios claros.",
         ["Definición de alcance y estructura de desglose del trabajo", "Programación y control de avance", "Presupuesto y control de costos", "Matriz de responsables e informes de estado"]),
        ("bim", "bim", IL.imagen("bim", None, "Estación en corte con estructura e instalaciones por disciplina"), "Modelación BIM",
         "Modelos de información de arquitectura y estructura listos para revisar, cuantificar y construir.",
         ["Modelos 3D por disciplina", "Niveles, ejes, plantas, alzados y secciones", "Planos y cuadros de cantidades", "Intercambio con archivos DWG y DXF"]),
        ("estructural", "estructura", IL.imagen("estructural", None, "Puente en arco de concreto de gran luz"), "Análisis y diseño estructural",
         "Diseño de estructuras con memorias de cálculo trazables, conforme a la normativa colombiana aplicable.",
         ["Modelación y análisis estructural", "Diseño de elementos en concreto y acero", "Memorias de cálculo y planos", "Revisión de diseños existentes"]),
        ("coordinacion", "coordinacion", IL.imagen("coordinacion", None, "Coordinación de estructura, ductos y tuberías en una terminal"), "Coordinación técnica",
         "Integración de disciplinas para que cada cambio tenga origen, estado y responsable.",
         ["Detección de interferencias", "Gestión de incidencias", "Reuniones de coordinación con actas", "Control de versiones de la información"]),
        ("software", "software", IL.imagen("software", None, "Intercambio vial de varios niveles"), "Software a la medida",
         "Herramientas para el sector diseñadas a partir de su forma de trabajar.",
         ["Automatización de tareas repetitivas", "Conversión e intercambio de datos CAD/BIM", "Aplicaciones técnicas de escritorio", "Integración con sus herramientas actuales"]),
        ("capacitacion", "consultoria", IL.imagen("capacitacion", None, "Megacolegio contemporáneo con parque"), "Consultoría tecnológica y capacitación",
         "Acompañamiento para que su equipo adopte flujos de trabajo digitales y BIM.",
         ["Diagnóstico de procesos", "Estándares y plantillas", "Capacitación del equipo", "Acompañamiento en el primer proyecto"]),
    ]
    bloques = []
    for i, (ancla, ico, svg, titulo, texto, items) in enumerate(servicios):
        lista = "".join("<li>%s</li>" % x for x in items)
        fondo = " seccion--suave" if i % 2 == 0 else ""
        bloques.append("""  <section class="seccion%s" id="%s">
    <div class="contenedor producto">
      <div>
        <div class="tarjeta__icono">%s</div>
        <h2>%s</h2>
        <p>%s</p>
        <ul class="lista-chequeo lista-chequeo--clara">%s</ul>
        <a class="boton boton--morado" href="contacto.html?asunto=%s">Solicitar propuesta</a>
      </div>
      <div class="ilustrada"><div class="ilustrada__img" style="aspect-ratio:4/3">%s</div></div>
    </div>
  </section>""" % (fondo, ancla, icono(ico), titulo, texto, lista, ancla, svg))
    cuerpo = encabezado("Productos y servicios", "Productos y servicios",
                        "Software propio e ingeniería sobre la misma información",
                        "Conozca TRAMA, nuestra plataforma BIM, y los servicios con los que acompañamos cada etapa del proyecto.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion seccion--oscura" id="trama">
    <div class="contenedor producto">
      <div>
        <img src="img/trama-invertido.svg" alt="TRAMA" class="trama__logo" width="300" height="80">
        <p class="trama__firma">Una plataforma de GEOMAGNI <span class="insignia insignia--naranja">En desarrollo</span></p>
        <h2>El proyecto como un solo sistema</h2>
        <p style="color:rgba(255,255,255,.82)">TRAMA reúne en un mismo entorno el modelo tridimensional, sus vistas y planos, y la información que le da contexto.</p>
        <ul class="lista-chequeo">
          <li>Modelado 3D de sólidos, componentes paramétricos y cotas que gobiernan la geometría.</li>
          <li>Niveles, ejes, plantas, alzados, secciones y cajas de sección.</li>
          <li>Composición de planos con formatos y rótulos.</li>
          <li>Importación y exportación de archivos CAD (DXF y DWG).</li>
          <li>Importación de modelos y componentes de Revit con el complemento TRAMA para Revit. Requiere tener Revit instalado en su equipo (probado con Revit 2023) e instalar el complemento, que se descarga desde «Mi cuenta» con la beta. <a href="descargas.html#revit" style="color:#fff">Cómo funciona</a>.</li>
          <li>Recorridos de cámara y renderizado del modelo.</li>
        </ul>
        <div class="portada__acciones">
          <a class="boton boton--naranja" href="inscripcion.html">Pruebe 7 días gratis</a>
          <a class="boton boton--contorno" href="planes.html">Planes</a>
        </div>
      </div>
      <div class="producto__visual">%s</div>
    </div>
  </section>
%s
%s""" % (ventana_trama(), "\n".join(bloques), FRANJA)
    documento("productos.html", "Productos y servicios · GEOMAGNI TECNOLOGÍAS",
              "TRAMA, plataforma BIM de GEOMAGNI, y servicios de gestión de proyectos, modelación BIM, diseño estructural, coordinación técnica y software a la medida.", cuerpo,
              '\n  <script type="application/ld+json">\n  {\n    "@context": "https://schema.org",\n    "@type": "SoftwareApplication",\n    "name": "TRAMA",\n    "applicationCategory": "DesignApplication",\n    "applicationSubCategory": "BIM",\n    "operatingSystem": "Windows 10, Windows 11",\n    "softwareVersion": "En desarrollo (versión de pruebas)",\n    "description": "Plataforma BIM de GEOMAGNI para modelar, documentar y gestionar proyectos de construcción. En desarrollo: pronto en versión beta.",\n    "inLanguage": "es",\n    "url": "https://jucarcapu-png.github.io/geomagni/productos.html#trama",\n    "image": "https://jucarcapu-png.github.io/geomagni/img/og-geomagni.jpg",\n    "publisher": { "@type": "Organization", "name": "GEOMAGNI TECNOLOGÍAS S.A.S.", "url": "https://jucarcapu-png.github.io/geomagni/" }\n  }\n  </script>')

# ---------------------------------------------------------------- PLANES Y PAGOS
def p_planes():
    planes = [
        ("estudiante", "Estudiante", "Para aprender y hacer proyectos académicos.", False,
         ["TRAMA para un equipo", "Modelado 3D, vistas y planos", "Importación DWG y DXF", "Comunidad y tutoriales", "Uso no comercial"]),
        ("profesional", "Profesional", "Para profesionales independientes y pequeños equipos.", True,
         ["Todo lo del plan Estudiante", "Uso comercial", "Componentes paramétricos", "Exportación DWG y DXF", "Renderizado y recorridos", "Soporte por correo"]),
        ("empresa", "Empresa", "Para organizaciones con varios proyectos y equipos.", False,
         ["Todo lo del plan Profesional", "Licencias para varios usuarios", "Gestión de portafolio y programas", "Capacitación del equipo", "Soporte prioritario", "Acompañamiento en la implementación"]),
    ]
    tarjetas = []
    for clave, nombre, para, recom, items in planes:
        sello = '<span class="plan__sello">Recomendado</span>' if recom else ''
        lista = "".join("<li>%s</li>" % x for x in items)
        tarjetas.append("""        <article class="plan%s">
          <div class="plan__cabeza"><h3>%s</h3>%s</div>
          <p class="plan__para">%s</p>
          <div class="plan__valor"><p class="plan__precio">Por anunciar</p><p class="plan__periodo">Precio por usuario</p></div>
          <button class="boton plan__boton boton-pago" type="button" data-plan="%s">Comprar</button>
          <p class="plan__incluye">Qué incluye:</p>
          <ul>%s</ul>
        </article>""" % (" plan--recomendado" if recom else "", nombre, sello, para, clave, lista))
    filas = [
        ("Modelado 3D, vistas y planos", 1, 1, 1),
        ("Importación DWG y DXF", 1, 1, 1),
        ("Uso comercial", 0, 1, 1),
        ("Componentes paramétricos", 0, 1, 1),
        ("Renderizado y recorridos", 0, 1, 1),
        ("Varios usuarios", 0, 0, 1),
        ("Gestión de portafolio y programas", 0, 0, 1),
        ("Capacitación incluida", 0, 0, 1),
        ("Soporte", "Comunidad", "Correo", "Prioritario"),
    ]
    def celda(v):
        if v == 1: return '<td class="si" aria-label="Incluido">✓</td>'
        if v == 0: return '<td class="no" aria-label="No incluido">—</td>'
        return '<td>%s</td>' % v
    tabla = "\n".join("            <tr><td>%s</td>%s</tr>" % (f[0], "".join(celda(v) for v in f[1:])) for f in filas)
    pagos = [
        ("tarjeta", "Tarjetas", "Crédito y débito Visa, Mastercard y American Express"),
        ("banco", "PSE", "Débito desde su cuenta en cualquier banco colombiano"),
        ("movil", "Nequi", "Pago desde la aplicación"),
        ("transferencia", "Transferencia", "Bancaria, para planes empresariales y servicios"),
    ]
    medios = "\n".join('        <div class="pago">%s<strong>%s</strong><span>%s</span></div>' % (icono(i), t, d) for i, t, d in pagos)
    cuerpo = """  <section class="precios-cabeza">
    <div class="contenedor">
      <p class="migas"><a href="index.html">Inicio</a> / Planes</p>
      <p class="precios-cabeza__marca">TRAMA</p>
      <h1>Precios</h1>
      <p>Elija el plan de TRAMA para su forma de trabajar. Precios en pesos colombianos; el pago se hace en línea con Wompi.</p>
    </div>
  </section>
"""
    # PAG-001 (02/01/2027): en Planes, el aviso general «todavía no está a la venta» se cambia por el de los
    # precios de lanzamiento, a pedido de Juan: «precio de lanzamiento, haciendo la advertencia que el software
    # todavía no está en operación».
    cuerpo += AVISO_LANZAMIENTO
    cuerpo += """
  <section class="seccion seccion--planes">
    <div class="contenedor" style="text-align:center">
      <div class="conmutador" role="group" aria-label="Periodo de pago">
        <button type="button" data-periodo="mensual" aria-pressed="true">Mensual</button>
        <button type="button" data-periodo="anual" aria-pressed="false">Anual <small>ahorre 10 %%</small></button>
      </div>
    </div>
    <div class="contenedor">
      <div class="planes" style="text-align:left">
%s
      </div>
      <p class="nota-centro" id="notaPago" role="status">Para comprar necesita una cuenta GEOMAGNI con el correo confirmado; la licencia se activa sola al aprobarse el pago. Son precios de lanzamiento y TRAMA todavía no está en operación plena.</p>
    </div>
  </section>
  <section class="seccion" id="aporte">
    <div class="contenedor" style="max-width:820px">
      <header class="seccion__cabeza">
        <p class="etiqueta etiqueta--naranja">Aporte voluntario</p>
        <h2>Apoye el desarrollo de TRAMA</h2>
        <p>TRAMA todavía no está terminado. Si quiere apoyar su desarrollo, puede hacer un aporte voluntario por el valor que elija.</p>
      </header>
      <form class="formulario aporte" id="formAporte" novalidate>
        <div class="aporte__montos" role="group" aria-label="Montos sugeridos">
          <button type="button" class="boton boton--contorno-oscuro" data-monto="20000">$20.000</button>
          <button type="button" class="boton boton--contorno-oscuro" data-monto="50000">$50.000</button>
          <button type="button" class="boton boton--contorno-oscuro" data-monto="100000">$100.000</button>
        </div>
        <div class="campo"><label for="aporteValor">Valor del aporte (pesos colombianos)</label>
          <input id="aporteValor" name="valor" type="number" inputmode="numeric" min="10000" max="5000000" step="1000" required placeholder="Mínimo 10.000"></div>
        <button class="boton boton--naranja" type="submit" id="botonAportar">Aportar</button>
        <p class="nota" id="condicionesAporte"><!--TEXTO_APORTE--> Se paga en línea con Wompi y necesita una cuenta GEOMAGNI con el correo confirmado.</p>
        <p class="nota" id="beneficiosLanzamiento"><!--TEXTO_BENEFICIOS--></p>
        <p class="nota-centro" id="notaAporte" role="status"></p>
      </form>
    </div>
  </section>
<!--INTERES-->

  <section class="seccion seccion--suave">
    <div class="contenedor">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Comparación</p><h2>Qué incluye cada plan</h2></header>
      <div class="tabla-envoltura" role="region" aria-label="Comparación de planes (deslice para ver todas las columnas)" tabindex="0">
        <table class="tabla">
          <thead><tr><th scope="col">Función</th><th scope="col">Estudiante</th><th scope="col">Profesional</th><th scope="col">Empresa</th></tr></thead>
          <tbody>
%s
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="seccion" id="pagos">
    <div class="contenedor">
      <header class="seccion__cabeza">
        <p class="etiqueta etiqueta--morada">Formas de pago</p>
        <h2>Pague como prefiera</h2>
        <p>Los pagos en línea se procesarán a través de una pasarela de pagos colombiana certificada. GEOMAGNI no almacena los datos de su tarjeta.</p>
      </header>
      <div class="pagos">
%s
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave" id="preguntas">
    <div class="contenedor" style="max-width:820px">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Preguntas frecuentes</p><h2>Antes de elegir</h2></header>
      <div class="faq">
        <details><summary>¿Ya puedo comprar o usar TRAMA?</summary><p>Puede comprar su licencia a precio de lanzamiento, no definitivo. TRAMA todavía no está en operación plena: está en etapa de pruebas y aún no sirve para trabajar en proyectos reales. La descarga se habilitará con la versión beta; su licencia queda registrada desde la fecha de pago.</p></details>
        <details><summary>¿Son los precios definitivos?</summary><p>No. Son precios de lanzamiento mientras TRAMA está en pruebas; los definitivos se anunciarán con la versión beta.</p></details>
        <details><summary>¿Puedo apoyar el desarrollo sin comprar un plan?</summary><p>Sí, con un <a href="#aporte">aporte voluntario</a> por el valor que elija, desde 10.000 pesos. <!--TEXTO_APORTE--></p></details>
        <details><summary>¿Qué necesito para instalarlo?</summary><p>Un equipo con Windows 10 u 11 de 64 bits. Los requisitos completos están en la página de descargas.</p></details>
        <details><summary>¿Emiten factura electrónica?</summary><p>Sí. GEOMAGNI TECNOLOGÍAS S.A.S. está registrada en Colombia con NIT 902.113.610-0 y factura cada compra.</p></details>
        <details><summary>¿Ofrecen planes para universidades o empresas grandes?</summary><p>Sí. Para licencias por volumen, instituciones educativas o servicios de implementación, solicite una cotización.</p></details>
      </div>
    </div>
  </section>
%s""" % ("\n".join(tarjetas), tabla, medios, FRANJA)
    cuerpo = cuerpo.replace("<!--TEXTO_APORTE-->", TEXTO_APORTE)
    cuerpo = cuerpo.replace("<!--TEXTO_BENEFICIOS-->", TEXTO_BENEFICIOS)
    cuerpo = cuerpo.replace("<!--INTERES-->", SECCION_INTERES % {"casilla": FORM_CASILLA % {"id": "n-autorizo"}})
    documento("planes.html", "Planes, precios y formas de pago · GEOMAGNI TECNOLOGÍAS",
              "Planes Estudiante, Profesional y Empresa de TRAMA, comparación de funciones, formas de pago (tarjeta, PSE, Nequi, transferencia) y preguntas frecuentes.", cuerpo, MODULO_CUENTA)

# ---------------------------------------------------------------- DESCARGAS
# TRAMA no se publica en el sitio: se descarga desde «Mi cuenta» con licencia vigente
# (archivos en Firebase Storage, protegidos por storage.rules). Tamaño y huella de la versión vigente:
INSTALADORES = [
    ("descarga", "Instalador de TRAMA para Windows",
     "Versión 1.5.703. Instala TRAMA con sus accesos en el escritorio y el menú Inicio.",
     "46,5 MB · SHA-256: 33B4C04C3AAC17D61761D5FEF6D61A160822093A79F99D800AFA18DB071B77BB"),
    ("caja", "TRAMA portátil",
     "La misma versión en un archivo comprimido que se ejecuta sin instalar. Descomprima y abra IniciarTRAMA.exe.",
     "46,4 MB · SHA-256: 0238665BFA65F9070A272CF2917BBCB04BCE01BAD2099830E761D9C004339F59"),
    ("caja", "Complemento TRAMA para Revit",
     "Agrega en Revit la pestaña TRAMA con «Exportar a TRAMA» y «Convertir carpeta». Necesita Revit instalado en su equipo (probado con Revit 2023).",
     "Se publica con la beta, junto con el instalador de TRAMA"),
]

DESCARGAS = [
    # (icono, titulo, insignia, descripcion, archivo, texto boton)
    ("pdf", "Portafolio de servicios", ("PDF", "morada"),
     "Presentación de GEOMAGNI: servicios, método de trabajo y datos de contacto.",
     "descargas/GEOMAGNI-portafolio-de-servicios.pdf", "Descargar PDF"),
    ("pdf", "Ficha técnica de TRAMA", ("PDF", "morada"),
     "Funciones, requisitos del sistema y formatos compatibles de la plataforma.",
     "descargas/TRAMA-ficha-tecnica.pdf", "Descargar PDF"),
    ("marca", "Kit de marca GEOMAGNI", ("ZIP", "morada"),
     "Símbolo, firma e icono en SVG y PNG, colores corporativos y tipografías Sora e Inter con sus licencias.",
     "descargas/GEOMAGNI-kit-de-marca.zip", "Descargar kit"),
]

def tamano(ruta):
    p = os.path.join(RAIZ, ruta)
    if not os.path.exists(p): return "pendiente"
    b = os.path.getsize(p)
    return ("%.1f MB" % (b / 1048576)).replace(".", ",") if b > 1048576 else ("%d KB" % max(1, b // 1024))

def sha256(ruta):
    import hashlib
    p = os.path.join(RAIZ, ruta)
    if not os.path.exists(p): return ""
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest().upper()

def p_descargas():
    items = []
    for ico, titulo, desc, meta in INSTALADORES:
        items.append("""        <article class="descarga">
          <div class="descarga__icono">%s</div>
          <div><h3>%s <span class="insignia insignia--naranja">Disponible con la beta</span></h3><p>%s</p><p class="descarga__meta">%s</p></div>
          <div class="descarga__acciones"><button class="boton boton--bloqueado" type="button" disabled aria-disabled="true">Descarga no disponible</button><a class="boton-texto" href="planes.html#interes">Avisarme del lanzamiento</a></div>
        </article>""" % (icono(ico), titulo, desc, meta))
    for ico, titulo, (ins, color), desc, archivo, boton in DESCARGAS:
        meta = tamano(archivo)
        if archivo.endswith((".exe", ".zip")) and "TRAMA" in archivo:
            meta += " · SHA-256: " + sha256(archivo)
        items.append("""        <article class="descarga">
          <div class="descarga__icono">%s</div>
          <div><h3>%s <span class="insignia insignia--%s">%s</span></h3><p>%s</p><p class="descarga__meta">%s</p></div>
          <a class="boton boton--morado" href="%s" download>%s</a>
        </article>""" % (icono(ico), titulo, color, ins, desc, meta, archivo, boton))
    cuerpo = encabezado("Descargas", "Descargas", "Software, documentos y material de marca",
                        "Documentos de la empresa, kit de marca y la versión de pruebas de TRAMA, que todavía no es funcional.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor">
      <div class="aviso-licencia">
        <strong>La descarga de TRAMA estará disponible con el lanzamiento de la versión beta.</strong>
        Mientras tanto mostramos aquí los archivos de la versión de pruebas, pero no se pueden descargar. Inscríbase o déjenos su correo y le avisaremos en cuanto se habilite; entonces la descarga quedará en «Mi cuenta» y TRAMA le pedirá iniciar sesión con esa cuenta al abrir.
      </div>
      <div class="descargas">
%s
      </div>
      <p class="formulario__nota" style="margin-top:20px">La versión de pruebas de TRAMA no es todavía un programa funcional: se entrega solo para evaluación, sin garantía, sujeta a cambios y puede no ser compatible con su sistema operativo. Puede comprobar la integridad del archivo con su huella SHA-256.</p>
    </div>
  </section>

  <section class="seccion seccion--suave" id="requisitos">
    <div class="contenedor" style="max-width:880px">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Requisitos</p><h2>Requisitos previstos para TRAMA</h2></header>
      <div class="requisitos">
        <dl>
          <dt>Sistema operativo</dt><dd>Windows 10 u 11 de 64 bits (en pruebas: la compatibilidad no está garantizada)</dd>
          <dt>Procesador</dt><dd>Doble núcleo de 2 GHz o superior</dd>
          <dt>Memoria</dt><dd>8 GB de RAM (16 GB recomendados para modelos grandes)</dd>
          <dt>Tarjeta gráfica</dt><dd>Compatible con OpenGL; sin tarjeta dedicada funciona en modo compatible por procesador</dd>
          <dt>Espacio en disco</dt><dd>500 MB libres</dd>
          <dt>Formatos</dt><dd>Proyectos .ptrm, componentes .ctrm, importación y exportación DWG y DXF</dd>
          <dt>Importar de Revit</dt><dd>Revit instalado en el mismo equipo (probado con Revit 2023) y el complemento TRAMA para Revit</dd>
        </dl>
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave" id="revit">
    <div class="contenedor" style="max-width:880px">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Revit</p><h2>Importar modelos de Revit</h2></header>
      <p>TRAMA no lee directamente los archivos de Revit (.rvt y .rfa). Para traerlos se usa el <strong>complemento TRAMA para Revit</strong>, que trabaja dentro de su propio Revit. Por eso hay dos condiciones:</p>
      <ul class="lista-chequeo lista-chequeo--clara">
        <li><strong>Revit instalado en su equipo</strong>, con su licencia de Autodesk. El complemento se ha probado con Revit 2023.</li>
        <li><strong>El complemento instalado en ese Revit.</strong> Se descarga desde «Mi cuenta» con el lanzamiento de la beta, igual que el instalador de TRAMA.</li>
      </ul>
      <ol class="pasos" style="grid-template-columns:repeat(3,1fr);margin-top:24px">
        <li><span class="pasos__num">01</span><h3>Instale el complemento</h3><p>Descárguelo desde «Mi cuenta», cierre Revit y ejecute el instalador del complemento. Al abrir Revit, acepte cargar el complemento la primera vez.</p></li>
        <li><span class="pasos__num">02</span><h3>Exporte desde Revit</h3><p>En la pestaña TRAMA de Revit use «Exportar a TRAMA» para la familia abierta o «Convertir carpeta» para varias a la vez. Cada componente sale como archivo .ctrm con un informe de lo que no se pudo convertir.</p></li>
        <li><span class="pasos__num">03</span><h3>Ábralo en TRAMA</h3><p>En TRAMA cargue el archivo .ctrm: conserva parámetros, tipos, fórmulas, materiales, planos de referencia y la geometría de sólidos y vacíos.</p></li>
      </ol>
      <p class="formulario__nota" style="margin-top:20px">Sin Revit instalado no es posible importar estos modelos. Algunas partes todavía no se convierten (por ejemplo, cotas angulares y radiales y los barridos con camino 3D) y aparecen en el informe de cada componente.</p>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor" style="max-width:820px">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Instalación</p><h2>Cómo instalar TRAMA</h2></header>
      <ol class="pasos" style="grid-template-columns:repeat(3,1fr)">
        <li><span class="pasos__num">01</span><h3>Inscríbase</h3><p>Cree su cuenta, confirme su correo y active su licencia en «Mi cuenta».</p></li>
        <li><span class="pasos__num">02</span><h3>Descargue e instale</h3><p>Con el lanzamiento de la beta, descargue el instalador desde «Mi cuenta» y ábralo. Si Windows muestra un aviso, elija «Más información» y «Ejecutar de todas formas»: el instalador aún no tiene firma digital. Más detalles en el <a href="ayuda.html">centro de ayuda</a>.</p></li>
        <li><span class="pasos__num">03</span><h3>Inicie sesión</h3><p>Abra TRAMA e ingrese con el correo y la contraseña de su cuenta.</p></li>
      </ol>
    </div>
  </section>
%s""" % ("\n".join(items), FRANJA)
    documento("descargas.html", "Descargas · GEOMAGNI TECNOLOGÍAS",
              "Versión de pruebas de TRAMA (en desarrollo, aún no funcional), portafolio de servicios, la ficha técnica y el kit de marca de GEOMAGNI.", cuerpo)

# ---------------------------------------------------------------- NOSOTROS
def p_nosotros():
    valores = [
        ("Rigor", "Tratamos la información técnica con método y criterio, y diferenciamos datos, supuestos y resultados verificados."),
        ("Trazabilidad", "Cada dato y decisión conserva el contexto para saber de dónde viene y cómo cambió."),
        ("Integración", "Conectamos disciplinas sin borrar sus diferencias ni sustituir el conocimiento especializado."),
        ("Claridad", "Explicamos lo necesario con precisión: la complejidad no justifica una comunicación confusa."),
        ("Colaboración responsable", "La tecnología organiza el trabajo; las personas conservan el criterio y la responsabilidad."),
        ("Innovación útil", "Adoptamos tecnología por el valor que aporta, no por novedad."),
    ]
    vals = "\n".join('        <div class="valor"><h3>%s</h3><p>%s</p></div>' % v for v in valores)
    cuerpo = encabezado("Nosotros", "Nosotros", "Una empresa colombiana de ingeniería y tecnología",
                        "Unimos la práctica de la ingeniería civil con el desarrollo de software para que la información de los proyectos sea comprensible, conectada y verificable.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor empresa">
      <div class="empresa__texto">
        <p class="etiqueta etiqueta--morada">Propósito</p>
        <h2>Información conectada para decidir con confianza</h2>
        <p>GEOMAGNI TECNOLOGÍAS S.A.S. nace en Cartagena de Indias en 2026. Creemos que un proyecto se gestiona mejor cuando su geometría, sus datos y sus responsables forman una misma estructura.</p>
        <p><strong>Misión.</strong> Hacer que la información de los proyectos sea comprensible, conectada y verificable, para que las personas puedan coordinarse y decidir con mayor confianza.</p>
        <p><strong>Visión.</strong> Impulsar una forma de gestionar proyectos en la que cada dato tenga contexto, cada decisión pueda rastrearse y cada disciplina contribuya a una visión común.</p>
      </div>
      <div>
        <p class="etiqueta etiqueta--morada">Historia</p>
        <ol class="linea-tiempo">
          <li><time>Agosto de 2026</time><h3>Constitución</h3><p>Se constituye GEOMAGNI TECNOLOGÍAS S.A.S. en Cartagena.</p></li>
          <li><time>Octubre de 2026</time><h3>Registro mercantil</h3><p>Matrícula 10019603 en la Cámara de Comercio de Cartagena.</p></li>
          <li><time>2026</time><h3>TRAMA</h3><p>Desarrollo de la plataforma BIM propia y primera versión de prueba.</p></li>
        </ol>
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave" id="fundadores">
    <div class="contenedor">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Fundadores</p><h2>Quién está detrás de GEOMAGNI</h2></header>
      <article class="persona">
        <div class="persona__foto" aria-hidden="true">JC</div>
        <div>
          <h3 style="font-size:1.5rem">Juan Carlos Camacho Puello</h3>
          <p class="persona__cargo">Fundador y representante legal · Ingeniero Civil</p>
          <p>Fundó GEOMAGNI para llevar la experiencia de la ingeniería civil y la dirección de proyectos al desarrollo de herramientas digitales para el sector de la construcción.</p>
        </div>
      </article>
      <p style="margin-top:28px">¿Quiere hacer parte del equipo? <a class="enlace-flecha" href="trabaja.html">Trabaja con nosotros</a></p>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Valores</p><h2>Cómo trabajamos</h2></header>
      <div class="valores">
%s
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave">
    <div class="contenedor empresa">
      <div class="empresa__texto">
        <p class="etiqueta etiqueta--morada">Empresa formal</p>
        <h2>Datos de registro</h2>
        <p>Somos una sociedad por acciones simplificada registrada en Colombia. Puede verificar estos datos en el Registro Único Empresarial y Social (RUES).</p>
      </div>
      <aside class="ficha" aria-label="Datos de registro">
        <dl>
          <dt>Razón social</dt><dd>GEOMAGNI TECNOLOGÍAS S.A.S.</dd>
          <dt>NIT</dt><dd>902.113.610-0</dd>
          <dt>Matrícula mercantil</dt><dd>10019603 · Cámara de Comercio de Cartagena</dd>
          <dt>Domicilio</dt><dd>Cartagena, Bolívar, Colombia</dd>
          <dt>Actividades (CIIU)</dt><dd>6201 Desarrollo de software · 5820 Edición de programas · 6202 Consultoría informática · 7490 Otras actividades profesionales y técnicas</dd>
        </dl>
      </aside>
    </div>
  </section>
%s""" % (vals, FRANJA)
    documento("nosotros.html", "Nosotros · GEOMAGNI TECNOLOGÍAS",
              "Propósito, historia, fundador, valores y datos de registro de GEOMAGNI TECNOLOGÍAS S.A.S., empresa colombiana de ingeniería y tecnología.", cuerpo)

# ---------------------------------------------------------------- TRABAJA CON NOSOTROS
def p_trabaja():
    areas = [("Ingeniería", "Diseño estructural, gestión y coordinación de proyectos"),
             ("Modelación BIM", "Modelado, documentación y coordinación"),
             ("Desarrollo de software", "Programación de TRAMA y herramientas técnicas"),
             ("Diseño y comunicación", "Experiencia de usuario, marca y contenidos")]
    ar = "\n".join('        <div class="area"><strong>%s</strong><span>%s</span></div>' % a for a in areas)
    cuerpo = encabezado("Trabaja con nosotros", "Trabaja con nosotros", "Construyamos juntos la forma de gestionar proyectos",
                        "Buscamos personas rigurosas y curiosas que quieran unir ingeniería y tecnología.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Áreas</p><h2>Dónde puede aportar</h2></header>
      <div class="areas">
%s
      </div>
    </div>
  </section>

  <section class="seccion seccion--suave">
    <div class="contenedor">
      <header class="seccion__cabeza"><p class="etiqueta etiqueta--morada">Vacantes</p><h2>Ofertas abiertas</h2></header>
      <div class="vacio">
        <h3>En este momento no hay vacantes publicadas</h3>
        <p style="margin:0">Envíenos su hoja de vida y la tendremos en cuenta para próximas oportunidades.</p>
      </div>
    </div>
  </section>

  <section class="seccion" id="postulacion">
    <div class="contenedor contacto">
      <div class="contacto__texto">
        <p class="etiqueta etiqueta--morada">Postulación</p>
        <h2>Envíenos su hoja de vida</h2>
        <p>Complete el formulario. Se abrirá su programa de correo con el mensaje listo: <strong>adjunte allí su hoja de vida en PDF</strong> antes de enviarlo.</p>
      </div>
      <form class="formulario" data-asunto="Postulación" data-tipo="postulacion" novalidate>
        <div class="campo"><label for="t-nombre">Nombre completo</label><input id="t-nombre" name="nombre" autocomplete="name" required></div>
        <div class="campo"><label for="t-correo">Correo electrónico</label><input id="t-correo" name="correo" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="t-tel">Teléfono <span class="opcional">(opcional)</span></label><input id="t-tel" name="telefono" type="tel" autocomplete="tel"></div>
        <div class="campo"><label for="t-area">Área de interés</label><select id="t-area" name="area"><option>Ingeniería</option><option>Modelación BIM</option><option>Desarrollo de software</option><option>Diseño y comunicación</option><option>Otra</option></select></div>
        <div class="campo"><label for="t-perfil">Cuéntenos sobre usted</label><textarea id="t-perfil" name="mensaje" rows="5" required></textarea></div>
%s
        <button class="boton boton--morado" type="submit">Preparar correo</button>
        <p class="formulario__nota" role="status">Sus datos se usan solo para el proceso de selección.</p>
      </form>
    </div>
  </section>
""" % (ar, FORM_CASILLA % {"id": "t-autorizo"})
    documento("trabaja.html", "Trabaja con nosotros · GEOMAGNI TECNOLOGÍAS",
              "Áreas de trabajo, vacantes y postulación para trabajar en GEOMAGNI TECNOLOGÍAS, Cartagena, Colombia.", cuerpo, MODULO_CUENTA)

# ---------------------------------------------------------------- CONTACTO
def p_contacto():
    cuerpo = encabezado("Contacto", "Contacto", "Cuéntenos sobre su proyecto",
                        "Escríbanos y le responderemos con una propuesta de alcance y tiempos.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor contacto">
      <div class="contacto__texto">
        <h2>Canales de atención</h2>
        <ul class="datos">
          <li><span>Teléfono y WhatsApp</span><a href="tel:%(tel_e)s">%(tel)s</a></li>
          <li><span>Correo</span><a href="mailto:%(correo)s">%(correo)s</a></li>
          <li><span>Ciudad</span>Cartagena de Indias, Colombia</li>
          <li><span>Horario</span>Lunes a viernes, 8:00 a. m. a 6:00 p. m.</li>
        </ul>
        <a class="boton boton--whatsapp" href="https://wa.me/573117227083?text=Hola%%20GEOMAGNI%%2C%%20quiero%%20informaci%%C3%%B3n%%20sobre%%20sus%%20servicios." target="_blank" rel="noopener">Escribir por WhatsApp</a>
      </div>
      <form class="formulario" id="formulario" data-asunto="Solicitud web" data-tipo="contacto" novalidate>
        <div class="campo"><label for="nombre">Nombre</label><input id="nombre" name="nombre" autocomplete="name" required></div>
        <div class="campo"><label for="organizacion">Empresa u organización</label><input id="organizacion" name="organizacion" autocomplete="organization"></div>
        <div class="campo"><label for="correo">Correo electrónico</label><input id="correo" name="correo" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="telefono">Teléfono <span class="opcional">(opcional)</span></label><input id="telefono" name="telefono" type="tel" autocomplete="tel"></div>
        <div class="campo"><label for="servicio">Motivo</label>
          <select id="servicio" name="servicio">
            <option value="demostracion">Demostración de TRAMA</option>
            <option value="planes">Planes y precios de TRAMA</option>
            <option value="gestion">Consultoría y gestión de proyectos</option>
            <option value="bim">Modelación BIM</option>
            <option value="estructural">Análisis y diseño estructural</option>
            <option value="coordinacion">Coordinación técnica</option>
            <option value="software">Software a la medida</option>
            <option value="capacitacion">Consultoría y capacitación</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div class="campo"><label for="mensaje">Mensaje</label><textarea id="mensaje" name="mensaje" rows="5" required></textarea></div>
%(casilla)s
        <button class="boton boton--morado" type="submit">Enviar mensaje</button>
        <p class="formulario__nota" role="status">Se abrirá su programa de correo con el mensaje listo para enviar.</p>
      </form>
    </div>
  </section>
""" % {"tel": TEL, "tel_e": TEL_ENLACE, "correo": CORREO, "casilla": FORM_CASILLA % {"id": "autorizo"}}
    documento("contacto.html", "Contacto · GEOMAGNI TECNOLOGÍAS",
              "Teléfono, WhatsApp, correo y formulario de contacto de GEOMAGNI TECNOLOGÍAS S.A.S., Cartagena, Colombia.", cuerpo, MODULO_CUENTA)

# Lista de interesados (WEB-014): se guarda en Firestore «mensajes» con tipo «interes».
SECCION_INTERES = """
  <section class="seccion seccion--suave" id="interes">
    <div class="contenedor contacto">
      <div class="contacto__texto">
        <p class="etiqueta etiqueta--morada">Lanzamiento</p>
        <h2>Avíseme cuando salga la versión beta</h2>
        <p>Deje su correo y el plan que le interesa. Le escribiremos cuando TRAMA esté listo para descargar y trabajar.</p>
      </div>
      <form class="formulario" data-asunto="Interés en un plan" data-tipo="interes" novalidate>
        <div class="campo"><label for="n-nombre">Nombre</label><input id="n-nombre" name="nombre" autocomplete="name" required maxlength="120"></div>
        <div class="campo"><label for="n-correo">Correo electrónico</label><input id="n-correo" name="correo" type="email" autocomplete="email" required maxlength="160"></div>
        <div class="campo"><label for="n-plan">Plan que le interesa</label>
          <select id="n-plan" name="plan"><option value="profesional">Profesional</option><option value="empresa">Empresa</option><option value="estudiante">Estudiante</option></select></div>
%(casilla)s
        <button class="boton boton--naranja" type="submit">Avisarme</button>
        <p class="formulario__nota" role="status"></p>
      </form>
    </div>
  </section>
"""

# ---------------------------------------------------------------- PRIVACIDAD (conserva el texto legal existente)
def p_privacidad():
    import re
    ruta = os.path.join(RAIZ, "privacidad.html")
    html = open(ruta, encoding="utf-8").read()
    art = re.search(r'(<article class="contenedor legal">.*?</article>)', html, re.S).group(1)
    cuerpo = '  <section class="seccion">\n    ' + art + '\n  </section>\n'
    documento("privacidad.html", "Política de tratamiento de datos · GEOMAGNI TECNOLOGÍAS",
              "Política de tratamiento de datos personales de GEOMAGNI TECNOLOGÍAS S.A.S., conforme a la Ley 1581 de 2012.", cuerpo)

# ---------------------------------------------------------------- TERMINOS DE USO
ARTICULO_TERMINOS = """    <article class="contenedor legal">
    <p class="etiqueta etiqueta--morada">Información legal</p>
    <h1>Términos y condiciones de uso</h1>
    <p class="legal__fecha">Vigentes desde el 6 de noviembre de 2026 · Actualizados el 1 de enero de 2027 · Versión de prueba del sitio</p>

    <h2>1. Quiénes somos y qué regulan estos términos</h2>
    <p><strong>GEOMAGNI TECNOLOGÍAS S.A.S.</strong>, NIT 902.113.610-0, con domicilio en Cartagena, Bolívar, Colombia («GEOMAGNI»), es la titular de este sitio web y del software <strong>TRAMA</strong>. Estos términos regulan el uso del sitio, de la cuenta GEOMAGNI y de las licencias de TRAMA. Al crear una cuenta, descargar o usar TRAMA, usted declara haberlos leído y aceptado. Si no está de acuerdo, no use el sitio ni el software.</p>

    <h2>2. Cuenta GEOMAGNI</h2>
    <ul>
      <li>Para descargar y usar TRAMA necesita una cuenta con su correo confirmado y una licencia vigente.</li>
      <li>Los datos que registra deben ser verdaderos y estar actualizados. La cuenta es personal: no comparta su contraseña.</li>
      <li>Usted responde por lo que se haga con su cuenta. Si sospecha un uso no autorizado, cambie su contraseña y avísenos.</li>
      <li>Debe ser mayor de edad o contar con autorización de su representante legal.</li>
    </ul>

    <h2>3. Licencias de TRAMA</h2>
    <p>Al obtener TRAMA, gratis o mediante un plan de pago, usted adquiere una <strong>licencia de uso</strong> y no la propiedad del programa, que sigue siendo de GEOMAGNI. Pagar un plan le da derecho a usar TRAMA en las condiciones de ese plan; no le transfiere el software, su código ni el derecho a copiarlo, revenderlo o cederlo. La licencia es <strong>personal, no exclusiva, intransferible y revocable</strong>, en los términos de la modalidad que tenga activa:</p>
    <ul>
      <li><strong>Licencia de prueba:</strong> gratuita, una por cuenta, por 7 días calendario desde su activación, para evaluar el programa.</li>
      <li><strong>Licencia estudiantil:</strong> gratuita, para estudiantes con correo institucional de su universidad, hasta la fecha estimada de grado que declaró. Es solo para fines académicos: no puede usarse en trabajos remunerados ni en proyectos comerciales.</li>
      <li><strong>Licencias de pago:</strong> se regirán por el plan contratado cuando estén disponibles.</li>
    </ul>
    <p>Cada licencia permite usar TRAMA en <strong>un equipo a la vez</strong>, salvo que haya adquirido más equipos para su cuenta. Si inicia sesión en otro equipo, el anterior queda desconectado. TRAMA comprueba la licencia con nuestros servidores al menos cada 7 días; sin esa comprobación, o al vencer la licencia, el programa se cierra. Guarde su trabajo con frecuencia.</p>

    <h2>4. La plataforma de proyectos</h2>
    <p>El sitio incluye una plataforma donde usted puede crear proyectos, incorporar a otras personas por su correo y compartir con ellas planos, informes y otros documentos. Para crear y publicar proyectos se necesita una licencia de pago vigente; las licencias de prueba y estudiantil dan acceso al programa de escritorio y a los usos básicos del sitio.</p>
    <ul>
      <li>Quien crea un proyecto es su <strong>administrador</strong> y puede designar un <strong>coordinador</strong>; entre ellos reparten el acceso a las carpetas de documentos. Cada participante ve únicamente los proyectos y las carpetas que le abrieron.</li>
      <li>Usted responde por lo que sube y por las personas que incorpora: debe contar con su autorización para usar su correo y tener derecho a compartir los archivos que publique.</li>
      <li>Puede registrar los dispositivos desde los que consulta sus proyectos y retirarlos cuando quiera.</li>
      <li><strong>Acceso del administrador del sitio.</strong> El personal autorizado de GEOMAGNI puede consultar los proyectos, sus participantes, sus carpetas y sus documentos para dar soporte, atender reclamos, resguardar la seguridad de la plataforma y cumplir obligaciones legales. Ese acceso es de solo lectura y está sujeto al deber de confidencialidad; el detalle está en la <a href="privacidad.html">política de tratamiento de datos</a>. Si maneja información reservada, téngalo en cuenta antes de subirla.</li>
      <li>La plataforma está en pruebas: conserve sus propias copias de todo documento importante.</li>
    </ul>

    <h2>5. Usos no permitidos</h2>
    <ul>
      <li>Copiar, vender, alquilar, sublicenciar o distribuir TRAMA o sus instaladores.</li>
      <li>Descompilar, desensamblar o aplicar ingeniería inversa, salvo en lo que la ley lo permita expresamente.</li>
      <li>Eludir o alterar la verificación de licencia, la identificación de equipos o cualquier medida técnica de protección.</li>
      <li>Crear varias cuentas para obtener nuevas licencias de prueba, o registrar datos académicos falsos.</li>
      <li>Usar el sitio o el software para actividades ilícitas o que afecten a terceros o a nuestros servidores.</li>
    </ul>
    <p>El incumplimiento permite a GEOMAGNI suspender o cancelar la cuenta y la licencia, sin perjuicio de las acciones legales que procedan.</p>

    <h2>6. Propiedad intelectual</h2>
    <p>TRAMA, su código, sus interfaces, la marca GEOMAGNI, sus logotipos y los contenidos de este sitio son propiedad de GEOMAGNI y están protegidos por la Decisión Andina 351 de 1993, la Ley 23 de 1982 y las demás normas de derecho de autor y propiedad industrial. Los proyectos, modelos y archivos que usted cree con TRAMA son suyos.</p>

    <h2>7. Versiones de prueba y garantía</h2>
    <p>TRAMA está en desarrollo y en etapa de pruebas: todavía no está a la venta, aún no es un programa funcional y es posible que no sea compatible con su sistema operativo. Será lanzado al mercado en una versión beta. Este sitio también es una versión de prueba. El software se entrega «tal como está». Aunque trabajamos para que sea confiable, puede contener errores. Revise los resultados de sus diseños y cálculos antes de usarlos en obra y conserve copias de seguridad de sus archivos.</p>

    <h2>8. Responsabilidad</h2>
    <p>En la medida en que la ley lo permita, GEOMAGNI no responde por lucro cesante, pérdida de datos ni daños indirectos derivados del uso o de la imposibilidad de usar TRAMA o el sitio. Esta limitación no afecta los derechos que le reconoce el Estatuto del Consumidor (Ley 1480 de 2011) ni la responsabilidad que no pueda excluirse legalmente.</p>

    <h2>9. Datos personales</h2>
    <p>Tratamos sus datos según nuestra <a href="privacidad.html">política de tratamiento de datos</a>, conforme a la Ley 1581 de 2012. Para verificar la licencia, TRAMA envía a nuestros servidores su cuenta, el nombre del equipo y una huella cifrada del equipo; no envía sus proyectos ni sus archivos.</p>

    <h2>10. Cambios, terminación y ley aplicable</h2>
    <p>Podemos modificar estos términos; publicaremos la nueva versión en esta página con su fecha. Si sigue usando el sitio o TRAMA después del cambio, se entiende que la acepta. Usted puede cerrar su cuenta cuando quiera escribiéndonos. Estos términos se rigen por las leyes de la República de Colombia.</p>

    <h2>11. Contacto</h2>
    <p>Correo: <a href="mailto:jucarcapu@gmail.com">jucarcapu@gmail.com</a> · Teléfono: <a href="tel:+573117227083">+57 311 722 7083</a> · Cartagena, Colombia.</p>
    </article>
"""

def p_terminos():
    cuerpo = '  <section class="seccion">\n' + ARTICULO_TERMINOS + '  </section>\n'
    documento("terminos.html", "Términos y condiciones de uso · GEOMAGNI TECNOLOGÍAS",
              "Términos y condiciones de uso del sitio, de la cuenta GEOMAGNI y de las licencias de TRAMA.", cuerpo)

FORM_TERMINOS = """        <div class="campo campo--casilla">
          <input type="checkbox" id="i-terminos" name="terminos" required>
          <label for="i-terminos">Acepto los <a href="terminos.html" target="_blank" rel="noopener">términos y condiciones de uso</a> de GEOMAGNI y de la licencia de TRAMA.</label>
        </div>"""

# ---------------------------------------------------------------- CUENTAS
MODULO_CUENTA = '\n  <script type="module" src="cuenta.js"></script>'
PRONTO = """      <div class="vacio" data-cuenta="pronto" hidden>
        <h3>Inscripción disponible pronto</h3>
        <p style="margin:0">Estamos preparando las cuentas de usuario. Si necesita una demostración de TRAMA, <a href="contacto.html?asunto=demostracion">escríbanos</a>.</p>
      </div>"""

# WEB-048: entrar o inscribirse con Google, sin llenar el formulario largo. El boton es el mismo en
# los dos sitios; lo que cambia es el texto de debajo. El logo va en linea para no pedir otro archivo.
GOOGLE_BOTON = """      <div class="o-bien"><span>o</span></div>
      <button class="boton boton--google" id="%(id)s" type="button">
        <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" focusable="false">
          <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.71-1.57 2.68-3.88 2.68-6.62z"/>
          <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/>
          <path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/>
          <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/>
        </svg>
        <span>Continuar con Google</span>
      </button>
      <p class="formulario__nota o-bien-nota">%(nota)s</p>
"""

def p_inscripcion():
    cuerpo = encabezado("Inscripción", "Cuenta GEOMAGNI", "Inscríbase y pruebe TRAMA",
                        "Cree su cuenta y active una licencia de prueba de 7 días. Si es estudiante, obtenga una licencia estudiantil por la duración de su carrera.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor contacto">
      <div class="contacto__texto">
        <h2>Qué recibe</h2>
        <ul class="lista-chequeo lista-chequeo--clara">
          <li><strong>Licencia de prueba:</strong> 7 días para evaluar la versión de pruebas de TRAMA, que todavía está en desarrollo y no es funcional.</li>
          <li><strong>Licencia estudiantil:</strong> válida hasta la fecha estimada de grado, con su correo institucional.</li>
          <li>Acceso a las descargas y a las novedades de TRAMA.</li>
        </ul>
        <p>¿Ya tiene cuenta? <a href="ingresar.html">Inicie sesión</a>.</p>
      </div>
      <div>
%(pronto)s
      <form class="formulario" id="formInscripcion" data-cuenta="fuera" novalidate>
        <fieldset class="perfiles">
          <legend>Me inscribo como</legend>
          <label><input type="radio" name="perfil" value="profesional" checked> Profesional independiente</label>
          <label><input type="radio" name="perfil" value="empresa"> Empresa</label>
          <label><input type="radio" name="perfil" value="estudiante"> Estudiante</label>
        </fieldset>
        <div class="campo"><label for="i-nombre">Nombre completo</label><input id="i-nombre" name="nombre" autocomplete="name" required maxlength="120"></div>
        <div class="campo"><label for="i-correo">Correo electrónico</label><input id="i-correo" name="correo" type="email" autocomplete="email" required maxlength="160">
          <small class="ayuda" id="ayudaCorreo">Le enviaremos un enlace para confirmarlo.</small></div>
        <div class="dos">
          <div class="campo"><label for="i-clave">Contraseña</label><input id="i-clave" name="clave" type="password" autocomplete="new-password" required minlength="8"></div>
          <div class="campo"><label for="i-clave2">Repita la contraseña</label><input id="i-clave2" name="clave2" type="password" autocomplete="new-password" required></div>
        </div>
        <div class="dos">
          <div class="campo"><label for="i-empresa">Empresa u organización <span class="opcional">(opcional)</span></label><input id="i-empresa" name="empresa" autocomplete="organization" maxlength="120"></div>
          <div class="campo"><label for="i-cargo">Cargo <span class="opcional">(opcional)</span></label><input id="i-cargo" name="cargo" autocomplete="organization-title" maxlength="120"></div>
        </div>
        <div class="campo"><label for="i-tel">Teléfono <span class="opcional">(opcional)</span></label><input id="i-tel" name="telefono" type="tel" autocomplete="tel" maxlength="40"></div>
        <div class="dos">
          <div class="campo"><label for="i-pais">País</label><input id="i-pais" name="pais" autocomplete="country-name" required maxlength="80" value="Colombia"></div>
          <div class="campo"><label for="i-ciudad">Ciudad</label><input id="i-ciudad" name="ciudad" autocomplete="address-level2" required maxlength="80"></div>
        </div>
        <div id="bloqueEstudiante" class="bloque-estudiante" hidden>
          <p class="bloque-estudiante__titulo">Datos académicos</p>
          <div class="campo"><label for="i-uni">Universidad o institución</label><input id="i-uni" name="universidad" maxlength="160"></div>
          <div class="campo"><label for="i-prog">Programa que estudia</label><input id="i-prog" name="programa" maxlength="160" placeholder="Por ejemplo: Ingeniería Civil"></div>
          <div class="dos">
            <div class="campo"><label for="i-ini">Fecha de inicio de los estudios</label><input id="i-ini" name="inicio" type="date"></div>
            <div class="campo"><label for="i-dur">Duración de la carrera</label>
              <select id="i-dur" name="duracion"><option value="1">1 año</option><option value="2">2 años</option><option value="3">3 años</option><option value="4">4 años</option><option value="5" selected>5 años</option><option value="6">6 años</option><option value="7">7 años</option></select></div>
          </div>
          <p class="ayuda">La licencia vence en la fecha estimada de grado (inicio + duración). Solo se acepta el correo institucional de su universidad; no se aceptan correos personales.</p>
        </div>
%(casilla)s
%(terminos)s
        <button class="boton boton--naranja" type="submit">Crear cuenta</button>
        <p class="formulario__nota" role="status">Al crear la cuenta le enviaremos un correo para confirmar su dirección.</p>
      </form>
%(google_ins)s
      <div class="vacio" data-cuenta="dentro" hidden><h3>Ya inició sesión</h3><p style="margin:0"><a href="cuenta.html">Ir a mi cuenta</a></p></div>
      </div>
    </div>
  </section>
""" % {"pronto": PRONTO, "casilla": FORM_CASILLA % {"id": "i-autorizo"}, "terminos": FORM_TERMINOS,
       "google_ins": GOOGLE_BOTON % {"id": "googleInscripcion",
         "nota": "Con Google su cuenta queda creada al instante y ya confirmada. Entra como profesional: "
                 "si quiere la licencia de estudiante, use el formulario de arriba con su correo institucional."}}
    documento("inscripcion.html", "Inscripción · GEOMAGNI TECNOLOGÍAS",
              "Cree su cuenta GEOMAGNI y active una licencia de prueba de TRAMA por 7 días o una licencia estudiantil.", cuerpo, MODULO_CUENTA)

def p_ingresar():
    cuerpo = encabezado("Ingresar", "Cuenta GEOMAGNI", "Inicie sesión", "Entre con el correo y la contraseña de su cuenta.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor" style="max-width:520px">
%(pronto)s
      <form class="formulario" id="formIngresar" data-cuenta="fuera" novalidate>
        <div class="campo"><label for="g-correo">Correo electrónico</label><input id="g-correo" name="correo" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="g-clave">Contraseña</label><input id="g-clave" name="clave" type="password" autocomplete="current-password" required></div>
        <button class="boton boton--morado" type="submit">Ingresar</button>
        <button class="boton-texto" id="olvideClave" type="button">Olvidé mi contraseña</button>
        <p class="formulario__nota" role="status">¿No tiene cuenta? <a href="inscripcion.html">Inscríbase gratis</a>.</p>
      </form>
%(google_ing)s
      <div class="vacio" data-cuenta="dentro" hidden><h3>Ya inició sesión</h3><p style="margin:0"><a href="cuenta.html">Ir a mi cuenta</a></p></div>
    </div>
  </section>
""" % {"pronto": PRONTO,
       "google_ing": GOOGLE_BOTON % {"id": "googleIngresar",
         "nota": "Si nunca ha entrado con Google, la primera vez se le crea la cuenta."}}
    documento("ingresar.html", "Ingresar · GEOMAGNI TECNOLOGÍAS", "Inicie sesión en su cuenta GEOMAGNI para ver su licencia de TRAMA.", cuerpo,
              '\n  <meta name="robots" content="noindex, follow">' + MODULO_CUENTA)

# ---------------------------------------------------------------- NOVEDADES (WEB-026)
NOVEDADES = [
    ("En desarrollo", "Próxima versión", "Cuenta GEOMAGNI y licencias", [
        "TRAMA pide iniciar sesión con la cuenta del sitio y comprueba la licencia: prueba de 7 días, estudiantil o plan.",
        "Una cuenta por equipo, con la opción de desconectar un equipo desde «Mi cuenta» o desde el propio TRAMA.",
        "La licencia se comprueba con el servidor cada 7 días; sin conexión, TRAMA sigue funcionando hasta entonces.",
        "Editor de perfiles y secciones en 3D: dibujo desde vistas frontal y oblicua, con guardado y reapertura sin perder geometría."]),
    ("1.5.703", "31 de octubre de 2026", "Referencias CAD, Revit y niveles", [
        "Importación de planos DWG y DXF por capas, con visibilidad de capas por vista, incluso en proyectos grandes.",
        "Complemento TRAMA para Revit: exporta componentes con sus parámetros, tipos, fórmulas y geometría.",
        "Navegador de proyecto organizado por categorías, con iconos nuevos para cada tipo de vista.",
        "Niveles con tipos, simbología propia y cabeceras alineadas; marca de alzado con sus cuatro lados, como en Revit.",
        "Recorrido «Paseo» con movimiento suave y cursores rediseñados."]),
]

def p_novedades():
    bloques = []
    for ver, fecha, titulo, items in NOVEDADES:
        lista = "".join("<li>%s</li>" % x for x in items)
        bloques.append("""      <article class="novedad">
        <div class="novedad__cabeza"><span class="insignia %s">%s</span><span class="novedad__fecha">%s</span></div>
        <h3>%s</h3>
        <ul class="lista-chequeo lista-chequeo--clara">%s</ul>
      </article>""" % ("insignia--naranja" if ver == "En desarrollo" else "insignia--morada",
                      ver if ver == "En desarrollo" else "Versión " + ver, fecha, titulo, lista))
    cuerpo = encabezado("Novedades", "TRAMA", "Novedades de TRAMA", "Lo que trae cada versión y lo que estamos preparando.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor novedades">
%s
      <p class="nota-centro">Muy pronto, la versión beta. <a href="planes.html#interes">Déjenos su correo</a> y le avisamos.</p>
    </div>
  </section>
""" % "\n".join(bloques)
    documento("novedades.html", "Novedades de TRAMA · GEOMAGNI TECNOLOGÍAS",
              "Novedades de cada versión de TRAMA, el software BIM de GEOMAGNI TECNOLOGÍAS.", cuerpo)

CAPACIDADES = [
 ("modelado", "Modelado y geometría",
  "Todo lo que se dibuja en TRAMA es paramétrico: se escribe la medida y el modelo obedece.",
  [(1, "Columnas, vigas, placas y muros parametrizados, con sus restricciones a niveles y ejes"),
   (1, "Columnas inclinadas"),
   (1, "Sólidos por extrusión, revolución, barrido y fundido de barrido"),
   (1, "Vacíos, cortes, uniones y separación de geometría"),
   (1, "Perfiles con líneas, arcos, círculos, elipses y splines"),
   (1, "Rastreos y guías: extremo, medio, centro, cuadrante, tangente, perpendicular e intersección"),
   (1, "Dibujo y edición por teclado, con cotas temporales"),
   (1, "Mover, copiar, rotar, simetría, matriz, alinear, recortar y extender"),
   (1, "Deshacer y rehacer de todo el modelo"),
   (0, "Dibujo por coordenadas escritas y modificadores completos de spline")]),
 ("componentes", "Componentes paramétricos",
  "La pieza se define una vez, con sus parámetros, y se repite con los valores de cada caso.",
  [(1, "Parámetros con valor o fórmula, y tipos de componente"),
   (1, "Parámetros en Propiedades, con funciones de Excel y vínculo a un libro"),
   (1, "Componentes anidados, cada uno con sus propios parámetros"),
   (1, "Componente portátil .ctrm, que se guarda y se carga en cualquier proyecto"),
   (1, "Partes móviles y luces dentro del componente"),
   (0, "Vincular parámetros con libros en la nube")]),
 ("sitio", "Sitio, terreno y estudio solar",
  "El proyecto se sitúa en su coordenada real y el sol se comporta como allí se comporta.",
  [(1, "Ubicación del proyecto sobre el mapa, con ciudad y país"),
   (1, "Curvas de nivel del terreno y forma de la superficie"),
   (1, "Giro del mapa y el proyecto juntos"),
   (1, "Estudio solar ajustado al mapa, con brújula y analema"),
   (1, "Editor de hora y fecha con doble clic")]),
 ("vistas", "Vistas, planos y documentación",
  "Del modelo salen las vistas, y de las vistas salen los planos, sobre la misma información.",
  [(1, "Plantas, alzados, secciones, detalles y vistas 3D"),
   (1, "Rango de vista al modo de Revit, con sus cinco controles"),
   (1, "Cortes y caja de sección, con el patrón de corte del material"),
   (1, "Escala por vista y escala de anotación independientes"),
   (1, "Planos con formato propio: líneas, marcos, textos, etiquetas, imágenes y tablas"),
   (1, "Cotas paramétricas que gobiernan el modelo: alineada, angular, radial, diametral y de arco"),
   (1, "Planos de referencia e igualdad (EQ)"),
   (1, "Niveles y ejes con símbolos, estilos y recortes propios")]),
 ("imagen", "Imagen: render y materiales",
  "La misma escena, vista como se va a ver.",
  [(1, "Render con trazado de caminos: iluminación global, reflejos y reducción de ruido"),
   (1, "Sombras proyectadas y sombreado por píxel en la vista"),
   (1, "Catálogo de materiales físicos: plástico, cristal, espejo, cromado, dorado y metal"),
   (1, "Textura por imagen, con sus demás mapas"),
   (1, "Vidrio con refracción y Fresnel"),
   (1, "Reflejo del entorno y reflejo de la escena"),
   (1, "Panorama de 360 grados"),
   (1, "Biblioteca de materiales propia"),
   (0, "Render sobre la vista activa, con panel anclable, y calidades configurables")]),
 ("inter", "Lo que entra y lo que sale",
  "TRAMA trabaja con lo que usted ya tiene.",
  [(1, "Planos de AutoCAD: DXF y DWG, con capas, colores y bloques"),
   (1, "Exportar a DXF y DWG eligiendo la unidad"),
   (1, "IFC: modelos completos de otras plataformas"),
   (1, "Modelos glTF, GLB y OBJ, con sus texturas"),
   (1, "Imágenes en varios formatos como material o como fondo"),
   (1, "Familias de Revit mediante el complemento propio para Revit"),
   (0, "Abrir RVT y RFA sin tener Revit instalado")]),
 ("recorridos", "Navegación y recorridos",
  "Enseñar el proyecto es parte de entregarlo.",
  [(1, "Recorridos con trayectoria suave, cámaras y reproducción"),
   (1, "Exportar el recorrido en vídeo"),
   (1, "Caminata al modo de las plataformas conocidas"),
   (1, "Órbita, encuadre, zoom, ViewCube y rueda de navegación"),
   (1, "Espacio de trabajo en varias pantallas")]),
 ("camino", "En camino",
  "Está contemplado y tiene su tarjeta en el tablero de TRAMA. Lo decimos aquí para que sepa hacia dónde va.",
  [(0, "Análisis y diseño estructural dentro de TRAMA"),
   (0, "Instalaciones como disciplina propia"),
   (0, "Trabajo colaborativo por disciplinas, con coordinación de interferencias"),
   (0, "Cantidades del edificio: niveles, placas, ejes, concreto y acero"),
   (0, "Gestión del proyecto según el PMI: alcance, cronograma, costos y control"),
   (0, "Simulación de la ejecución en el tiempo (4D)"),
   (0, "Asistente de inteligencia artificial dentro del programa")]),
]

def p_capacidades():
    bloques = []
    for cid, tit, intro, items in CAPACIDADES:
        lis = "".join('<li class="cap %s"><span>%s</span>%s</li>'
                      % ("cap--ya" if ya else "cap--camino",
                         "Disponible" if ya else "En camino", tx) for ya, tx in items)
        bloques.append("""      <article class="cap-bloque" id="%s">
        <h2>%s</h2>
        <p class="cap-intro">%s</p>
        <ul class="cap-lista">%s</ul>
      </article>""" % (cid, tit, intro, lis))
    cuerpo = encabezado("Capacidades", "Qué puede hacer", "Todo lo que hoy puede hacer con TRAMA",
                        "Y lo que ya está en camino. Esta lista sale del tablero de desarrollo de TRAMA, "
                        "no de un folleto: lo marcado como disponible está entregado y probado.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor cap-cuerpo">
%s
      <p class="nota-centro">¿Echa en falta algo? <a href="contacto.html">Cuéntenos qué necesita</a>: no asimilamos procesos ajenos, los adaptamos.</p>
    </div>
  </section>
""" % "\n".join(bloques)
    documento("capacidades.html", "Capacidades de TRAMA · GEOMAGNI TECNOLOGÍAS",
              "Todo lo que puede hacer con TRAMA: modelado paramétrico, componentes, planos, render, "
              "CAD, IFC, recorridos y estudio solar, con lo que ya está disponible y lo que viene.", cuerpo)

def p_ideas():
    cuerpo = encabezado("Ideas", "De quienes nos usan", "Ideas de la gente que nos usa",
                        "Lo que nos piden, lo que echan en falta y lo que se les ocurre. "
                        "No asimilamos procesos ajenos: los adaptamos.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor">
      <p class="cap-intro">Para escribir hace falta una cuenta con el correo confirmado. Así sabemos quién nos habla y podemos responderle.</p>
      <p><a class="boton boton--naranja" href="cuenta.html">Escribir una idea</a> <a class="boton boton--contorno" href="inscripcion.html">Crear una cuenta</a></p>
      <div id="listaIdeas" class="ideas ideas--publica"><p class="nota-centro">Cargando ideas…</p></div>
    </div>
  </section>
"""
    documento("ideas.html", "Ideas de quienes nos usan · GEOMAGNI TECNOLOGÍAS",
              "Ideas, sugerencias y quejas sobre los productos de GEOMAGNI, y lo que respondemos.",
              cuerpo, MODULO_CUENTA)

def p_admin():
    cuerpo = encabezado("Administración", "Solo administrador", "Panel de administración", "Inscritos, licencias, equipos, compras y mensajes del sitio.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor">
%(pronto)s
      <div class="vacio" data-cuenta="fuera" hidden>
        <h3>Inicie sesión con la cuenta de administrador</h3>
        <p><a class="boton boton--morado" href="ingresar.html?volver=admin">Ingresar</a></p>
      </div>
      <div id="panelAdmin" data-cuenta="dentro" hidden>
        <p id="estadoAdmin" role="status">Cargando…</p>
        <div id="contenidoAdmin" hidden>
          <div class="admin-cifras" id="cifrasAdmin"></div>
          <div class="pestanas pestanas--claras" role="tablist">
            <button type="button" role="tab" aria-selected="true" data-admin="inscritos">Inscritos</button>
            <button type="button" role="tab" aria-selected="false" data-admin="mensajes">Mensajes</button>
            <button type="button" role="tab" aria-selected="false" data-admin="sugerencias">Ideas</button>
            <button type="button" role="tab" aria-selected="false" data-admin="pedidos">Compras</button>
            <button type="button" role="tab" aria-selected="false" data-admin="proyectos">Proyectos</button>
            <button type="button" role="tab" aria-selected="false" data-admin="visitas">Visitas</button>
          </div>
          <input class="admin-buscar" id="buscarAdmin" type="search" placeholder="Buscar por nombre, correo o ciudad" aria-label="Buscar">
          <div id="vistaAdmin"></div>
        </div>
      </div>
    </div>
  </section>
""" % {"pronto": PRONTO}
    documento("admin.html", "Administración · GEOMAGNI TECNOLOGÍAS", "Panel privado de administración.", cuerpo,
              '\n  <meta name="robots" content="noindex, nofollow">' + MODULO_CUENTA)

def p_cuenta():
    cuerpo = encabezado("Mi cuenta", "Cuenta GEOMAGNI", "Mi cuenta", "Consulte su licencia de TRAMA y sus datos.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor" style="max-width:880px">
%(pronto)s
      <div class="vacio" data-cuenta="fuera" hidden>
        <h3>Inicie sesión para ver su cuenta</h3>
        <p><a class="boton boton--morado" href="ingresar.html">Ingresar</a> <a class="boton boton--naranja" href="inscripcion.html">Inscribirme</a></p>
      </div>
      <div id="panelCuenta" data-cuenta="dentro" hidden>
        <div class="cuenta-cabeza">
          <div class="persona__foto persona__foto--chica" aria-hidden="true">◆</div>
          <div><h2 id="cuentaNombre" style="margin:0"></h2><p id="cuentaCorreo" style="margin:0;color:var(--gris-600)"></p></div>
          <button class="boton boton--contorno-oscuro cerrar-sesion" type="button">Cerrar sesión</button>
        </div>
        <p id="estadoCuenta" role="status"></p>
        <div id="bloqueVerificar" class="vacio" hidden>
          <h3>Confirme su correo</h3>
          <p>Le enviamos un enlace de confirmación. Ábralo y vuelva aquí para activar su licencia. Revise también la carpeta de correo no deseado.</p>
          <p><button class="boton boton--morado" id="yaConfirme" type="button">Ya lo confirmé</button> <button class="boton-texto" id="reenviarVerificacion" type="button">Reenviar correo</button></p>
        </div>
        <p class="cuenta-planos" data-cuenta="dentro" hidden><a class="boton boton--contorno-oscuro" href="planos.html">Planos: mis proyectos compartidos</a></p>
        <p class="cuenta-planos cuenta-planos--ayuda" data-cuenta="dentro" hidden>¿No ve ningún proyecto o no sabe quién puede invitarlo? Lea <a href="permisos.html">quién ve cada proyecto</a>.</p>
        <div id="bloqueLicencia" hidden>
          <details class="plegable" data-plegable="licencia">
            <summary><h2>Mi licencia de TRAMA</h2><span class="plegable__resumen" id="resumenLicencia"></span></summary>
            <div class="plegable__cuerpo"><div id="licencia"><p>Cargando…</p></div></div>
          </details>
          <details class="plegable" data-plegable="equipos">
            <summary><h2>Equipos conectados</h2><span class="plegable__resumen" id="resumenEquipos"></span></summary>
            <div class="plegable__cuerpo">
              <div class="plegable__barra"><button class="boton boton--morado boton--chico" id="abrirAnadirDisp" type="button" aria-haspopup="dialog"><span aria-hidden="true">+</span> Añadir</button></div>
              <h3>Con TRAMA</h3>
              <div id="equiposCuenta"><p class="ayuda">Cargando…</p></div>
              <h3>Autorizados para ver su información</h3>
              <p class="ayuda">Su computador, su celular o su tableta. Cada uno recibe un código de seis cifras que se escribe en el aparato; mientras no lo confirme, queda pendiente.</p>
              <div id="listaDispositivos"><p>Cargando…</p></div>
            </div>
          </details>
          <details class="plegable" data-plegable="compras">
            <summary><h2>Mis compras</h2><span class="plegable__resumen" id="resumenCompras"></span></summary>
            <div class="plegable__cuerpo"><div id="comprasCuenta"><p class="ayuda">Cargando…</p></div></div>
          </details>
        </div>
        <dialog class="asistente asistente--chico" id="dialogoDispositivo" aria-labelledby="dialogoDispTitulo">
          <div class="asistente__cabeza">
            <h2 id="dialogoDispTitulo">Añadir un dispositivo</h2>
            <button type="button" class="asistente__cerrar" aria-label="Cerrar" data-cerrar-disp>×</button>
          </div>
          <form class="formulario asistente__cuerpo" id="formDispositivo" novalidate>
            <div class="campo"><label for="dispNombre">Cómo lo llama</label>
              <input id="dispNombre" name="nombre" type="text" maxlength="60" required placeholder="Portátil de la oficina"></div>
            <div class="campo"><label for="dispTipo">Qué es</label>
              <select id="dispTipo" name="tipo">
                <option value="computador">Computador</option>
                <option value="celular">Celular</option>
                <option value="tableta">Tableta</option>
              </select></div>
            <p class="formulario__nota" role="status">Después de registrarlo, escriba en el aparato el código de seis cifras que aparece en la lista y pulse «Ya lo escribí».</p>
            <p><button class="boton boton--morado" type="submit">Registrar el dispositivo</button> <button class="boton-texto" type="button" data-cerrar-disp>Cancelar</button></p>
          </form>
        </dialog>
      </div>
    </div>
        <div id="bloqueSugerencias" hidden>
          <details class="plegable" data-plegable="ideas">
          <summary><h2>Cuéntenos su idea</h2><span class="plegable__resumen" id="resumenIdeas"></span></summary>
          <div class="plegable__cuerpo">
          <p>Si echa algo en falta en alguno de nuestros productos, o algo no le funciona como esperaba, escríbanoslo. No asimilamos procesos ajenos: los adaptamos. Usted decide si lo publicamos o si nos llega solo a nosotros.</p>
          <form id="formSugerencia" class="formulario" novalidate>
            <div class="campo">
              <label for="sugTipo">Qué nos escribe</label>
              <select id="sugTipo" name="tipo">
                <option value="idea">Una idea</option>
                <option value="sugerencia">Una sugerencia</option>
                <option value="queja">Una queja</option>
              </select>
            </div>
            <div class="campo">
              <label for="sugProducto">Sobre cuál de nuestros productos</label>
              <select id="sugProducto" name="producto">
                <option value="trama">TRAMA</option>
                <option value="servicios">Servicios de ingeniería</option>
                <option value="sitio">El sitio web</option>
                <option value="ninguno">Ninguno en particular</option>
              </select>
            </div>
            <div class="campo">
              <label for="sugTexto">Cuéntenos</label>
              <textarea id="sugTexto" name="texto" rows="5" maxlength="2000" required placeholder="Qué necesita, para qué le serviría y en qué proyecto lo usaría. Si no es sobre un producto concreto, elija «ninguno en particular»."></textarea>
            </div>
            <label class="casilla"><input type="checkbox" id="sugPublica" checked> Pedir que se publique para que la vean los demás</label>
            <p class="nota">Si la deja sin marcar, nos llega solo a nosotros. Si pide publicarla, la revisamos antes y, cuando la aprobemos, sale en <a href="ideas.html">Ideas</a> con su nombre y su cargo. Mientras tanto solo la vemos nosotros.</p>
            <button class="boton boton--naranja" type="submit">Enviar</button>
            <p class="aviso" data-aviso hidden></p>
          </form>
          <h3>Lo que nos ha escrito</h3>
          <div id="misSugerencias" class="ideas"></div>
          </div>
          </details>
        </div>
  </section>
""" % {"pronto": PRONTO}
    documento("cuenta.html", "Mi cuenta · GEOMAGNI TECNOLOGÍAS", "Licencia de TRAMA y datos de su cuenta GEOMAGNI.", cuerpo,
              '\n  <meta name="robots" content="noindex, follow">' + MODULO_CUENTA)

# ---------------------------------------------------------------- PLANOS (WEB-035)
ROBOTS_PRIVADO = chr(10) + '  <meta name="robots" content="noindex, follow">'
SCRIPT_PLANOS = chr(10) + '  <script type="module" src="planos.js"></script>'

def p_planos():
    cuerpo = encabezado("Planos", "Plataforma de planos", "Planos",
                        "Proyectos compartidos con su equipo: invite miembros por correo y defina quién administra, edita o consulta.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor">
%(pronto)s
      <div class="vacio" data-cuenta="fuera" hidden>
        <h3>Inicie sesión para ver sus proyectos</h3>
        <p>Si lo invitaron a un proyecto, ingrese con el correo al que llegó la invitación. Si no tiene cuenta, inscríbase sin costo.</p>
        <p><a class="boton boton--morado" href="ingresar.html?volver=planos">Ingresar</a> <a class="boton boton--naranja" href="inscripcion.html">Inscribirme</a></p>
      </div>
      <div id="panelPlanos" data-cuenta="dentro" hidden>
        <p id="estadoPlanos" class="planos-estado" role="status">Cargando…</p>
        <div id="contenidoPlanos" class="planos" hidden>
          <aside class="planos-lateral" aria-label="Mis proyectos">
            <h2>Mis proyectos</h2>
            <div id="listaProyectos"></div>
            <div id="bloqueCrear" hidden>
              <form class="formulario planos-crear" id="formCrear" novalidate>
                <h3>Nuevo proyecto</h3>
                <div class="campo"><label for="nomProyecto">Nombre</label><input id="nomProyecto" name="nombre" maxlength="120" required></div>
                <div class="campo"><label for="descProyecto">Descripción <span class="opcional">(opcional)</span></label><textarea id="descProyecto" name="descripcion" rows="3" maxlength="500"></textarea></div>
                <button class="boton boton--morado" type="submit">Crear proyecto</button>
                <p class="formulario__nota" role="status"></p>
              </form>
            </div>
            <p id="avisoSinPlan" class="planos-aviso" hidden>Para crear proyectos necesita un <a href="planes.html">plan de pago</a> de TRAMA. Puede participar sin costo en los proyectos a los que lo inviten.</p>
          </aside>
          <div id="detalleProyecto" class="planos-detalle"></div>
        </div>
      </div>
    </div>
  </section>
""" % {"pronto": PRONTO}
    documento("planos.html", "Planos · GEOMAGNI TECNOLOGÍAS", "Proyectos de planos compartidos con su equipo.", cuerpo,
              ROBOTS_PRIVADO + MODULO_CUENTA + SCRIPT_PLANOS)

# ---------------------------------------------------------------- CENTRO DE AYUDA (WEB-028)
def p_ayuda():
    cuerpo = encabezado("Ayuda", "TRAMA", "Centro de ayuda",
                        "Requisitos, instalación, primer inicio de sesión y respuestas a los problemas más comunes.")
    cuerpo += AVISO_TRAMA
    cuerpo += """
  <section class="seccion">
    <div class="contenedor" style="max-width:880px">
      <nav class="ayuda-indice" aria-label="Contenido">
        <a href="#requisitos">Requisitos</a><a href="#instalar">Instalación</a><a href="#sesion">Primer inicio de sesión</a><a href="#equipos">Equipos y licencia</a><a href="#problemas">Problemas frecuentes</a><a href="#plataforma">Proyectos compartidos</a><a href="#reportar">Reportar un error</a>
      </nav>

      <h2 id="requisitos">Requisitos previstos</h2>
      <p>La versión de pruebas se está evaluando en estos equipos; la compatibilidad con su sistema todavía no está garantizada.</p>
      <ul class="lista-chequeo lista-chequeo--clara">
        <li>Windows 10 u 11 de 64 bits.</li>
        <li>Procesador de doble núcleo de 2 GHz o superior y 8 GB de memoria (16 GB para modelos grandes).</li>
        <li>Tarjeta gráfica compatible con OpenGL. Sin tarjeta dedicada, TRAMA usa el modo compatible por procesador, más lento.</li>
        <li>500 MB libres en disco y conexión a internet para iniciar sesión.</li>
      </ul>

      <h2 id="instalar">Instalación paso a paso</h2>
      <ol class="ayuda-pasos">
        <li><strong>Inscríbase</strong> en <a href="inscripcion.html">Inscripción</a> con su nombre, correo y una contraseña.</li>
        <li><strong>Confirme su correo</strong> con el enlace que le enviamos y vuelva a «Mi cuenta». Si no lo ve, revise la carpeta de correo no deseado.</li>
        <li><strong>Active su licencia</strong> en <a href="cuenta.html">Mi cuenta</a>: prueba de 7 días o estudiantil, si tiene correo institucional.</li>
        <li><strong>Descargue</strong> el instalador desde «Mi cuenta» (la descarga se habilitará con el lanzamiento de la versión beta y solo con licencia vigente).</li>
        <li><strong>Ábralo.</strong> El instalador aún no tiene firma digital: si Windows muestra «Windows protegió su PC», elija «Más información» y «Ejecutar de todas formas».</li>
        <li>Al terminar, TRAMA queda en el escritorio y en el menú Inicio. La versión portátil se descomprime y se abre con <code>IniciarTRAMA.exe</code>.</li>
      </ol>

      <h2 id="sesion">Primer inicio de sesión</h2>
      <p>Al abrir TRAMA aparece la ventana de inicio de sesión. Escriba el mismo correo y la misma contraseña de su cuenta del sitio. TRAMA comprueba su licencia y registra el equipo a su nombre; puede verlo en «Mi cuenta», en la lista de equipos.</p>

      <h2 id="equipos">Equipos y licencia</h2>
      <ul class="lista-chequeo lista-chequeo--clara">
        <li>Cada licencia admite un equipo, salvo que su plan incluya más. Si abre TRAMA en otro equipo, el programa le pedirá desconectar uno; también puede hacerlo en «Mi cuenta».</li>
        <li>TRAMA comprueba la licencia con nuestros servidores al menos cada 7 días. Sin conexión sigue funcionando hasta esa fecha.</li>
        <li>Cuando la licencia vence, TRAMA se cierra. Guarde su trabajo con frecuencia.</li>
      </ul>

      <h2 id="problemas">Problemas frecuentes</h2>
      <div class="faq">
        <details><summary>No me llega el correo de confirmación</summary><p>Revise las carpetas de correo no deseado y promociones. En «Mi cuenta» puede pedir que se lo enviemos de nuevo. Si sigue sin llegar, escríbanos.</p></details>
        <details><summary>Olvidé mi contraseña</summary><p>En <a href="ingresar.html">Ingresar</a>, escriba su correo y pulse «Olvidé mi contraseña». La contraseña nueva sirve en el sitio y en TRAMA.</p></details>
        <details><summary>No puedo descargar TRAMA</summary><p>La descarga se habilitará con el lanzamiento de la versión beta; hasta entonces el archivo se muestra, pero no se puede descargar. Después solo se entrega con el correo confirmado y una licencia vigente. Revise el estado de su licencia en «Mi cuenta».</p></details>
        <details><summary>Windows no deja abrir el instalador</summary><p>Elija «Más información» y luego «Ejecutar de todas formas». Si su antivirus lo bloquea, escríbanos antes de desactivarlo: le confirmamos que el archivo es el original.</p></details>
        <details><summary>TRAMA dice que mi licencia venció o que el equipo no está registrado</summary><p>Revise en «Mi cuenta» la fecha de su licencia y la lista de equipos. Si el equipo fue desconectado, vuelva a iniciar sesión en TRAMA.</p></details>
        <details><summary>TRAMA se ve lento o no abre las vistas 3D</summary><p>En equipos sin tarjeta gráfica dedicada TRAMA trabaja en modo compatible por procesador y es más lento. Como está en etapa de pruebas, cuéntenos qué equipo usa: nos ayuda a mejorar la compatibilidad.</p></details>
      </div>

      <h2 id="plataforma">Proyectos compartidos en el sitio</h2>
      <p>Esta página trata del programa que se instala en su computador. Si su duda es sobre los proyectos que se comparten aquí en el sitio —por qué no ve ninguno, quién puede invitarlo o qué puede hacer cada miembro—, la respuesta está en <a href="permisos.html">quién ve cada proyecto</a>.</p>

      <h2 id="reportar">Reportar un error</h2>
      <p>TRAMA está en pruebas y sus comentarios son muy valiosos. Escríbanos desde <a href="contacto.html">Contacto</a> o por WhatsApp con: qué estaba haciendo, qué esperaba que pasara, qué pasó, la versión de TRAMA y su versión de Windows. Si puede, adjunte una captura de pantalla.</p>
    </div>
  </section>
%s""" % FRANJA
    documento("ayuda.html", "Centro de ayuda · GEOMAGNI TECNOLOGÍAS",
              "Requisitos, instalación, primer inicio de sesión y solución de problemas de TRAMA.", cuerpo)

# ---------------------------------------------------------------- MANUAL: quién da acceso a quién (WEB-052)
# Explica en palabras llanas lo que construyó WEB-051. Si cambian los permisos, esta página cambia con ellos.
def p_permisos():
    cuerpo = encabezado("Quién ve cada proyecto", "Plataforma", "Quién ve cada proyecto",
                        "Cómo se reparte el acceso en TRAMA: quién crea el proyecto, quién lo coordina y quién mira. "
                        "Explicado sin tecnicismos.")
    cuerpo += """
  <section class="seccion">
    <div class="contenedor" style="max-width:880px">
      <nav class="ayuda-indice" aria-label="Contenido">
        <a href="#empezar">Acabo de registrarme</a><a href="#esquema">Los tres niveles</a><a href="#quien-hace-que">Quién hace qué</a><a href="#tres-cosas">Función, rol y cargo</a><a href="#invitar">Cómo invitar</a><a href="#preguntas">Preguntas</a>
      </nav>

      <h2 id="empezar">Acabo de registrarme y no veo ningún proyecto</h2>
      <p>Es lo normal, y no es un error. Una cuenta nueva no trae proyectos: usted verá uno cuando <strong>lo cree</strong> o cuando <strong>alguien lo invite</strong>. Mientras tanto, la página de Planos se ve vacía a propósito.</p>
      <p>Para <strong>crear</strong> un proyecto y publicarlo hace falta un <a href="planes.html">plan de pago vigente</a>. Para <strong>participar</strong> en el proyecto de otra persona no hace falta pagar nada: si lo invitan, entra con su cuenta gratuita.</p>

      <h2 id="esquema">Los tres niveles, de un vistazo</h2>
      <p>El acceso baja en cascada. Cada nivel reparte hacia el de abajo y nunca hacia arriba.</p>
      <figure class="permisos-esquema">
        <svg class="esquema-ancho" viewBox="0 0 680 330" role="img" aria-labelledby="tituloEsquema descEsquema">
          <title id="tituloEsquema">Los tres niveles de acceso de un proyecto</title>
          <desc id="descEsquema">El administrador crea el proyecto y nombra a un coordinador. El coordinador da acceso al equipo y a los interesados. El equipo trabaja en el proyecto y los interesados miran y reciben avisos.</desc>
          <rect x="190" y="14" width="300" height="74" rx="14" fill="#EBE1F4" stroke="#6B2FA0" stroke-width="2"/>
          <text x="340" y="44" text-anchor="middle" font-family="inherit" font-size="17" font-weight="700" fill="#4A1F70">Administrador</text>
          <text x="340" y="68" text-anchor="middle" font-family="inherit" font-size="13" fill="#4A1F70">Crea el proyecto. Manda en todo.</text>
          <line x1="340" y1="88" x2="340" y2="118" stroke="#6B2FA0" stroke-width="2"/>
          <polygon points="340,128 334,116 346,116" fill="#6B2FA0"/>
          <text x="352" y="110" font-family="inherit" font-size="12" fill="#6B2FA0">nombra a</text>

          <rect x="190" y="128" width="300" height="74" rx="14" fill="#FFE4CC" stroke="#8A3A00" stroke-width="2"/>
          <text x="340" y="158" text-anchor="middle" font-family="inherit" font-size="17" font-weight="700" fill="#8A3A00">Coordinador</text>
          <text x="340" y="182" text-anchor="middle" font-family="inherit" font-size="13" fill="#8A3A00">Uno por proyecto. Reparte el acceso.</text>
          <line x1="340" y1="202" x2="340" y2="222" stroke="#8A3A00" stroke-width="2"/>
          <line x1="170" y1="222" x2="510" y2="222" stroke="#8A3A00" stroke-width="2"/>
          <line x1="170" y1="222" x2="170" y2="246" stroke="#8A3A00" stroke-width="2"/>
          <line x1="510" y1="222" x2="510" y2="246" stroke="#8A3A00" stroke-width="2"/>
          <polygon points="170,256 164,244 176,244" fill="#8A3A00"/>
          <polygon points="510,256 504,244 516,244" fill="#8A3A00"/>

          <rect x="30" y="256" width="280" height="60" rx="14" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2"/>
          <text x="170" y="282" text-anchor="middle" font-family="inherit" font-size="16" font-weight="700" fill="#374151">Equipo</text>
          <text x="170" y="303" text-anchor="middle" font-family="inherit" font-size="13" fill="#374151">Trabaja en el proyecto</text>

          <rect x="370" y="256" width="280" height="60" rx="14" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2"/>
          <text x="510" y="282" text-anchor="middle" font-family="inherit" font-size="16" font-weight="700" fill="#374151">Interesados</text>
          <text x="510" y="303" text-anchor="middle" font-family="inherit" font-size="13" fill="#374151">Miran y reciben avisos</text>
        </svg>
        <svg class="esquema-estrecho" viewBox="0 0 340 392" aria-hidden="true" focusable="false">
          <rect x="20" y="10" width="300" height="74" rx="14" fill="#EBE1F4" stroke="#6B2FA0" stroke-width="2"/>
          <text x="170" y="40" text-anchor="middle" font-family="inherit" font-size="17" font-weight="700" fill="#4A1F70">Administrador</text>
          <text x="170" y="64" text-anchor="middle" font-family="inherit" font-size="13" fill="#4A1F70">Crea el proyecto. Manda en todo.</text>
          <line x1="170" y1="84" x2="170" y2="110" stroke="#6B2FA0" stroke-width="2"/>
          <polygon points="170,120 164,108 176,108" fill="#6B2FA0"/>
          <text x="182" y="104" font-family="inherit" font-size="12" fill="#6B2FA0">nombra a</text>

          <rect x="20" y="120" width="300" height="74" rx="14" fill="#FFE4CC" stroke="#8A3A00" stroke-width="2"/>
          <text x="170" y="150" text-anchor="middle" font-family="inherit" font-size="17" font-weight="700" fill="#8A3A00">Coordinador</text>
          <text x="170" y="174" text-anchor="middle" font-family="inherit" font-size="13" fill="#8A3A00">Uno por proyecto. Reparte el acceso.</text>
          <line x1="44" y1="194" x2="44" y2="348" stroke="#8A3A00" stroke-width="2"/>
          <line x1="44" y1="248" x2="64" y2="248" stroke="#8A3A00" stroke-width="2"/>
          <polygon points="74,248 62,242 62,254" fill="#8A3A00"/>
          <line x1="44" y1="348" x2="64" y2="348" stroke="#8A3A00" stroke-width="2"/>
          <polygon points="74,348 62,342 62,354" fill="#8A3A00"/>

          <rect x="74" y="218" width="246" height="60" rx="14" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2"/>
          <text x="197" y="244" text-anchor="middle" font-family="inherit" font-size="16" font-weight="700" fill="#374151">Equipo</text>
          <text x="197" y="265" text-anchor="middle" font-family="inherit" font-size="13" fill="#374151">Trabaja en el proyecto</text>

          <rect x="74" y="318" width="246" height="60" rx="14" fill="#F3F4F6" stroke="#9CA3AF" stroke-width="2"/>
          <text x="197" y="344" text-anchor="middle" font-family="inherit" font-size="16" font-weight="700" fill="#374151">Interesados</text>
          <text x="197" y="365" text-anchor="middle" font-family="inherit" font-size="13" fill="#374151">Miran y reciben avisos</text>
        </svg>
        <figcaption>Quien crea el proyecto lo administra. Nombra <strong>un</strong> coordinador, y ese coordinador es quien va dando acceso al resto.</figcaption>
      </figure>

      <h2 id="quien-hace-que">Quién hace qué</h2>
      <div class="tabla-envoltura">
        <table class="tabla tabla--admin">
          <thead><tr><th>Puede…</th><th>Administrador</th><th>Coordinador</th><th>Equipo</th><th>Interesado</th></tr></thead>
          <tbody>
            <tr><td>Ver los planos del proyecto</td><td>Sí</td><td>Sí</td><td>Sí</td><td>Sí</td></tr>
            <tr><td>Subir planos y anotarlos</td><td>Sí</td><td>Según su función</td><td>Según su función</td><td>No</td></tr>
            <tr><td>Invitar y quitar miembros</td><td>Sí</td><td>Sí</td><td>No</td><td>No</td></tr>
            <tr><td>Nombrar al coordinador</td><td>Sí</td><td>No</td><td>No</td><td>No</td></tr>
            <tr><td>Nombrar a otro administrador</td><td>Sí</td><td>No</td><td>No</td><td>No</td></tr>
            <tr><td>Cambiar el nombre del proyecto</td><td>Sí</td><td>No</td><td>No</td><td>No</td></tr>
            <tr><td>Eliminar el proyecto</td><td>Solo quien lo creó</td><td>No</td><td>No</td><td>No</td></tr>
          </tbody>
        </table>
      </div>
      <p class="nota-clara">El coordinador manda dentro de <strong>su</strong> proyecto y solo ahí. Una misma persona puede coordinar varios proyectos, pero cada proyecto tiene un coordinador, no dos.</p>

      <h2 id="tres-cosas">Función, rol y cargo: tres cosas distintas</h2>
      <p>En el panel verá tres columnas que suelen confundirse. Sirven para cosas diferentes:</p>
      <ul class="lista-chequeo lista-chequeo--clara">
        <li><strong>La función</strong> dice <em>qué puede tocar</em>: administrador, editor o lector. Es la que manda de verdad sobre los planos.</li>
        <li><strong>El rol</strong> dice <em>quién es</em> en el proyecto, al modo del PMI: patrocinador, coordinador, equipo o interesado. El de coordinador, además, reparte el acceso.</li>
        <li><strong>El cargo</strong> dice <em>a qué se dedica</em>: interventor, planeador, profesional de costos, analista HSE, comprador, residente de obra, operario… Se escribe libre, cada proyecto pone los suyos y no cambia los permisos de nadie.</li>
      </ul>
      <p>Así, una misma persona puede ser <strong>lector</strong> de función, <strong>interesado</strong> de rol y <strong>interventor</strong> de cargo, y las tres cosas son ciertas a la vez.</p>

      <h2 id="invitar">Cómo invitar a alguien</h2>
      <ol class="ayuda-pasos">
        <li><strong>Abra su proyecto</strong> en <a href="planos.html">Planos</a>. El panel de miembros solo lo ven el administrador y el coordinador.</li>
        <li><strong>Escriba el correo</strong> de la persona. Tiene que ser el mismo con el que vaya a entrar.</li>
        <li><strong>Elija su función:</strong> administrador, editor o lector. Es lo que decide si podrá subir planos o solo verlos.</li>
        <li><strong>Elija su rol y escriba su cargo</strong>, si quiere dejar constancia de quién es y a qué se dedica.</li>
        <li><strong>Guarde.</strong> Desde ese momento esa persona es miembro del proyecto.</li>
      </ol>
      <p class="nota-clara"><strong>Si esa persona todavía no tiene cuenta</strong>, su correo ya queda apuntado como miembro, pero no verá nada hasta que <a href="inscripcion.html">cree su cuenta con ese mismo correo</a> y la confirme. No hace falta volver a invitarla: al entrar, el proyecto la estará esperando.</p>

      <h2 id="preguntas">Preguntas que nos hacen</h2>
      <div class="faq">
        <details><summary>Invité a alguien y dice que no ve el proyecto</summary><p>Casi siempre es una de tres cosas: entró con un correo distinto al que usted escribió, todavía no confirmó su correo, o aún no creó la cuenta. Compruebe en el panel de miembros que el correo está escrito igual, sin espacios.</p></details>
        <details><summary>¿Puedo tener dos coordinadores?</summary><p>No. Cada proyecto tiene un coordinador, para que siempre se sepa quién responde por el acceso. Si necesita otra persona con mando, nómbrela administrador.</p></details>
        <details><summary>Soy el coordinador y no puedo quitar a un administrador</summary><p>Es a propósito. El coordinador reparte el acceso del equipo y de los interesados; a los administradores solo los cambia otro administrador.</p></details>
        <details><summary>Cambié el rol del coordinador y se quedó sin coordinador el proyecto</summary><p>También es a propósito: el coordinador es quien lleva ese rol, así que al quitárselo el puesto queda libre. Désele el rol de coordinador a quien corresponda y el proyecto vuelve a tenerlo.</p></details>
        <details><summary>¿Necesito pagar para que me inviten?</summary><p>No. Pagar hace falta para crear proyectos y publicarlos. Si lo invitan al proyecto de otra persona, entra con su cuenta gratuita.</p></details>
        <details><summary>Quité a alguien del proyecto, ¿qué pasa con lo que hizo?</summary><p>Deja de ver el proyecto de inmediato. Los planos y las anotaciones que subió se quedan: son del proyecto, no suyos.</p></details>
      </div>

      <p class="permisos-cierre">¿Le quedó alguna duda? Escríbanos desde <a href="contacto.html">Contacto</a> y la resolvemos; si es frecuente, la añadimos aquí.</p>
    </div>
  </section>
%s""" % FRANJA
    documento("permisos.html", "Quién ve cada proyecto · GEOMAGNI TECNOLOGÍAS",
              "Cómo se reparte el acceso en la plataforma de TRAMA: administrador, coordinador, equipo e interesados.", cuerpo)

# ---------------------------------------------------------------- LÍNEA VISUAL: una imagen por año
# Para agregar un año: ponga la imagen en img/anios/<año>.jpg y una entrada al comienzo de esta lista.
LINEA_VISUAL = [
    {"anio": 2027, "titulo": "El punto de encuentro",
     "imagen": "img/anios/2027.jpg",
     "resumen": "Un corredor ferroviario, una pasarela peatonal y una conducción sobre el agua se cruzan en un solo punto, el punto naranja del símbolo de GEOMAGNI. Junto a ellos, un pabellón de luz ámbar.",
     "claves": ["Geometría: líneas largas y curvas que convergen en un nodo, como los trazos del símbolo.",
                "Magnitud: obras de gran escala, vistas desde lejos para que se sienta su tamaño.",
                "Disciplinas: tren, peatones y conducción de servicios, a distintas alturas, con vacíos que dejan leer cada dirección.",
                "Luz y color: atardecer cálido sobre hormigón claro y agua azul profundo, con el ámbar del pabellón como único acento."]},
]

def p_linea_visual():
    bloques = []
    for i, e in enumerate(LINEA_VISUAL):
        existe = os.path.exists(os.path.join(RAIZ, e["imagen"]))
        visual = ('<img src="%s" alt="%s" width="1671" height="941" class="anio__imagen" loading="%s">' % (e["imagen"], e["titulo"], "eager" if i == 0 else "lazy")
                  if existe else '<div class="anio__pendiente">Imagen %d pendiente</div>' % e["anio"])
        claves = "".join("<li>%s</li>" % c for c in e["claves"])
        bloques.append("""  <section class="seccion%s" id="a%d">
    <div class="contenedor linea-anio">
      <div class="anio__visual">%s</div>
      <div class="anio__texto">
        <p class="etiqueta etiqueta--morada">Presentación %d</p>
        <h2>%s</h2>
        <p>%s</p>
        <ul class="lista-chequeo lista-chequeo--clara">%s</ul>
      </div>
    </div>
  </section>""" % (" seccion--suave" if i % 2 else "", e["anio"], visual, e["anio"], e["titulo"], e["resumen"], claves))
    cuerpo = encabezado("Línea visual", "Línea visual",
                        "Una imagen por año",
                        "Cada año GEOMAGNI presenta una imagen que resume cómo ve la unión entre geometría y magnitud. Aquí quedan todas, con lo que significa cada una.")
    cuerpo += "\n".join(bloques) + "\n" + FRANJA
    documento("linea-visual.html", "Línea visual · GEOMAGNI TECNOLOGÍAS",
              "La imagen de cada año de GEOMAGNI y la arquitectura que representa.", cuerpo)

# ---------------------------------------------------------------- MAPA DEL SITIO (WEB-013)
PAGINAS_PUBLICAS = ["index.html", "productos.html", "capacidades.html", "ideas.html", "planes.html", "descargas.html", "novedades.html", "ayuda.html", "permisos.html", "nosotros.html",
                    "trabaja.html", "contacto.html", "inscripcion.html", "terminos.html", "privacidad.html", "linea-visual.html"]

def mapa_del_sitio():
    import datetime
    hoy = datetime.date.today().isoformat()
    urls = "".join("  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n" % (URL + ("" if a == "index.html" else a), hoy)
                   for a in PAGINAS_PUBLICAS)
    with open(os.path.join(RAIZ, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "</urlset>\n")
    with open(os.path.join(RAIZ, "robots.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("User-agent: *\nAllow: /\nDisallow: /_gestion/\n\nSitemap: " + URL + "sitemap.xml\n")
    print("   sitemap.xml, robots.txt")

if __name__ == "__main__":
    print("Generando páginas:")
    p_inicio(); p_productos(); p_planes(); p_descargas(); p_nosotros(); p_trabaja(); p_contacto(); p_privacidad(); p_terminos()
    p_inscripcion(); p_ingresar(); p_cuenta(); p_planos(); p_capacidades(); p_ideas(); p_admin(); p_novedades(); p_ayuda(); p_permisos(); p_linea_visual()
    mapa_del_sitio()
    print("Listo.")
