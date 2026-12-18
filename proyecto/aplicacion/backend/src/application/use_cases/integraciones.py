# -*- coding: utf-8 -*-
"""Casos de uso de administración y verificación de fuentes de integración."""

from typing import Any, Dict, List

from backend.src.application.dto.integracion_dto import FuenteInputDTO, ProbarConexionDTO
from backend.src.domain.entities.fuente import (
    DEFAULT_MAPEO_COLUMNAS,
    DEFAULT_MAPEO_ESTADOS,
    DomainError,
    FuenteIntegracion,
    NotFoundError,
)
from backend.src.domain.repositories.fuente_repository import (
    ConectorOrigenPort,
    FuenteRepository,
    SimuladorGatewayPort,
)
from backend.src.domain.services.normalizador import resumir_resultado_prueba


class IntegracionUseCases:
    def __init__(
        self,
        repo: FuenteRepository,
        conector: ConectorOrigenPort,
        simulador: SimuladorGatewayPort,
    ) -> None:
        self._repo = repo
        self._conector = conector
        self._simulador = simulador

    def obtener_config_legacy(self) -> Dict[str, Any]:
        fuente = self._repo.get_first()
        if fuente is None:
            raise NotFoundError("No hay fuentes configuradas.")
        return fuente.to_public_dict()

    def listar_fuentes(self) -> Dict[str, Any]:
        return {"fuentes": [f.to_public_dict() for f in self._repo.list_all()]}

    def crear_fuente(self, dto: FuenteInputDTO) -> Dict[str, Any]:
        fuente = FuenteIntegracion(
            id=None,
            nombre=dto.nombre.strip(),
            centro=dto.centro.strip(),
            entidad_tipo=dto.entidad_tipo.strip(),
            dominio=dto.dominio.strip(),
            tipo=dto.tipo.strip(),
            host=dto.host.strip(),
            port=dto.port,
            db_name=dto.db.strip(),
            vista=dto.vista.strip(),
            usuario=dto.user.strip(),
            secreto=dto.secret,
            freq=dto.freq,
            campo_inc=dto.campo_inc.strip(),
            activa=dto.activa,
            mapeo_columnas=dict(dto.mapeo_columnas or DEFAULT_MAPEO_COLUMNAS),
            mapeo_estados=dict(dto.mapeo_estados or DEFAULT_MAPEO_ESTADOS),
        )
        creada = self._repo.create(fuente)
        return {"ok": True, "fuente": creada.to_public_dict()}

    def actualizar_fuente(self, fuente_id: int, dto: FuenteInputDTO) -> Dict[str, Any]:
        previa = self._repo.get_by_id(fuente_id)
        if previa is None:
            raise NotFoundError("Fuente no encontrada.")
        actualizada = FuenteIntegracion(
            id=fuente_id,
            nombre=dto.nombre.strip(),
            centro=dto.centro.strip(),
            entidad_tipo=dto.entidad_tipo.strip(),
            dominio=dto.dominio.strip(),
            tipo=dto.tipo.strip(),
            host=dto.host.strip(),
            port=dto.port,
            db_name=dto.db.strip(),
            vista=dto.vista.strip(),
            usuario=dto.user.strip(),
            secreto=dto.secret if dto.secret else previa.secreto,
            freq=dto.freq,
            campo_inc=dto.campo_inc.strip(),
            activa=dto.activa,
            mapeo_columnas=dict(dto.mapeo_columnas) if dto.mapeo_columnas is not None else dict(previa.mapeo_columnas),
            mapeo_estados=dict(dto.mapeo_estados) if dto.mapeo_estados is not None else dict(previa.mapeo_estados),
            ultimo_estado=previa.ultimo_estado,
            ultima_prueba=previa.ultima_prueba,
        )
        guardada = self._repo.update(actualizada)
        if guardada is None:
            raise NotFoundError("Fuente no encontrada.")
        return {"ok": True, "fuente": guardada.to_public_dict()}

    def actualizar_mapeo(
        self,
        fuente_id: int,
        mapeo_columnas: Dict[str, str],
        mapeo_estados: Dict[str, str],
    ) -> Dict[str, Any]:
        if not self._repo.update_mapeo(fuente_id, mapeo_columnas, mapeo_estados):
            raise NotFoundError("Fuente no encontrada.")
        return {"ok": True}

    def eliminar_fuente(self, fuente_id: int) -> Dict[str, Any]:
        if not self._repo.delete(fuente_id):
            raise NotFoundError("Fuente no encontrada.")
        return {"ok": True}

    def poblar_datos_prueba(self, documento: str = "123456789", cantidad: int = 4) -> Dict[str, Any]:
        return self._simulador.poblar(documento=documento, cantidad=cantidad)

    def _resolver_secreto(self, dto: ProbarConexionDTO) -> str:
        if dto.fuente_id and not dto.secret:
            fuente = self._repo.get_by_id(dto.fuente_id)
            if fuente:
                return fuente.secreto
        return dto.secret

    def probar_conexion(self, dto: ProbarConexionDTO) -> Dict[str, Any]:
        secreto = self._resolver_secreto(dto)
        res = self._conector.probar({
            "tipo": dto.tipo,
            "host": dto.host,
            "port": dto.port,
            "db": dto.db,
            "vista": dto.vista,
            "user": dto.user,
            "secret": secreto,
            "mapeo_columnas": dto.mapeo_columnas or DEFAULT_MAPEO_COLUMNAS,
            "mapeo_estados": dto.mapeo_estados or DEFAULT_MAPEO_ESTADOS,
        })
        if dto.fuente_id:
            self._repo.record_test_result(dto.fuente_id, resumir_resultado_prueba(res))
        return res

    def probar_fuente_guardada(self, fuente_id: int) -> Dict[str, Any]:
        fuente = self._repo.get_by_id(fuente_id)
        if fuente is None:
            raise NotFoundError("Fuente no encontrada.")
        dto = ProbarConexionDTO(
            fuente_id=fuente.id,
            tipo=fuente.tipo,
            host=fuente.host,
            port=fuente.port,
            db=fuente.db_name,
            vista=fuente.vista,
            user=fuente.usuario,
            secret=fuente.secreto,
            mapeo_columnas=fuente.mapeo_columnas,
            mapeo_estados=fuente.mapeo_estados,
        )
        res = self.probar_conexion(dto)
        res["fuente_id"] = fuente_id
        res["nombre"] = fuente.nombre
        return res

    def probar_todas(self) -> Dict[str, Any]:
        activas = self._repo.list_active()
        resultados: List[Dict[str, Any]] = []
        for fuente in activas:
            dto = ProbarConexionDTO(
                fuente_id=fuente.id,
                tipo=fuente.tipo,
                host=fuente.host,
                port=fuente.port,
                db=fuente.db_name,
                vista=fuente.vista,
                user=fuente.usuario,
                secret=fuente.secreto,
                mapeo_columnas=fuente.mapeo_columnas,
                mapeo_estados=fuente.mapeo_estados,
            )
            try:
                res = self._conector.probar({
                    "tipo": dto.tipo,
                    "host": dto.host,
                    "port": dto.port,
                    "db": dto.db,
                    "vista": dto.vista,
                    "user": dto.user,
                    "secret": dto.secret,
                    "mapeo_columnas": dto.mapeo_columnas or DEFAULT_MAPEO_COLUMNAS,
                    "mapeo_estados": dto.mapeo_estados or DEFAULT_MAPEO_ESTADOS,
                })
                ok = bool(res.get("ok"))
                resumen = resumir_resultado_prueba(res, fallback="Fallo")
                if fuente.id is not None:
                    self._repo.record_test_result(fuente.id, resumen)
                resultados.append({
                    "id": fuente.id,
                    "nombre": fuente.nombre,
                    "tipo": fuente.tipo,
                    "dominio": fuente.dominio,
                    "ok": ok,
                    "latencia_ms": res.get("latencia_ms"),
                    "total_filas": res.get("total_filas"),
                    "columnas_verificadas": res.get("columnas_verificadas"),
                    "columnas_esperadas": res.get("columnas_esperadas"),
                    "detalle": resumen,
                })
            except DomainError as exc:
                detalle = f"Error: {exc}"[:120]
                if fuente.id is not None:
                    self._repo.record_test_result(fuente.id, detalle)
                resultados.append({
                    "id": fuente.id,
                    "nombre": fuente.nombre,
                    "tipo": fuente.tipo,
                    "dominio": fuente.dominio,
                    "ok": False,
                    "latencia_ms": None,
                    "total_filas": None,
                    "columnas_verificadas": 0,
                    "columnas_esperadas": len(fuente.mapeo_columnas),
                    "detalle": str(exc),
                })
        return {"total": len(resultados), "resultados": resultados}
