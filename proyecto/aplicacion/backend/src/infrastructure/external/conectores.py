# -*- coding: utf-8 -*-
"""Adaptadores de infraestructura para SQLite, SQL Server, HL7 FHIR, API REST, CSV y Simulador."""

import csv
import json
import os
import sqlite3
import time
import urllib.error
import urllib.request
from typing import Any, Dict, List

from backend.src.domain.entities.fuente import (
    ExternalServiceError,
    NotFoundError,
    ValidationError,
)
from backend.src.domain.services.normalizador import (
    construir_resultado_verificacion,
    validar_identificador_sql,
)
from backend.src.infrastructure.config.settings import (
    APLICACION_DIR,
    PROYECTO_DIR,
    SIMULADOR_API_KEY,
    SIMULADOR_DB_PATH,
    SIMULADOR_URL,
)
from backend.src.infrastructure.persistence.sqlite.fuente_sqlite_repository import ensure_sqlite_view


class MultiOrigenConector:
    def probar(self, params: Dict[str, Any]) -> Dict[str, Any]:
        tipo = params["tipo"]
        inicio = time.perf_counter()
        if tipo == "sqlite":
            return self._probar_sqlite(params, inicio)
        if tipo == "mssql":
            return self._probar_mssql(params, inicio)
        if tipo == "fhir":
            return self._probar_fhir(params, inicio)
        if tipo == "api":
            return self._probar_api(params, inicio)
        if tipo == "csv":
            return self._probar_csv(params, inicio)
        raise ValidationError(f"Tipo de origen no soportado: {tipo}")

    @staticmethod
    def _latencia(inicio: float) -> float:
        return round((time.perf_counter() - inicio) * 1000, 1)

    def _probar_sqlite(self, p: Dict[str, Any], inicio: float) -> Dict[str, Any]:
        vista = validar_identificador_sql(p.get("vista") or "vw_farma_trazabilidad")
        ruta_req = (p.get("host") or "").strip()
        if not ruta_req or ruta_req in ("simulador.db", "simulador/simulador.db", "../simulador/simulador/simulador.db"):
            ruta_db = SIMULADOR_DB_PATH
            if not os.path.exists(ruta_db):
                raise NotFoundError("Aún no existe simulador.db. Inicia el Simulador o usa 'Poblar BD'.")
        else:
            ruta_abs = os.path.abspath(ruta_req)
            if not ruta_abs.startswith(PROYECTO_DIR):
                raise ValidationError("Por seguridad, la ruta SQLite debe estar dentro de proyecto/.")
            if not os.path.exists(ruta_abs):
                raise NotFoundError(f"No existe el archivo SQLite: {ruta_req}")
            ruta_db = ruta_abs

        ensure_sqlite_view(ruta_db)
        conn = sqlite3.connect(ruta_db)
        conn.row_factory = sqlite3.Row
        try:
            objetos = [
                r["name"]
                for r in conn.execute(
                    "SELECT name FROM sqlite_master WHERE type IN ('table', 'view') ORDER BY name"
                ).fetchall()
            ]
            cur = conn.execute(f"SELECT * FROM {vista} LIMIT 5")
            filas = [dict(r) for r in cur.fetchall()]
            cols = [d[0] for d in cur.description] if cur.description else []
            total = conn.execute(f"SELECT COUNT(*) AS n FROM {vista}").fetchone()["n"]
        except sqlite3.Error as exc:
            raise ValidationError(f"Error consultando SQLite ({vista}): {exc}")
        finally:
            conn.close()

        return construir_resultado_verificacion(
            tipo="sqlite",
            destino=f"{os.path.basename(ruta_db)} → {vista}",
            columnas_origen=cols,
            muestra_origen=filas,
            total_filas=total,
            mapeo_cols=p["mapeo_columnas"],
            mapeo_est=p["mapeo_estados"],
            latencia_ms=self._latencia(inicio),
            extras={"objetos_disponibles": objetos},
        )

    def _probar_mssql(self, p: Dict[str, Any], inicio: float) -> Dict[str, Any]:
        host = (p.get("host") or "").strip()
        if not host:
            raise ValidationError("Ingresa el servidor/host antes de probar la conexión.")
        vista = validar_identificador_sql(p.get("vista") or "api_vistas.vw_integracion_trazabilidad")

        try:
            import pymssql  # type: ignore
        except ImportError:
            return {
                "ok": False,
                "driver_missing": True,
                "tipo": "mssql",
                "latencia_ms": self._latencia(inicio),
                "detail": (
                    "El paquete 'pymssql' no está instalado en este entorno Python. "
                    "Instala 'pip install -r requirements.txt'."
                ),
            }

        db = (p.get("db") or "").strip() or "DGW_Simulador"
        port = int(p.get("port") or 1433)
        try:
            conn = pymssql.connect(
                server=host,
                port=port,
                user=(p.get("user") or "").strip(),
                password=p.get("secret") or "",
                database=db,
                as_dict=True,
                login_timeout=5,
                timeout=5,
            )
        except Exception as exc:
            raise ExternalServiceError(f"No se pudo conectar a SQL Server ({host}:{port}): {exc}")

        try:
            cur = conn.cursor()
            cur.execute(f"SELECT TOP 5 * FROM {vista}")
            filas = cur.fetchall()
            cols = [d[0] for d in cur.description] if cur.description else []
            if not cols and "." in vista:
                esq, nom = vista.split(".", 1)
                cur.execute(
                    "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = %s AND TABLE_NAME = %s ORDER BY ORDINAL_POSITION",
                    (esq, nom),
                )
                cols = [r["COLUMN_NAME"] for r in cur.fetchall()]
            cur.execute(f"SELECT COUNT(*) AS n FROM {vista}")
            total = cur.fetchone()["n"]
        except Exception as exc:
            raise ValidationError(f"Conectó a SQL Server, pero falló la consulta a '{vista}': {exc}")
        finally:
            conn.close()

        return construir_resultado_verificacion(
            tipo="mssql",
            destino=f"{host}:{port}/{db} → {vista}",
            columnas_origen=cols,
            muestra_origen=filas,
            total_filas=total,
            mapeo_cols=p["mapeo_columnas"],
            mapeo_est=p["mapeo_estados"],
            latencia_ms=self._latencia(inicio),
        )

    def _probar_fhir(self, p: Dict[str, Any], inicio: float) -> Dict[str, Any]:
        url = (p.get("host") or "").strip()
        if not url.startswith(("http://", "https://")):
            raise ValidationError("Para HL7 FHIR ingresa una URL válida (http:// o https://).")
        req = urllib.request.Request(url)
        if p.get("secret"):
            req.add_header("X-API-Key", p["secret"])
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            raise ExternalServiceError(f"El servidor FHIR respondió HTTP {exc.code}: {exc.reason}")
        except Exception as exc:
            raise ExternalServiceError(f"Error conectando al servidor FHIR: {exc}")

        entries = data.get("entry", []) if isinstance(data, dict) else []
        filas: List[Dict[str, Any]] = []
        for entry in entries:
            res = entry.get("resource", {}) if isinstance(entry, dict) else {}
            rtype = res.get("resourceType", "")
            if rtype in ("MedicationRequest", "MedicationDispense", "Encounter", "Condition"):
                coding = (
                    res.get("medicationCodeableConcept", {}).get("coding", [{}])[0]
                    or res.get("code", {}).get("coding", [{}])[0]
                )
                qty = res.get("dosageInstruction", [{}])[0].get("doseAndRate", [{}])[0].get("doseQuantity", {}).get("value")
                if qty is None:
                    qty = res.get("quantity", {}).get("value")
                filas.append({
                    "resourceType": rtype,
                    "id": res.get("id"),
                    "codigo_cum": coding.get("code") if isinstance(coding, dict) else None,
                    "descripcion": coding.get("display") if isinstance(coding, dict) else None,
                    "cantidad": qty,
                    "status": res.get("status"),
                    "fecha": res.get("authoredOn") or res.get("whenHandedOver") or res.get("recordedDate") or res.get("period", {}).get("start"),
                })
            if len(filas) >= 5:
                break

        cols = list(filas[0].keys()) if filas else ["resourceType", "id", "status"]
        return construir_resultado_verificacion(
            tipo="fhir",
            destino=f"FHIR Bundle ({len(entries)} recursos)",
            columnas_origen=cols,
            muestra_origen=filas,
            total_filas=len(entries),
            mapeo_cols=p["mapeo_columnas"],
            mapeo_est=p["mapeo_estados"],
            latencia_ms=self._latencia(inicio),
        )

    def _probar_api(self, p: Dict[str, Any], inicio: float) -> Dict[str, Any]:
        url = (p.get("host") or "").strip()
        if not url.startswith(("http://", "https://")):
            raise ValidationError("Para API REST ingresa una URL válida (http:// o https://) en Servidor / Host.")
        req = urllib.request.Request(url)
        if p.get("secret"):
            req.add_header("X-API-Key", p["secret"])
        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            raise ExternalServiceError(f"El endpoint respondió HTTP {exc.code}: {exc.reason}")
        except Exception as exc:
            raise ExternalServiceError(f"Error consultando el endpoint REST: {exc}")

        if isinstance(data, list):
            filas = [r for r in data[:5] if isinstance(r, dict)]
        elif isinstance(data, dict):
            lista = next((v for v in data.values() if isinstance(v, list)), None)
            filas = [r for r in lista[:5] if isinstance(r, dict)] if lista is not None else [data]
        else:
            filas = []

        cols = list(filas[0].keys()) if filas else []
        return construir_resultado_verificacion(
            tipo="api",
            destino=url,
            columnas_origen=cols,
            muestra_origen=filas,
            total_filas=len(filas),
            mapeo_cols=p["mapeo_columnas"],
            mapeo_est=p["mapeo_estados"],
            latencia_ms=self._latencia(inicio),
        )

    def _probar_csv(self, p: Dict[str, Any], inicio: float) -> Dict[str, Any]:
        ruta = (p.get("host") or "").strip()
        if not ruta:
            raise ValidationError("Ingresa la ruta del archivo CSV en Servidor / Host.")
        ruta_abs = os.path.abspath(ruta)
        if not ruta_abs.startswith(APLICACION_DIR) or not os.path.isfile(ruta_abs):
            raise NotFoundError(f"Archivo CSV no encontrado dentro del proyecto: {ruta}")

        with open(ruta_abs, newline="", encoding="utf-8") as fh:
            reader = csv.DictReader(fh)
            cols = list(reader.fieldnames or [])
            filas = []
            total = 0
            for row in reader:
                total += 1
                if len(filas) < 5:
                    filas.append(dict(row))

        return construir_resultado_verificacion(
            tipo="csv",
            destino=os.path.basename(ruta_abs),
            columnas_origen=cols,
            muestra_origen=filas,
            total_filas=total,
            mapeo_cols=p["mapeo_columnas"],
            mapeo_est=p["mapeo_estados"],
            latencia_ms=self._latencia(inicio),
        )


class SimuladorHttpGateway:
    def poblar(self, documento: str, cantidad: int) -> Dict[str, Any]:
        generados = 0
        for _ in range(max(1, min(cantidad, 10))):
            req = urllib.request.Request(
                f"{SIMULADOR_URL}/simulador/pacientes/{documento}/avanzar",
                headers={"X-API-Key": SIMULADOR_API_KEY},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=5) as resp:
                    resp.read()
                    generados += 1
            except Exception as exc:
                raise ExternalServiceError(
                    f"No se pudo contactar al Simulador en {SIMULADOR_URL} ({exc}). Inicia primero el Simulador en su terminal."
                )

        ensure_sqlite_view()
        if not os.path.exists(SIMULADOR_DB_PATH):
            raise NotFoundError(f"No se encontró la BD del simulador en {SIMULADOR_DB_PATH}")
        conn = sqlite3.connect(SIMULADOR_DB_PATH)
        try:
            total = conn.execute("SELECT COUNT(*) AS n FROM vw_farma_trazabilidad").fetchone()[0]
        finally:
            conn.close()
        return {
            "ok": True,
            "documento": documento,
            "citas_generadas": generados,
            "formulas_reclamadas": 0,
            "total_filas_vista": total,
        }
