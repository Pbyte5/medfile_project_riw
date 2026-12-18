-- =============================================================================
-- Migración Idempotente: Actualiza un DGW_Simulador ya creado al modelo realista
-- (INN_BODEGAS, ámbito ambulatorio/hospitalario/urgencias, Kardex, Traslados,
--  Notificaciones y contacto habeas data).
--
-- Seguro para ejecutar múltiples veces sobre la base que ya corre en Docker.
-- Después de este script, ejecuta 02_triggers_cdc.sql y 03_views_rbac.sql.
-- =============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE DGW_Simulador;
GO

-- 1) GEN_AREAS_SERVICIO.tipo_atencion
IF COL_LENGTH('dbo.GEN_AREAS_SERVICIO', 'tipo_atencion') IS NULL
BEGIN
    ALTER TABLE dbo.GEN_AREAS_SERVICIO
        ADD tipo_atencion VARCHAR(20) NOT NULL CONSTRAINT DF_AREAS_TIPO DEFAULT 'AMBULATORIO'
            CHECK (tipo_atencion IN ('AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS'));
END;
GO

UPDATE dbo.GEN_AREAS_SERVICIO SET tipo_atencion = 'AMBULATORIO'  WHERE codigo = '001';
UPDATE dbo.GEN_AREAS_SERVICIO SET tipo_atencion = 'URGENCIAS'    WHERE codigo = '002';
UPDATE dbo.GEN_AREAS_SERVICIO SET tipo_atencion = 'HOSPITALARIO' WHERE codigo = '003';
GO

-- 2) GEN_PACIENTES contacto + consentimiento Ley 1581
IF COL_LENGTH('dbo.GEN_PACIENTES', 'telefono_contacto') IS NULL
    ALTER TABLE dbo.GEN_PACIENTES ADD telefono_contacto VARCHAR(30) NULL;
IF COL_LENGTH('dbo.GEN_PACIENTES', 'correo_contacto') IS NULL
    ALTER TABLE dbo.GEN_PACIENTES ADD correo_contacto NVARCHAR(120) NULL;
IF COL_LENGTH('dbo.GEN_PACIENTES', 'acepta_notificaciones') IS NULL
    ALTER TABLE dbo.GEN_PACIENTES ADD acepta_notificaciones BIT NOT NULL CONSTRAINT DF_PAC_NOTIF DEFAULT 0;
GO

UPDATE dbo.GEN_PACIENTES SET telefono_contacto = COALESCE(telefono_contacto, '3000000001'), correo_contacto = COALESCE(correo_contacto, N'prueba.acctra@demo.local'),   acepta_notificaciones = 1 WHERE documento = '12345678';
UPDATE dbo.GEN_PACIENTES SET telefono_contacto = COALESCE(telefono_contacto, '3000000002'), correo_contacto = COALESCE(correo_contacto, N'mariana.salazar@demo.local'), acepta_notificaciones = 1 WHERE documento = '900112233';
UPDATE dbo.GEN_PACIENTES SET telefono_contacto = COALESCE(telefono_contacto, '3000000003'), correo_contacto = COALESCE(correo_contacto, N'carlos.mendoza@demo.local'),  acepta_notificaciones = 1 WHERE documento = '900445566';
UPDATE dbo.GEN_PACIENTES SET telefono_contacto = COALESCE(telefono_contacto, '3000000004'), correo_contacto = COALESCE(correo_contacto, N'laura.cardenas@demo.local'),  acepta_notificaciones = 0 WHERE documento = '900778899';
GO

-- 3) Tabla INN_BODEGAS
IF OBJECT_ID('dbo.INN_BODEGAS', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.INN_BODEGAS (
        codigo            VARCHAR(20)   NOT NULL PRIMARY KEY,
        nombre            NVARCHAR(140) NOT NULL,
        tipo_atencion     VARCHAR(20)   NOT NULL CHECK (tipo_atencion IN ('CENTRAL', 'AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS')),
        centro_codigo     VARCHAR(10)   NOT NULL REFERENCES dbo.GEN_CENTROS_ATENCION(codigo),
        permite_dispensar BIT           NOT NULL DEFAULT 1,
        activa            BIT           NOT NULL DEFAULT 1
    );
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.INN_BODEGAS WHERE codigo = 'BOD-CEN-01')
INSERT INTO dbo.INN_BODEGAS (codigo, nombre, tipo_atencion, centro_codigo, permite_dispensar) VALUES
    ('BOD-CEN-01', N'Almacén Central / Recepción Técnica',     'CENTRAL',      '001', 0),
    ('BOD-HOS-01', N'Farmacia Hospitalaria / Dosis Unitaria',  'HOSPITALARIO', '001', 1),
    ('BOD-AMB-01', N'Farmacia Ambulatoria / Consulta Externa', 'AMBULATORIO',  '002', 1),
    ('BOD-URG-01', N'Farmacia Satélite Urgencias',             'URGENCIAS',    '002', 1),
    ('BOD-AMB-03', N'Punto de Dispensación Norte',             'AMBULATORIO',  '003', 1);
