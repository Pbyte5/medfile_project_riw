-- =============================================================================
-- Dinámica Gerencial (DGW) — Vistas de Solo Lectura y RBAC Real en SQL Server
-- =============================================================================
-- 16 vistas en el esquema [api_vistas] (propiedad de dbo).
-- Los roles de solo lectura NO reciben ningún permiso sobre [dbo].
-- Las contraseñas definidas aquí son SOLO para entorno local de desarrollo.
-- =============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE DGW_Simulador;
GO

-- =============================================================================
-- 1. VISTAS DE INTEGRACIÓN (CDC Y SNAPSHOT)
-- =============================================================================

CREATE OR ALTER VIEW api_vistas.vw_integracion_trazabilidad AS
SELECT
    e.seq,
    e.entidad,
    e.entidad_id,
    e.documento,
    e.tipo_evento,
    e.estado_nuevo,
    e.payload_json,
    e.ocurrido_en
FROM dbo.AUD_EVENTOS_TRAZABILIDAD e;
GO

CREATE OR ALTER VIEW api_vistas.vw_formulas_estado_actual AS
SELECT
    f.id AS id_externo,
    f.folio,
    p.documento,
    a.numero AS numero_ingreso,
    f.ambito_atencion,
    f.bodega_dispensacion,
    m.codigo AS med_codigo,
    m.cum,
    m.nombre AS medicamento,
    f.solicitada,
    f.despachada,
    f.aplicada,
    f.dev_enf,
    f.dev_inv,
    CAST(CASE WHEN f.despachada - f.aplicada - f.dev_inv < 0 THEN 0
              ELSE f.despachada - f.aplicada - f.dev_inv END AS DECIMAL(10,3)) AS disponible,
    f.estado_formula,
    f.fecha_formula,
    f.fecha_vencimiento,
    f.prox_aplicacion,
    f.updated_at,
    f.row_ver
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.INN_MEDICAMENTOS m ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a     ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p    ON p.id = a.paciente_id;
GO

-- Trazabilidad end-to-end (paciente -> ingreso -> ámbito -> fórmula -> bodega -> lote -> turno -> control)
CREATE OR ALTER VIEW api_vistas.vw_trazabilidad_completa AS
SELECT
    f.id AS formula_id,
    f.folio,
    p.documento,
    p.nombre_completo AS paciente,
    a.numero AS numero_ingreso,
    ar.nombre AS area_servicio,
    f.ambito_atencion,
    m.codigo AS med_codigo,
    m.nombre AS medicamento,
    f.formulado_por,
    f.fecha_formula,
    f.estado_formula,
    f.solicitada,
    f.despachada,
    f.aplicada,
    f.dev_enf,
    f.dev_inv,
    COALESCE(s.bodega_codigo, f.bodega_dispensacion) AS bodega_codigo,
    b.nombre AS bodega_nombre,
    s.numero_suministro,
    l.lote,
    l.fecha_vence AS lote_vence,
    s.fecha_despacho,
    t.codigo AS turno_digiturno,
    t.ventanilla,
    lc.respuesta AS ultimo_control,
    lc.fecha_aplicacion AS fecha_ultimo_control
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.INN_MEDICAMENTOS m   ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a       ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p      ON p.id = a.paciente_id
JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = f.area_codigo
OUTER APPLY (
    SELECT TOP 1 *
    FROM dbo.INN_SUMINISTROS s1
    WHERE s1.formula_id = f.id
    ORDER BY s1.fecha_despacho DESC
) s
LEFT JOIN dbo.INN_BODEGAS b     ON b.codigo = COALESCE(s.bodega_codigo, f.bodega_dispensacion)
LEFT JOIN dbo.INN_LOTES_STOCK l ON l.id = s.lote_id
LEFT JOIN dbo.DGT_TURNOS_DISPENSACION t ON t.id = s.turno_id
OUTER APPLY (
    SELECT TOP 1 c.respuesta, c.fecha_aplicacion
    FROM dbo.HCN_CONTROLES_MEDICAMENTO c
    WHERE c.formula_id = f.id
    ORDER BY c.fecha_aplicacion DESC
) lc;
GO

