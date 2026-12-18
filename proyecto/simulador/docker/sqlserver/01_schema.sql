-- =============================================================================
-- Dinámica Gerencial (DGW) — Esquema SQL Server 2022 (Modelo Hospitalario Real)
-- =============================================================================
-- Nomenclatura inspirada en los módulos de DGW (equivalente académico, no
-- corresponde al esquema propietario interno de SYAC):
--   GEN_ = Generales / Sedes / Pacientes / Seguridad
--   ADN_ = Admisiones (ingresos abiertos y ámbito de atención)
--   HCN_ = Historia Clínica y Registro de Enfermería
--   INN_ = Inventarios y Farmacia (bodegas separadas, lotes FEFO, kardex,
--          traslados, suministros y devoluciones)
--   DGT_ = Digiturno y Entrega de Turno
--   NOT_ = Notificaciones al Paciente (control de envío sin duplicados)
--   AUD_ = Auditoría / CDC incremental (vista de lectura)
-- =============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'DGW_Simulador') IS NULL
BEGIN
    CREATE DATABASE DGW_Simulador COLLATE Modern_Spanish_CI_AS;
END;
GO

USE DGW_Simulador;
GO

IF SCHEMA_ID(N'api_vistas') IS NULL
BEGIN
    EXEC(N'CREATE SCHEMA api_vistas AUTHORIZATION dbo;');
END;
GO

-- =============================================================================
-- 1. GENERALES (GEN_)
-- =============================================================================

