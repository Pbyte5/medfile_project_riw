# -*- coding: utf-8 -*-
"""
Endpoints FastAPI para conectar la réplica Dinámica Gerencial (frontend/dgw/)
y las vistas de solo lectura de Microsoft SQL Server (DGW_Simulador).

- No afecta los endpoints SQLite existentes en /simulador/*.
- Cuando DB_BACKEND != 'sqlserver', /dgw/api/status reporta backend='local'
  y los endpoints de datos devuelven 503 de forma controlada.
"""

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from simulador import sqlserver_repo as repo

router = APIRouter(prefix="/dgw/api", tags=["DGW - SQL Server"])


def _require_sqlserver():
    if not repo.is_enabled():
        raise HTTPException(
            status_code=503,
            detail="SQL Server no está habilitado (define DB_BACKEND=sqlserver).",
        )


def _handle_err(exc: Exception):
    msg = str(exc)
    if "permission was denied" in msg.lower() or "229" in msg:
        raise HTTPException(status_code=403, detail=msg)
    if "50001" in msg or "debe ser mayor" in msg.lower():
        raise HTTPException(status_code=400, detail=msg)
    if isinstance(exc, ValueError):
        raise HTTPException(status_code=400, detail=msg)
    raise HTTPException(status_code=500, detail=msg)


@router.get("/status")
def estado_sqlserver():
    """Estado de conexión al motor SQL Server y último seq de cambios CDC."""
    return repo.check_status()


@router.get("/estado")
def snapshot_dgw():
    """Snapshot completo desde las tablas SQL Server para hidratar frontend/dgw/."""
    _require_sqlserver()
    try:
        return repo.obtener_estado_dgw()
    except Exception as exc:
        _handle_err(exc)


@router.get("/vistas/cambios")
def leer_cambios(desde_seq: int = 0, limit: int = 200):
    """Lee cambios incrementales desde api_vistas.vw_integracion_trazabilidad con app_reader."""
    _require_sqlserver()
    try:
        return repo.leer_cambios(desde_seq=desde_seq, limit=limit)
    except Exception as exc:
        _handle_err(exc)


@router.get("/vistas/{rol}/{vista}")
def leer_vista_por_rol(rol: str, vista: str):
    """Consulta una vista usando el login SQL Server del rol indicado (RBAC real en BD)."""
    _require_sqlserver()
    try:
        return repo.leer_vista_por_rol(rol, vista)
    except Exception as exc:
        _handle_err(exc)


class FormulaIn(BaseModel):
    id: Optional[str] = None
    ingreso_id: str
    med_codigo: str
    folio: str = "200"
    cie10: str = ""
    formulado_por: str = "DRA. MARIA LOPEZ"
    dosis: float
    via: str = "Oral"
    frecuencia_horas: int = 8
    duracion_horas: int = 24
    solicitada: float
    indicaciones: str = "."


class DespachoIn(BaseModel):
    id: Optional[str] = None
    numero_suministro: str
    formula_id: str
    lote_id: str
    turno_id: Optional[str] = None
    cantidad: float
    responsable: str = "FARMACIA CENTRAL"
    turno_jornada: int = 2


class ControlIn(BaseModel):
    id: Optional[str] = None
    formula_id: str
    lote: str
    fecha_aplicacion: str
    c_dosis: float
    cantidad: float
    respuesta: str
    dosis_nota: str = ""
    observacion: str = ""
    responsable: str = "SYAC2"
    turno_jornada: int = 2


class DevolucionIn(BaseModel):
    id: Optional[str] = None
    formula_id: str
    lote: str
    cantidad: float
    turno_jornada: int = 2


class TurnoIn(BaseModel):
    id: Optional[str] = None
    codigo: Optional[str] = None
    categoria: str
    ingreso_id: str
    observacion: str = ""
    turno_jornada: int = 2


class TurnoEstadoIn(BaseModel):
    estado: str
    ventanilla: str = ""


class EntregaTurnoIn(BaseModel):
    id: Optional[str] = None
    turno_sale: int
    turno_entra: int
    responsable: str = "SYAC2"
    pend_aplicar: int = 0
    pend_despachar: int = 0
    observacion: str = ""


@router.post("/formulas")
def api_crear_formula(body: FormulaIn):
    _require_sqlserver()
    try:
        return repo.crear_formula(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.post("/despachos")
def api_registrar_despacho(body: DespachoIn):
    _require_sqlserver()
    try:
        return repo.registrar_despacho(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.post("/controles")
def api_registrar_control(body: ControlIn):
    _require_sqlserver()
    try:
        return repo.registrar_control(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.post("/formulas/{formula_id}/finalizar")
def api_finalizar_formula(formula_id: str):
    _require_sqlserver()
    try:
        return repo.finalizar_formula(formula_id)
    except Exception as exc:
        _handle_err(exc)


@router.post("/devoluciones")
def api_crear_devolucion(body: DevolucionIn):
    _require_sqlserver()
    try:
        return repo.crear_devolucion(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.post("/devoluciones/{dev_id}/confirmar")
def api_confirmar_devolucion(dev_id: str):
    _require_sqlserver()
    try:
        return repo.confirmar_devolucion(dev_id)
    except Exception as exc:
        _handle_err(exc)


@router.post("/turnos")
def api_emitir_turno(body: TurnoIn):
    _require_sqlserver()
    try:
        return repo.emitir_turno(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.patch("/turnos/{turno_id}")
def api_actualizar_turno(turno_id: str, body: TurnoEstadoIn):
    _require_sqlserver()
    try:
        return repo.actualizar_estado_turno(turno_id, body.estado, body.ventanilla)
    except Exception as exc:
        _handle_err(exc)


class TrasladoIn(BaseModel):
    bodega_origen: str
    bodega_destino: str
    med_codigo: str
    lote: str
    cantidad: float
    responsable: str = "FARMACIA CENTRAL"
    observacion: str = "Reposición entre bodegas"


@router.get("/bodegas")
def api_bodegas():
    """Resumen de stock por bodega (Central, Ambulatoria, Hospitalaria, Urgencias)."""
    _require_sqlserver()
    try:
        return repo.leer_vista_por_rol("Farmacia", "vw_bodegas_resumen")
    except Exception as exc:
        _handle_err(exc)


@router.get("/disponibilidad")
def api_disponibilidad():
    """Disponibilidad de fórmulas pendientes por bodega + lote FEFO + opción de traslado."""
    _require_sqlserver()
    try:
        return repo.leer_vista_por_rol("integrador", "vw_disponibilidad_reclamo")
    except Exception as exc:
        _handle_err(exc)


@router.get("/kardex")
def api_kardex():
    """Libro Kardex de movimientos de inventario por bodega y lote."""
    _require_sqlserver()
    try:
        return repo.leer_vista_por_rol("Farmacia", "vw_kardex_bodega")
    except Exception as exc:
        _handle_err(exc)


@router.post("/traslados")
def api_realizar_traslado(body: TrasladoIn):
    """Traslada stock real entre bodegas (ej. BOD-CEN-01 -> BOD-AMB-01) actualizando Kardex."""
    _require_sqlserver()
    try:
        return repo.realizar_traslado(body.model_dump())
    except Exception as exc:
        _handle_err(exc)


@router.post("/entregas-turno")
def api_registrar_entrega(body: EntregaTurnoIn):
    _require_sqlserver()
    try:
        return repo.registrar_entrega_turno(body.model_dump())
    except Exception as exc:
        _handle_err(exc)
