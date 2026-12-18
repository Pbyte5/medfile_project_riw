# -*- coding: utf-8 -*-
"""Tests unitarios de la capa Domain (sin BD ni FastAPI)."""

import unittest

from backend.src.domain.entities.fuente import ValidationError
from backend.src.domain.services.normalizador import (
    aplicar_mapeo,
    construir_resultado_verificacion,
    resumir_resultado_prueba,
    validar_identificador_sql,
)


class TestNormalizadorDomain(unittest.TestCase):
    def test_validar_identificador_sql_ok(self):
        self.assertEqual(validar_identificador_sql("  api_vistas.vw_integracion_trazabilidad "), "api_vistas.vw_integracion_trazabilidad")

    def test_validar_identificador_sql_rejects_injection(self):
        with self.assertRaises(ValidationError):
            validar_identificador_sql("vista; DROP TABLE usuarios")

    def test_aplicar_mapeo_normaliza_estados(self):
        filas = [{"cod": "123", "est": "Se Realizó"}, {"cod": "456", "est": "Desconocido"}]
        res = aplicar_mapeo(
            filas,
            {"codigo_cum": "cod", "estado_origen": "est"},
            {"Se Realizó": "aplicada"},
        )
        self.assertEqual(res[0]["estado_normalizado"], "aplicada")
        self.assertEqual(res[1]["estado_normalizado"], "pendiente")

    def test_construir_resultado_y_resumen(self):
        res = construir_resultado_verificacion(
            tipo="sqlite",
            destino="simulador.db → vista",
            columnas_origen=["cod", "est"],
            muestra_origen=[{"cod": "1", "est": "Se Realizó"}],
            total_filas=1,
            mapeo_cols={"codigo_cum": "cod", "estado_origen": "est"},
            mapeo_est={"Se Realizó": "aplicada"},
            latencia_ms=4.2,
        )
        self.assertEqual(res["columnas_verificadas"], 2)
        self.assertEqual(res["columnas_faltantes"], [])
        self.assertEqual(resumir_resultado_prueba(res), "OK (4.2 ms · 2/2 cols)")


if __name__ == "__main__":
    unittest.main()
