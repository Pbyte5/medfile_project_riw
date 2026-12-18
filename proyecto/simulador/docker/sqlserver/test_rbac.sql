-- =============================================================================
-- Prueba de RBAC Real en SQL Server (ideal para mostrar en sustentación)
-- =============================================================================
-- Ejecuta este script en SSMS, DBeaver o sqlcmd para demostrar que los roles
-- SOLO pueden leer sus vistas en [api_vistas] y NO tablas de [dbo] ni vistas
-- de otros roles (SQL Server responde Error 229).
-- =============================================================================

USE DGW_Simulador;
GO

-- 1) Coordinador de Turnos: SÍ ve turnos públicos/coordinador; NO ve Enfermería
PRINT '--- PRUEBA: usr_coordinador ---';
EXECUTE AS USER = 'usr_coordinador';
    SELECT TOP 5 * FROM api_vistas.vw_coordinador_turnos;
    BEGIN TRY
        SELECT TOP 1 * FROM dbo.HCN_CONTROLES_MEDICAMENTO;
        PRINT 'ERROR: Coordinador NO debió leer HCN_CONTROLES_MEDICAMENTO';
    END TRY
    BEGIN CATCH
        PRINT CONCAT('OK (bloqueado): ', ERROR_MESSAGE());
    END CATCH;
    BEGIN TRY
        SELECT TOP 1 * FROM api_vistas.vw_enfermeria_planilla;
        PRINT 'ERROR: Coordinador NO debió leer vw_enfermeria_planilla';
    END TRY
    BEGIN CATCH
        PRINT CONCAT('OK (bloqueado): ', ERROR_MESSAGE());
    END CATCH;
REVERT;
GO

-- 2) Pantalla TV: SÍ ve código/ventanilla; NO ve nombres ni cédulas
PRINT '--- PRUEBA: usr_tv_digiturno ---';
EXECUTE AS USER = 'usr_tv_digiturno';
    SELECT TOP 5 * FROM api_vistas.vw_tablero_turnos_publico;
    BEGIN TRY
        SELECT TOP 1 * FROM api_vistas.vw_coordinador_turnos;
        PRINT 'ERROR: TV NO debió leer vw_coordinador_turnos';
    END TRY
    BEGIN CATCH
        PRINT CONCAT('OK (bloqueado): ', ERROR_MESSAGE());
    END CATCH;
REVERT;
GO

-- 3) App Central (integrador): SÍ lee la vista de cambios (seq incremental)
PRINT '--- PRUEBA: app_reader ---';
EXECUTE AS USER = 'app_reader';
    SELECT TOP 10 seq, entidad, tipo_evento, estado_nuevo, ocurrido_en
    FROM api_vistas.vw_integracion_trazabilidad
    WHERE seq > 0
    ORDER BY seq ASC;
    BEGIN TRY
        SELECT TOP 1 * FROM dbo.HCN_FORMULAS_MEDICAS;
        PRINT 'ERROR: app_reader NO debió leer dbo.HCN_FORMULAS_MEDICAS';
    END TRY
    BEGIN CATCH
        PRINT CONCAT('OK (bloqueado): ', ERROR_MESSAGE());
    END CATCH;
REVERT;
GO

-- 4) Farmacia: SÍ ve cola despacho y lotes; NO ve controles de enfermería
PRINT '--- PRUEBA: usr_farmacia ---';
EXECUTE AS USER = 'usr_farmacia';
    SELECT TOP 5 * FROM api_vistas.vw_farmacia_cola_despacho;
    SELECT TOP 5 * FROM api_vistas.vw_inventario_lotes;
    BEGIN TRY
        SELECT TOP 1 * FROM api_vistas.vw_enfermeria_controles;
        PRINT 'ERROR: Farmacia NO debió leer vw_enfermeria_controles';
    END TRY
    BEGIN CATCH
        PRINT CONCAT('OK (bloqueado): ', ERROR_MESSAGE());
    END CATCH;
REVERT;
GO

-- 5) Validar trigger de negocio: fecha_aplicacion <= fecha_formula debe fallar
PRINT '--- PRUEBA: Trigger fecha_aplicacion > fecha_formula ---';
BEGIN TRY
    INSERT INTO dbo.HCN_CONTROLES_MEDICAMENTO (
        id, formula_id, lote, fecha_aplicacion, c_dosis, cantidad, respuesta, responsable, turno_jornada
    ) VALUES (
        'CTRL-TEST-FAIL', 'RX-001', '88056', '2024-09-16T13:00:00', 10, 0.167, 'Se Realizo', 'SYAC2', 2
    );
    PRINT 'ERROR: El trigger debió rechazar la fecha anterior';
END TRY
BEGIN CATCH
    PRINT CONCAT('OK (regla validada): ', ERROR_MESSAGE());
END CATCH;
GO