GO

-- 4) INN_MEDICAMENTOS flags de seguridad
IF COL_LENGTH('dbo.INN_MEDICAMENTOS', 'requiere_cadena_frio') IS NULL
    ALTER TABLE dbo.INN_MEDICAMENTOS ADD requiere_cadena_frio BIT NOT NULL CONSTRAINT DF_MED_FRIO DEFAULT 0;
IF COL_LENGTH('dbo.INN_MEDICAMENTOS', 'es_alto_riesgo') IS NULL
    ALTER TABLE dbo.INN_MEDICAMENTOS ADD es_alto_riesgo BIT NOT NULL CONSTRAINT DF_MED_ALTO DEFAULT 0;
GO
UPDATE dbo.INN_MEDICAMENTOS SET es_alto_riesgo = 1 WHERE codigo = '1518011001012';
GO

-- 5) INN_LOTES_STOCK: agregar bodega_codigo + stock_minimo y actualizar UNIQUE
IF COL_LENGTH('dbo.INN_LOTES_STOCK', 'bodega_codigo') IS NULL
BEGIN
    ALTER TABLE dbo.INN_LOTES_STOCK ADD bodega_codigo VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
END;
IF COL_LENGTH('dbo.INN_LOTES_STOCK', 'stock_minimo') IS NULL
BEGIN
    ALTER TABLE dbo.INN_LOTES_STOCK ADD stock_minimo DECIMAL(10,3) NOT NULL CONSTRAINT DF_LOTE_MIN DEFAULT 15;
END;
GO

-- Asignar bodega a los lotes preexistentes según su uso clínico
UPDATE dbo.INN_LOTES_STOCK SET bodega_codigo = 'BOD-URG-01' WHERE bodega_codigo IS NULL AND id IN ('LOT-1', 'LOT-2', 'LOT-3', 'LOT-6', 'LOT-11');
UPDATE dbo.INN_LOTES_STOCK SET bodega_codigo = 'BOD-HOS-01' WHERE bodega_codigo IS NULL AND id IN ('LOT-4', 'LOT-5', 'LOT-10');
UPDATE dbo.INN_LOTES_STOCK SET bodega_codigo = 'BOD-AMB-01' WHERE bodega_codigo IS NULL AND id IN ('LOT-7', 'LOT-8', 'LOT-9');
UPDATE dbo.INN_LOTES_STOCK SET bodega_codigo = 'BOD-CEN-01' WHERE bodega_codigo IS NULL;
GO

IF EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_INN_LOTES_MED_LOTE')
    ALTER TABLE dbo.INN_LOTES_STOCK DROP CONSTRAINT UQ_INN_LOTES_MED_LOTE;
GO

ALTER TABLE dbo.INN_LOTES_STOCK ALTER COLUMN bodega_codigo VARCHAR(20) NOT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.key_constraints WHERE name = 'UQ_INN_LOTES_BOD_MED_LOTE')
    ALTER TABLE dbo.INN_LOTES_STOCK ADD CONSTRAINT UQ_INN_LOTES_BOD_MED_LOTE UNIQUE (bodega_codigo, med_codigo, lote);
GO