-- =============================================================================
-- 2. VISTAS DE DISPONIBILIDAD, AVISOS Y BODEGAS (AMBULATORIO / HOSPITALARIO)
-- =============================================================================

-- Disponibilidad real por bodega asignada + detección de stock en Almacén Central
-- + lote sugerido FEFO (primero en vencer, primero en salir)
CREATE OR ALTER VIEW api_vistas.vw_disponibilidad_reclamo AS
SELECT
    f.id AS formula_id,
    f.folio,
    p.documento,
    p.nombre_completo AS paciente,
    p.acepta_notificaciones,
    p.telefono_contacto,
    p.correo_contacto,
    f.ambito_atencion,
    f.bodega_dispensacion AS bodega_codigo,
    b.nombre AS bodega_nombre,
    m.codigo AS med_codigo,
    m.nombre AS medicamento,
    f.solicitada,
    ISNULL(st_bod.stock_bodega, 0) AS stock_en_bodega,
    ISNULL(st_cen.stock_central, 0) AS stock_en_central,
    fefo.lote AS lote_sugerido_fefo,
    fefo.fecha_vence AS vence_lote_sugerido,
    CASE
        WHEN ISNULL(st_bod.stock_bodega, 0) >= f.solicitada THEN 'DISPONIBLE EN PUNTO'
        WHEN ISNULL(st_bod.stock_bodega, 0) > 0             THEN 'DISPONIBLE PARCIAL'
        WHEN ISNULL(st_cen.stock_central, 0) >= f.solicitada THEN 'DISPONIBLE EN CENTRAL (TRASLADAR)'
        ELSE 'SIN STOCK'
    END AS estado_disponibilidad,
    f.fecha_formula,
    f.fecha_vencimiento
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.ADN_INGRESOS a      ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p     ON p.id = a.paciente_id
JOIN dbo.INN_MEDICAMENTOS m  ON m.codigo = f.med_codigo
LEFT JOIN dbo.INN_BODEGAS b  ON b.codigo = f.bodega_dispensacion
OUTER APPLY (
    SELECT SUM(l1.stock) AS stock_bodega
    FROM dbo.INN_LOTES_STOCK l1
    WHERE l1.med_codigo = f.med_codigo
      AND l1.bodega_codigo = f.bodega_dispensacion
      AND l1.fecha_vence >= CAST(SYSDATETIME() AS DATE)
) st_bod
OUTER APPLY (
    SELECT SUM(l2.stock) AS stock_central
    FROM dbo.INN_LOTES_STOCK l2
    JOIN dbo.INN_BODEGAS b2 ON b2.codigo = l2.bodega_codigo
    WHERE l2.med_codigo = f.med_codigo
      AND b2.tipo_atencion = 'CENTRAL'
      AND l2.fecha_vence >= CAST(SYSDATETIME() AS DATE)
) st_cen
OUTER APPLY (
    SELECT TOP 1 l3.lote, l3.fecha_vence
    FROM dbo.INN_LOTES_STOCK l3
    WHERE l3.med_codigo = f.med_codigo
      AND l3.bodega_codigo = f.bodega_dispensacion
      AND l3.stock > 0
      AND l3.fecha_vence >= CAST(SYSDATETIME() AS DATE)
    ORDER BY l3.fecha_vence ASC
) fefo
WHERE f.estado_formula = 'Activa'
  AND f.despachada = 0;
GO

CREATE OR ALTER VIEW api_vistas.vw_notificaciones_paciente AS
SELECT
    n.id,
    n.evento_seq,
    n.documento,
    n.formula_id,
    n.canal,
    n.tipo_aviso,
    n.mensaje,
    n.estado,
    n.creado_en,
    n.enviado_en
FROM dbo.NOT_AVISOS_PACIENTE n;
GO

