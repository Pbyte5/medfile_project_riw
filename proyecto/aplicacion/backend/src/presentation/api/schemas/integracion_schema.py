# -*- coding: utf-8 -*-
"""Esquemas Pydantic de entrada HTTP para la capa de presentación."""

from typing import Dict, Optional

from pydantic import BaseModel


class FuenteIn(BaseModel):
    nombre: str
    centro: str = "IPS Ejemplo — Sede Norte"
    entidad_tipo: str = "IPS"
    dominio: str = "trazabilidad"
    tipo: str
    host: str = ""
    port: int = 1433
    db: str = ""
    vista: str = ""
    user: str = ""
    secret: str = ""
    freq: int = 5
    campo_inc: str = "fecha_actualizacion"
    activa: bool = True
    mapeo_columnas: Optional[Dict[str, str]] = None
    mapeo_estados: Optional[Dict[str, str]] = None


class MapeoIn(BaseModel):
    mapeo_columnas: Dict[str, str]
    mapeo_estados: Dict[str, str]


class ProbarConexionIn(BaseModel):
    fuente_id: Optional[int] = None
    tipo: str
    host: str = ""
    port: int = 1433
    db: str = ""
    vista: str = "vw_farma_trazabilidad"
    user: str = ""
    secret: str = ""
    mapeo_columnas: Optional[Dict[str, str]] = None
    mapeo_estados: Optional[Dict[str, str]] = None
