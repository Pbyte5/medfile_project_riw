# SQL Server — Simulador Dinámica Gerencial (`DGW_Simulador`)

Implementación realista de **Microsoft SQL Server 2022** con **bodegas separadas por ámbito** (`CENTRAL`, `AMBULATORIO`, `HOSPITALARIO`, `URGENCIAS`), lotes **FEFO** por bodega, **traslados** desde Almacén Central, **libro Kardex** de movimientos, **notificaciones sin duplicados** (respetando consentimiento Ley 1581), triggers CDC (`seq BIGINT IDENTITY`), **16 vistas de solo lectura** en `[api_vistas]` y **permisos reales por rol** (`RBAC`).

> El modo clásico con **SQLite** (`docker-compose.yml` y `/simulador/*`) sigue intacto y no se modifica.

## Requisitos
- Docker + Docker Compose v2
- **~2 GB de RAM libres** y **~2 GB de espacio libre en disco** para la imagen `mcr.microsoft.com/mssql/server:2022-latest`
- Cliente visual opcional: **DBeaver**, **VS Code (extensión mssql)** o **SSMS**

## 1. Instalación limpia (primera vez)

```bash
docker compose -f docker-compose.sqlserver.yml up --build
```

Ejecuta automáticamente `01_schema.sql` → `02_triggers_cdc.sql` → `03_views_rbac.sql` → `04_seed.sql`.

## 2. Si YA tenías `DGW_Simulador` levantado en Docker (actualizar sin perder datos)

```bash
docker exec -i dgw-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost,1433 -U sa -P "DgwSaAdmin#Dev2026" -C -b -i /scripts/05_upgrade_realista.sql
docker exec -i dgw-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost,1433 -U sa -P "DgwSaAdmin#Dev2026" -C -b -i /scripts/02_triggers_cdc.sql
docker exec -i dgw-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost,1433 -U sa -P "DgwSaAdmin#Dev2026" -C -b -i /scripts/03_views_rbac.sql
```

*(El script `05_upgrade_realista.sql` es idempotente: no borra datos existentes y agrega `INN_BODEGAS`, `INN_TRASLADOS_BODEGA`, `INN_KARDEX_MOVIMIENTOS`, `NOT_AVISOS_PACIENTE` y columnas de ámbito/bodega/consentimiento.)*

## Bodegas modeladas (`dbo.INN_BODEGAS`)

| Código | Nombre | Ámbito | ¿Dispensa al paciente? |
| :--- | :--- | :--- | :---: |
| `BOD-CEN-01` | Almacén Central / Recepción Técnica | `CENTRAL` | No (solo surte/traslada) |
| `BOD-HOS-01` | Farmacia Hospitalaria / Dosis Unitaria | `HOSPITALARIO` | Sí |
| `BOD-AMB-01` | Farmacia Ambulatoria / Consulta Externa | `AMBULATORIO` | Sí |
| `BOD-URG-01` | Farmacia Satélite Urgencias | `URGENCIAS` | Sí |
| `BOD-AMB-03` | Punto de Dispensación Norte | `AMBULATORIO` | Sí |

> Caso realista incluido en el seed: **Losartán 50mg** (`RX-005`) tiene **0 stock en `BOD-AMB-01`** pero **300 unidades en `BOD-CEN-01`**, por lo que `api_vistas.vw_disponibilidad_reclamo` devuelve `DISPONIBLE EN CENTRAL (TRASLADAR)` hasta que Farmacia ejecute un traslado (`POST /dgw/api/traslados`).

## Vistas principales en `[api_vistas]`

- **Integración y cambios:** `vw_integracion_trazabilidad`, `vw_formulas_estado_actual`, `vw_trazabilidad_completa`
- **Disponibilidad y avisos:** `vw_disponibilidad_reclamo` (incluye lote sugerido **FEFO** y consentimiento Ley 1581), `vw_notificaciones_paciente`
- **Bodegas e inventario:** `vw_bodegas_resumen`, `vw_kardex_bodega`, `vw_inventario_lotes`, `vw_farmacia_cola_despacho`, `vw_farmacia_devoluciones_pend`
- **Clínica:** `vw_enfermeria_planilla`, `vw_enfermeria_controles`, `vw_medico_formulas`
- **Turnos:** `vw_coordinador_turnos`, `vw_tablero_turnos_publico` (cero PII), `vw_kpi_oportunidad_turnos`

## Endpoints de prueba (API FastAPI)

```bash
curl "http://localhost:8000/dgw/api/bodegas"
curl "http://localhost:8000/dgw/api/disponibilidad"
curl "http://localhost:8000/dgw/api/kardex"
curl "http://localhost:8000/dgw/api/vistas/cambios?desde_seq=0"

# Probar traslado real Almacén Central -> Farmacia Ambulatoria (actualiza Kardex doble)
curl -X POST "http://localhost:8000/dgw/api/traslados" \
  -H "Content-Type: application/json" \
  -d '{"bodega_origen":"BOD-CEN-01","bodega_destino":"BOD-AMB-01","med_codigo":"1518011000733","lote":"LOS-908","cantidad":60}'
```

## Probar RBAC directamente en SQL Server (DBeaver / sqlcmd)

```bash
docker exec -i dgw-sqlserver /opt/mssql-tools18/bin/sqlcmd \
  -S localhost,1433 -U sa -P "DgwSaAdmin#Dev2026" -C -i /scripts/test_rbac.sql
```