CREATE OR ALTER VIEW api_vistas.vw_bodegas_resumen AS
SELECT
    b.codigo AS bodega_codigo,
    b.nombre AS bodega_nombre,
    b.tipo_atencion,
    c.nombre AS centro_atencion,
    b.permite_dispensar,
    COUNT(l.id) AS total_lotes,
    ISNULL(SUM(l.stock), 0) AS unidades_totales,
    SUM(CASE WHEN l.stock < l.stock_minimo THEN 1 ELSE 0 END) AS lotes_stock_bajo,
    SUM(CASE WHEN l.fecha_vence <= DATEADD(DAY, 90, CAST(SYSDATETIME() AS DATE)) THEN 1 ELSE 0 END) AS lotes_prox_vencer
FROM dbo.INN_BODEGAS b
JOIN dbo.GEN_CENTROS_ATENCION c ON c.codigo = b.centro_codigo
LEFT JOIN dbo.INN_LOTES_STOCK l ON l.bodega_codigo = b.codigo
GROUP BY b.codigo, b.nombre, b.tipo_atencion, c.nombre, b.permite_dispensar;
GO

CREATE OR ALTER VIEW api_vistas.vw_kardex_bodega AS
SELECT
    k.id,
    k.fecha_movimiento,
    k.bodega_codigo,
    b.nombre AS bodega_nombre,
    b.tipo_atencion,
    k.med_codigo,
    m.nombre AS medicamento,
    l.lote,
    k.tipo_movimiento,
    k.cantidad,
    k.saldo_anterior,
    k.saldo_nuevo,
    k.documento_ref,
    k.responsable
FROM dbo.INN_KARDEX_MOVIMIENTOS k
JOIN dbo.INN_BODEGAS b      ON b.codigo = k.bodega_codigo
JOIN dbo.INN_MEDICAMENTOS m ON m.codigo = k.med_codigo
JOIN dbo.INN_LOTES_STOCK l  ON l.id = k.lote_id;
GO

-- =============================================================================
-- 3. VISTAS POR ROL CLÍNICO / OPERATIVO
-- =============================================================================

CREATE OR ALTER VIEW api_vistas.vw_enfermeria_planilla AS
SELECT
    f.id AS formula_id,
    f.folio,
    p.documento,
    p.nombre_completo AS paciente,
    a.numero AS numero_ingreso,
    a.cama,
    ar.nombre AS area_servicio,
    f.ambito_atencion,
    COALESCE(s.bodega_codigo, f.bodega_dispensacion) AS bodega_codigo,
    b.nombre AS bodega_nombre,
    m.codigo AS med_codigo,
    m.nombre AS medicamento,
    f.dosis,
    f.unidad_medida,
    f.via,
    f.frecuencia_horas,
    f.duracion_horas,
    f.solicitada,
    f.despachada,
    f.aplicada,
    CAST(CASE WHEN f.despachada - f.aplicada - f.dev_inv < 0 THEN 0
              ELSE f.despachada - f.aplicada - f.dev_inv END AS DECIMAL(10,3)) AS disponible,
    f.dev_enf,
    f.dev_inv,
    CASE WHEN f.despachada > 0 THEN 'P.Aplicación' ELSE 'P.Despacho' END AS bandeja,
    f.estado_formula,
    f.fecha_formula,
    f.fecha_vencimiento,
    f.prox_aplicacion,
    s.numero_suministro,
    l.lote
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.INN_MEDICAMENTOS m    ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a        ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p       ON p.id = a.paciente_id
JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = f.area_codigo
OUTER APPLY (
    SELECT TOP 1 *
    FROM dbo.INN_SUMINISTROS s1
    WHERE s1.formula_id = f.id
    ORDER BY s1.fecha_despacho DESC
) s
LEFT JOIN dbo.INN_BODEGAS b     ON b.codigo = COALESCE(s.bodega_codigo, f.bodega_dispensacion)
LEFT JOIN dbo.INN_LOTES_STOCK l ON l.id = s.lote_id
WHERE f.estado_formula = 'Activa';
GO

CREATE OR ALTER VIEW api_vistas.vw_enfermeria_controles AS
SELECT
    c.id AS control_id,
    c.formula_id,
    p.documento,
    m.nombre AS medicamento,
    c.lote,
    c.fecha_aplicacion,
    c.c_dosis,
    c.cantidad,
    c.respuesta,
    c.dosis_nota,
    c.observacion,
    c.responsable,
    c.turno_jornada
