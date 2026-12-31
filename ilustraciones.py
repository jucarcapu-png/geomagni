# -*- coding: utf-8 -*-
"""Imagenes de las ranuras del sitio.

Regla de la casa desde el 31/12/2026: manda el render. Aqui ya no se dibuja nada:
si la ranura tiene foto se usa, y si ademas tiene su pareja <ranura>-proy sale el
barrido obra <-> proyeccion. Si no hay foto, una lamina sobria. Las funciones que
dibujaban puentes, viaductos y tuneles se retiraron con el estilo A (WEB-047).
"""
import math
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
