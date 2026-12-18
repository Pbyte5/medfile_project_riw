# -*- coding: utf-8 -*-
"""Repositorio SQLite para administrar integracion_fuentes y la vista de prueba."""

import json
import os
import sqlite3
from datetime import datetime
from typing import Dict, List, Optional

from backend.src.domain.entities.fuente import (
    DEFAULT_MAPEO_COLUMNAS,
    DEFAULT_MAPEO_ESTADOS,
    FHIR_MAPEO_COLUMNAS,
    FHIR_MAPEO_ESTADOS,
    FuenteIntegracion,
)
from backend.src.infrastructure.config.settings import APP_DB_PATH, SIMULADOR_DB_PATH


def ensure_sqlite_view(ruta_db: Optional[str] = None) -> None:
    """Crea o actualiza la vista de prueba vw_farma_trazabilidad en simulador.db."""
    target = ruta_db or SIMULADOR_DB_PATH
    if not os.path.exists(target):
        return
    conn = sqlite3.connect(target)
    try:
        tiene_formulas = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='formulas'"
        ).fetchone()
        if not tiene_formulas:
            return
        conn.execute("DROP VIEW IF EXISTS vw_farma_trazabilidad")
        conn.execute("""
            CREATE VIEW vw_farma_trazabilidad AS
            SELECT
                f.id AS formula_id,
                c.documento AS paciente_documento,
                json_extract(m.value, '$.cum') AS cod_medicamento_cum,
                json_extract(m.value, '$.nombre') AS nombre_medicamento,
                CAST(json_extract(m.value, '$.cantidad') AS REAL) AS cant_sol,
                CASE
                    WHEN a.id IS NOT NULL AND a.estado = 'total' THEN CAST(json_extract(m.value, '$.cantidad') AS REAL)
                    WHEN a.id IS NOT NULL AND a.estado = 'parcial' THEN ROUND(CAST(json_extract(m.value, '$.cantidad') AS REAL) * 0.5, 0)
                    ELSE 0
                END AS cant_desp,
                CASE
                    WHEN a.id IS NOT NULL THEN CAST(json_extract(m.value, '$.cantidad') AS REAL)
                    ELSE 0
                END AS cant_apl,
                'LOT-' || UPPER(substr(f.id, 1, 6)) AS num_lote,
                f.fecha_vencimiento AS fec_vence,
                CASE f.estado
                    WHEN 'dispensada_total' THEN 'Se Realizó'
                    WHEN 'dispensada_parcial' THEN 'Se Realizó'
                    WHEN 'vencida' THEN 'Rechazó'
                    ELSE 'No Se Realizó'
                END AS estado_aplicacion,
                COALESCE(a.fecha, f.fecha) AS fecha_actualizacion
            FROM formulas f
            JOIN diagnosticos d ON d.id = f.diagnostico_id
            JOIN citas c ON c.id = d.cita_id
            JOIN json_each(f.medicamentos_json) m
            LEFT JOIN actas a ON a.formula_id = f.id
        """)
        conn.commit()
    finally:
        conn.close()


