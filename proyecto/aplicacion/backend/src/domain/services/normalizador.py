# -*- coding: utf-8 -*-
"""Servicios puros de dominio para validación y normalización al modelo canónico."""

import re
from typing import Any, Dict, List, Optional

from backend.src.domain.entities.fuente import ValidationError

_SAFE_IDENT_RE = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*(\.[A-Za-z_][A-Za-z0-9_]*)?$")


def validar_identificador_sql(nombre: str) -> str:
    limpio = (nombre or "").strip()
    if not _SAFE_IDENT_RE.match(limpio):
        raise ValidationError(
            f"Nombre de vista/tabla inválido: '{nombre}'. Usa solo letras, números, '_' y opcionalmente 'esquema.vista'."
        )
    return limpio


def aplicar_mapeo(
    filas: List[Dict[str, Any]],
    mapeo_columnas: Dict[str, str],
    mapeo_estados: Dict[str, str],
) -> List[Dict[str, Any]]:
    normalizadas: List[Dict[str, Any]] = []
    for fila in filas:
        item: Dict[str, Any] = {}
        for campo_ft, col_origen in mapeo_columnas.items():
            valor = fila.get(col_origen)
            if campo_ft == "estado_origen" and valor is not None:
                item["estado_origen"] = valor
                item["estado_normalizado"] = mapeo_estados.get(str(valor), "pendiente")
            else:
                item[campo_ft] = valor
        normalizadas.append(item)
    return normalizadas


def construir_resultado_verificacion(
    tipo: str,
    destino: str,
    columnas_origen: List[str],
    muestra_origen: List[Dict[str, Any]],
    total_filas: Optional[int],
    mapeo_cols: Dict[str, str],
    mapeo_est: Dict[str, str],
    latencia_ms: float,
    extras: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    set_cols = set(columnas_origen)
    encontradas = [col for col in mapeo_cols.values() if col in set_cols]
    faltantes = [col for col in mapeo_cols.values() if col not in set_cols]
    res: Dict[str, Any] = {
        "ok": True,
        "tipo": tipo,
        "destino": destino,
        "latencia_ms": latencia_ms,
        "total_filas": total_filas,
        "columnas_origen": columnas_origen,
        "columnas_verificadas": len(encontradas),
        "columnas_esperadas": len(mapeo_cols),
        "columnas_faltantes": faltantes,
        "muestra_origen": muestra_origen,
        "muestra_normalizada": aplicar_mapeo(muestra_origen, mapeo_cols, mapeo_est),
    }
    if extras:
        res.update(extras)
    return res


def resumir_resultado_prueba(res: Dict[str, Any], fallback: str = "Error") -> str:
    if res.get("ok"):
        return f"OK ({res['latencia_ms']} ms · {res['columnas_verificadas']}/{res['columnas_esperadas']} cols)"[:120]
    return str(res.get("detail", fallback))[:120]