FROM dbo.HCN_CONTROLES_MEDICAMENTO c
JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = c.formula_id
JOIN dbo.INN_MEDICAMENTOS m     ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id;
GO

CREATE OR ALTER VIEW api_vistas.vw_medico_formulas AS
SELECT
    f.id AS formula_id,
    f.folio,
    p.documento,
    p.nombre_completo AS paciente,
    f.ambito_atencion,
    f.cie10,
    m.codigo AS med_codigo,
    m.nombre AS medicamento,
    f.dosis,
    f.via,
    f.frecuencia_horas,
    f.duracion_horas,
    f.solicitada,
    f.despachada,
    f.aplicada,
    f.estado_formula,
    f.formulado_por,
    f.fecha_formula,
    f.indicaciones
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.INN_MEDICAMENTOS m ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a     ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p    ON p.id = a.paciente_id;
GO

CREATE OR ALTER VIEW api_vistas.vw_farmacia_cola_despacho AS
SELECT
    f.id AS formula_id,
    f.folio,
    ar.nombre AS area_servicio,
    f.ambito_atencion,
    f.bodega_dispensacion AS bodega_codigo,
    b.nombre AS bodega_nombre,
    p.documento,
    p.nombre_completo AS paciente,
    m.codigo AS med_codigo,
    m.cum,
    m.nombre AS medicamento,
    f.solicitada,
    f.fecha_formula,
    f.fecha_vencimiento
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.INN_MEDICAMENTOS m    ON m.codigo = f.med_codigo
JOIN dbo.ADN_INGRESOS a        ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p       ON p.id = a.paciente_id
JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = f.area_codigo
LEFT JOIN dbo.INN_BODEGAS b    ON b.codigo = f.bodega_dispensacion
WHERE f.estado_formula = 'Activa' AND f.despachada = 0;
GO

CREATE OR ALTER VIEW api_vistas.vw_farmacia_devoluciones_pend AS
SELECT
    d.id AS devolucion_id,
    d.formula_id,
    d.bodega_codigo,
    b.nombre AS bodega_nombre,
    p.documento,
    p.nombre_completo AS paciente,
    m.nombre AS medicamento,
    d.lote,
    d.cantidad,
    d.motivo,
    d.estado,
    d.turno_jornada,
    d.fecha_devolucion
FROM dbo.INN_DEVOLUCIONES d
JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = d.formula_id
JOIN dbo.INN_MEDICAMENTOS m     ON m.codigo = f.med_codigo
JOIN dbo.INN_BODEGAS b          ON b.codigo = d.bodega_codigo
JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id
WHERE d.estado = 'Pendiente Farmacia';
GO

CREATE OR ALTER VIEW api_vistas.vw_inventario_lotes AS
SELECT
    l.id AS lote_id,
    l.bodega_codigo,
    b.nombre AS bodega_nombre,
    b.tipo_atencion,
    b.permite_dispensar,
    m.codigo AS med_codigo,
    m.cum,
    m.nombre AS medicamento,
    l.lote,
    l.fecha_vence,
    l.stock,
    l.stock_minimo,
    CASE
        WHEN l.stock <= 0 THEN 'Agotado'
        WHEN l.stock < l.stock_minimo THEN 'Stock bajo'
        WHEN l.fecha_vence <= DATEADD(DAY, 90, CAST(SYSDATETIME() AS DATE)) THEN 'Próximo a vencer'
        ELSE 'Disponible'
    END AS alerta_stock
FROM dbo.INN_LOTES_STOCK l
JOIN dbo.INN_BODEGAS b      ON b.codigo = l.bodega_codigo
JOIN dbo.INN_MEDICAMENTOS m ON m.codigo = l.med_codigo;
GO

