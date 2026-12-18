-- =============================================================================
-- Dinámica Gerencial (DGW) — Datos Ficticios Iniciales Realistas (Seed)
-- =============================================================================
-- Incluye 5 bodegas reales (Central, Ambulatoria, Hospitalaria, Urgencias,
-- Punto Norte), lotes separados por bodega, traslados desde Almacén Central,
-- libro Kardex completo, consentimiento habeas data ficticio y avisos iniciales.
-- =============================================================================

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE DGW_Simulador;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.ADN_INGRESOS WHERE id = 'ING-1669944')
BEGIN
    -- 1) EPS
    INSERT INTO dbo.GEN_EPS (id, nombre) VALUES
        ('eps-01', N'EPS Bienestar Total'),
        ('eps-02', N'EPS Vida Plena'),
        ('eps-03', N'EPS Horizonte Salud'),
        ('eps-04', N'EPS Nueva Esperanza');

    -- 2) Centros de atención
    INSERT INTO dbo.GEN_CENTROS_ATENCION (codigo, nombre, ciudad) VALUES
        ('001', N'HOSPITAL SIMULADO SEDE CENTRAL E.S.E.', N'Bogotá'),
        ('002', N'UNIDAD DE URGENCIAS Y FARMACIA CENTRAL', N'Bogotá'),
        ('003', N'CENTRO AMBULATORIO NORTE', N'Bogotá');

    -- 3) Áreas de servicio con ámbito explícito
    INSERT INTO dbo.GEN_AREAS_SERVICIO (codigo, nombre, tipo_atencion) VALUES
        ('001', N'CONSULTA EXTERNA', 'AMBULATORIO'),
        ('002', N'URGENCIAS',        'URGENCIAS'),
        ('003', N'HOSPITALIZACION',  'HOSPITALARIO');

    -- 4) Turnos de jornada
    INSERT INTO dbo.GEN_TURNOS_JORNADA (turno_numero, nombre, hora_inicio, hora_fin) VALUES
        (1, N'Mañana', '07:00', '13:00'),
        (2, N'Tarde',  '13:00', '19:00'),
        (3, N'Noche',  '19:00', '07:00');

    -- 5) Usuarios demo
    INSERT INTO dbo.GEN_USUARIOS (usuario, nombre_completo, rol) VALUES
        ('SYAC2',        N'SYAC2 PRUEBAS',       'Enfermería'),
        ('FARMACIA1',    N'FARMACIA CENTRAL',    'Farmacia'),
        ('MEDICO1',      N'DRA. MARIA LOPEZ',    'Médico'),
        ('COORDINADOR1', N'COORDINADOR TURNOS',  'Coordinador');

    -- 6) Pacientes sintéticos (con datos de contacto ficticios y consentimiento Ley 1581)
    INSERT INTO dbo.GEN_PACIENTES (
        tipo_doc, documento, nombre1, nombre2, apellido1, apellido2, nombre_completo,
        edad_texto, sexo, estado_civil, eps_id, telefono_contacto, correo_contacto,
        acepta_notificaciones, peso_kg, talla_cm, alertas_json
    ) VALUES
        (N'Cédula de ciudadanía', '12345678',  N'PRUEBA',  NULL,        N'PRUEBA',   N'ACCTRA', N'PRUEBA PRUEBA ACCTRA',         N'24 Años / 8 Meses / 15 Días', N'Masculino', N'Soltero',     'eps-01', '3000000001', N'prueba.acctra@demo.local',   1, 72.0, 174.0, N'["Contraindicaciones de Medicamentos: 1 (Alergia reportada a Penicilina)"]'),
        (N'Cédula de ciudadanía', '900112233', N'MARIANA', N'SOFIA',    N'SALAZAR',  N'PINEDA', N'MARIANA SOFIA SALAZAR PINEDA', N'38 Años / 3 Meses / 4 Días',  N'Femenino',  N'Casada',      'eps-02', '3000000002', N'mariana.salazar@demo.local', 1, 64.0, 162.0, N'[]'),
        (N'Cédula de ciudadanía', '900445566', N'CARLOS',  N'EDUARDO',  N'MENDOZA',  N'RUIZ',   N'CARLOS EDUARDO MENDOZA RUIZ',  N'67 Años / 1 Mes / 19 Días',   N'Masculino', N'Unión libre', 'eps-03', '3000000003', N'carlos.mendoza@demo.local',  1, 79.0, 170.0, N'["Paciente Prioritario — Adulto mayor (Crónico HTA)"]'),
        (N'Cédula de ciudadanía', '900778899', N'LAURA',   N'VALENTINA', N'CARDENAS', N'GOMEZ', N'LAURA VALENTINA CARDENAS GOMEZ', N'29 Años / 5 Meses / 2 Días', N'Femenino', N'Soltera',     'eps-04', '3000000004', N'laura.cardenas@demo.local',  0, 58.0, 165.0, N'[]');

    -- 7) Ingresos abiertos
    INSERT INTO dbo.ADN_INGRESOS (id, numero, paciente_id, centro_codigo, area_codigo, tipo_ingreso, cama, fecha_ingreso, estado)
    SELECT 'ING-1669944', '1669944', id, '001', '002', N'Ambulatorio',  NULL,      '2024-09-13T08:34:29', 'Registrado' FROM dbo.GEN_PACIENTES WHERE documento = '12345678'
    UNION ALL
    SELECT 'ING-1669945', '1669945', id, '001', '003', N'Hospitalario', 'INT2-14', '2024-09-15T10:12:00', 'Registrado' FROM dbo.GEN_PACIENTES WHERE documento = '900112233'
    UNION ALL
    SELECT 'ING-1669946', '1669946', id, '002', '001', N'Ambulatorio',  NULL,      '2024-09-16T07:45:00', 'Registrado' FROM dbo.GEN_PACIENTES WHERE documento = '900445566'
    UNION ALL
    SELECT 'ING-1669947', '1669947', id, '002', '002', N'Urgencias',    'OBS-04',  '2024-09-16T14:10:00', 'Registrado' FROM dbo.GEN_PACIENTES WHERE documento = '900778899';

    -- 8) Bodegas (Almacén Central + Ambulatoria + Hospitalaria + Urgencias + Punto Norte)
    INSERT INTO dbo.INN_BODEGAS (codigo, nombre, tipo_atencion, centro_codigo, permite_dispensar) VALUES
        ('BOD-CEN-01', N'Almacén Central / Recepción Técnica',     'CENTRAL',      '001', 0),
        ('BOD-HOS-01', N'Farmacia Hospitalaria / Dosis Unitaria',  'HOSPITALARIO', '001', 1),
        ('BOD-AMB-01', N'Farmacia Ambulatoria / Consulta Externa', 'AMBULATORIO',  '002', 1),
        ('BOD-URG-01', N'Farmacia Satélite Urgencias',             'URGENCIAS',    '002', 1),
        ('BOD-AMB-03', N'Punto de Dispensación Norte',             'AMBULATORIO',  '003', 1);

    -- 9) Catálogo de medicamentos
    INSERT INTO dbo.INN_MEDICAMENTOS (codigo, cum, nombre, unidad_dosis, unidad_medida, dosis_defecto, via_defecto, calc_modo, requiere_cadena_frio, es_alto_riesgo) VALUES
        ('1518011000001', '20045612-9', N'ACETAMINOFEN 150 MG/5ML JARABE X 60ML',              60,  'MILILITRO', 10,  'Oral',         'fraccion', 0, 0),
        ('1518011000409', '20045612-1', N'ACETAMINOFEN 500MG TABLETA',                         500, 'MILIGRAMO', 250, 'Oral',         'unidad',   0, 0),
        ('1518011000512', '20078845-1', N'AMOXICILINA 500MG CAPSULA',                          500, 'MILIGRAMO', 500, 'Oral',         'unidad',   0, 0),
        ('1518011000620', '20011233-2', N'IBUPROFENO 400MG TABLETA',                           400, 'MILIGRAMO', 400, 'Oral',         'unidad',   0, 0),
        ('1518011000733', '20033421-3', N'LOSARTAN 50MG TABLETA',                              50,  'MILIGRAMO', 50,  'Oral',         'unidad',   0, 0),
        ('1518011000845', '20019987-1', N'METFORMINA 850MG TABLETA',                           850, 'MILIGRAMO', 850, 'Oral',         'unidad',   0, 0),
        ('1518011000910', '20056712-2', N'SALBUTAMOL 100MCG/DOSIS INHALADOR',                  200, 'DOSIS',     2,   'Inhalada',     'unidad',   0, 0),
        ('1518011000994', '20071199-2', N'OMEPRAZOL 20MG CAPSULA',                             20,  'MILIGRAMO', 20,  'Oral',         'unidad',   0, 0),
        ('1518011001012', '20090001-1', N'CLORURO DE SODIO 0.9% X 500ML SOLUCION INYECTABLE',  500, 'MILILITRO', 500, 'Intravenosa',  'fraccion', 0, 1);

    -- 10) Lotes separados POR BODEGA (el mismo lote puede estar en Central y en cada servicio)
    INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES
        -- Urgencias (BOD-URG-01)
        ('LOT-1',  'BOD-URG-01', '1518011000001', '88056',   '2027-08-30', 24,  10),
        ('LOT-2',  'BOD-URG-01', '1518011000001', '91B40',   '2028-02-15', 18,  10),
        ('LOT-3',  'BOD-URG-01', '1518011000409', '23A689',  '2027-11-20', 120, 30),
        ('LOT-6',  'BOD-URG-01', '1518011000620', 'IBU-301', '2027-06-30', 45,  15),
        ('LOT-11', 'BOD-URG-01', '1518011001012', 'SSN-445', '2027-05-15', 34,  15),
        -- Hospitalaria (BOD-HOS-01)
        ('LOT-4',  'BOD-HOS-01', '1518011000409', '24C112',  '2028-04-10', 80,  25),
        ('LOT-5',  'BOD-HOS-01', '1518011000512', 'AMX-774', '2027-09-12', 60,  20),
        ('LOT-10', 'BOD-HOS-01', '1518011000994', 'OMP-619', '2027-10-05', 75,  20),
        ('LOT-12', 'BOD-HOS-01', '1518011001012', 'SSN-445', '2027-05-15', 50,  20),
        -- Ambulatoria (BOD-AMB-01) — nota: Losartán en 0 aquí pero SÍ hay en Central para demostrar traslado!
        ('LOT-7',  'BOD-AMB-01', '1518011000733', 'LOS-908', '2027-12-01', 0,   30),
        ('LOT-8',  'BOD-AMB-01', '1518011000845', 'MET-512', '2028-01-18', 100, 30),
        ('LOT-9',  'BOD-AMB-01', '1518011000910', 'SLB-204', '2027-07-22', 16,  20),
        -- Almacén Central (BOD-CEN-01)
        ('LOT-13', 'BOD-CEN-01', '1518011000733', 'LOS-908', '2027-12-01', 300, 60),
        ('LOT-14', 'BOD-CEN-01', '1518011000409', '24C112',  '2028-04-10', 500, 100),
        ('LOT-15', 'BOD-CEN-01', '1518011001012', 'SSN-445', '2027-05-15', 180, 40),
        -- Punto Norte (BOD-AMB-03)
        ('LOT-16', 'BOD-AMB-03', '1518011000845', 'MET-512', '2028-01-18', 60,  20);

    -- 11) Signos vitales, líquidos y nota inicial
    INSERT INTO dbo.HCN_SIGNOS_VITALES (ingreso_id, tipo, valor, fecha_registro) VALUES
        ('ING-1669944', N'PRESION ARTERIAL',    '120/80', '2024-09-16T08:40:00'),
        ('ING-1669944', N'TEMPERATURA',         '38',     '2024-09-16T08:40:00'),
        ('ING-1669945', N'PRESION ARTERIAL',    '132/84', '2024-09-16T09:00:00'),
        ('ING-1669945', N'SATURACION O2',       '96%',    '2024-09-16T09:00:00'),
        ('ING-1669946', N'PRESION ARTERIAL',    '145/90', '2024-09-16T08:00:00'),
        ('ING-1669947', N'FRECUENCIA CARDIACA', '92',     '2024-09-16T14:15:00');

    INSERT INTO dbo.HCN_LIQUIDOS (ingreso_id, tipo, nombre, cantidad_ml, fecha_registro) VALUES
        ('ING-1669945', 'Administrado', N'SSN 0.9%', 500, '2024-09-16T09:00:00');

    INSERT INTO dbo.HCN_NOTAS_ENFERMERIA (ingreso_id, turno_jornada, autor, texto, fecha_registro) VALUES
        ('ING-1669944', 2, 'SYAC2 PRUEBAS', N'Paciente ingresa con cuadro febril leve, consciente y orientado. Se verifica orden médica activa.', '2024-09-16T13:15:00');

    -- 12) Fórmulas médicas con ámbito y bodega de dispensación asignada
    INSERT INTO dbo.HCN_FORMULAS_MEDICAS (
        id, ingreso_id, med_codigo, folio, area_codigo, ambito_atencion, bodega_dispensacion, cie10, formulado_por,
        dosis, unidad_medida, via, frecuencia_horas, duracion_horas, unidad_dosis, calc_modo,
        solicitada, despachada, aplicada, estado_formula, indicaciones,
        fecha_formula, fecha_vencimiento, prox_aplicacion
    ) VALUES
        ('RX-001', 'ING-1669944', '1518011000001', '127', '002', 'URGENCIAS',    'BOD-URG-01', N'R50.9 - Fiebre no especificada',     N'SYAC2 PRUEBAS',      10,  'MILILITRO', 'Oral',        8,  24,  60,  'fraccion', 1,  1, 0, 'Activa', N'Administrar si temperatura > 38°C',          '2024-09-16T17:18:00', '2024-09-17T17:18:00', '2024-09-16T17:18:00'),
        ('RX-002', 'ING-1669944', '1518011000409', '127', '002', 'URGENCIAS',    'BOD-URG-01', N'R50.9 - Fiebre no especificada',     N'SYAC2 PRUEBAS',      250, 'MILIGRAMO', 'Oral',        8,  24,  500, 'unidad',   3,  3, 0, 'Activa', N'Administrar cada 8 horas por 24 horas',      '2024-09-16T17:18:00', '2024-09-17T17:18:00', '2024-09-16T17:18:00'),
        ('RX-003', 'ING-1669944', '1518011001012', '128', '002', 'URGENCIAS',    'BOD-URG-01', N'E86 - Depleción de volumen',         N'DRA. MARIA LOPEZ',   500, 'MILILITRO', 'Intravenosa', 12, 24,  500, 'fraccion', 2,  0, 0, 'Activa', N'Pasar 500mL en infusión según orden médica', '2024-09-16T17:35:00', '2024-09-18T17:35:00', '2024-09-16T17:35:00'),
        ('RX-004', 'ING-1669945', '1518011000512', '129', '003', 'HOSPITALARIO', 'BOD-HOS-01', N'J06.9 - Infección respiratoria aguda', N'DR. CARLOS RAMIREZ', 500, 'MILIGRAMO', 'Oral',      8,  168, 500, 'unidad',   6,  6, 1, 'Activa', N'No omitir dosis. Verificar alergias.',       '2024-09-16T11:00:00', '2024-09-23T11:00:00', '2024-09-16T19:00:00'),
        ('RX-005', 'ING-1669946', '1518011000733', '130', '001', 'AMBULATORIO',  'BOD-AMB-01', N'I10 - Hipertensión esencial',        N'DR. ANDRES TORRES',  50,  'MILIGRAMO', 'Oral',        24, 720, 50,  'unidad',   30, 0, 0, 'Activa', N'Tomar 1 tableta cada mañana',                '2024-09-16T08:20:00', '2024-10-16T08:20:00', '2024-09-16T08:20:00'),
        ('RX-006', 'ING-1669947', '1518011000620', '131', '002', 'URGENCIAS',    'BOD-URG-01', N'M54.5 - Lumbago',                    N'DRA. MARIA LOPEZ',   400, 'MILIGRAMO', 'Oral',        8,  72,  400, 'unidad',   9,  0, 0, 'Activa', N'Administrar con alimentos',                  '2024-09-16T14:30:00', '2024-09-18T14:30:00', '2024-09-16T14:30:00');

    -- 13) Turnos Digiturno (con bodega)
    INSERT INTO dbo.DGT_TURNOS_DISPENSACION (
        id, codigo, categoria, prioridad, ingreso_id, bodega_codigo, observacion, estado, ventanilla, turno_jornada,
        emitido_en, llamado_en, finalizado_en
    ) VALUES
        ('DT-1', 'U-001', 'U', 1, 'ING-1669944', 'BOD-URG-01', N'Dispensación inicial urgencias (Folio 127)', 'Atendido',  N'Ventanilla 3', 2, DATEADD(MINUTE, -26, SYSDATETIME()), DATEADD(MINUTE, -21, SYSDATETIME()), DATEADD(MINUTE, -18, SYSDATETIME())),
        ('DT-2', 'P-001', 'P', 2, 'ING-1669946', 'BOD-AMB-01', N'Reclama fórmula crónica Losartán 50mg',      'En Espera', NULL,            2, DATEADD(MINUTE, -12, SYSDATETIME()), NULL, NULL),
        ('DT-3', 'U-002', 'U', 1, 'ING-1669947', 'BOD-URG-01', N'Analgesia urgencias (Ibuprofeno 400mg)',     'En Espera', NULL,            2, DATEADD(MINUTE, -6,  SYSDATETIME()), NULL, NULL),
        ('DT-4', 'F-002', 'F', 3, 'ING-1669944', 'BOD-URG-01', N'Pendiente Cloruro de Sodio 0.9%',            'En Espera', NULL,            2, DATEADD(MINUTE, -4,  SYSDATETIME()), NULL, NULL);

    -- 14) Traslado histórico Almacén Central -> Farmacia Urgencias
    INSERT INTO dbo.INN_TRASLADOS_BODEGA (
        id, numero_traslado, bodega_origen, bodega_destino, med_codigo, lote, cantidad, estado, responsable, observacion, fecha_traslado
    ) VALUES
        ('TR-1', 'TRAS-000101', 'BOD-CEN-01', 'BOD-URG-01', '1518011001012', 'SSN-445', 34, 'Recibido', N'FARMACIA CENTRAL', N'Reposición satélite urgencias', '2024-09-16T06:45:00');

    -- 15) Suministros ya despachados (con bodega exacta)
    INSERT INTO dbo.INN_SUMINISTROS (id, numero_suministro, formula_id, bodega_codigo, lote_id, turno_id, cantidad, responsable, turno_jornada, fecha_despacho) VALUES
        ('SUM-1', '00000004003422', 'RX-001', 'BOD-URG-01', 'LOT-1', 'DT-1', 1, N'FARMACIA CENTRAL', 2, '2024-09-16T17:20:00'),
        ('SUM-2', '00000004003422', 'RX-002', 'BOD-URG-01', 'LOT-3', 'DT-1', 3, N'FARMACIA CENTRAL', 2, '2024-09-16T17:20:00'),
        ('SUM-3', '00000004003423', 'RX-004', 'BOD-HOS-01', 'LOT-5', NULL,   6, N'FARMACIA CENTRAL', 1, '2024-09-16T11:18:00');

    -- 16) Kardex inicial (muestra el rastro exacto del stock)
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

    -- 17) Control de enfermería inicial
    INSERT INTO dbo.HCN_CONTROLES_MEDICAMENTO (
        id, formula_id, lote, fecha_aplicacion, c_dosis, cantidad, respuesta, dosis_nota, observacion, responsable, turno_jornada
    ) VALUES
        ('CTRL-001', 'RX-004', 'AMX-774', '2024-09-16T11:30:00', 500, 1, 'Se Realizo', N'1 cápsula vía oral', N'Tolerancia adecuada', N'SYAC2 PRUEBAS', 1);

    -- 18) Acta inicial de entrega de turno
    INSERT INTO dbo.DGT_ACTAS_ENTREGA_TURNO (
        id, turno_sale, turno_entra, responsable, pend_aplicar, pend_despachar, observacion, fecha_entrega
    ) VALUES
        ('ENT-1', 1, 2, N'SYAC2 PRUEBAS', 2, 3, N'Se entrega turno con 2 fórmulas de acetaminofén ya despachadas (Sum. 00000004003422) pendientes de aplicación.', '2024-09-16T13:00:00');

    -- 19) Notificación inicial de ejemplo (sin duplicar, respetando consentimiento)
    INSERT INTO dbo.NOT_AVISOS_PACIENTE (evento_seq, documento, formula_id, canal, tipo_aviso, mensaje, estado, enviado_en) VALUES
        (NULL, '12345678',  'RX-003', 'WHATSAPP', 'LISTO_RECLAMAR', N'Su fórmula Cloruro de Sodio 0.9% (Folio 128) está disponible en Farmacia Satélite Urgencias.', 'PENDIENTE', NULL),
        (NULL, '900778899', 'RX-006', 'SMS',      'LISTO_RECLAMAR', N'Sin autorización de contacto (Ley 1581).', 'OMITIDO_SIN_CONSENTIMIENTO', NULL);
END
ELSE
BEGIN
    PRINT N'Seed DGW ya cargado anteriormente. Omitiendo inserción.';
END;
GO
