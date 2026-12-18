# -*- coding: utf-8 -*-
"""
Repositorio opcional para Microsoft SQL Server (DGW_Simulador).

Usa importación perezosa de `pymssql` para que el simulador clásico con SQLite
siga funcionando aunque `pymssql` no esté instalado.

Todas las consultas de lectura hacia vistas (`leer_cambios`, `leer_vista_por_rol`)
usan logins de SQL Server con permisos mínimos (solo SELECT sobre [api_vistas]).
"""

import json
import os
import time
from datetime import date, datetime, timedelta
from decimal import Decimal

# Credenciales de solo desarrollo local (sobrescribir por variables de entorno)
ROLE_LOGINS = {
    "integrador": (
        os.environ.get("MSSQL_READER_USER", "app_reader"),
        os.environ.get("MSSQL_READER_PASSWORD", "AppReader#Dev2026"),
    ),
    "Enfermería": (
        os.environ.get("MSSQL_ENFERMERIA_USER", "usr_enfermeria"),
        os.environ.get("MSSQL_ENFERMERIA_PASSWORD", "Enfermeria#Dev2026"),
    ),
    "Farmacia": (
        os.environ.get("MSSQL_FARMACIA_USER", "usr_farmacia"),
        os.environ.get("MSSQL_FARMACIA_PASSWORD", "Farmacia#Dev2026"),
    ),
    "Médico": (
        os.environ.get("MSSQL_MEDICO_USER", "usr_medico"),
        os.environ.get("MSSQL_MEDICO_PASSWORD", "Medico#Dev2026"),
    ),
    "Coordinador": (
        os.environ.get("MSSQL_COORDINADOR_USER", "usr_coordinador"),
        os.environ.get("MSSQL_COORDINADOR_PASSWORD", "CoordTurnos#Dev2026"),
    ),
    "TV": (
        os.environ.get("MSSQL_TV_USER", "usr_tv_digiturno"),
        os.environ.get("MSSQL_TV_PASSWORD", "TvPublica#Dev2026"),
    ),
}

# Lista blanca de vistas (evita cualquier concatenación insegura de identificadores)
VISTAS_PERMITIDAS = {
    "vw_integracion_trazabilidad",
    "vw_formulas_estado_actual",
    "vw_trazabilidad_completa",
    "vw_disponibilidad_reclamo",
    "vw_notificaciones_paciente",
    "vw_bodegas_resumen",
    "vw_kardex_bodega",
    "vw_enfermeria_planilla",
    "vw_enfermeria_controles",
    "vw_medico_formulas",
    "vw_farmacia_cola_despacho",
    "vw_farmacia_devoluciones_pend",
    "vw_inventario_lotes",
    "vw_coordinador_turnos",
    "vw_tablero_turnos_publico",
    "vw_kpi_oportunidad_turnos",
}

BODEGA_POR_AMBITO = {
    "AMBULATORIO": "BOD-AMB-01",
    "HOSPITALARIO": "BOD-HOS-01",
    "URGENCIAS": "BOD-URG-01",
}

PRIORIDAD_POR_CAT = {"U": 1, "P": 2, "F": 3, "C": 4, "D": 5}


def is_enabled() -> bool:
    return os.environ.get("DB_BACKEND", "").lower() == "sqlserver"


def _import_pymssql():
    try:
        import pymssql  # type: ignore
        return pymssql
    except ImportError as exc:
        raise RuntimeError(
            "pymssql no está instalado. Ejecuta: pip install -r requirements-sqlserver.txt"
        ) from exc


def _connect(user: str, password: str, as_dict: bool = True):
    pymssql = _import_pymssql()
    return pymssql.connect(
        server=os.environ.get("MSSQL_HOST", "localhost"),
        port=int(os.environ.get("MSSQL_PORT", "1433")),
        user=user,
        password=password,
        database=os.environ.get("MSSQL_DB", "DGW_Simulador"),
        as_dict=as_dict,
        login_timeout=4,
    )


def get_writer_conn():
    return _connect(
        os.environ.get("MSSQL_USER", "dgw_writer"),
        os.environ.get("MSSQL_PASSWORD", "DgwWriter#Dev2026"),
    )


def get_role_conn(rol: str):
    user, pwd = ROLE_LOGINS.get(rol, ROLE_LOGINS["integrador"])
    return _connect(user, pwd)


def _fmt_dt_dg(val) -> str:
    if isinstance(val, datetime):
        return val.strftime("%d/%m/%Y %H:%M")
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d")
    return "" if val is None else str(val)


def _serialize_val(val):
    if isinstance(val, Decimal):
        return float(val)
    if isinstance(val, (datetime, date)):
        return val.isoformat()
    return val


