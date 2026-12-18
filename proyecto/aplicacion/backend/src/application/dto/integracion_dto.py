# -*- coding: utf-8 -*-
"""DTOs de entrada para los casos de uso de integración."""

from dataclasses import dataclass
from typing import Dict, Optional


@dataclass
class FuenteInputDTO:
    nombre: str
    centro: str = "IPS Ejemplo — Sede Norte"
    entidad_tipo: str = "IPS"
    dominio: str = "trazabilidad"
    tipo: str = "sqlite"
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


@dataclass
class ProbarConexionDTO:
    fuente_id: Optional[int] = None
    tipo: str = "sqlite"
    host: str = ""
    port: int = 1433
    db: str = ""
    vista: str = "vw_farma_trazabilidad"
    user: str = ""
    secret: str = ""
    mapeo_columnas: Optional[Dict[str, str]] = None
    mapeo_estados: Optional[Dict[str, str]] = None