-- Lotes adicionales en Almacén Central / Hospitalaria / Punto Norte (si no existen)
IF NOT EXISTS (SELECT 1 FROM dbo.INN_LOTES_STOCK WHERE id = 'LOT-12')
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES ('LOT-12', 'BOD-HOS-01', '1518011001012', 'SSN-445', '2027-05-15', 50, 20);
IF NOT EXISTS (SELECT 1 FROM dbo.INN_LOTES_STOCK WHERE id = 'LOT-13')
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES ('LOT-13', 'BOD-CEN-01', '1518011000733', 'LOS-908', '2027-12-01', 300, 60);
IF NOT EXISTS (SELECT 1 FROM dbo.INN_LOTES_STOCK WHERE id = 'LOT-14')
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES ('LOT-14', 'BOD-CEN-01', '1518011000409', '24C112',  '2028-04-10', 500, 100);
IF NOT EXISTS (SELECT 1 FROM dbo.INN_LOTES_STOCK WHERE id = 'LOT-15')
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES ('LOT-15', 'BOD-CEN-01', '1518011001012', 'SSN-445', '2027-05-15', 180, 40);
IF NOT EXISTS (SELECT 1 FROM dbo.INN_LOTES_STOCK WHERE id = 'LOT-16')
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES ('LOT-16', 'BOD-AMB-03', '1518011000845', 'MET-512', '2028-01-18', 60, 20);
-- Simular agotado en ventanilla ambulatoria para Losartán (disponible en Central para traslado)
UPDATE dbo.INN_LOTES_STOCK SET stock = 0, stock_minimo = 30 WHERE id = 'LOT-7' AND bodega_codigo = 'BOD-AMB-01';
GO

-- 6) HCN_FORMULAS_MEDICAS: ámbito + bodega dispensación
IF COL_LENGTH('dbo.HCN_FORMULAS_MEDICAS', 'ambito_atencion') IS NULL
    ALTER TABLE dbo.HCN_FORMULAS_MEDICAS ADD ambito_atencion VARCHAR(20) NOT NULL CONSTRAINT DF_FORM_AMB DEFAULT 'URGENCIAS'
        CHECK (ambito_atencion IN ('AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS'));
IF COL_LENGTH('dbo.HCN_FORMULAS_MEDICAS', 'bodega_dispensacion') IS NULL
    ALTER TABLE dbo.HCN_FORMULAS_MEDICAS ADD bodega_dispensacion VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
GO

UPDATE f
SET f.ambito_atencion = ar.tipo_atencion,
    f.bodega_dispensacion = CASE ar.tipo_atencion
        WHEN 'AMBULATORIO'  THEN 'BOD-AMB-01'
        WHEN 'HOSPITALARIO' THEN 'BOD-HOS-01'
        ELSE 'BOD-URG-01'
    END
FROM dbo.HCN_FORMULAS_MEDICAS f
JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = f.area_codigo
WHERE f.bodega_dispensacion IS NULL;
GO

-- 7) DGT_TURNOS_DISPENSACION, INN_SUMINISTROS, INN_DEVOLUCIONES, INN_SOLICITUDES_INSUMO
IF COL_LENGTH('dbo.DGT_TURNOS_DISPENSACION', 'bodega_codigo') IS NULL
    ALTER TABLE dbo.DGT_TURNOS_DISPENSACION ADD bodega_codigo VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
GO
UPDATE dbo.DGT_TURNOS_DISPENSACION SET bodega_codigo = CASE WHEN categoria = 'P' THEN 'BOD-AMB-01' ELSE 'BOD-URG-01' END WHERE bodega_codigo IS NULL;
GO

IF COL_LENGTH('dbo.INN_SUMINISTROS', 'bodega_codigo') IS NULL
    ALTER TABLE dbo.INN_SUMINISTROS ADD bodega_codigo VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
GO
UPDATE s
SET s.bodega_codigo = l.bodega_codigo
FROM dbo.INN_SUMINISTROS s
JOIN dbo.INN_LOTES_STOCK l ON l.id = s.lote_id
WHERE s.bodega_codigo IS NULL;
GO
ALTER TABLE dbo.INN_SUMINISTROS ALTER COLUMN bodega_codigo VARCHAR(20) NOT NULL;
GO

IF COL_LENGTH('dbo.INN_DEVOLUCIONES', 'bodega_codigo') IS NULL
    ALTER TABLE dbo.INN_DEVOLUCIONES ADD bodega_codigo VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
IF COL_LENGTH('dbo.INN_DEVOLUCIONES', 'motivo') IS NULL
    ALTER TABLE dbo.INN_DEVOLUCIONES ADD motivo NVARCHAR(250) NULL;
GO
UPDATE dbo.INN_DEVOLUCIONES SET bodega_codigo = 'BOD-URG-01' WHERE bodega_codigo IS NULL;
GO
ALTER TABLE dbo.INN_DEVOLUCIONES ALTER COLUMN bodega_codigo VARCHAR(20) NOT NULL;
GO