-- Coordinador de Turnos: SIN notas clínicas, SIN CIE-10, SIN medicamentos, SIN stock
CREATE OR ALTER VIEW api_vistas.vw_coordinador_turnos AS
SELECT
    t.id AS turno_id,
    t.codigo AS codigo_turno,
    t.categoria,
    t.prioridad,
    t.bodega_codigo,
    t.estado,
    t.ventanilla,
    t.turno_jornada,
    t.emitido_en,
    t.llamado_en,
    t.finalizado_en,
    DATEDIFF(MINUTE, t.emitido_en, ISNULL(t.llamado_en, SYSDATETIME())) AS espera_minutos,
    CASE
        WHEN DATEDIFF(MINUTE, t.emitido_en, ISNULL(t.llamado_en, SYSDATETIME())) >= 20 THEN 'Fuera SLA'
        WHEN DATEDIFF(MINUTE, t.emitido_en, ISNULL(t.llamado_en, SYSDATETIME())) >= 10 THEN 'En alerta'
        ELSE 'En SLA'
    END AS estado_sla
FROM dbo.DGT_TURNOS_DISPENSACION t;
GO

-- Pantalla pública TV: CERO PII
CREATE OR ALTER VIEW api_vistas.vw_tablero_turnos_publico AS
SELECT
    t.codigo AS codigo_turno,
    t.categoria,
    t.ventanilla,
    t.estado,
    t.llamado_en
FROM dbo.DGT_TURNOS_DISPENSACION t;
GO

CREATE OR ALTER VIEW api_vistas.vw_kpi_oportunidad_turnos AS
SELECT
    t.turno_jornada,
    t.categoria,
    COUNT(*) AS total_turnos,
    SUM(CASE WHEN t.estado = 'En Espera' THEN 1 ELSE 0 END) AS en_espera,
    SUM(CASE WHEN t.estado = 'Llamado'   THEN 1 ELSE 0 END) AS en_atencion,
    SUM(CASE WHEN t.estado = 'Atendido'  THEN 1 ELSE 0 END) AS atendidos,
    SUM(CASE WHEN t.estado = 'Ausente'   THEN 1 ELSE 0 END) AS ausentes,
    AVG(CASE WHEN t.llamado_en IS NOT NULL
             THEN CAST(DATEDIFF(MINUTE, t.emitido_en, t.llamado_en) AS DECIMAL(10,2))
             ELSE NULL END) AS promedio_espera_min
FROM dbo.DGT_TURNOS_DISPENSACION t
GROUP BY t.turno_jornada, t.categoria;
GO

-- =============================================================================
-- 4. LOGINS, ROLES Y PERMISOS (DEV LOCAL)
-- =============================================================================

USE master;
GO

IF SUSER_ID(N'dgw_writer') IS NULL
    CREATE LOGIN dgw_writer WITH PASSWORD = N'DgwWriter#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'app_reader') IS NULL
    CREATE LOGIN app_reader WITH PASSWORD = N'AppReader#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'usr_enfermeria') IS NULL
    CREATE LOGIN usr_enfermeria WITH PASSWORD = N'Enfermeria#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'usr_farmacia') IS NULL
    CREATE LOGIN usr_farmacia WITH PASSWORD = N'Farmacia#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'usr_medico') IS NULL
    CREATE LOGIN usr_medico WITH PASSWORD = N'Medico#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'usr_coordinador') IS NULL
    CREATE LOGIN usr_coordinador WITH PASSWORD = N'CoordTurnos#Dev2026', CHECK_POLICY = OFF;
IF SUSER_ID(N'usr_tv_digiturno') IS NULL
    CREATE LOGIN usr_tv_digiturno WITH PASSWORD = N'TvPublica#Dev2026', CHECK_POLICY = OFF;
GO

USE DGW_Simulador;
GO

IF USER_ID(N'dgw_writer') IS NULL       CREATE USER dgw_writer FOR LOGIN dgw_writer;
IF USER_ID(N'app_reader') IS NULL       CREATE USER app_reader FOR LOGIN app_reader;
IF USER_ID(N'usr_enfermeria') IS NULL   CREATE USER usr_enfermeria FOR LOGIN usr_enfermeria;
IF USER_ID(N'usr_farmacia') IS NULL     CREATE USER usr_farmacia FOR LOGIN usr_farmacia;
IF USER_ID(N'usr_medico') IS NULL       CREATE USER usr_medico FOR LOGIN usr_medico;
IF USER_ID(N'usr_coordinador') IS NULL  CREATE USER usr_coordinador FOR LOGIN usr_coordinador;
IF USER_ID(N'usr_tv_digiturno') IS NULL CREATE USER usr_tv_digiturno FOR LOGIN usr_tv_digiturno;
GO

