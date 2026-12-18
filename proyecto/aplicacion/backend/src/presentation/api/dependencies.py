# -*- coding: utf-8 -*-
"""Composition root de dependencias para los routers FastAPI."""

from functools import lru_cache

from backend.src.application.use_cases.integraciones import IntegracionUseCases
from backend.src.infrastructure.external.conectores import (
    MultiOrigenConector,
    SimuladorHttpGateway,
)
from backend.src.infrastructure.persistence.sqlite.fuente_sqlite_repository import (
    SQLiteFuenteRepository,
)


@lru_cache(maxsize=1)
def get_integracion_use_cases() -> IntegracionUseCases:
    return IntegracionUseCases(
        repo=SQLiteFuenteRepository(),
        conector=MultiOrigenConector(),
        simulador=SimuladorHttpGateway(),
    )