def _serialize_row(row: dict) -> dict:
    return {k: _serialize_val(v) for k, v in row.items()}


def _parse_dg_dt(text: str) -> datetime:
    t = (text or "").strip()
    for fmt in ("%d/%m/%Y %H:%M", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M"):
        try:
            return datetime.strptime(t, fmt)
        except ValueError:
            continue
    raise ValueError(f"Formato de fecha inválido: {text}")


def check_status() -> dict:
    if not is_enabled():
        return {
            "backend": "local",
            "connected": False,
            "detail": "DB_BACKEND no está en 'sqlserver'. Usando SQLite/localStorage.",
        }
    try:
        conn = get_role_conn("integrador")
        cur = conn.cursor()
        cur.execute("SELECT MAX(seq) AS ultimo_seq, COUNT(*) AS eventos FROM api_vistas.vw_integracion_trazabilidad")
        row = cur.fetchone() or {}
        conn.close()
        return {
            "backend": "sqlserver",
            "connected": True,
            "database": os.environ.get("MSSQL_DB", "DGW_Simulador"),
            "ultimo_seq": int(row.get("ultimo_seq") or 0),
            "eventos_cdc": int(row.get("eventos") or 0),
        }
    except Exception as exc:
        return {"backend": "sqlserver", "connected": False, "detail": str(exc)}


# ---------------------------------------------------------------------------
# Lectura mediante VISTAS de solo lectura (usa el login SQL del rol!)
# ---------------------------------------------------------------------------

def leer_cambios(desde_seq: int = 0, limit: int = 200) -> dict:
    conn = get_role_conn("integrador")
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT TOP (%s)
                seq, entidad, entidad_id, documento, tipo_evento, estado_nuevo, payload_json, ocurrido_en
            FROM api_vistas.vw_integracion_trazabilidad
            WHERE seq > %s
            ORDER BY seq ASC
            """,
            (max(1, min(int(limit), 500)), int(desde_seq)),
        )
        rows = []
        for r in cur.fetchall():
            item = _serialize_row(r)
            try:
                item["payload"] = json.loads(item.pop("payload_json"))
            except Exception:
                item["payload"] = {}
            rows.append(item)
        nuevo_cursor = rows[-1]["seq"] if rows else int(desde_seq)
        return {"desde_seq": int(desde_seq), "ultimo_seq": nuevo_cursor, "total": len(rows), "eventos": rows}
    finally:
        conn.close()


def leer_vista_por_rol(rol: str, vista: str) -> dict:
    if vista not in VISTAS_PERMITIDAS:
        raise ValueError(f"Vista desconocida: {vista}")
    if rol not in ROLE_LOGINS:
        raise ValueError(f"Rol desconocido: {rol}")
    # Nota: el nombre de vista ya fue validado contra VISTAS_PERMITIDAS.
    # Si el login SQL del rol no tiene GRANT SELECT sobre esa vista, SQL Server
    # lanza error 229 (permiso denegado) directamente desde el motor.
    conn = get_role_conn(rol)
    try:
        cur = conn.cursor()
        cur.execute(f"SELECT TOP 200 * FROM api_vistas.{vista}")
        rows = [_serialize_row(r) for r in cur.fetchall()]
        return {"rol": rol, "sql_login": ROLE_LOGINS[rol][0], "vista": f"api_vistas.{vista}", "total": len(rows), "rows": rows}
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Snapshot completo para hidratar frontend/dgw/
# ---------------------------------------------------------------------------

def obtener_estado_dgw() -> dict:
    conn = get_writer_conn()
    try:
        cur = conn.cursor()

        cur.execute(
            """
            SELECT a.id, a.numero, p.documento, p.tipo_doc, p.nombre1, p.nombre2, p.apellido1, p.apellido2,
                   p.nombre_completo, p.edad_texto, p.sexo, p.estado_civil, e.nombre AS eps,
                   p.peso_kg, p.talla_cm, p.alertas_json, a.area_codigo, ar.nombre AS area_nombre,
                   a.tipo_ingreso, a.cama, a.fecha_ingreso, a.estado, c.nombre AS centro, a.origen
            FROM dbo.ADN_INGRESOS a
            JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id
            LEFT JOIN dbo.GEN_EPS e         ON e.id = p.eps_id
            JOIN dbo.GEN_AREAS_SERVICIO ar  ON ar.codigo = a.area_codigo
            JOIN dbo.GEN_CENTROS_ATENCION c ON c.codigo = a.centro_codigo
            ORDER BY a.numero
            """
        )
        ingresos = []
        for r in cur.fetchall():
            ing_id = r["id"]
            cur.execute("SELECT tipo, valor, valor_min, valor_max, fecha_registro FROM dbo.HCN_SIGNOS_VITALES WHERE ingreso_id = %s ORDER BY fecha_registro DESC", (ing_id,))
            signos = [{"tipo": s["tipo"], "fecha": _fmt_dt_dg(s["fecha_registro"]).split(" ")[0], "min": s["valor_min"] or "", "max": s["valor_max"] or "", "valor": s["valor"]} for s in cur.fetchall()]
            cur.execute("SELECT tipo, nombre, cantidad_ml, fecha_registro FROM dbo.HCN_LIQUIDOS WHERE ingreso_id = %s ORDER BY fecha_registro DESC", (ing_id,))
            liquidos = [{"tipo": l["tipo"], "nombre": l["nombre"], "cantidad": float(l["cantidad_ml"]), "fecha": _fmt_dt_dg(l["fecha_registro"])} for l in cur.fetchall()]
            cur.execute("SELECT turno_jornada, autor, texto, fecha_registro FROM dbo.HCN_NOTAS_ENFERMERIA WHERE ingreso_id = %s ORDER BY fecha_registro DESC", (ing_id,))
            notas = [{"turno": int(n["turno_jornada"]), "autor": n["autor"], "texto": n["texto"], "fecha": _fmt_dt_dg(n["fecha_registro"])} for n in cur.fetchall()]
            ingresos.append({
                "id": ing_id,
                "numero": r["numero"],
                "documento": r["documento"],
                "tipoDoc": r["tipo_doc"],
                "nombre1": r["nombre1"],
                "nombre2": r["nombre2"] or "",
                "apellido1": r["apellido1"],
                "apellido2": r["apellido2"] or "",
                "nombreCompleto": r["nombre_completo"],
                "edad": r["edad_texto"] or "",
                "sexo": r["sexo"] or "",
                "estadoCivil": r["estado_civil"] or "",
                "eps": r["eps"] or "",
                "areaCodigo": r["area_codigo"],
                "areaNombre": r["area_nombre"],
                "tipoIngreso": r["tipo_ingreso"],
                "cama": r["cama"] or "",
                "fechaIngreso": _fmt_dt_dg(r["fecha_ingreso"]),
                "estado": r["estado"],
                "centro": r["centro"],
                "alertas": json.loads(r["alertas_json"] or "[]"),
                "signos": signos,
                "liquidos": liquidos,
                "notas": notas,
                "peso": float(r["peso_kg"] or 70),
                "talla": float(r["talla_cm"] or 170),
                "origen": r["origen"],
            })

        cur.execute(
            """
            SELECT l.id, l.bodega_codigo, b.nombre AS bodega_nombre, b.tipo_atencion, b.permite_dispensar,
                   l.med_codigo, l.lote, l.fecha_vence, l.stock, l.stock_minimo
            FROM dbo.INN_LOTES_STOCK l
            JOIN dbo.INN_BODEGAS b ON b.codigo = l.bodega_codigo
            ORDER BY l.bodega_codigo, l.med_codigo, l.fecha_vence
            """
        )
        lotes = [{
            "id": l["id"],
            "bodegaCodigo": l["bodega_codigo"],
            "bodegaNombre": l["bodega_nombre"],
            "tipoAtencion": l["tipo_atencion"],
            "permiteDispensar": bool(l["permite_dispensar"]),
            "medCodigo": l["med_codigo"],
            "lote": l["lote"],
            "vence": _fmt_dt_dg(l["fecha_vence"]),
            "stock": float(l["stock"]),
            "stockMinimo": float(l["stock_minimo"]),
        } for l in cur.fetchall()]

        cur.execute(
            """
            SELECT f.*, m.nombre AS med_nombre, m.cum, ar.nombre AS area_nombre, b.nombre AS bodega_nombre
            FROM dbo.HCN_FORMULAS_MEDICAS f
            JOIN dbo.INN_MEDICAMENTOS m    ON m.codigo = f.med_codigo
            JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = f.area_codigo
            LEFT JOIN dbo.INN_BODEGAS b    ON b.codigo = f.bodega_dispensacion
            ORDER BY f.fecha_formula DESC
            """
        )
        formulas = []
        for f in cur.fetchall():
            cur.execute(
                """
                SELECT TOP 1 s.numero_suministro, s.bodega_codigo, b.nombre AS bodega_nombre,
                             l.lote, s.cantidad, s.fecha_despacho, s.responsable, s.turno_jornada, t.codigo AS turno_codigo
                FROM dbo.INN_SUMINISTROS s
                JOIN dbo.INN_BODEGAS b     ON b.codigo = s.bodega_codigo
                JOIN dbo.INN_LOTES_STOCK l ON l.id = s.lote_id
                LEFT JOIN dbo.DGT_TURNOS_DISPENSACION t ON t.id = s.turno_id
                WHERE s.formula_id = %s
                ORDER BY s.fecha_despacho DESC
                """,
                (f["id"],),
            )
            sd = cur.fetchone()
            despacho = {
                "suministro": sd["numero_suministro"],
                "bodegaCodigo": sd["bodega_codigo"],
                "bodegaNombre": sd["bodega_nombre"],
                "lote": sd["lote"],
                "cantidad": float(sd["cantidad"]),
                "fecha": _fmt_dt_dg(sd["fecha_despacho"]),
                "responsable": sd["responsable"],
                "turnoCodigo": sd["turno_codigo"] or "",
                "turnoEnf": int(sd["turno_jornada"]),
            } if sd else None

            cur.execute("SELECT * FROM dbo.HCN_CONTROLES_MEDICAMENTO WHERE formula_id = %s ORDER BY fecha_aplicacion DESC", (f["id"],))
            controles = [{
                "id": c["id"],
                "fecha": _fmt_dt_dg(c["fecha_aplicacion"]),
                "lote": c["lote"],
                "cDosis": float(c["c_dosis"]),
                "cantidad": float(c["cantidad"]),
                "respuesta": c["respuesta"],
                "dosisNota": c["dosis_nota"] or "",
                "observacion": c["observacion"] or "",
                "responsable": c["responsable"],
                "turno": int(c["turno_jornada"]),
            } for c in cur.fetchall()]

            formulas.append({
                "id": f["id"],
                "ingresoId": f["ingreso_id"],
                "medCodigo": f["med_codigo"],
                "medNombre": f["med_nombre"],
                "cum": f["cum"],
                "estadoFormula": f["estado_formula"],
                "fechaFormula": _fmt_dt_dg(f["fecha_formula"]),
                "fechaVencimiento": _fmt_dt_dg(f["fecha_vencimiento"]),
                "proxAplicacion": _fmt_dt_dg(f["prox_aplicacion"]),
                "formuladoPor": f["formulado_por"],
                "folio": f["folio"],
                "areaServicio": f["area_nombre"],
                "ambitoAtencion": f.get("ambito_atencion") or "URGENCIAS",
                "bodegaCodigo": f.get("bodega_dispensacion") or "",
                "bodegaNombre": f.get("bodega_nombre") or "",
                "cie10": f["cie10"] or "",
                "dosis": float(f["dosis"]),
                "unidadMedida": f["unidad_medida"],
                "via": f["via"],
                "frecuenciaHoras": int(f["frecuencia_horas"]),
                "duracionHoras": int(f["duracion_horas"]),
                "unidadDosis": float(f["unidad_dosis"]),
                "calcModo": f["calc_modo"],
                "solicitada": float(f["solicitada"]),
                "despachada": float(f["despachada"]),
                "aplicada": float(f["aplicada"]),
                "devEnf": float(f["dev_enf"]),
                "devInv": float(f["dev_inv"]),
                "indicaciones": f["indicaciones"] or "",
                "despacho": despacho,
                "controles": controles,
                "origen": "sqlserver",
            })

        cur.execute(
            """
            SELECT d.*, f.ingreso_id, p.nombre_completo AS paciente_nombre, m.nombre AS med_nombre
            FROM dbo.INN_DEVOLUCIONES d
            JOIN dbo.HCN_FORMULAS_MEDICAS f ON f.id = d.formula_id
            JOIN dbo.INN_MEDICAMENTOS m     ON m.codigo = f.med_codigo
            JOIN dbo.ADN_INGRESOS a         ON a.id = f.ingreso_id
            JOIN dbo.GEN_PACIENTES p        ON p.id = a.paciente_id
            ORDER BY d.fecha_devolucion DESC
            """
        )
        devoluciones = [{
            "id": d["id"],
            "rxId": d["formula_id"],
            "ingresoId": d["ingreso_id"],
            "pacienteNombre": d["paciente_nombre"],
            "medNombre": d["med_nombre"],
            "lote": d["lote"],
            "cantidad": float(d["cantidad"]),
            "fecha": _fmt_dt_dg(d["fecha_devolucion"]),
            "estado": d["estado"],
            "turno": int(d["turno_jornada"]),
        } for d in cur.fetchall()]

        cur.execute(
            """
            SELECT t.*, p.nombre_completo AS paciente_nombre, p.documento
            FROM dbo.DGT_TURNOS_DISPENSACION t
            JOIN dbo.ADN_INGRESOS a  ON a.id = t.ingreso_id
            JOIN dbo.GEN_PACIENTES p ON p.id = a.paciente_id
            ORDER BY t.emitido_en ASC
            """
        )
        turnos = [{
            "id": t["id"],
            "codigo": t["codigo"],
            "cat": t["categoria"],
            "ingresoId": t["ingreso_id"],
            "pacienteNombre": t["paciente_nombre"],
            "documento": t["documento"],
            "obs": t["observacion"] or "",
            "emitidoTs": int(t["emitido_en"].timestamp() * 1000) if t["emitido_en"] else int(time.time() * 1000),
            "llamadoTs": int(t["llamado_en"].timestamp() * 1000) if t["llamado_en"] else None,
            "finalizadoTs": int(t["finalizado_en"].timestamp() * 1000) if t["finalizado_en"] else None,
            "estado": t["estado"],
            "ventanilla": t["ventanilla"] or "",
            "turnoEnf": int(t["turno_jornada"]),
        } for t in cur.fetchall()]

        cur.execute("SELECT * FROM dbo.DGT_ACTAS_ENTREGA_TURNO ORDER BY fecha_entrega DESC")
        entregas = [{
            "id": e["id"],
            "fecha": _fmt_dt_dg(e["fecha_entrega"]),
            "turnoSale": int(e["turno_sale"]),
            "turnoEntra": int(e["turno_entra"]),
            "responsable": e["responsable"],
            "pendAplicar": int(e["pend_aplicar"]),
            "pendDespachar": int(e["pend_despachar"]),
            "obs": e["observacion"] or "",
        } for e in cur.fetchall()]

        return {
            "ingresos": ingresos,
            "lotes": lotes,
            "formulas": formulas,
            "devoluciones": devoluciones,
            "turnosDigiturno": turnos,
            "entregasTurno": entregas,
        }
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Operaciones de escritura (usan dgw_writer y disparan triggers CDC)
# ---------------------------------------------------------------------------

def crear_formula(data: dict) -> dict:
    rx_id = data.get("id") or f"RX-{int(time.time() * 1000)}"
    now = datetime.now()
    dur = int(data.get("duracion_horas", 24))
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT unidad_dosis, unidad_medida, calc_modo FROM dbo.INN_MEDICAMENTOS WHERE codigo = %s", (data["med_codigo"],))
        med = cur.fetchone()
        if not med:
            raise ValueError("Medicamento no encontrado en INN_MEDICAMENTOS")
        cur.execute(
            """
            SELECT a.area_codigo, ar.tipo_atencion
            FROM dbo.ADN_INGRESOS a
            JOIN dbo.GEN_AREAS_SERVICIO ar ON ar.codigo = a.area_codigo
            WHERE a.id = %s
            """,
            (data["ingreso_id"],),
        )
        ing = cur.fetchone()
        if not ing:
            raise ValueError("Ingreso no encontrado en ADN_INGRESOS")
        ambito = data.get("ambito_atencion") or ing["tipo_atencion"]
        bodega = data.get("bodega_dispensacion") or BODEGA_POR_AMBITO.get(ambito, "BOD-URG-01")
        cur.execute(
            """
            INSERT INTO dbo.HCN_FORMULAS_MEDICAS (
                id, ingreso_id, med_codigo, folio, area_codigo, ambito_atencion, bodega_dispensacion,
                cie10, formulado_por, dosis, unidad_medida, via, frecuencia_horas, duracion_horas,
                unidad_dosis, calc_modo, solicitada, indicaciones, fecha_formula, fecha_vencimiento, prox_aplicacion
            ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """,
            (
                rx_id, data["ingreso_id"], data["med_codigo"], str(data.get("folio", "200")), ing["area_codigo"],
                ambito, bodega,
                data.get("cie10", ""), data.get("formulado_por", "DRA. MARIA LOPEZ"),
                data["dosis"], med["unidad_medida"], data.get("via", "Oral"),
                int(data.get("frecuencia_horas", 8)), dur, float(med["unidad_dosis"]), med["calc_modo"],
                data["solicitada"], data.get("indicaciones", "."),
                now, now + timedelta(hours=dur), now,
            ),
        )
        conn.commit()
        return {"ok": True, "id": rx_id}
    finally:
        conn.close()


def registrar_despacho(data: dict) -> dict:
    sum_id = data.get("id") or f"SUM-{int(time.time() * 1000)}"
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT stock, bodega_codigo, med_codigo FROM dbo.INN_LOTES_STOCK WHERE id = %s",
            (data["lote_id"],),
        )
        lot = cur.fetchone()
        if not lot:
            raise ValueError("Lote no encontrado")
        saldo_ant = float(lot["stock"])
        qty = float(data["cantidad"])
        if saldo_ant < qty:
            raise ValueError(f"Stock insuficiente en lote ({saldo_ant})")
        saldo_nuevo = saldo_ant - qty
        bodega = lot["bodega_codigo"]
        resp = data.get("responsable", "FARMACIA CENTRAL")

        cur.execute("UPDATE dbo.INN_LOTES_STOCK SET stock = %s WHERE id = %s", (saldo_nuevo, data["lote_id"]))
        cur.execute(
            """
            INSERT INTO dbo.INN_SUMINISTROS (id, numero_suministro, formula_id, bodega_codigo, lote_id, turno_id, cantidad, responsable, turno_jornada)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """,
            (
                sum_id, data["numero_suministro"], data["formula_id"], bodega, data["lote_id"],
                data.get("turno_id") or None, qty, resp, int(data.get("turno_jornada", 2)),
            ),
        )
        cur.execute(
            """
            INSERT INTO dbo.INN_KARDEX_MOVIMIENTOS (bodega_codigo, lote_id, med_codigo, tipo_movimiento, cantidad, saldo_anterior, saldo_nuevo, documento_ref, responsable)
            VALUES (%s,%s,%s,'SALIDA_DISPENSACION',%s,%s,%s,%s,%s)
            """,
            (bodega, data["lote_id"], lot["med_codigo"], -qty, saldo_ant, saldo_nuevo, data["numero_suministro"], resp),
        )
        cur.execute("UPDATE dbo.HCN_FORMULAS_MEDICAS SET despachada = %s, updated_at = SYSDATETIME() WHERE id = %s", (qty, data["formula_id"]))
        if data.get("turno_id"):
            cur.execute("UPDATE dbo.DGT_TURNOS_DISPENSACION SET estado = 'Atendido', finalizado_en = SYSDATETIME() WHERE id = %s", (data["turno_id"],))
        conn.commit()
        return {"ok": True, "id": sum_id, "bodega_codigo": bodega}
    finally:
        conn.close()


def registrar_control(data: dict) -> dict:
    ctrl_id = data.get("id") or f"CTRL-{int(time.time() * 1000)}"
    fecha_apl = _parse_dg_dt(data["fecha_aplicacion"])
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT frecuencia_horas FROM dbo.HCN_FORMULAS_MEDICAS WHERE id = %s", (data["formula_id"],))
        rx = cur.fetchone()
        if not rx:
            raise ValueError("Fórmula no encontrada")
        cur.execute(
            """
            INSERT INTO dbo.HCN_CONTROLES_MEDICAMENTO (
                id, formula_id, lote, fecha_aplicacion, c_dosis, cantidad, respuesta, dosis_nota, observacion, responsable, turno_jornada
            ) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """,
            (
                ctrl_id, data["formula_id"], data.get("lote", "N/A"), fecha_apl,
                float(data["c_dosis"]), float(data["cantidad"]), data["respuesta"],
                data.get("dosis_nota", ""), data.get("observacion", ""),
                data.get("responsable", "SYAC2"), int(data.get("turno_jornada", 2)),
            ),
        )
        if data["respuesta"] == "Se Realizo":
            prox = fecha_apl + timedelta(hours=int(rx["frecuencia_horas"]))
            cur.execute(
                "UPDATE dbo.HCN_FORMULAS_MEDICAS SET aplicada = aplicada + %s, prox_aplicacion = %s, updated_at = SYSDATETIME() WHERE id = %s",
                (float(data["cantidad"]), prox, data["formula_id"]),
            )
        conn.commit()
        return {"ok": True, "id": ctrl_id}
    finally:
        conn.close()


def finalizar_formula(formula_id: str) -> dict:
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            "UPDATE dbo.HCN_FORMULAS_MEDICAS SET estado_formula = 'Finalizada', fecha_finalizacion = SYSDATETIME(), updated_at = SYSDATETIME() WHERE id = %s",
            (formula_id,),
        )
        conn.commit()
        return {"ok": True, "id": formula_id}
    finally:
        conn.close()


def crear_devolucion(data: dict) -> dict:
    dev_id = data.get("id") or f"DEV-{int(time.time() * 1000)}"
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        qty = float(data["cantidad"])
        cur.execute("SELECT bodega_dispensacion FROM dbo.HCN_FORMULAS_MEDICAS WHERE id = %s", (data["formula_id"],))
        rx = cur.fetchone()
        bodega = data.get("bodega_codigo") or (rx and rx["bodega_dispensacion"]) or "BOD-URG-01"
        cur.execute(
            "INSERT INTO dbo.INN_DEVOLUCIONES (id, formula_id, bodega_codigo, lote, cantidad, motivo, estado, turno_jornada) VALUES (%s,%s,%s,%s,%s,%s,'Pendiente Farmacia',%s)",
            (dev_id, data["formula_id"], bodega, data["lote"], qty, data.get("motivo", "Devolución de enfermería"), int(data.get("turno_jornada", 2))),
        )
        cur.execute("UPDATE dbo.HCN_FORMULAS_MEDICAS SET dev_enf = dev_enf + %s, updated_at = SYSDATETIME() WHERE id = %s", (qty, data["formula_id"]))
        conn.commit()
        return {"ok": True, "id": dev_id, "bodega_codigo": bodega}
    finally:
        conn.close()


def confirmar_devolucion(dev_id: str) -> dict:
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT formula_id, bodega_codigo, lote, cantidad FROM dbo.INN_DEVOLUCIONES WHERE id = %s AND estado = 'Pendiente Farmacia'", (dev_id,))
        dev = cur.fetchone()
        if not dev:
            raise ValueError("Devolución no encontrada o ya recibida")
        qty = float(dev["cantidad"])
        cur.execute("UPDATE dbo.INN_DEVOLUCIONES SET estado = 'Recibida en Inventario', fecha_recepcion = SYSDATETIME() WHERE id = %s", (dev_id,))
        cur.execute("UPDATE dbo.HCN_FORMULAS_MEDICAS SET dev_enf = CASE WHEN dev_enf - %s < 0 THEN 0 ELSE dev_enf - %s END, dev_inv = dev_inv + %s, updated_at = SYSDATETIME() WHERE id = %s", (qty, qty, qty, dev["formula_id"]))
        cur.execute(
            "SELECT id, stock, med_codigo FROM dbo.INN_LOTES_STOCK WHERE bodega_codigo = %s AND lote = %s",
            (dev["bodega_codigo"], dev["lote"]),
        )
        lot = cur.fetchone()
        if lot:
            saldo_ant = float(lot["stock"])
            saldo_nuevo = saldo_ant + qty
            cur.execute("UPDATE dbo.INN_LOTES_STOCK SET stock = %s WHERE id = %s", (saldo_nuevo, lot["id"]))
            cur.execute(
                """
                INSERT INTO dbo.INN_KARDEX_MOVIMIENTOS (bodega_codigo, lote_id, med_codigo, tipo_movimiento, cantidad, saldo_anterior, saldo_nuevo, documento_ref, responsable)
                VALUES (%s,%s,%s,'DEVOLUCION_INGRESO',%s,%s,%s,%s,'FARMACIA')
                """,
                (dev["bodega_codigo"], lot["id"], lot["med_codigo"], qty, saldo_ant, saldo_nuevo, dev_id),
            )
        conn.commit()
        return {"ok": True, "id": dev_id}
    finally:
        conn.close()


def realizar_traslado(data: dict) -> dict:
    """Traslada stock real entre dos bodegas (ej. BOD-CEN-01 -> BOD-AMB-01) y registra Kardex doble."""
    qty = float(data["cantidad"])
    if qty <= 0:
        raise ValueError("La cantidad debe ser mayor a 0")
    origen = data["bodega_origen"]
    destino = data["bodega_destino"]
    if origen == destino:
        raise ValueError("La bodega origen y destino deben ser distintas")
    tr_id = f"TR-{int(time.time() * 1000)}"
    num_tr = data.get("numero_traslado") or f"TRAS-{int(time.time())}"
    resp = data.get("responsable", "FARMACIA CENTRAL")

    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            "SELECT id, stock, fecha_vence, stock_minimo FROM dbo.INN_LOTES_STOCK WHERE bodega_codigo = %s AND med_codigo = %s AND lote = %s",
            (origen, data["med_codigo"], data["lote"]),
        )
        lot_o = cur.fetchone()
        if not lot_o:
            raise ValueError("Lote no existe en bodega origen")
        saldo_o_ant = float(lot_o["stock"])
        if saldo_o_ant < qty:
            raise ValueError(f"Stock insuficiente en {origen} ({saldo_o_ant})")
        saldo_o_new = saldo_o_ant - qty
        cur.execute("UPDATE dbo.INN_LOTES_STOCK SET stock = %s WHERE id = %s", (saldo_o_new, lot_o["id"]))

        cur.execute(
            "SELECT id, stock FROM dbo.INN_LOTES_STOCK WHERE bodega_codigo = %s AND med_codigo = %s AND lote = %s",
            (destino, data["med_codigo"], data["lote"]),
        )
        lot_d = cur.fetchone()
        if lot_d:
            lot_d_id = lot_d["id"]
            saldo_d_ant = float(lot_d["stock"])
            saldo_d_new = saldo_d_ant + qty
            cur.execute("UPDATE dbo.INN_LOTES_STOCK SET stock = %s WHERE id = %s", (saldo_d_new, lot_d_id))
        else:
            lot_d_id = f"LOT-{int(time.time() * 1000)}"
            saldo_d_ant = 0.0
            saldo_d_new = qty
            cur.execute(
                "INSERT INTO dbo.INN_LOTES_STOCK (id, bodega_codigo, med_codigo, lote, fecha_vence, stock, stock_minimo) VALUES (%s,%s,%s,%s,%s,%s,%s)",
                (lot_d_id, destino, data["med_codigo"], data["lote"], lot_o["fecha_vence"], saldo_d_new, float(lot_o["stock_minimo"])),
            )

        cur.execute(
            """
            INSERT INTO dbo.INN_TRASLADOS_BODEGA (id, numero_traslado, bodega_origen, bodega_destino, med_codigo, lote, cantidad, estado, responsable, observacion)
            VALUES (%s,%s,%s,%s,%s,%s,%s,'Recibido',%s,%s)
            """,
            (tr_id, num_tr, origen, destino, data["med_codigo"], data["lote"], qty, resp, data.get("observacion", "Reposición entre bodegas")),
        )
        cur.execute(
            """
            INSERT INTO dbo.INN_KARDEX_MOVIMIENTOS (bodega_codigo, lote_id, med_codigo, tipo_movimiento, cantidad, saldo_anterior, saldo_nuevo, documento_ref, responsable)
            VALUES (%s,%s,%s,'TRASLADO_SALIDA',%s,%s,%s,%s,%s)
            """,
            (origen, lot_o["id"], data["med_codigo"], -qty, saldo_o_ant, saldo_o_new, num_tr, resp),
        )
        cur.execute(
            """
            INSERT INTO dbo.INN_KARDEX_MOVIMIENTOS (bodega_codigo, lote_id, med_codigo, tipo_movimiento, cantidad, saldo_anterior, saldo_nuevo, documento_ref, responsable)
            VALUES (%s,%s,%s,'TRASLADO_ENTRADA',%s,%s,%s,%s,%s)
            """,
            (destino, lot_d_id, data["med_codigo"], qty, saldo_d_ant, saldo_d_new, num_tr, resp),
        )
        conn.commit()
        return {"ok": True, "id": tr_id, "numero_traslado": num_tr}
    finally:
        conn.close()


def emitir_turno(data: dict) -> dict:
    cat = data["categoria"].upper()
    if cat not in PRIORIDAD_POR_CAT:
        raise ValueError("Categoría inválida")
    t_id = data.get("id") or f"DT-{int(time.time() * 1000)}"
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) AS n FROM dbo.DGT_TURNOS_DISPENSACION WHERE categoria = %s", (cat,))
        seq_n = int((cur.fetchone() or {}).get("n") or 0) + 1
        codigo = data.get("codigo") or f"{cat}-{seq_n:03d}"
        cur.execute(
            """
            INSERT INTO dbo.DGT_TURNOS_DISPENSACION (id, codigo, categoria, prioridad, ingreso_id, observacion, estado, turno_jornada)
            VALUES (%s,%s,%s,%s,%s,%s,'En Espera',%s)
            """,
            (t_id, codigo, cat, PRIORIDAD_POR_CAT[cat], data["ingreso_id"], data.get("observacion", ""), int(data.get("turno_jornada", 2))),
        )
        conn.commit()
        return {"ok": True, "id": t_id, "codigo": codigo}
    finally:
        conn.close()


def actualizar_estado_turno(turno_id: str, estado: str, ventanilla: str = "") -> dict:
    if estado not in ("En Espera", "Llamado", "Atendido", "Ausente"):
        raise ValueError("Estado de turno inválido")
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        if estado == "Llamado":
            cur.execute("UPDATE dbo.DGT_TURNOS_DISPENSACION SET estado = %s, ventanilla = %s, llamado_en = SYSDATETIME() WHERE id = %s", (estado, ventanilla, turno_id))
        elif estado in ("Atendido", "Ausente"):
            cur.execute("UPDATE dbo.DGT_TURNOS_DISPENSACION SET estado = %s, finalizado_en = SYSDATETIME() WHERE id = %s", (estado, turno_id))
        else:
            cur.execute("UPDATE dbo.DGT_TURNOS_DISPENSACION SET estado = %s WHERE id = %s", (estado, turno_id))
        conn.commit()
        return {"ok": True, "id": turno_id, "estado": estado}
    finally:
        conn.close()


def registrar_entrega_turno(data: dict) -> dict:
    ent_id = data.get("id") or f"ENT-{int(time.time() * 1000)}"
    conn = get_writer_conn()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO dbo.DGT_ACTAS_ENTREGA_TURNO (id, turno_sale, turno_entra, responsable, pend_aplicar, pend_despachar, observacion)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
            """,
            (
                ent_id, int(data["turno_sale"]), int(data["turno_entra"]),
                data.get("responsable", "SYAC2"), int(data.get("pend_aplicar", 0)),
                int(data.get("pend_despachar", 0)), data.get("observacion", ""),
            ),
        )
        conn.commit()
        return {"ok": True, "id": ent_id}
    finally:
        conn.close()
