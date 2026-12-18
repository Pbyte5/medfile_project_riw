# -*- coding: utf-8 -*-
"""Configuración de rutas y variables de entorno de la capa de infraestructura."""

import os

APLICACION_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
PROYECTO_DIR = os.path.abspath(os.path.join(APLICACION_DIR, ".."))
APP_DB_PATH = os.path.join(APLICACION_DIR, "farmatrace.db")
SIMULADOR_DB_PATH = os.path.join(PROYECTO_DIR, "simulador", "simulador", "simulador.db")
SIMULADOR_URL = os.environ.get("SIMULADOR_URL", "http://127.0.0.1:8000")
SIMULADOR_API_KEY = os.environ.get("SIMULADOR_API_KEY", "clave-dev-simulador")
