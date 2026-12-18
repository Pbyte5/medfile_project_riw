-- =============================================================================
-- Dinámica Gerencial (DGW) — Triggers de Reglas de Negocio y CDC (Bitácora)
-- =============================================================================
-- Registra automáticamente en AUD_EVENTOS_TRAZABILIDAD cada evento de:
--   fórmulas, suministros (con bodega), controles (validando fecha > formula),
--   devoluciones, traslados, kardex, turnos Digiturno y entregas de turno.
-- =============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE DGW_Simulador;
GO

-- 1) Fórmulas médicas
CREATE OR ALTER TRIGGER dbo.TRG_HCN_FORMULAS_AUD
ON dbo.HCN_FORMULAS_MEDICAS
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'formula',
        i.id,
        p.documento,
        CASE
            WHEN d.id IS NULL THEN 'FORMULA_CREADA'
            WHEN i.estado_formula = 'Finalizada' AND d.estado_formula <> 'Finalizada' THEN 'FORMULA_FINALIZADA'
            WHEN i.estado_formula = 'Vencida' AND d.estado_formula <> 'Vencida' THEN 'FORMULA_VENCIDA'
            ELSE 'FORMULA_ACTUALIZADA'
        END,
        i.estado_formula,
        (
            SELECT
                i.id, i.folio, i.ingreso_id, i.med_codigo, i.ambito_atencion, i.bodega_dispensacion,
                i.solicitada, i.despachada, i.aplicada, i.dev_enf, i.dev_inv,
                i.estado_formula, i.fecha_formula, i.fecha_vencimiento, i.prox_aplicacion
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i
    LEFT JOIN deleted d      ON d.id = i.id
    JOIN dbo.ADN_INGRESOS a  ON a.id = i.ingreso_id
    JOIN dbo.GEN_PACIENTES p ON p.id = a.paciente_id;
END;
GO

-- 2) Suministros / Despacho de Farmacia (ahora incluye bodega_codigo)
CREATE OR ALTER TRIGGER dbo.TRG_INN_SUMINISTROS_AUD
ON dbo.INN_SUMINISTROS
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'suministro',
        i.id,
        p.documento,
        'MEDICAMENTO_DESPACHADO',
        'Despachado',
        (
            SELECT
                i.id, i.numero_suministro, i.formula_id, i.bodega_codigo,
                l.lote, l.fecha_vence, i.cantidad, i.turno_id, i.turno_jornada,
                i.responsable, i.fecha_despacho
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i
    JOIN dbo.INN_LOTES_STOCK l      ON l.id = i.lote_id
    JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = i.formula_id
    JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
    JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id;
END;
GO

-- 3) Controles de Enfermería: regla del video (fecha_aplicacion > fecha_formula)
CREATE OR ALTER TRIGGER dbo.TRG_HCN_CONTROLES_AUD
ON dbo.HCN_CONTROLES_MEDICAMENTO
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = i.formula_id
        WHERE i.fecha_aplicacion <= f.fecha_formula
    )
    BEGIN
        THROW 50001, N'La fecha y hora del registro debe ser mayor a la fecha y hora de la formulación del Medicamento', 1;
    END;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'control',
        i.id,
        p.documento,
        CASE i.respuesta
            WHEN 'Se Realizo'    THEN 'DOSIS_APLICADA'
            WHEN 'No Se Realizo' THEN 'DOSIS_NO_REALIZADA'
            ELSE 'DOSIS_RECHAZADA'
        END,
        i.respuesta,
        (
            SELECT
                i.id, i.formula_id, i.lote, i.fecha_aplicacion, i.c_dosis,
                i.cantidad, i.respuesta, i.dosis_nota, i.observacion,
                i.responsable, i.turno_jornada
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i
    JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = i.formula_id
    JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
    JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id;
END;
GO

-- 4) Devoluciones D.Enf -> D.Inv (con bodega receptora)
CREATE OR ALTER TRIGGER dbo.TRG_INN_DEVOLUCIONES_AUD
ON dbo.INN_DEVOLUCIONES
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'devolucion',
        i.id,
        p.documento,
        CASE
            WHEN i.estado = 'Recibida en Inventario' THEN 'DEVOLUCION_INV'
            ELSE 'DEVOLUCION_ENF'
        END,
        i.estado,
        (
            SELECT
                i.id, i.formula_id, i.bodega_codigo, i.lote, i.cantidad,
                i.motivo, i.estado, i.turno_jornada, i.fecha_devolucion, i.fecha_recepcion
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i
    JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = i.formula_id
    JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
    JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id;
END;
GO

-- 5) Traslados entre bodegas (Central -> Ambulatoria / Hospitalaria / Urgencias)
CREATE OR ALTER TRIGGER dbo.TRG_INN_TRASLADOS_AUD
ON dbo.INN_TRASLADOS_BODEGA
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'traslado',
        i.id,
        NULL,
        'TRASLADO_BODEGA',
        i.estado,
        (
            SELECT
                i.id, i.numero_traslado, i.bodega_origen, i.bodega_destino,
                i.med_codigo, i.lote, i.cantidad, i.responsable, i.fecha_traslado
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i;
END;
GO

-- 6) Kardex de inventario (cada movimiento real de stock)
CREATE OR ALTER TRIGGER dbo.TRG_INN_KARDEX_AUD
ON dbo.INN_KARDEX_MOVIMIENTOS
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'kardex',
        CAST(i.id AS VARCHAR(60)),
        NULL,
        i.tipo_movimiento,
        CONCAT(i.bodega_codigo, ':', i.saldo_nuevo),
        (
            SELECT
                i.id, i.bodega_codigo, i.lote_id, i.med_codigo, i.tipo_movimiento,
                i.cantidad, i.saldo_anterior, i.saldo_nuevo, i.documento_ref,
                i.responsable, i.fecha_movimiento
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i;
END;
GO

-- 7) Turnos de dispensación (Digiturno)
CREATE OR ALTER TRIGGER dbo.TRG_DGT_TURNOS_AUD
ON dbo.DGT_TURNOS_DISPENSACION
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'turno',
        i.id,
        p.documento,
        CASE i.estado
            WHEN 'En Espera' THEN 'TURNO_EMITIDO'
            WHEN 'Llamado'   THEN 'TURNO_LLAMADO'
            WHEN 'Atendido'  THEN 'TURNO_ATENDIDO'
            ELSE 'TURNO_AUSENTE'
        END,
        i.estado,
        (
            SELECT
                i.id, i.codigo, i.categoria, i.prioridad, i.bodega_codigo,
                i.ventanilla, i.estado, i.turno_jornada, i.emitido_en, i.llamado_en, i.finalizado_en
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i
    JOIN dbo.ADN_INGRESOS a  ON a.id = i.ingreso_id
    JOIN dbo.GEN_PACIENTES p ON p.id = a.paciente_id;
END;
GO

-- 8) Actas de entrega de turno
CREATE OR ALTER TRIGGER dbo.TRG_DGT_ENTREGAS_AUD
ON dbo.DGT_ACTAS_ENTREGA_TURNO
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.AUD_EVENTOS_TRAZABILIDAD (entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json)
    SELECT
        'entrega_turno',
        i.id,
        NULL,
        'ENTREGA_TURNO',
        CONCAT('T', i.turno_sale, '->T', i.turno_entra),
        (
            SELECT
                i.id, i.turno_sale, i.turno_entra, i.responsable,
                i.pend_aplicar, i.pend_despachar, i.observacion, i.fecha_entrega
            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
        )
    FROM inserted i;
END;
GO