IF DATABASE_PRINCIPAL_ID(N'rol_dgw_writer') IS NULL         CREATE ROLE rol_dgw_writer;
IF DATABASE_PRINCIPAL_ID(N'rol_integrador_app') IS NULL     CREATE ROLE rol_integrador_app;
IF DATABASE_PRINCIPAL_ID(N'rol_enfermeria') IS NULL         CREATE ROLE rol_enfermeria;
IF DATABASE_PRINCIPAL_ID(N'rol_farmacia') IS NULL           CREATE ROLE rol_farmacia;
IF DATABASE_PRINCIPAL_ID(N'rol_medico') IS NULL             CREATE ROLE rol_medico;
IF DATABASE_PRINCIPAL_ID(N'rol_coordinador_turnos') IS NULL CREATE ROLE rol_coordinador_turnos;
IF DATABASE_PRINCIPAL_ID(N'rol_tv_digiturno') IS NULL       CREATE ROLE rol_tv_digiturno;
GO

ALTER ROLE rol_dgw_writer         ADD MEMBER dgw_writer;
ALTER ROLE rol_integrador_app     ADD MEMBER app_reader;
ALTER ROLE rol_enfermeria         ADD MEMBER usr_enfermeria;
ALTER ROLE rol_farmacia           ADD MEMBER usr_farmacia;
ALTER ROLE rol_medico             ADD MEMBER usr_medico;
ALTER ROLE rol_coordinador_turnos ADD MEMBER usr_coordinador;
ALTER ROLE rol_tv_digiturno       ADD MEMBER usr_tv_digiturno;
GO

GRANT SELECT, INSERT, UPDATE, DELETE ON SCHEMA::dbo TO rol_dgw_writer;
GRANT SELECT ON SCHEMA::api_vistas TO rol_dgw_writer;

GRANT SELECT ON api_vistas.vw_integracion_trazabilidad TO rol_integrador_app;
GRANT SELECT ON api_vistas.vw_formulas_estado_actual   TO rol_integrador_app;
GRANT SELECT ON api_vistas.vw_disponibilidad_reclamo   TO rol_integrador_app;
GRANT SELECT ON api_vistas.vw_notificaciones_paciente  TO rol_integrador_app;

GRANT SELECT ON api_vistas.vw_enfermeria_planilla      TO rol_enfermeria;
GRANT SELECT ON api_vistas.vw_enfermeria_controles     TO rol_enfermeria;
GRANT SELECT ON api_vistas.vw_trazabilidad_completa    TO rol_enfermeria;
GRANT SELECT ON api_vistas.vw_kpi_oportunidad_turnos   TO rol_enfermeria;

GRANT SELECT ON api_vistas.vw_farmacia_cola_despacho     TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_farmacia_devoluciones_pend TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_inventario_lotes           TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_bodegas_resumen            TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_kardex_bodega              TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_disponibilidad_reclamo     TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_coordinador_turnos         TO rol_farmacia;
GRANT SELECT ON api_vistas.vw_tablero_turnos_publico     TO rol_farmacia;

GRANT SELECT ON api_vistas.vw_medico_formulas       TO rol_medico;
GRANT SELECT ON api_vistas.vw_enfermeria_controles  TO rol_medico;
GRANT SELECT ON api_vistas.vw_trazabilidad_completa TO rol_medico;

GRANT SELECT ON api_vistas.vw_coordinador_turnos     TO rol_coordinador_turnos;
GRANT SELECT ON api_vistas.vw_tablero_turnos_publico TO rol_coordinador_turnos;
GRANT SELECT ON api_vistas.vw_kpi_oportunidad_turnos TO rol_coordinador_turnos;

GRANT SELECT ON api_vistas.vw_tablero_turnos_publico TO rol_tv_digiturno;
GO
