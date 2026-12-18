# -*- coding: utf-8 -*-
"""Router FastAPI para integraciones multi-origen (capa Presentation)."""

from fastapi import APIRouter, Depends, HTTPException

from backend.src.application.dto.integracion_dto import FuenteInputDTO, ProbarConexionDTO
from backend.src.application.use_cases.integraciones import IntegracionUseCases
from backend.src.domain.entities.fuente import (
    DomainError,
    ExternalServiceError,
    NotFoundError,
    ValidationError,
)
from backend.src.presentation.api.dependencies import get_integracion_use_cases
from backend.src.presentation.api.schemas.integracion_schema import (
    FuenteIn,
    MapeoIn,
    ProbarConexionIn,
)

router = APIRouter(prefix="/integracion/api", tags=["Integración - MedFiles"])


def _handle_domain_error(exc: DomainError) -> HTTPException:
    if isinstance(exc, NotFoundError):
        return HTTPException(status_code=404, detail=str(exc))
    if isinstance(exc, ValidationError):
        return HTTPException(status_code=400, detail=str(exc))
    if isinstance(exc, ExternalServiceError):
        return HTTPException(status_code=502, detail=str(exc))
    return HTTPException(status_code=500, detail=str(exc))


@router.get("/config")
def obtener_config_legacy(uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    try:
        return uc.obtener_config_legacy()
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.get("/fuentes")
def listar_fuentes(uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    return uc.listar_fuentes()


@router.post("/fuentes")
def crear_fuente(body: FuenteIn, uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    return uc.crear_fuente(FuenteInputDTO(**body.model_dump()))


@router.put("/fuentes/{fuente_id}")
def actualizar_fuente(
    fuente_id: int,
    body: FuenteIn,
    uc: IntegracionUseCases = Depends(get_integracion_use_cases),
):
    try:
        return uc.actualizar_fuente(fuente_id, FuenteInputDTO(**body.model_dump()))
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.put("/fuentes/{fuente_id}/mapeo")
def actualizar_mapeo_fuente(
    fuente_id: int,
    body: MapeoIn,
    uc: IntegracionUseCases = Depends(get_integracion_use_cases),
):
    try:
        return uc.actualizar_mapeo(fuente_id, body.mapeo_columnas, body.mapeo_estados)
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.delete("/fuentes/{fuente_id}")
def eliminar_fuente(fuente_id: int, uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    try:
        return uc.eliminar_fuente(fuente_id)
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.post("/poblar-prueba")
def poblar_datos_prueba(
    documento: str = "123456789",
    cantidad: int = 4,
    uc: IntegracionUseCases = Depends(get_integracion_use_cases),
):
    try:
        return uc.poblar_datos_prueba(documento=documento, cantidad=cantidad)
    except ExternalServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.post("/probar-conexion")
def probar_conexion(body: ProbarConexionIn, uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    try:
        return uc.probar_conexion(ProbarConexionDTO(**body.model_dump()))
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.post("/fuentes/{fuente_id}/probar")
def probar_fuente_guardada(
    fuente_id: int,
    uc: IntegracionUseCases = Depends(get_integracion_use_cases),
):
    try:
        return uc.probar_fuente_guardada(fuente_id)
    except DomainError as exc:
        raise _handle_domain_error(exc)


@router.post("/probar-todas")
def probar_todas_las_fuentes(uc: IntegracionUseCases = Depends(get_integracion_use_cases)):
    return uc.probar_todas()
