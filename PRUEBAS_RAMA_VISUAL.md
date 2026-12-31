# Entrega para probar en el PC: rama `claude-duet/visuales-infraestructura-20261230`

Para la sesión GEOMAGNI WEB (Claude Code en el PC de Juan). Escrito por Claude desde Duet el 30/12/2026. Nada de esto está en `main`; no publicar sin el visto bueno de Juan.

## Qué trae la rama

1. **Nueva línea visual.** `ilustraciones.py` genera los dibujos de la portada, de las tarjetas de servicios y de la ventana de TRAMA (antes eran cubos y círculos). Es un respaldo: Juan quiere imágenes fotorrealistas que él genera en ChatGPT según `PEDIDO_IMAGENES_2027.md`.
2. **Ranuras para esas imágenes.** Si existe `img/obras/<ranura>.webp`, `.jpg` o `.png`, el sitio usa la imagen; si no, el dibujo. Ranuras: `portada`, `trama`, `bim`, `estructural`, `coordinacion`, `software`, `capacitacion`, `gestion`.
3. **Página nueva `linea-visual.html`.** Una imagen por año; 2027 es «El punto de encuentro» (`img/anios/2027.jpg`, máster de la portada de TRAMA). Enlace en el pie, columna Empresa, y en el mapa del sitio.
4. Sin cambios en `firestore.rules`, `storage.rules`, `functions/`, `cuenta.js`, `planos*.js` ni pagos.

Validado desde la nube: sintaxis de los cinco JS (`node --check`), enlaces y recursos locales de todas las páginas, sin IDs repetidos en la portada, `construir.py` corre sin errores. No se ha visto en un navegador.

## Cómo probar

```powershell
git clone -b claude-duet/visuales-infraestructura-20261230 https://github.com/jucarcapu-png/geomagni "$env:TEMP\geomagni_prueba"
cd "$env:TEMP\geomagni_prueba"
python -m http.server 8000
```

Abrir `http://localhost:8000/` (se clona aparte para no tocar la copia de publicación `geomagni_pub2`).

## Lista de comprobación

| # | Página | Qué revisar |
|---|---|---|
| 1 | Inicio | La portada muestra el puente atirantado, el viaducto y la rampa; las líneas se dibujan al cargar y el tren recorre el viaducto. El efecto de inclinar con el ratón sigue funcionando. |
| 2 | Inicio | Las seis tarjetas de servicios muestran su dibujo sin recortes, en escritorio y a 390 px de ancho. |
| 3 | Inicio | La ventana de TRAMA muestra el viaducto; las pestañas Modelado 3D, Vistas, Planos e Interoperabilidad mueven el recuadro naranja sobre la zona correcta. |
| 4 | Productos | Siete secciones con su dibujo, incluida Gestión (puente atirantado por fases). |
| 5 | Línea visual | Se ve la imagen 2027 completa, con su texto al lado; en celular, imagen arriba y texto abajo. |
| 6 | Todas | El pie tiene «Línea visual» en Empresa y el enlace abre la página. |
| 7 | Windows con «Efectos de animación» apagados (reducir movimiento) | Todo queda quieto y los dibujos se ven completos (no a medio trazar); el tren desaparece. |
| 8 | Consola del navegador | Sin errores nuevos de JavaScript en Inicio, Productos y Línea visual. |
| 9 | Imagen de prueba | Copiar cualquier JPG a `img/obras/portada.jpg`, correr `python construir.py` y comprobar que la portada usa la foto con esquinas redondeadas; luego borrar la copia y volver a correr. |

Anotar cada punto como PASA o FALLA con captura, y avisar a Juan en Duet en la tarea «Seguir la página web de Geomagni desde Duet».

## Lo que queda fuera de esta rama

El tablero sigue en `_gestion/` del PC; el repositorio privado `geomagni-gestion` aún no existe en GitHub. Las tarjetas del tablero (PAG-001, WEB-035, WEB-041, las seis En pruebas, WEB-021 y WEB-034) esperan pruebas o decisiones de Juan, o trabajo del proyecto TRAMA; esta rama no las cambia.
