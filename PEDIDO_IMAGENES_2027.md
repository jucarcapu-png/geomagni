# Pedido de imágenes para la web de GEOMAGNI (línea visual 2027)

Para ChatGPT: genera estas 8 imágenes. Son renders arquitectónicos fotorrealistas, no ilustraciones ni dibujos de línea. Deben verse de la misma familia que la portada 2027 de TRAMA, «El punto de encuentro»: obras de gran escala que se cruzan en un punto de encuentro, con luz cálida de atardecer. La referencia está en el repositorio de TRAMA, rama `referencias/inicio-trama-2027`, archivo `referencias/portada_2027_master.jpg`.

## Estilo común (agrégalo a cada imagen)

Render arquitectónico fotorrealista, vista aérea, luz cálida de atardecer sobre hormigón claro y agua azul profundo, gran escala, arquitectura elegante y contemporánea, un solo acento de luz ámbar o naranja, sin texto, sin logotipos, sin personas reconocibles.

Acento de marca: naranja #FF7400 y ámbar #FFB273. El morado de GEOMAGNI (#5B2A86) queda para el sitio, no para la escena.

## Imágenes

| # | Archivo | Formato | Qué muestra |
|---|---|---|---|
| 1 | `portada.jpg` | 4:3 horizontal (1600 × 1200) | Vista aérea de un gran nudo de infraestructura sobre el agua: un puente atirantado, un viaducto ferroviario de alta velocidad con un tren en marcha y una rampa curva que se cruzan en un punto iluminado en naranja; ciudad moderna al fondo. |
| 2 | `trama.jpg` | 16:9 (1280 × 720) | Viaducto ferroviario de arcos de concreto que atraviesa un valle profundo, con una mitad mostrada como modelo 3D alámbrico que se convierte en estructura real. |
| 3 | `bim.jpg` | 16:9 | Corte de una estación de metro elevada que deja ver la estructura, los ductos de aire acondicionado, la red contra incendio y las tuberías, cada disciplina con su color. |
| 4 | `estructural.jpg` | 16:9 | Puente en arco de concreto blanco de gran luz sobre un cañón, con vía y montantes esbeltos. |
| 5 | `coordinacion.jpg` | 16:9 | Interior de una gran terminal aeroportuaria en construcción, con cubierta curva y vigas, ductos y tuberías que se cruzan ordenadamente. |
| 6 | `software.jpg` | 16:9 | Intercambio vial de varios niveles visto desde arriba, con curvas amplias y trazados limpios. |
| 7 | `capacitacion.jpg` | 16:9 | Megacolegio contemporáneo con patios, parque arbolado y cubiertas ligeras, con aulas iluminadas. |
| 8 | `gestion.jpg` | 16:9 | Puente atirantado en construcción por voladizos sucesivos, con grúas y el último tramo a punto de unirse en el centro. |

## Entrega

Juan adjunta las imágenes a Claude en la tarea «Seguir la página web de Geomagni desde Duet». Claude las optimiza para la web y las guarda en `img/obras/` con estos nombres; el sitio las usa automáticamente al correr `python construir.py`. La imagen de cada año va en `img/anios/<año>.jpg` (2027: la portada «El punto de encuentro»).

Todo se trabaja en la rama `claude-duet/visuales-infraestructura-20261230`; nada se publica en `main` sin el visto bueno de Juan.
