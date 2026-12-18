# -*- coding: utf-8 -*-
"""
Aplicación MedFiles — Connected Care (FastAPI con Clean Architecture).

Ejecución desde proyecto/aplicacion:
    .\\.venv\\Scripts\\python.exe -m uvicorn app:app --reload --port 8002
"""

import os

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.src.presentation.api.routers.integracion_router import (
    router as integracion_router,
)

app = FastAPI(
    title="MedFiles — Connected Care",
    description="Aplicación central con arquitectura limpia e integración multi-origen (SQL Server, SQLite, HL7 FHIR, API REST, CSV).",
)

app.include_router(integracion_router)


@app.middleware("http")
async def revalidate_frontend_assets(request, call_next):
    response = await call_next(request)
    if request.url.path == "/" or request.url.path.endswith((".html", ".css", ".js")):
        response.headers["Cache-Control"] = "no-cache"
    return response


FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "frontend")
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