CREATE TABLE dbo.GEN_EPS (
    id              VARCHAR(20)     NOT NULL PRIMARY KEY,
    nombre          NVARCHAR(120)   NOT NULL,
    activa          BIT             NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.GEN_CENTROS_ATENCION (
    codigo          VARCHAR(10)     NOT NULL PRIMARY KEY,
    nombre          NVARCHAR(160)   NOT NULL,
    ciudad          NVARCHAR(80)    NOT NULL DEFAULT N'Bogotá',
    activo          BIT             NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.GEN_AREAS_SERVICIO (
    codigo          VARCHAR(10)     NOT NULL PRIMARY KEY,
    nombre          NVARCHAR(80)    NOT NULL,
    tipo_atencion   VARCHAR(20)     NOT NULL DEFAULT 'AMBULATORIO'
                    CHECK (tipo_atencion IN ('AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS')),
    activa          BIT             NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.GEN_TURNOS_JORNADA (
    turno_numero    TINYINT         NOT NULL PRIMARY KEY CHECK (turno_numero IN (1, 2, 3)),
    nombre          NVARCHAR(40)    NOT NULL,
    hora_inicio     VARCHAR(5)      NOT NULL,
    hora_fin        VARCHAR(5)      NOT NULL
);
GO

CREATE TABLE dbo.GEN_USUARIOS (
    usuario         VARCHAR(40)     NOT NULL PRIMARY KEY,
    nombre_completo NVARCHAR(120)   NOT NULL,
    rol             VARCHAR(30)     NOT NULL CHECK (rol IN ('Enfermería', 'Farmacia', 'Médico', 'Coordinador')),
    activo          BIT             NOT NULL DEFAULT 1,
    creado_en       DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

CREATE TABLE dbo.GEN_PACIENTES (
    id                    INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    tipo_doc              NVARCHAR(40)      NOT NULL DEFAULT N'Cédula de ciudadanía',
    documento             VARCHAR(25)       NOT NULL UNIQUE,
    nombre1               NVARCHAR(60)      NOT NULL,
    nombre2               NVARCHAR(60)      NULL,
    apellido1             NVARCHAR(60)      NOT NULL,
    apellido2             NVARCHAR(60)      NULL,
    nombre_completo       NVARCHAR(200)     NOT NULL,
    edad_texto            NVARCHAR(60)      NULL,
    sexo                  NVARCHAR(20)      NULL,
    estado_civil          NVARCHAR(30)      NULL,
    eps_id                VARCHAR(20)       NULL REFERENCES dbo.GEN_EPS(id),
    telefono_contacto     VARCHAR(30)       NULL,
    correo_contacto       NVARCHAR(120)     NULL,
    acepta_notificaciones BIT               NOT NULL DEFAULT 0, -- Ley 1581 (consentimiento)
    peso_kg               DECIMAL(6,2)      NULL,
    talla_cm              DECIMAL(6,2)      NULL,
    alertas_json          NVARCHAR(MAX)     NOT NULL DEFAULT N'[]'
);
GO

-- =============================================================================
-- 2. ADMISIONES (ADN_)
-- =============================================================================

CREATE TABLE dbo.ADN_INGRESOS (
    id              VARCHAR(30)     NOT NULL PRIMARY KEY,
    numero          VARCHAR(20)     NOT NULL UNIQUE,
    paciente_id     INT             NOT NULL REFERENCES dbo.GEN_PACIENTES(id),
    centro_codigo   VARCHAR(10)     NOT NULL REFERENCES dbo.GEN_CENTROS_ATENCION(codigo),
    area_codigo     VARCHAR(10)     NOT NULL REFERENCES dbo.GEN_AREAS_SERVICIO(codigo),
    tipo_ingreso    NVARCHAR(40)    NOT NULL,
    cama            VARCHAR(20)     NULL,
    fecha_ingreso   DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    estado          VARCHAR(20)     NOT NULL DEFAULT 'Registrado' CHECK (estado IN ('Registrado', 'En atención', 'Egresado')),
    origen          VARCHAR(15)     NOT NULL DEFAULT 'demo',
    row_ver         ROWVERSION      NOT NULL
);
CREATE INDEX IX_ADN_INGRESOS_ESTADO ON dbo.ADN_INGRESOS(estado, area_codigo);
GO

-- =============================================================================
-- 3. INVENTARIOS Y FARMACIA (INN_) — Bodegas, Catálogo y Lotes por Bodega
-- =============================================================================

CREATE TABLE dbo.INN_BODEGAS (
    codigo          VARCHAR(20)     NOT NULL PRIMARY KEY,
    nombre          NVARCHAR(140)   NOT NULL,
    tipo_atencion   VARCHAR(20)     NOT NULL CHECK (tipo_atencion IN ('CENTRAL', 'AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS')),
    centro_codigo   VARCHAR(10)     NOT NULL REFERENCES dbo.GEN_CENTROS_ATENCION(codigo),
    permite_dispensar BIT           NOT NULL DEFAULT 1, -- 0 en Almacén Central (solo surte/traslada)
    activa          BIT             NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.INN_MEDICAMENTOS (
    codigo              VARCHAR(20)     NOT NULL PRIMARY KEY,
    cum                 VARCHAR(25)     NOT NULL,
    nombre              NVARCHAR(180)   NOT NULL,
    unidad_dosis        DECIMAL(10,2)   NOT NULL CHECK (unidad_dosis > 0),
    unidad_medida       VARCHAR(30)     NOT NULL,
    dosis_defecto       DECIMAL(10,2)   NOT NULL,
    via_defecto         VARCHAR(30)     NOT NULL,
    calc_modo           VARCHAR(15)     NOT NULL CHECK (calc_modo IN ('fraccion', 'unidad')),
    requiere_cadena_frio BIT            NOT NULL DEFAULT 0,
    es_alto_riesgo      BIT             NOT NULL DEFAULT 0,
    activo              BIT             NOT NULL DEFAULT 1
);
GO

CREATE TABLE dbo.INN_LOTES_STOCK (
    id              VARCHAR(20)     NOT NULL PRIMARY KEY,
    bodega_codigo   VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    med_codigo      VARCHAR(20)     NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
    lote            VARCHAR(40)     NOT NULL,
    fecha_vence     DATE            NOT NULL,
    stock           DECIMAL(10,3)   NOT NULL CHECK (stock >= 0),
    stock_minimo    DECIMAL(10,3)   NOT NULL DEFAULT 15,
    CONSTRAINT UQ_INN_LOTES_BOD_MED_LOTE UNIQUE (bodega_codigo, med_codigo, lote)
);
CREATE INDEX IX_INN_LOTES_FEFO ON dbo.INN_LOTES_STOCK(bodega_codigo, med_codigo, fecha_vence);
GO

-- =============================================================================
-- 4. HISTORIA CLÍNICA Y ENFERMERÍA (HCN_)
-- =============================================================================

CREATE TABLE dbo.HCN_SIGNOS_VITALES (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ingreso_id      VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    tipo            NVARCHAR(50)    NOT NULL,
    valor           NVARCHAR(40)    NOT NULL,
    valor_min       NVARCHAR(20)    NULL,
    valor_max       NVARCHAR(20)    NULL,
    fecha_registro  DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

CREATE TABLE dbo.HCN_LIQUIDOS (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ingreso_id      VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    tipo            VARCHAR(20)     NOT NULL CHECK (tipo IN ('Administrado', 'Eliminado')),
    nombre          NVARCHAR(120)   NOT NULL,
    cantidad_ml     DECIMAL(10,2)   NOT NULL CHECK (cantidad_ml > 0),
    fecha_registro  DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

CREATE TABLE dbo.HCN_NOTAS_ENFERMERIA (
    id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    ingreso_id      VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    turno_jornada   TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    autor           VARCHAR(60)     NOT NULL,
    texto           NVARCHAR(MAX)   NOT NULL,
    fecha_registro  DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

CREATE TABLE dbo.HCN_FORMULAS_MEDICAS (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    ingreso_id          VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    med_codigo          VARCHAR(20)     NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
    folio               VARCHAR(20)     NOT NULL,
    area_codigo         VARCHAR(10)     NOT NULL REFERENCES dbo.GEN_AREAS_SERVICIO(codigo),
    ambito_atencion     VARCHAR(20)     NOT NULL DEFAULT 'URGENCIAS'
                        CHECK (ambito_atencion IN ('AMBULATORIO', 'HOSPITALARIO', 'URGENCIAS')),
    bodega_dispensacion VARCHAR(20)     NULL REFERENCES dbo.INN_BODEGAS(codigo),
    cie10               NVARCHAR(120)   NULL,
    formulado_por       NVARCHAR(100)   NOT NULL,
    dosis               DECIMAL(10,2)   NOT NULL CHECK (dosis > 0),
    unidad_medida       VARCHAR(30)     NOT NULL,
    via                 VARCHAR(30)     NOT NULL,
    frecuencia_horas    INT             NOT NULL CHECK (frecuencia_horas > 0),
    duracion_horas      INT             NOT NULL CHECK (duracion_horas > 0),
    unidad_dosis        DECIMAL(10,2)   NOT NULL CHECK (unidad_dosis > 0),
    calc_modo           VARCHAR(15)     NOT NULL CHECK (calc_modo IN ('fraccion', 'unidad')),
    solicitada          DECIMAL(10,3)   NOT NULL CHECK (solicitada > 0),
    despachada          DECIMAL(10,3)   NOT NULL DEFAULT 0 CHECK (despachada >= 0),
    aplicada            DECIMAL(10,3)   NOT NULL DEFAULT 0 CHECK (aplicada >= 0),
    dev_enf             DECIMAL(10,3)   NOT NULL DEFAULT 0 CHECK (dev_enf >= 0),
    dev_inv             DECIMAL(10,3)   NOT NULL DEFAULT 0 CHECK (dev_inv >= 0),
    estado_formula      VARCHAR(20)     NOT NULL DEFAULT 'Activa' CHECK (estado_formula IN ('Activa', 'Finalizada', 'Vencida')),
    indicaciones        NVARCHAR(400)   NULL,
    fecha_formula       DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    fecha_vencimiento   DATETIME2       NOT NULL,
    prox_aplicacion     DATETIME2       NOT NULL,
    fecha_finalizacion  DATETIME2       NULL,
    origen              VARCHAR(15)     NOT NULL DEFAULT 'demo',
    updated_at          DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    row_ver             ROWVERSION      NOT NULL
);
CREATE INDEX IX_HCN_FORMULAS_INGRESO ON dbo.HCN_FORMULAS_MEDICAS(ingreso_id, estado_formula);
CREATE INDEX IX_HCN_FORMULAS_COLA_DESP ON dbo.HCN_FORMULAS_MEDICAS(estado_formula, despachada, bodega_dispensacion);
GO

CREATE TABLE dbo.HCN_CONTROLES_MEDICAMENTO (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    formula_id          VARCHAR(40)     NOT NULL REFERENCES dbo.HCN_FORMULAS_MEDICAS(id),
    lote                VARCHAR(40)     NOT NULL,
    fecha_aplicacion    DATETIME2       NOT NULL,
    c_dosis             DECIMAL(10,2)   NOT NULL CHECK (c_dosis >= 0),
    cantidad            DECIMAL(10,3)   NOT NULL CHECK (cantidad >= 0),
    respuesta           VARCHAR(20)     NOT NULL CHECK (respuesta IN ('Se Realizo', 'No Se Realizo', 'Rechazo')),
    dosis_nota          NVARCHAR(300)   NULL,
    observacion         NVARCHAR(500)   NULL,
    responsable         NVARCHAR(80)    NOT NULL,
    turno_jornada       TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    creado_en           DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
CREATE INDEX IX_HCN_CONTROLES_FORMULA ON dbo.HCN_CONTROLES_MEDICAMENTO(formula_id, fecha_aplicacion DESC);
GO

-- =============================================================================
-- 5. DIGITURNO Y ENTREGA DE TURNO (DGT_)
-- =============================================================================

CREATE TABLE dbo.DGT_TURNOS_DISPENSACION (
    id              VARCHAR(40)     NOT NULL PRIMARY KEY,
    codigo          VARCHAR(15)     NOT NULL UNIQUE,
    categoria       CHAR(1)         NOT NULL CHECK (categoria IN ('U', 'P', 'F', 'C', 'D')),
    prioridad       TINYINT         NOT NULL CHECK (prioridad BETWEEN 1 AND 5),
    ingreso_id      VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    bodega_codigo   VARCHAR(20)     NULL REFERENCES dbo.INN_BODEGAS(codigo),
    observacion     NVARCHAR(250)   NULL,
    estado          VARCHAR(20)     NOT NULL DEFAULT 'En Espera' CHECK (estado IN ('En Espera', 'Llamado', 'Atendido', 'Ausente')),
    ventanilla      NVARCHAR(40)    NULL,
    turno_jornada   TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    emitido_en      DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    llamado_en      DATETIME2       NULL,
    finalizado_en   DATETIME2       NULL,
    row_ver         ROWVERSION      NOT NULL
);
CREATE INDEX IX_DGT_TURNOS_ESTADO ON dbo.DGT_TURNOS_DISPENSACION(estado, prioridad, emitido_en);
GO

CREATE TABLE dbo.DGT_ACTAS_ENTREGA_TURNO (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    turno_sale          TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    turno_entra         TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    responsable         NVARCHAR(80)    NOT NULL,
    pend_aplicar        INT             NOT NULL DEFAULT 0,
    pend_despachar      INT             NOT NULL DEFAULT 0,
    observacion         NVARCHAR(500)   NULL,
    fecha_entrega       DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

-- =============================================================================
-- 6. FARMACIA — SUMINISTROS, TRASLADOS, KARDEX, DEVOLUCIONES Y SOLICITUDES
-- =============================================================================

CREATE TABLE dbo.INN_TRASLADOS_BODEGA (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    numero_traslado     VARCHAR(25)     NOT NULL UNIQUE,
    bodega_origen       VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    bodega_destino      VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    med_codigo          VARCHAR(20)     NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
    lote                VARCHAR(40)     NOT NULL,
    cantidad            DECIMAL(10,3)   NOT NULL CHECK (cantidad > 0),
    estado              VARCHAR(20)     NOT NULL DEFAULT 'Recibido' CHECK (estado IN ('Solicitado', 'En tránsito', 'Recibido')),
    responsable         NVARCHAR(80)    NOT NULL,
    observacion         NVARCHAR(300)   NULL,
    fecha_traslado      DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    CONSTRAINT CK_INN_TRASLADO_BOD_DISTINTAS CHECK (bodega_origen <> bodega_destino)
);
GO

CREATE TABLE dbo.INN_SUMINISTROS (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    numero_suministro   VARCHAR(20)     NOT NULL,
    formula_id          VARCHAR(40)     NOT NULL REFERENCES dbo.HCN_FORMULAS_MEDICAS(id),
    bodega_codigo       VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    lote_id             VARCHAR(20)     NOT NULL REFERENCES dbo.INN_LOTES_STOCK(id),
    turno_id            VARCHAR(40)     NULL REFERENCES dbo.DGT_TURNOS_DISPENSACION(id),
    cantidad            DECIMAL(10,3)   NOT NULL CHECK (cantidad > 0),
    responsable         NVARCHAR(80)    NOT NULL,
    turno_jornada       TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    fecha_despacho      DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
CREATE INDEX IX_INN_SUMINISTROS_FORMULA ON dbo.INN_SUMINISTROS(formula_id);
CREATE INDEX IX_INN_SUMINISTROS_BODEGA  ON dbo.INN_SUMINISTROS(bodega_codigo, fecha_despacho DESC);
GO

CREATE TABLE dbo.INN_DEVOLUCIONES (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    formula_id          VARCHAR(40)     NOT NULL REFERENCES dbo.HCN_FORMULAS_MEDICAS(id),
    bodega_codigo       VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    lote                VARCHAR(40)     NOT NULL,
    cantidad            DECIMAL(10,3)   NOT NULL CHECK (cantidad > 0),
    motivo              NVARCHAR(250)   NULL,
    estado              VARCHAR(30)     NOT NULL DEFAULT 'Pendiente Farmacia'
                        CHECK (estado IN ('Pendiente Farmacia', 'Recibida en Inventario')),
    turno_jornada       TINYINT         NOT NULL REFERENCES dbo.GEN_TURNOS_JORNADA(turno_numero),
    fecha_devolucion    DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    fecha_recepcion     DATETIME2       NULL
);
GO

CREATE TABLE dbo.INN_SOLICITUDES_INSUMO (
    id                  VARCHAR(40)     NOT NULL PRIMARY KEY,
    ingreso_id          VARCHAR(30)     NOT NULL REFERENCES dbo.ADN_INGRESOS(id),
    bodega_codigo       VARCHAR(20)     NULL REFERENCES dbo.INN_BODEGAS(codigo),
    med_codigo          VARCHAR(20)     NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
    cantidad            DECIMAL(10,3)   NOT NULL CHECK (cantidad > 0),
    prioridad           VARCHAR(15)     NOT NULL DEFAULT 'Normal' CHECK (prioridad IN ('Normal', 'Urgente')),
    estado              VARCHAR(30)     NOT NULL DEFAULT 'Enviada a Farmacia',
    observacion         NVARCHAR(300)   NULL,
    fecha_solicitud     DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
GO

-- Libro Kardex inmutable: todo movimiento real de stock por bodega y lote
CREATE TABLE dbo.INN_KARDEX_MOVIMIENTOS (
    id                  BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    bodega_codigo       VARCHAR(20)     NOT NULL REFERENCES dbo.INN_BODEGAS(codigo),
    lote_id             VARCHAR(20)     NOT NULL REFERENCES dbo.INN_LOTES_STOCK(id),
    med_codigo          VARCHAR(20)     NOT NULL REFERENCES dbo.INN_MEDICAMENTOS(codigo),
    tipo_movimiento     VARCHAR(30)     NOT NULL CHECK (tipo_movimiento IN (
                            'SALDO_INICIAL', 'COMPRA_ENTRADA', 'TRASLADO_SALIDA',
                            'TRASLADO_ENTRADA', 'SALIDA_DISPENSACION', 'DEVOLUCION_INGRESO', 'AJUSTE'
                        )),
    cantidad            DECIMAL(10,3)   NOT NULL,
    saldo_anterior      DECIMAL(10,3)   NOT NULL,
    saldo_nuevo         DECIMAL(10,3)   NOT NULL,
    documento_ref       VARCHAR(40)     NULL,
    responsable         NVARCHAR(80)    NOT NULL,
    fecha_movimiento    DATETIME2       NOT NULL DEFAULT SYSDATETIME()
);
CREATE INDEX IX_INN_KARDEX_BOD_MED ON dbo.INN_KARDEX_MOVIMIENTOS(bodega_codigo, med_codigo, fecha_movimiento DESC);
GO

-- =============================================================================
-- 7. NOTIFICACIONES AL PACIENTE (control sin duplicados)
-- =============================================================================

CREATE TABLE dbo.NOT_AVISOS_PACIENTE (
    id                  BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    evento_seq          BIGINT          NULL,
    documento           VARCHAR(25)     NOT NULL,
    formula_id          VARCHAR(40)     NULL REFERENCES dbo.HCN_FORMULAS_MEDICAS(id),
    canal               VARCHAR(20)     NOT NULL CHECK (canal IN ('WHATSAPP', 'SMS', 'CORREO', 'PUSH')),
    tipo_aviso          VARCHAR(30)     NOT NULL CHECK (tipo_aviso IN ('LISTO_RECLAMAR', 'DISPONIBLE_PARCIAL', 'PROX_VENCIMIENTO', 'TURNO_LLAMADO')),
    mensaje             NVARCHAR(500)   NOT NULL,
    estado              VARCHAR(30)     NOT NULL DEFAULT 'PENDIENTE'
                        CHECK (estado IN ('PENDIENTE', 'ENVIADO', 'OMITIDO_SIN_CONSENTIMIENTO', 'ERROR')),
    creado_en           DATETIME2       NOT NULL DEFAULT SYSDATETIME(),
    enviado_en          DATETIME2       NULL
);
CREATE INDEX IX_NOT_AVISOS_DOC ON dbo.NOT_AVISOS_PACIENTE(documento, tipo_aviso, creado_en DESC);
GO

-- =============================================================================
-- 8. AUDITORÍA / BITÁCORA INCREMENTAL DE CAMBIOS (CDC simplificado)
-- =============================================================================

CREATE TABLE dbo.AUD_EVENTOS_TRAZABILIDAD (
    seq             BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    entidad         VARCHAR(30)     NOT NULL,
    entidad_id      VARCHAR(60)     NOT NULL,
    documento       VARCHAR(25)     NULL,
    tipo_evento     VARCHAR(40)     NOT NULL,
    estado_nuevo    VARCHAR(40)     NOT NULL,
    payload_json    NVARCHAR(MAX)   NOT NULL,
    ocurrido_en     DATETIME2       NOT NULL DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_AUD_EVENTOS_ENTIDAD ON dbo.AUD_EVENTOS_TRAZABILIDAD(entidad, ocurrido_en DESC);
GO
