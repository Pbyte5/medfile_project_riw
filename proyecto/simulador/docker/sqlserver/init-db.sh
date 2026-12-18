#!/usr/bin/env bash
set -euo pipefail

SQLCMD="/opt/mssql-tools18/bin/sqlcmd"
HOST="${MSSQL_HOST:-sqlserver}"
PORT="${MSSQL_PORT:-1433}"
SA_PASSWORD="${MSSQL_SA_PASSWORD:?Define MSSQL_SA_PASSWORD}"

echo "Esperando a que SQL Server responda en ${HOST}:${PORT}..."
for i in $(seq 1 40); do
  if "$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -Q "SELECT 1" >/dev/null 2>&1; then
    echo "SQL Server listo."
    break
  fi
  sleep 2
done

# Verificar si las tablas ya fueron creadas (evita error al reiniciar)
EXISTS=$("$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -h -1 -W -Q "SET NOCOUNT ON; SELECT CASE WHEN OBJECT_ID(N'DGW_Simulador.dbo.ADN_INGRESOS', N'U') IS NOT NULL THEN 1 ELSE 0 END;" | tr -d '[:space:]')

if [ "$EXISTS" = "1" ]; then
  echo "La base DGW_Simulador ya tiene esquema cargado. Aplicando migración idempotente 05_upgrade_realista.sql..."
  "$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -b -i /scripts/05_upgrade_realista.sql
else
  echo "Ejecutando 01_schema.sql..."
  "$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -b -i /scripts/01_schema.sql
fi

echo "Ejecutando 02_triggers_cdc.sql..."
"$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -b -i /scripts/02_triggers_cdc.sql

echo "Ejecutando 03_views_rbac.sql..."
"$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -b -i /scripts/03_views_rbac.sql

echo "Ejecutando 04_seed.sql..."
"$SQLCMD" -S "${HOST},${PORT}" -U sa -P "$SA_PASSWORD" -C -b -i /scripts/04_seed.sql

echo "Inicialización de DGW_Simulador completada correctamente."