class SQLiteFuenteRepository:
    def __init__(self, db_path: str = APP_DB_PATH) -> None:
        self._db_path = db_path

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _ensure_table(self) -> None:
        conn = self._connect()
        try:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS integracion_fuentes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    nombre TEXT NOT NULL,
                    centro TEXT NOT NULL,
                    entidad_tipo TEXT NOT NULL DEFAULT 'IPS',
                    dominio TEXT NOT NULL DEFAULT 'trazabilidad',
                    tipo TEXT NOT NULL,
                    host TEXT NOT NULL DEFAULT '',
                    port INTEGER NOT NULL DEFAULT 1433,
                    db_name TEXT NOT NULL DEFAULT '',
                    vista TEXT NOT NULL DEFAULT '',
                    usuario TEXT NOT NULL DEFAULT '',
                    secreto TEXT NOT NULL DEFAULT '',
                    freq INTEGER NOT NULL DEFAULT 5,
                    campo_inc TEXT NOT NULL DEFAULT 'fecha_actualizacion',
                    activa INTEGER NOT NULL DEFAULT 1,
                    mapeo_columnas_json TEXT NOT NULL,
                    mapeo_estados_json TEXT NOT NULL,
                    ultimo_estado TEXT DEFAULT NULL,
                    ultima_prueba TEXT DEFAULT NULL
                )
            """)
            count = conn.execute("SELECT COUNT(*) AS n FROM integracion_fuentes").fetchone()["n"]
            if count == 0:
                cols_json = json.dumps(DEFAULT_MAPEO_COLUMNAS, ensure_ascii=False)
                est_json = json.dumps(DEFAULT_MAPEO_ESTADOS, ensure_ascii=False)
                fhir_cols = json.dumps(FHIR_MAPEO_COLUMNAS, ensure_ascii=False)
                fhir_est = json.dumps(FHIR_MAPEO_ESTADOS, ensure_ascii=False)
                seeds = [
                    (
                        "IPS Norte — Fórmulas",
                        "IPS Ejemplo — Sede Norte",
                        "IPS",
                        "formulas",
                        "sqlite",
                        "../simulador/simulador/simulador.db",
                        1433,
                        "simulador.db",
                        "vw_farma_trazabilidad",
                        "",
                        "",
                        5,
                        "fecha_actualizacion",
                        1,
                        cols_json,
                        est_json,
                    ),
                    (
                        "EPS — Historia Clínica",
                        "EPS Ejemplo — Red Central",
                        "EPS",
                        "citas",
                        "fhir",
                        "http://127.0.0.1:8000/simulador/pacientes/123456789/historial",
                        443,
                        "",
                        "",
                        "",
                        "clave-dev-simulador",
                        15,
                        "authoredOn",
                        1,
                        fhir_cols,
                        fhir_est,
                    ),
                    (
                        "Bodega / Farmacia — DGW",
                        "IPS Ejemplo — Sede Norte",
                        "IPS",
                        "dispensacion",
                        "mssql",
                        "localhost",
                        1433,
                        "DGW_Simulador",
                        "api_vistas.vw_integracion_trazabilidad",
                        "app_reader",
                        "AppReader#Dev2026",
                        5,
                        "seq",
                        1,
                        cols_json,
                        est_json,
                    ),
                ]
                conn.executemany(
                    """
                    INSERT INTO integracion_fuentes (
                        nombre, centro, entidad_tipo, dominio, tipo, host, port, db_name, vista,
                        usuario, secreto, freq, campo_inc, activa, mapeo_columnas_json, mapeo_estados_json
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seeds,
                )
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def _row_to_entity(row: sqlite3.Row) -> FuenteIntegracion:
        return FuenteIntegracion(
            id=row["id"],
            nombre=row["nombre"],
            centro=row["centro"],
            entidad_tipo=row["entidad_tipo"],
            dominio=row["dominio"],
            tipo=row["tipo"],
            host=row["host"],
            port=row["port"],
            db_name=row["db_name"],
            vista=row["vista"],
            usuario=row["usuario"],
            secreto=row["secreto"],
            freq=row["freq"],
            campo_inc=row["campo_inc"],
            activa=bool(row["activa"]),
            mapeo_columnas=json.loads(row["mapeo_columnas_json"]),
            mapeo_estados=json.loads(row["mapeo_estados_json"]),
            ultimo_estado=row["ultimo_estado"],
            ultima_prueba=row["ultima_prueba"],
        )

    def get_first(self) -> Optional[FuenteIntegracion]:
        self._ensure_table()
        conn = self._connect()
        try:
            row = conn.execute("SELECT * FROM integracion_fuentes ORDER BY id LIMIT 1").fetchone()
            return self._row_to_entity(row) if row else None
        finally:
            conn.close()

    def list_all(self) -> List[FuenteIntegracion]:
        self._ensure_table()
        conn = self._connect()
        try:
            rows = conn.execute("SELECT * FROM integracion_fuentes ORDER BY id").fetchall()
            return [self._row_to_entity(r) for r in rows]
        finally:
            conn.close()

    def list_active(self) -> List[FuenteIntegracion]:
        self._ensure_table()
        conn = self._connect()
        try:
            rows = conn.execute("SELECT * FROM integracion_fuentes WHERE activa = 1 ORDER BY id").fetchall()
            return [self._row_to_entity(r) for r in rows]
        finally:
            conn.close()

    def get_by_id(self, fuente_id: int) -> Optional[FuenteIntegracion]:
        self._ensure_table()
        conn = self._connect()
        try:
            row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (fuente_id,)).fetchone()
            return self._row_to_entity(row) if row else None
        finally:
            conn.close()

    def create(self, fuente: FuenteIntegracion) -> FuenteIntegracion:
        self._ensure_table()
        conn = self._connect()
        try:
            cur = conn.execute(
                """
                INSERT INTO integracion_fuentes (
                    nombre, centro, entidad_tipo, dominio, tipo, host, port, db_name, vista,
                    usuario, secreto, freq, campo_inc, activa, mapeo_columnas_json, mapeo_estados_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    fuente.nombre,
                    fuente.centro,
                    fuente.entidad_tipo,
                    fuente.dominio,
                    fuente.tipo,
                    fuente.host,
                    fuente.port,
                    fuente.db_name,
                    fuente.vista,
                    fuente.usuario,
                    fuente.secreto,
                    fuente.freq,
                    fuente.campo_inc,
                    1 if fuente.activa else 0,
                    json.dumps(fuente.mapeo_columnas, ensure_ascii=False),
                    json.dumps(fuente.mapeo_estados, ensure_ascii=False),
                ),
            )
            new_id = cur.lastrowid
            conn.commit()
            row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (new_id,)).fetchone()
            return self._row_to_entity(row)
        finally:
            conn.close()

    def update(self, fuente: FuenteIntegracion) -> Optional[FuenteIntegracion]:
        self._ensure_table()
        conn = self._connect()
        try:
            cur = conn.execute(
                """
                UPDATE integracion_fuentes
                SET nombre = ?, centro = ?, entidad_tipo = ?, dominio = ?, tipo = ?, host = ?, port = ?,
                    db_name = ?, vista = ?, usuario = ?, secreto = ?, freq = ?, campo_inc = ?, activa = ?,
                    mapeo_columnas_json = ?, mapeo_estados_json = ?
                WHERE id = ?
                """,
                (
                    fuente.nombre,
                    fuente.centro,
                    fuente.entidad_tipo,
                    fuente.dominio,
                    fuente.tipo,
                    fuente.host,
                    fuente.port,
                    fuente.db_name,
                    fuente.vista,
                    fuente.usuario,
                    fuente.secreto,
                    fuente.freq,
                    fuente.campo_inc,
                    1 if fuente.activa else 0,
                    json.dumps(fuente.mapeo_columnas, ensure_ascii=False),
                    json.dumps(fuente.mapeo_estados, ensure_ascii=False),
                    fuente.id,
                ),
            )
            if cur.rowcount == 0:
                return None
            conn.commit()
            row = conn.execute("SELECT * FROM integracion_fuentes WHERE id = ?", (fuente.id,)).fetchone()
            return self._row_to_entity(row) if row else None
        finally:
            conn.close()

    def update_mapeo(
        self,
        fuente_id: int,
        mapeo_columnas: Dict[str, str],
        mapeo_estados: Dict[str, str],
    ) -> bool:
        self._ensure_table()
        conn = self._connect()
        try:
            cur = conn.execute(
                """
                UPDATE integracion_fuentes
                SET mapeo_columnas_json = ?, mapeo_estados_json = ?
                WHERE id = ?
                """,
                (
                    json.dumps(mapeo_columnas, ensure_ascii=False),
                    json.dumps(mapeo_estados, ensure_ascii=False),
                    fuente_id,
                ),
            )
            conn.commit()
            return cur.rowcount > 0
        finally:
            conn.close()

    def delete(self, fuente_id: int) -> bool:
        self._ensure_table()
        conn = self._connect()
        try:
            cur = conn.execute("DELETE FROM integracion_fuentes WHERE id = ?", (fuente_id,))
            conn.commit()
            return cur.rowcount > 0
        finally:
            conn.close()

    def record_test_result(self, fuente_id: int, estado_texto: str) -> None:
        self._ensure_table()
        conn = self._connect()
        try:
            conn.execute(
                "UPDATE integracion_fuentes SET ultimo_estado = ?, ultima_prueba = ? WHERE id = ?",
                (estado_texto, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), fuente_id),
            )
            conn.commit()
        finally:
            conn.close()
