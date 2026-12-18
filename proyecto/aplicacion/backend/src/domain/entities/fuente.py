# -*- coding: utf-8 -*-
"""Entidades puras de dominio para integraciones multi-origen (sin dependencias externas)."""

from dataclasses import dataclass, field
from typing import Any, Dict, Optional

DEFAULT_MAPEO_COLUMNAS: Dict[str, str] = {
    "codigo_cum": "cod_medicamento_cum",
    "cantidad_solicitada": "cant_sol",
    "cantidad_despachada": "cant_desp",
    "cantidad_aplicada": "cant_apl",
    "lote": "num_lote",
    "fecha_vencimiento": "fec_vence",
    "estado_origen": "estado_aplicacion",
}

DEFAULT_MAPEO_ESTADOS: Dict[str, str] = {
    "Se Realizó": "aplicada",
    "No Se Realizó": "no_aplicada",
    "Rechazó": "rechazada",
}

FHIR_MAPEO_COLUMNAS: Dict[str, str] = {
    "codigo_cum": "codigo_cum",
    "cantidad_solicitada": "cantidad",
    "cantidad_despachada": "cantidad_despachada",
    "cantidad_aplicada": "cantidad_aplicada",
    "lote": "lote",
    "fecha_vencimiento": "fecha",
    "estado_origen": "status",
}

FHIR_MAPEO_ESTADOS: Dict[str, str] = {
    "completed": "aplicada",
    "active": "pendiente",
    "stopped": "rechazada",
    "finished": "aplicada",
}


class DomainError(Exception):
    """Error base de dominio."""


class ValidationError(DomainError):
    """Entrada inválida según las reglas del dominio."""


class NotFoundError(DomainError):
    """Entidad o recurso no encontrado."""


class ExternalServiceError(DomainError):
    """Fallo al comunicarse con una fuente o servicio externo."""


@dataclass
class FuenteIntegracion:
    id: Optional[int]
    nombre: str
    centro: str = "IPS Ejemplo — Sede Norte"
    entidad_tipo: str = "IPS"
    dominio: str = "trazabilidad"
    tipo: str = "sqlite"
    host: str = ""
    port: int = 1433
    db_name: str = ""
    vista: str = ""
    usuario: str = ""
    secreto: str = ""
    freq: int = 5
    campo_inc: str = "fecha_actualizacion"
    activa: bool = True
    mapeo_columnas: Dict[str, str] = field(default_factory=lambda: dict(DEFAULT_MAPEO_COLUMNAS))
    mapeo_estados: Dict[str, str] = field(default_factory=lambda: dict(DEFAULT_MAPEO_ESTADOS))
    ultimo_estado: Optional[str] = None
    ultima_prueba: Optional[str] = None

    def to_public_dict(self) -> Dict[str, Any]:
        """Serializa la fuente sin exponer secretos."""
        return {
            "id": self.id,
            "nombre": self.nombre,
            "centro": self.centro,
            "entidad_tipo": self.entidad_tipo,
            "dominio": self.dominio,
            "tipo": self.tipo,
            "host": self.host,
            "port": self.port,
            "db": self.db_name,
            "vista": self.vista,
            "user": self.usuario,
            "has_secret": bool(self.secreto),
            "freq": self.freq,
            "campo_inc": self.campo_inc,
            "activa": self.activa,
            "mapeo_columnas": dict(self.mapeo_columnas),
            "mapeo_estados": dict(self.mapeo_estados),
            "ultimo_estado": self.ultimo_estado,
            "ultima_prueba": self.ultima_prueba,
        }