IF COL_LENGTH('dbo.INN_SOLICITUDES_INSUMO', 'bodega_codigo') IS NULL
    ALTER TABLE dbo.INN_SOLICITUDES_INSUMO ADD bodega_codigo VARCHAR(20) NULL REFERENCES dbo.INN_BODEGAS(codigo);
GO

-- 8) Nuevas tablas: INN_TRASLADOS_BODEGA, INN_KARDEX_MOVIMIENTOS, NOT_AVISOS_PACIENTE
IF OBJECT_ID('dbo.INN_TRASLADOS_BODEGA', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.INN_TRASLADOS_BODEGA (
        id              VARCHAR(40)   NOT NULL PRIMARY KEY,
        numero_traslado VARCHAR(25)   NOT NULL UNIQUE,
        bodega_origen   VARCHAR(20)   NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
        bodega_destino  VARCHAR(20)   NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
        med_codigo      VARCHAR(20)   NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
        lote            VARCHAR(40)   NOT NULL,
        cantidad        DECIMAL(10,3) NOT NULL CHECK (cantidad > 0),
        estado          VARCHAR(20)   NOT NULL DEFAULT 'Recibido' CHECK (estado IN ('Solicitado', 'En tránsito', 'Recibido')),
        responsable     NVARCHAR(80)  NOT NULL,
        observacion     NVARCHAR(300) NULL,
        fecha_traslado  DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
        CONSTRAINT CK_INN_TRASLADO_BOD_DISTINTAS CHECK (bodega_origen <> bodega_destino)
    );
END;
GO

IF OBJECT_ID('dbo.INN_KARDEX_MOVIMIENTOS', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.INN_KARDEX_MOVIMIENTOS (
        id               BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        bodega_codigo    VARCHAR(20)   NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
        lote_id          VARCHAR(20)   NOT NULL REFERENCES dbo.INN_LOTES_STOCK(id),
        med_codigo       VARCHAR(20)   NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
        tipo_movimiento  VARCHAR(30)   NOT NULL CHECK (tipo_movimiento IN (
                            'SALDO_INICIAL', 'COMPRA_ENTRADA', 'TRASLADO_SALIDA',
                            'TRASLADO_ENTRADA', 'SALIDA_DISPENSACION', 'DEVOLUCION_INGRESO', 'AJUSTE'
                         )),
        cantidad         DECIMAL(10,3) NOT NULL,
        saldo_anterior   DECIMAL(10,3) NOT NULL,
        saldo_nuevo      DECIMAL(10,3) NOT NULL,
        documento_ref    VARCHAR(40)   NULL,
        responsable      NVARCHAR(80)  NOT NULL,
        fecha_movimiento DATETIME2     NOT NULL DEFAULT SYSDATETIME()
    );
    CREATE INDEX IX_INN_KARDEX_BOD_MED ON dbo.INN_KARDEX_MOVIMIENTOS(bodega_codigo, med_codigo, fecha_movimiento DESC);
END;
GO

IF OBJECT_ID('dbo.NOT_AVISOS_PACIENTE', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.NOT_AVISOS_PACIENTE (
        id          BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        evento_seq  BIGINT        NULL,
        documento   VARCHAR(25)   NOT NULL,
        formula_id  VARCHAR(40)   NULL REFERENCES dbo.HCN_FORMULAS_MEDICAS(id),
        canal       VARCHAR(20)   NOT NULL CHECK (canal IN ('WHATSAPP', 'SMS', 'CORREO', 'PUSH')),
        tipo_aviso  VARCHAR(30)   NOT NULL CHECK (tipo_aviso IN ('LISTO_RECLAMAR', 'DISPONIBLE_PARCIAL', 'PROX_VENCIMIENTO', 'TURNO_LLAMADO')),
        mensaje     NVARCHAR(500) NOT NULL,
        estado      VARCHAR(30)   NOT NULL DEFAULT 'PENDIENTE'
                    CHECK (estado IN ('PENDIENTE', 'ENVIADO', 'OMITIDO_SIN_CONSENTIMIENTO', 'ERROR')),
        creado_en   DATETIME2     NOT NULL DEFAULT SYSDATETIME(),
        enviado_en  DATETIME2     NULL
    );
    CREATE INDEX IX_NOT_AVISOS_DOC ON dbo.NOT_AVISOS_PACIENTE(documento, tipo_aviso, creado_en DESC);
END;
GO

-- Poblar movimientos iniciales de traslado, Kardex y avisos si aún no existen
IF NOT EXISTS (SELECT 1 FROM dbo.INN_TRASLADOS_BODEGA WHERE id = 'TR-1')
    INSERT INTO dbo.INN_TRASLADOS_BODEGA (id, numero_traslado, bodega_origen, bodega_destino, med_codigo, lote, cantidad, estado, responsable, observacion, fecha_traslado)
    VALUES ('TR-1', 'TRAS-000101', 'BOD-CEN-01', 'BOD-URG-01', '1518011001012', 'SSN-445', 34, 'Recibido', N'FARMACIA CENTRAL', N'Reposición satélite urgencias', '2024-09-16T06:45:00');
GO

IF NOT EXISTS (SELECT 1 FROM dbo.INN_KARDEX_MOVIMIENTOS)
    INSERT INTO dbo.INN_KARDEX_MOVIMIENTOS (bodega_codigo, lote_id, med_codigo, tipo_movimiento, cantidad, saldo_anterior, saldo_nuevo, documento_ref, responsable, fecha_movimiento) VALUES
        ('BOD-CEN-01', 'LOT-15', '1518011001012', 'SALDO_INICIAL',       214, 0,   214, 'INV-INI-2024',   N'ALMACEN CENTRAL',  '2024-09-16T06:00:00'),
        ('BOD-CEN-01', 'LOT-15', '1518011001012', 'TRASLADO_SALIDA',     -34, 214, 180, 'TRAS-000101',    N'FARMACIA CENTRAL', '2024-09-16T06:45:00'),
        ('BOD-URG-01', 'LOT-11', '1518011001012', 'TRASLADO_ENTRADA',     34, 0,   34,  'TRAS-000101',    N'FARMACIA CENTRAL', '2024-09-16T06:45:00'),
        ('BOD-URG-01', 'LOT-1',  '1518011000001', 'SALDO_INICIAL',        25, 0,   25,  'INV-INI-2024',   N'FARMACIA CENTRAL', '2024-09-16T06:00:00'),
        ('BOD-URG-01', 'LOT-1',  '1518011000001', 'SALIDA_DISPENSACION',  -1, 25,  24,  '00000004003422', N'FARMACIA CENTRAL', '2024-09-16T17:20:00'),
        ('BOD-URG-01', 'LOT-3',  '1518011000409', 'SALDO_INICIAL',       123, 0,   123, 'INV-INI-2024',   N'FARMACIA CENTRAL', '2024-09-16T06:00:00'),
        ('BOD-URG-01', 'LOT-3',  '1518011000409', 'SALIDA_DISPENSACION',  -3, 123, 120, '00000004003422', N'FARMACIA CENTRAL', '2024-09-16T17:20:00'),
        ('BOD-HOS-01', 'LOT-5',  '1518011000512', 'SALDO_INICIAL',        66, 0,   66,  'INV-INI-2024',   N'FARMACIA CENTRAL', '2024-09-16T06:00:00'),
        ('BOD-HOS-01', 'LOT-5',  '1518011000512', 'SALIDA_DISPENSACION',  -6, 66,  60,  '00000004003423', N'FARMACIA CENTRAL', '2024-09-16T11:18:00');
GO

IF NOT EXISTS (SELECT 1 FROM dbo.NOT_AVISOS_PACIENTE)
    INSERT INTO dbo.NOT_AVISOS_PACIENTE (evento_seq, documento, formula_id, canal, tipo_aviso, mensaje, estado, enviado_en) VALUES
        (NULL, '12345678',  'RX-003', 'WHATSAPP', 'LISTO_RECLAMAR', N'Su fórmula Cloruro de Sodio 0.9% (Folio 128) está disponible en Farmacia Satélite Urgencias.', 'PENDIENTE', NULL),
        (NULL, '900778899', 'RX-006', 'SMS',      'LISTO_RECLAMAR', N'Sin autorización de contacto (Ley 1581).', 'OMITIDO_SIN_CONSENTIMIENTO', NULL);
GO

PRINT N'Upgrade realista completado. Ejecute ahora 02_triggers_cdc.sql y 03_views_rbac.sql.';
GO
