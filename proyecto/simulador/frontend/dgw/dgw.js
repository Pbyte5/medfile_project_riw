/* ========================================================================== */
/* Dinámica Gerencial Web (DGW / DGH) — Motor de Simulación                   */
/* Trazabilidad de medicamentos (P.Despacho -> Lote/Suministro ->             */
/* P.Aplicación -> Controles -> Devolución) + Turnos de Dispensación          */
/* (Digiturno -> Llamado Ventanilla -> Tablero Entrega de Turno).             */
/*                                                                            */
/* Funciona 100% offline/localStorage (incluso abierto vía file://) y también */
/* se sincroniza opcionalmente con la API FastAPI (/simulador/*) de api.py.   */
/* ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "dgw_sim_state_v1";
  const API_KEY = "clave-dev-simulador";

  // -------------------------------------------------------------------------
  // Catálogos base (centros, turnos, medicamentos, lotes, módulos/procesos)
  // -------------------------------------------------------------------------

  const CENTROS_ATENCION = [
    { codigo: "001", nombre: "HOSPITAL SIMULADO SEDE CENTRAL E.S.E." },
    { codigo: "002", nombre: "UNIDAD DE URGENCIAS Y FARMACIA CENTRAL" },
    { codigo: "003", nombre: "CENTRO AMBULATORIO NORTE" },
  ];

  const AREAS_SERVICIO = [
    { codigo: "001", nombre: "CONSULTA EXTERNA" },
    { codigo: "002", nombre: "URGENCIAS" },
    { codigo: "003", nombre: "HOSPITALIZACION" },
  ];

  const TURNOS_INFO = {
    1: "1 (07:00 - 13:00)",
    2: "2 (13:00 - 19:00)",
    3: "3 (19:00 - 07:00)",
  };

  const CATEGORIAS_TURNO = {
    U: { nombre: "Urgencias / STAT", prioridad: 1, slaMin: 5 },
    P: { nombre: "Prioritario", prioridad: 2, slaMin: 10 },
    F: { nombre: "Fórmula Ambulatoria", prioridad: 3, slaMin: 15 },
    C: { nombre: "Crónicos", prioridad: 4, slaMin: 20 },
    D: { nombre: "Devolución", prioridad: 5, slaMin: 20 },
  };

  // Catálogo clínico (combinando el video + simulador/catalogos.py)
  const CATALOGO_MEDICAMENTOS = [
    {
      codigo: "1518011000001",
      cum: "20045612-9",
      nombre: "ACETAMINOFEN 150 MG/5ML JARABE X 60ML",
      unidadDosis: 60,
      unidadMedida: "MILILITRO",
      dosisDefecto: 10,
      viaDefecto: "Oral",
      calcModo: "fraccion",
    },
    {
      codigo: "1518011000409",
      cum: "20045612-1",
      nombre: "ACETAMINOFEN 500MG TABLETA",
      unidadDosis: 500,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 250,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000512",
      cum: "20078845-1",
      nombre: "AMOXICILINA 500MG CAPSULA",
      unidadDosis: 500,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 500,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000620",
      cum: "20011233-2",
      nombre: "IBUPROFENO 400MG TABLETA",
      unidadDosis: 400,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 400,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000733",
      cum: "20033421-3",
      nombre: "LOSARTAN 50MG TABLETA",
      unidadDosis: 50,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 50,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000845",
      cum: "20019987-1",
      nombre: "METFORMINA 850MG TABLETA",
      unidadDosis: 850,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 850,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000910",
      cum: "20056712-2",
      nombre: "SALBUTAMOL 100MCG/DOSIS INHALADOR",
      unidadDosis: 200,
      unidadMedida: "DOSIS",
      dosisDefecto: 2,
      viaDefecto: "Inhalada",
      calcModo: "unidad",
    },
    {
      codigo: "1518011000994",
      cum: "20071199-2",
      nombre: "OMEPRAZOL 20MG CAPSULA",
      unidadDosis: 20,
      unidadMedida: "MILIGRAMO",
      dosisDefecto: 20,
      viaDefecto: "Oral",
      calcModo: "unidad",
    },
    {
      codigo: "1518011001012",
      cum: "20090001-1",
      nombre: "CLORURO DE SODIO 0.9% X 500ML SOLUCION INYECTABLE",
      unidadDosis: 500,
      unidadMedida: "MILILITRO",
      dosisDefecto: 500,
      viaDefecto: "Intravenosa",
      calcModo: "fraccion",
    },
  ];

  // Módulos reales extraídos de: Módulos - SYAC.html
  const SYAC_MODULOS = {
    operativos: [
      { nombre: "Contratos", desc: "Parametrización de tarifas, convenios EPS y vigencias." },
      { nombre: "Admisiones", desc: "Asignación de ingreso, validación de derechos y manillas.", nav: "enfermeria", action: "open-ingresos" },
      { nombre: "Facturación", desc: "Liquidación en línea integrada con cargos de farmacia y servicios." },
      { nombre: "Hospitalización", desc: "Mapa de camas, traslados e indicadores de giro cama." },
      { nombre: "Citas Médicas", desc: "Agendamiento, recordatorios y Digiturno.", nav: "digiturno-registro" },
      { nombre: "Control de visitantes", desc: "Registro y seguridad de acompañantes." },
      { nombre: "Costos Hospitalarios", desc: "Seguimiento por centro de costo y servicio." },
      { nombre: "Banco de sangre", desc: "Trazabilidad de hemocomponentes." },
      { nombre: "Promoción y prevención", desc: "Programas PyP y seguimiento poblacional." },
      { nombre: "Laboratorio Clínico", desc: "Órdenes, toma de muestra y resultados." },
      { nombre: "Historias clínicas", desc: "Vista 360, evolución y Registro de Enfermería.", nav: "enfermeria" },
      { nombre: "Prescripción Inteligente", desc: "Formulación médica con alertas y dosis.", nav: "historia" },
      { nombre: "Programación de cirugías", desc: "Salas, carros quirúrgicos y hoja de gasto." },
      { nombre: "Inventarios", desc: "Farmacia, despacho por lote, suministros y devoluciones.", nav: "farmacia" },
      { nombre: "Nutrición y dietas", desc: "Asignación y control de dietas hospitalarias." },
    ],
    financieros: [
      { nombre: "Generales y seguridad", desc: "Usuarios, roles, auditoría y parámetros." },
      { nombre: "Contabilidad NIIF", desc: "Registro contable en línea." },
      { nombre: "Tesorería", desc: "Flujo de caja, recaudos y bancos." },
      { nombre: "Cartera", desc: "Control de cuentas por cobrar a EPS." },
      { nombre: "Pagos", desc: "Gestión de proveedores y egresos." },
      { nombre: "Presupuestos oficiales", desc: "Ejecución presupuestal E.S.E." },
      { nombre: "Nómina", desc: "Turnos, liquidación y novedades de personal." },
      { nombre: "Activos fijos", desc: "Inventario y depreciación de equipos." },
      { nombre: "Mantenimiento de Activos fijos", desc: "Órdenes preventivas y correctivas." },
      { nombre: "Contratación Estatal", desc: "Seguimiento contractual y pólizas." },
      { nombre: "Pre-auditoría de cuentas", desc: "Validación previa antes de radicación." },
      { nombre: "Gestión gerencial", desc: "Tableros de control y oportunidad.", nav: "tablero-turnos" },
      { nombre: "Gestión de calidad", desc: "Indicadores, seguridad del paciente y eventos adversos." },
      { nombre: "Quejas y reclamos", desc: "PQRSF y tiempos de respuesta." },
      { nombre: "Producción", desc: "Histogramas de producción e históricos." },
    ],
  };

  // Flujos extraídos de: Procesos - SYAC.html
  const SYAC_PROCESOS = {
    urgencias: {
      titulo: "URGENCIAS",
      pasos: [
        { n: 1, t: "Digiturno", items: ["Organización de la población atendida agrupados según criterio de cada IPS."], nav: "digiturno-registro" },
        { n: 2, t: "Triage", items: ["Comunicación efectiva para clasificación de Triage mediante paneles listados de atención.", "Creación de ingreso automático según clasificación."], nav: "dashboard" },
        { n: 3, t: "Clasificación Triage", items: ["Listas de trabajo que miden el tiempo para indicadores de oportunidad."], nav: "tablero-turnos" },
        { n: 4, t: "Admisión", items: ["Asignación del número de ingreso.", "Validación de derechos y generación de manillas."], nav: "enfermeria", action: "open-ingresos" },
        { n: 5, t: "Consulta", items: ["Vista 360 de las atenciones del paciente.", "Alertas y notificaciones.", "Plan de manejo: medicamentos, laboratorios, imagenología."], nav: "historia" },
        { n: 6, t: "Registro de enfermería", items: ["Consulta de ayudas diagnósticas.", "Notas de enfermería y signos vitales.", "Planilla de medicamentos y trazabilidad."], nav: "enfermeria" },
        { n: 7, t: "Evolución del paciente", items: ["Notas de evolución.", "Indicaciones y recomendaciones de salida.", "Tratamiento externo."], nav: "enfermeria" },
        { n: 8, t: "Egreso del paciente", items: ["El paciente es dado de alta o inicia hospitalización."], nav: "tablero-turnos" },
        { n: 9, t: "Facturación e integración", items: ["Registro contable en línea.", "Trazabilidad de la información administrativa.", "Cartera, Tesorería, NIIF, Presupuesto."], nav: "syac-modulos" },
      ],
      tableros: [
        "Tiempos en oportunidad de atención.",
        "Tiempos de solicitudes de interconsulta.",
        "Tiempos en solicitudes de medicamentos.",
        "Tiempos en solicitudes de exámenes de laboratorio e imagenología.",
        "Indicadores de mortalidad.",
      ],
    },
    hospitalizacion: {
      titulo: "HOSPITALIZACIÓN",
      pasos: [
        { n: 1, t: "Orden de Hospitalización", items: ["Vista 360 de las atenciones.", "Alertas y notificaciones.", "Plan de manejo con medicamentos y ayudas."], nav: "historia" },
        { n: 2, t: "Admisiones y asignación de cama", items: ["Asignación de cama o traslado.", "Mapa de camas por grupo y subgrupo."], nav: "enfermeria", action: "open-ingresos" },
        { n: 3, t: "Historia Clínica", items: ["Asignación de dietas y plan de manejo.", "Interacción con Farmacia, Laboratorio e Imagenología."], nav: "historia" },
        { n: 4, t: "Registro de Enfermería", items: ["Signos vitales y control de plan de manejo.", "Administración y devolución de medicamentos.", "Notas de enfermería."], nav: "enfermeria" },
        { n: 5, t: "Evolución del paciente", items: ["Notas de evolución.", "Tratamiento externo o continuidad en hospitalización."], nav: "enfermeria" },
        { n: 6, t: "Egreso", items: ["Validación de registros clínicos.", "Consolidación de información a la salida."], nav: "tablero-turnos" },
        { n: 7, t: "Facturación e integración", items: ["Consolidación con cartera, contabilidad e inventarios."], nav: "syac-modulos" },
      ],
      tableros: [
        "Tiempos de solicitudes de interconsulta.",
        "Tiempos en solicitudes de medicamentos.",
        "Tiempos en solicitudes de laboratorio e imagenología.",
        "Giro cama, ocupación, estancia promedio y mortalidad.",
      ],
    },
    servicios: {
      titulo: "SERVICIOS PROGRAMADOS",
      pasos: [
        { n: 1, t: "Agendamiento del servicio", items: ["Web, Call Center, recordatorios y PWA."], nav: "digiturno-registro" },
        { n: 2, t: "Reserva de productos y equipos", items: ["Preparación de carros quirúrgicos y recursos."], nav: "farmacia" },
        { n: 3, t: "Admisión y Facturación", items: ["Digiturno.", "Liquidación de consulta externa agendada."], nav: "digiturno-llamado" },
        { n: 4, t: "Historia Clínica", items: ["AEIPI, Odontología, Anestesia, consentimiento informado."], nav: "historia" },
        { n: 5, t: "Diagnóstico", items: ["Resultados de laboratorio e imágenes."], nav: "historia" },
        { n: 6, t: "Descripción Quirúrgica", items: ["Formato personalizable y procedimiento ejecutado."] },
        { n: 7, t: "Registro de enfermería", items: ["Hoja de gasto, signos vitales y medicamentos."], nav: "enfermeria" },
        { n: 8, t: "Evolución", items: ["Indicaciones de salida y tratamiento externo."], nav: "tablero-turnos" },
      ],
      tableros: [
        "Listado de pendientes.",
        "Histograma de producción.",
        "Tiempos programados vs tiempos reales.",
        "Tableros históricos.",
      ],
    },
  };

  // Iconos SVG monocromáticos (reemplazan emojis/símbolos por trazos nítidos)
  const SVG_PATHS = {
    home: `<path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/>`,
    file: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>`,
    nurse: `<path d="M12 5v14"/><path d="M5 12h14"/>`,
    ticket: `<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>`,
    megaphone: `<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>`,
    pill: `<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>`,
    tv: `<rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>`,
    grid: `<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>`,
    flow: `<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>`,
    refresh: `<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>`,
    edit: `<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>`,
    volume: `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>`,
    check: `<polyline points="20 6 9 17 4 12"/>`,
    chart: `<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>`,
  };

  function svgIcon(name, size = 15) {
    const body = SVG_PATHS[name] || SVG_PATHS.file;
    return `<svg class="dg-ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  // Control de acceso basado en roles (RBAC) — principio de mínimo privilegio
  const VIEW_LABELS = {
    dashboard: "Inicio / Procesos",
    enfermeria: "Registro de Enfermería",
    historia: "Historia Clínica / Formulación",
    farmacia: "Despacho Farmacia y Lotes",
    "digiturno-registro": "Registro Digiturno",
    "digiturno-llamado": "Llamado Digiturno",
    "tablero-turnos": "Tablero Control de Entrega Turno",
    "syac-modulos": "Módulos SYAC",
    "syac-procesos": "Procesos SYAC",
  };

  const MODULE_LABELS = {
    hc: "HISTORIAS CLÍNICAS",
    farmacia: "FARMACIA E INVENTARIOS",
    turnos: "DIGITURNO Y DISPENSACIÓN",
    syac: "MÓDULOS Y PROCESOS SYAC",
  };

  const ROLE_POLICIES = {
    Enfermería: {
      label: "Enfermería",
      moduleDefault: "hc",
      homeView: "enfermeria",
      modules: ["hc", "syac"],
      views: ["dashboard", "enfermeria", "tablero-turnos", "syac-modulos", "syac-procesos"],
      actions: ["open-ingresos", "aplicar-med", "editar-control", "finalizar-formula", "devolucion-crear", "solicitud-insumo", "registro-enfermeria", "entrega-turno", "export-fhir"],
    },
    Farmacia: {
      label: "Farmacia / Dispensación",
      moduleDefault: "farmacia",
      homeView: "farmacia",
      modules: ["farmacia", "turnos", "syac"],
      views: ["dashboard", "farmacia", "digiturno-registro", "digiturno-llamado", "tablero-turnos", "syac-modulos", "syac-procesos"],
      actions: ["despachar", "confirmar-devolucion", "emitir-turno", "llamar-turno", "entrega-turno"],
    },
    Médico: {
      label: "Médico Prescriptor",
      moduleDefault: "hc",
      homeView: "historia",
      modules: ["hc", "syac"],
      views: ["dashboard", "historia", "enfermeria", "syac-modulos", "syac-procesos"],
      actions: ["open-ingresos", "nueva-formula", "export-fhir"],
    },
    Coordinador: {
      label: "Coordinador de Turnos",
      moduleDefault: "turnos",
      homeView: "tablero-turnos",
      modules: ["turnos", "syac"],
      views: ["dashboard", "tablero-turnos", "digiturno-registro", "digiturno-llamado", "syac-modulos", "syac-procesos"],
      actions: ["emitir-turno", "llamar-turno", "entrega-turno"],
    },
  };

  function getRolePolicy(rol = state.session.rol) {
    return ROLE_POLICIES[rol] || ROLE_POLICIES.Enfermería;
  }

  function canAccessView(viewId) {
    return getRolePolicy().views.includes(viewId);
  }

  function canAccessModule(modKey) {
    return getRolePolicy().modules.includes(modKey);
  }

  function canDo(action) {
    return getRolePolicy().actions.includes(action);
  }

  // Menú lateral DGH (extraído de frame_042.jpg!)
  const SIDEBAR_MENUS = {
    hc: [
      { id: "dashboard", label: "Inicio / Procesos", icon: "home" },
      { id: "triage", label: "Triage", icon: "file", nav: "syac-procesos" },
      { id: "clasif-triage", label: "Clasificación Triage", icon: "file", nav: "syac-procesos" },
      { id: "historia", label: "Historia Clínica", icon: "file" },
      { id: "folios-abiertos", label: "Listado de Folios Abiertos", icon: "file", action: "open-ingresos" },
      { id: "ordenes-hosp", label: "Órdenes de Hospitalización", icon: "file", nav: "historia" },
      { id: "constancias", label: "Constancias", icon: "file", muted: true },
      { id: "autorizaciones", label: "Autorización de Intervenciones", icon: "file", muted: true },
      { id: "incapacidades", label: "Incapacidades Médicas", icon: "file", muted: true },
      { id: "resultados", label: "Resultados a Procedimientos", icon: "file", muted: true },
      { id: "epicrisis", label: "Epicrisis Pendientes", icon: "file", muted: true },
      { id: "enfermeria", label: "Registro de Enfermería", icon: "nurse", badgeKey: "pAplicacion" },
      { id: "vacunacion", label: "Vacunación Paciente", icon: "file", muted: true },
      { id: "eventos-adv", label: "Registro de Eventos Adversos", icon: "file", muted: true },
      { id: "interconsultas", label: "InterConsultas Pendientes", icon: "file", muted: true },
      { id: "digiturno-registro", label: "Registro Digiturno", icon: "ticket" },
      { id: "digiturno-llamado", label: "Llamado Digiturno", icon: "megaphone", badgeKey: "enEspera", badgeCls: "nav-badge-amber" },
      { id: "tablero-turnos", label: "Tablero Control de Entrega Turno", icon: "chart" },
      { id: "farmacia", label: "Despacho Farmacia", icon: "pill", badgeKey: "pDespacho", badgeCls: "nav-badge-green" },
    ],
    farmacia: [
      { id: "farmacia", label: "Despacho y Lotes Farmacia", icon: "pill", badgeKey: "pDespacho", badgeCls: "nav-badge-green" },
      { id: "digiturno-llamado", label: "Llamado Digiturno Ventanilla", icon: "megaphone", badgeKey: "enEspera", badgeCls: "nav-badge-amber" },
      { id: "digiturno-registro", label: "Registro Digiturno", icon: "ticket" },
      { id: "enfermeria", label: "Planilla de Medicamentos", icon: "nurse", badgeKey: "pAplicacion" },
      { id: "tablero-turnos", label: "Tablero Entrega de Turno", icon: "chart" },
      { id: "historia", label: "Nueva Fórmula Médica", icon: "file" },
    ],
    turnos: [
      { id: "digiturno-registro", label: "Registro Digiturno (Kiosko)", icon: "ticket" },
      { id: "digiturno-llamado", label: "Llamado Digiturno (Consola)", icon: "megaphone", badgeKey: "enEspera", badgeCls: "nav-badge-amber" },
      { id: "tablero-turnos", label: "Tablero Control de Entrega Turno", icon: "tv" },
      { id: "farmacia", label: "Cola de Despacho Farmacia", icon: "pill", badgeKey: "pDespacho", badgeCls: "nav-badge-green" },
      { id: "enfermeria", label: "Registro de Enfermería", icon: "nurse" },
    ],
    syac: [
      { id: "syac-modulos", label: "Módulos Dinámica Gerencial", icon: "grid" },
      { id: "syac-procesos", label: "Procesos (Urg./Hosp./Serv.)", icon: "flow" },
      { id: "dashboard", label: "Inicio / Procesos", icon: "home" },
      { id: "enfermeria", label: "Registro de Enfermería", icon: "nurse" },
    ],
  };

  // -------------------------------------------------------------------------
  // Estado inicial realista (100% sintético / ficticio — cero nombres reales)
  // -------------------------------------------------------------------------

  function crearEstadoInicial() {
    return {
      session: {
        authenticated: false,
        usuario: "SYAC2",
        rol: "Enfermería",
        areaServicio: "Urgencias",
        centroCodigo: "001",
        centroNombre: "HOSPITAL SIMULADO SEDE CENTRAL E.S.E.",
        turnoActual: 2,
      },
      ui: {
        activeView: "dashboard",
        activeModule: "hc",
        activeReTab: "medicamentos",
        activeMedSubtab: "formulas-activas",
        buscarFormulas: "aplicacion", // aplicacion | despacho
        sortProxAsc: true,
        selectedIngresoId: "ING-1669944",
        globalFechaApl: "16/09/2024 13:00",
        apiAvailable: false,
      },
      counters: {
        folio: 131,
        suministro: 4003425,
        ingreso: 1669950,
        turnoSeq: { U: 2, P: 2, F: 3, C: 1, D: 1 },
      },
      lotes: [
        { id: "LOT-1",  bodegaCodigo: "BOD-URG-01", bodegaNombre: "Farmacia Satélite Urgencias",             tipoAtencion: "URGENCIAS",    permiteDispensar: true,  medCodigo: "1518011000001", lote: "88056",   vence: "2027-08-30", stock: 24,  stockMinimo: 10 },
        { id: "LOT-2",  bodegaCodigo: "BOD-URG-01", bodegaNombre: "Farmacia Satélite Urgencias",             tipoAtencion: "URGENCIAS",    permiteDispensar: true,  medCodigo: "1518011000001", lote: "91B40",   vence: "2028-02-15", stock: 18,  stockMinimo: 10 },
        { id: "LOT-3",  bodegaCodigo: "BOD-URG-01", bodegaNombre: "Farmacia Satélite Urgencias",             tipoAtencion: "URGENCIAS",    permiteDispensar: true,  medCodigo: "1518011000409", lote: "23A689",  vence: "2027-11-20", stock: 120, stockMinimo: 30 },
        { id: "LOT-6",  bodegaCodigo: "BOD-URG-01", bodegaNombre: "Farmacia Satélite Urgencias",             tipoAtencion: "URGENCIAS",    permiteDispensar: true,  medCodigo: "1518011000620", lote: "IBU-301", vence: "2027-06-30", stock: 45,  stockMinimo: 15 },
        { id: "LOT-11", bodegaCodigo: "BOD-URG-01", bodegaNombre: "Farmacia Satélite Urgencias",             tipoAtencion: "URGENCIAS",    permiteDispensar: true,  medCodigo: "1518011001012", lote: "SSN-445", vence: "2027-05-15", stock: 34,  stockMinimo: 15 },
        { id: "LOT-4",  bodegaCodigo: "BOD-HOS-01", bodegaNombre: "Farmacia Hospitalaria / Dosis Unitaria",  tipoAtencion: "HOSPITALARIO", permiteDispensar: true,  medCodigo: "1518011000409", lote: "24C112",  vence: "2028-04-10", stock: 80,  stockMinimo: 25 },
        { id: "LOT-5",  bodegaCodigo: "BOD-HOS-01", bodegaNombre: "Farmacia Hospitalaria / Dosis Unitaria",  tipoAtencion: "HOSPITALARIO", permiteDispensar: true,  medCodigo: "1518011000512", lote: "AMX-774", vence: "2027-09-12", stock: 60,  stockMinimo: 20 },
        { id: "LOT-10", bodegaCodigo: "BOD-HOS-01", bodegaNombre: "Farmacia Hospitalaria / Dosis Unitaria",  tipoAtencion: "HOSPITALARIO", permiteDispensar: true,  medCodigo: "1518011000994", lote: "OMP-619", vence: "2027-10-05", stock: 75,  stockMinimo: 20 },
        { id: "LOT-12", bodegaCodigo: "BOD-HOS-01", bodegaNombre: "Farmacia Hospitalaria / Dosis Unitaria",  tipoAtencion: "HOSPITALARIO", permiteDispensar: true,  medCodigo: "1518011001012", lote: "SSN-445", vence: "2027-05-15", stock: 50,  stockMinimo: 20 },
        { id: "LOT-7",  bodegaCodigo: "BOD-AMB-01", bodegaNombre: "Farmacia Ambulatoria / Consulta Externa", tipoAtencion: "AMBULATORIO",  permiteDispensar: true,  medCodigo: "1518011000733", lote: "LOS-908", vence: "2027-12-01", stock: 0,   stockMinimo: 30 },
        { id: "LOT-8",  bodegaCodigo: "BOD-AMB-01", bodegaNombre: "Farmacia Ambulatoria / Consulta Externa", tipoAtencion: "AMBULATORIO",  permiteDispensar: true,  medCodigo: "1518011000845", lote: "MET-512", vence: "2028-01-18", stock: 100, stockMinimo: 30 },
        { id: "LOT-9",  bodegaCodigo: "BOD-AMB-01", bodegaNombre: "Farmacia Ambulatoria / Consulta Externa", tipoAtencion: "AMBULATORIO",  permiteDispensar: true,  medCodigo: "1518011000910", lote: "SLB-204", vence: "2027-07-22", stock: 16,  stockMinimo: 20 },
        { id: "LOT-13", bodegaCodigo: "BOD-CEN-01", bodegaNombre: "Almacén Central / Recepción Técnica",     tipoAtencion: "CENTRAL",      permiteDispensar: false, medCodigo: "1518011000733", lote: "LOS-908", vence: "2027-12-01", stock: 300, stockMinimo: 60 },
        { id: "LOT-14", bodegaCodigo: "BOD-CEN-01", bodegaNombre: "Almacén Central / Recepción Técnica",     tipoAtencion: "CENTRAL",      permiteDispensar: false, medCodigo: "1518011000409", lote: "24C112",  vence: "2028-04-10", stock: 500, stockMinimo: 100 },
        { id: "LOT-15", bodegaCodigo: "BOD-CEN-01", bodegaNombre: "Almacén Central / Recepción Técnica",     tipoAtencion: "CENTRAL",      permiteDispensar: false, medCodigo: "1518011001012", lote: "SSN-445", vence: "2027-05-15", stock: 180, stockMinimo: 40 },
        { id: "LOT-16", bodegaCodigo: "BOD-AMB-03", bodegaNombre: "Punto de Dispensación Norte",             tipoAtencion: "AMBULATORIO",  permiteDispensar: true,  medCodigo: "1518011000845", lote: "MET-512", vence: "2028-01-18", stock: 60,  stockMinimo: 20 },
      ],
      // Pacientes e ingresos abiertos (el principal replica exactamente al de prueba del video)
      ingresos: [
        {
          id: "ING-1669944",
          numero: "1669944",
          documento: "12345678",
          tipoDoc: "Cédula de ciudadanía",
          nombre1: "PRUEBA",
          nombre2: "",
          apellido1: "PRUEBA",
          apellido2: "ACCTRA",
          nombreCompleto: "PRUEBA PRUEBA ACCTRA",
          edad: "24 Años / 8 Meses / 15 Días",
          sexo: "Masculino",
          estadoCivil: "Soltero",
          eps: "EPS Bienestar Total",
          areaCodigo: "002",
          areaNombre: "URGENCIAS",
          tipoIngreso: "Ambulatorio",
          cama: "",
          fechaIngreso: "13/09/2024 08:34:29 a.m.",
          estado: "Registrado",
          centro: "HOSPITAL SIMULADO SEDE CENTRAL E.S.E.",
          alertas: ["Contraindicaciones de Medicamentos: 1 (Alergia reportada a Penicilina)"],
          signos: [
            { tipo: "PRESION ARTERIAL", fecha: "16/09/2024", min: "", max: "", valor: "120/80" },
            { tipo: "TEMPERATURA", fecha: "16/09/2024", min: "", max: "", valor: "38" },
          ],
          liquidos: [],
          notas: [
            { fecha: "16/09/2024 13:15", turno: 2, autor: "SYAC2 PRUEBAS", texto: "Paciente ingresa con cuadro febril leve, consciente y orientado. Se verifica orden médica activa." },
          ],
          peso: 72,
          talla: 174,
          origen: "demo",
        },
        {
          id: "ING-1669945",
          numero: "1669945",
          documento: "900112233",
          tipoDoc: "Cédula de ciudadanía",
          nombre1: "MARIANA",
          nombre2: "SOFIA",
          apellido1: "SALAZAR",
          apellido2: "PINEDA",
          nombreCompleto: "MARIANA SOFIA SALAZAR PINEDA",
          edad: "38 Años / 3 Meses / 4 Días",
          sexo: "Femenino",
          estadoCivil: "Casada",
          eps: "EPS Vida Plena",
          areaCodigo: "003",
          areaNombre: "HOSPITALIZACION",
          tipoIngreso: "Hospitalario",
          cama: "INT2-14",
          fechaIngreso: "15/09/2024 10:12:00 a.m.",
          estado: "Registrado",
          centro: "HOSPITAL SIMULADO SEDE CENTRAL E.S.E.",
          alertas: [],
          signos: [
            { tipo: "PRESION ARTERIAL", fecha: "16/09/2024", min: "", max: "", valor: "132/84" },
            { tipo: "SATURACION O2", fecha: "16/09/2024", min: "", max: "", valor: "96%" },
          ],
          liquidos: [{ fecha: "16/09/2024 09:00", tipo: "Administrado", nombre: "SSN 0.9%", cantidad: 500 }],
          notas: [],
          peso: 64,
          talla: 162,
          origen: "demo",
        },
        {
          id: "ING-1669946",
          numero: "1669946",
          documento: "900445566",
          tipoDoc: "Cédula de ciudadanía",
          nombre1: "CARLOS",
          nombre2: "EDUARDO",
          apellido1: "MENDOZA",
          apellido2: "RUIZ",
          nombreCompleto: "CARLOS EDUARDO MENDOZA RUIZ",
          edad: "67 Años / 1 Mes / 19 Días",
          sexo: "Masculino",
          estadoCivil: "Unión libre",
          eps: "EPS Horizonte Salud",
          areaCodigo: "001",
          areaNombre: "CONSULTA EXTERNA",
          tipoIngreso: "Ambulatorio",
          cama: "",
          fechaIngreso: "16/09/2024 07:45:00 a.m.",
          estado: "Registrado",
          centro: "UNIDAD DE URGENCIAS Y FARMACIA CENTRAL",
          alertas: ["Paciente Prioritario — Adulto mayor (Crónico HTA)"],
          signos: [{ tipo: "PRESION ARTERIAL", fecha: "16/09/2024", min: "", max: "", valor: "145/90" }],
          liquidos: [],
          notas: [],
          peso: 79,
          talla: 170,
          origen: "demo",
        },
        {
          id: "ING-1669947",
          numero: "1669947",
          documento: "900778899",
          tipoDoc: "Cédula de ciudadanía",
          nombre1: "LAURA",
          nombre2: "VALENTINA",
          apellido1: "CARDENAS",
          apellido2: "GOMEZ",
          nombreCompleto: "LAURA VALENTINA CARDENAS GOMEZ",
          edad: "29 Años / 5 Meses / 2 Días",
          sexo: "Femenino",
          estadoCivil: "Soltera",
          eps: "EPS Nueva Esperanza",
          areaCodigo: "002",
          areaNombre: "URGENCIAS",
          tipoIngreso: "Urgencias",
          cama: "OBS-04",
          fechaIngreso: "16/09/2024 14:10:00 p.m.",
          estado: "Registrado",
          centro: "UNIDAD DE URGENCIAS Y FARMACIA CENTRAL",
          alertas: [],
          signos: [{ tipo: "FRECUENCIA CARDIACA", fecha: "16/09/2024", min: "", max: "", valor: "92" }],
          liquidos: [],
          notas: [],
          peso: 58,
          talla: 165,
          origen: "demo",
        },
      ],
      // Fórmulas médicas (las dos primeras replican exactamente frame_125.jpg!)
      formulas: [
        {
          id: "RX-001",
          ingresoId: "ING-1669944",
          medCodigo: "1518011000001",
          medNombre: "ACETAMINOFEN 150 MG/5ML JARABE X 60ML",
          cum: "20045612-9",
          estadoFormula: "Activa", // Activa | Finalizada | Vencida
          fechaFormula: "16/09/2024 17:18",
          fechaVencimiento: "17/09/2024 17:18",
          proxAplicacion: "16/09/2024 17:18",
          formuladoPor: "SYAC2 PRUEBAS",
          folio: "127",
          areaServicio: "URGENCIAS",
          cie10: "R50.9 - Fiebre no especificada",
          dosis: 10,
          unidadMedida: "MILILITRO",
          via: "Oral",
          frecuenciaHoras: 8,
          duracionHoras: 24,
          unidadDosis: 60,
          calcModo: "fraccion",
          solicitada: 1,
          despachada: 1,
          aplicada: 0,
          devEnf: 0,
          devInv: 0,
          indicaciones: "Administrar si temperatura > 38°C",
          despacho: {
            suministro: "00000004003422",
            lote: "88056",
            cantidad: 1,
            fecha: "16/09/2024 17:20",
            responsable: "FARMACIA CENTRAL",
            turnoCodigo: "U-001",
            turnoEnf: 2,
          },
          controles: [],
          origen: "demo",
        },
        {
          id: "RX-002",
          ingresoId: "ING-1669944",
          medCodigo: "1518011000409",
          medNombre: "ACETAMINOFEN 500MG TABLETA",
          cum: "20045612-1",
          estadoFormula: "Activa",
          fechaFormula: "16/09/2024 17:18",
          fechaVencimiento: "17/09/2024 17:18",
          proxAplicacion: "16/09/2024 17:18",
          formuladoPor: "SYAC2 PRUEBAS",
          folio: "127",
          areaServicio: "URGENCIAS",
          cie10: "R50.9 - Fiebre no especificada",
          dosis: 250,
          unidadMedida: "MILIGRAMO",
          via: "Oral",
          frecuenciaHoras: 8,
          duracionHoras: 24,
          unidadDosis: 500,
          calcModo: "unidad",
          solicitada: 3,
          despachada: 3,
          aplicada: 0,
          devEnf: 0,
          devInv: 0,
          indicaciones: "Administrar cada 8 horas por 24 horas",
          despacho: {
            suministro: "00000004003422",
            lote: "23A689",
            cantidad: 3,
            fecha: "16/09/2024 17:20",
            responsable: "FARMACIA CENTRAL",
            turnoCodigo: "U-001",
            turnoEnf: 2,
          },
          controles: [],
          origen: "demo",
        },
        {
          id: "RX-003",
          ingresoId: "ING-1669944",
          medCodigo: "1518011001012",
          medNombre: "CLORURO DE SODIO 0.9% X 500ML SOLUCION INYECTABLE",
          cum: "20090001-1",
          estadoFormula: "Activa",
          fechaFormula: "16/09/2024 17:35",
          fechaVencimiento: "18/09/2024 17:35",
          proxAplicacion: "16/09/2024 17:35",
          formuladoPor: "DRA. MARIA LOPEZ",
          folio: "128",
          areaServicio: "URGENCIAS",
          cie10: "E86 - Depleción de volumen",
          dosis: 500,
          unidadMedida: "MILILITRO",
          via: "Intravenosa",
          frecuenciaHoras: 12,
          duracionHoras: 24,
          unidadDosis: 500,
          calcModo: "fraccion",
          solicitada: 2,
          despachada: 0,
          aplicada: 0,
          devEnf: 0,
          devInv: 0,
          indicaciones: "Pasar 500mL en infusión según indicación médica",
          despacho: null, // Pendiente de despacho!
          controles: [],
          origen: "demo",
        },
        {
          id: "RX-004",
          ingresoId: "ING-1669945",
          medCodigo: "1518011000512",
          medNombre: "AMOXICILINA 500MG CAPSULA",
          cum: "20078845-1",
          estadoFormula: "Activa",
          fechaFormula: "16/09/2024 11:00",
          fechaVencimiento: "23/09/2024 11:00",
          proxAplicacion: "16/09/2024 19:00",
          formuladoPor: "DR. CARLOS RAMIREZ",
          folio: "129",
          areaServicio: "HOSPITALIZACION",
          cie10: "J06.9 - Infección respiratoria aguda",
          dosis: 500,
          unidadMedida: "MILIGRAMO",
          via: "Oral",
          frecuenciaHoras: 8,
          duracionHoras: 168,
          unidadDosis: 500,
          calcModo: "unidad",
          solicitada: 6,
          despachada: 6,
          aplicada: 1,
          devEnf: 0,
          devInv: 0,
          indicaciones: "No omitir dosis. Verificar alergias.",
          despacho: {
            suministro: "00000004003423",
            lote: "AMX-774",
            cantidad: 6,
            fecha: "16/09/2024 11:18",
            responsable: "FARMACIA CENTRAL",
            turnoCodigo: "F-001",
            turnoEnf: 1,
          },
          controles: [
            {
              id: "CTRL-001",
              fecha: "16/09/2024 11:30",
              lote: "AMX-774",
              cDosis: 500,
              cantidad: 1,
              respuesta: "Se Realizo",
              dosisNota: "1 cápsula vía oral",
              observacion: "Tolerancia adecuada",
              responsable: "SYAC2 PRUEBAS",
              turno: 1,
            },
          ],
          origen: "demo",
        },
        {
          id: "RX-005",
          ingresoId: "ING-1669946",
          medCodigo: "1518011000733",
          medNombre: "LOSARTAN 50MG TABLETA",
          cum: "20033421-3",
          estadoFormula: "Activa",
          fechaFormula: "16/09/2024 08:20",
          fechaVencimiento: "16/10/2024 08:20",
          proxAplicacion: "16/09/2024 08:20",
          formuladoPor: "DR. ANDRES TORRES",
          folio: "130",
          areaServicio: "CONSULTA EXTERNA",
          cie10: "I10 - Hipertensión esencial",
          dosis: 50,
          unidadMedida: "MILIGRAMO",
          via: "Oral",
          frecuenciaHoras: 24,
          duracionHoras: 720,
          unidadDosis: 50,
          calcModo: "unidad",
          solicitada: 30,
          despachada: 0,
          aplicada: 0,
          devEnf: 0,
          devInv: 0,
          indicaciones: "Tomar 1 tableta cada mañana",
          despacho: null,
          controles: [],
          origen: "demo",
        },
        {
          id: "RX-006",
          ingresoId: "ING-1669947",
          medCodigo: "1518011000620",
          medNombre: "IBUPROFENO 400MG TABLETA",
          cum: "20011233-2",
          estadoFormula: "Activa",
          fechaFormula: "16/09/2024 14:30",
          fechaVencimiento: "18/09/2024 14:30",
          proxAplicacion: "16/09/2024 14:30",
          formuladoPor: "DRA. MARIA LOPEZ",
          folio: "131",
          areaServicio: "URGENCIAS",
          cie10: "M54.5 - Lumbago",
          dosis: 400,
          unidadMedida: "MILIGRAMO",
          via: "Oral",
          frecuenciaHoras: 8,
          duracionHoras: 72,
          unidadDosis: 400,
          calcModo: "unidad",
          solicitada: 9,
          despachada: 0,
          aplicada: 0,
          devEnf: 0,
          devInv: 0,
          indicaciones: "Administrar con alimentos",
          despacho: null,
          controles: [],
          origen: "demo",
        },
      ],
      devoluciones: [],
      solicitudesInsumos: [],
      turnosDigiturno: [
        {
          id: "DT-1",
          codigo: "U-001",
          cat: "U",
          ingresoId: "ING-1669944",
          pacienteNombre: "PRUEBA PRUEBA ACCTRA",
          documento: "12345678",
          obs: "Dispensación inicial urgencias (Folio 127)",
          emitidoTs: Date.now() - 26 * 60000,
          llamadoTs: Date.now() - 21 * 60000,
          finalizadoTs: Date.now() - 18 * 60000,
          estado: "Atendido", // En Espera | Llamado | Atendido | Ausente
          ventanilla: "Ventanilla 3",
          turnoEnf: 2,
        },
        {
          id: "DT-2",
          codigo: "P-001",
          cat: "P",
          ingresoId: "ING-1669946",
          pacienteNombre: "CARLOS EDUARDO MENDOZA RUIZ",
          documento: "900445566",
          obs: "Reclama fórmula crónica Losartán 50mg",
          emitidoTs: Date.now() - 12 * 60000,
          llamadoTs: null,
          finalizadoTs: null,
          estado: "En Espera",
          ventanilla: "",
          turnoEnf: 2,
        },
        {
          id: "DT-3",
          codigo: "U-002",
          cat: "U",
          ingresoId: "ING-1669947",
          pacienteNombre: "LAURA VALENTINA CARDENAS GOMEZ",
          documento: "900778899",
          obs: "Analgesia urgencias (Ibuprofeno 400mg)",
          emitidoTs: Date.now() - 6 * 60000,
          llamadoTs: null,
          finalizadoTs: null,
          estado: "En Espera",
          ventanilla: "",
          turnoEnf: 2,
        },
        {
          id: "DT-4",
          codigo: "F-002",
          cat: "F",
          ingresoId: "ING-1669944",
          pacienteNombre: "PRUEBA PRUEBA ACCTRA",
          documento: "12345678",
          obs: "Pendiente Cloruro de Sodio 0.9%",
          emitidoTs: Date.now() - 4 * 60000,
          llamadoTs: null,
          finalizadoTs: null,
          estado: "En Espera",
          ventanilla: "",
          turnoEnf: 2,
        },
      ],
      entregasTurno: [
        {
          id: "ENT-1",
          fecha: "16/09/2024 13:00",
          turnoSale: 1,
          turnoEntra: 2,
          responsable: "SYAC2 PRUEBAS",
          pendAplicar: 2,
          pendDespachar: 3,
          obs: "Se entrega turno con 2 fórmulas de acetaminofén ya despachadas (Sum. 00000004003422) pendientes de aplicación.",
        },
      ],
    };
  }

  let state = loadState();
  let editingControlCtx = null; // { rxId, controlId|null }
  let activeListadoRxId = null;
  let activeDespachoRxId = null;
  let selectedDtCat = "F";
  let lastJsonExport = { name: "trazabilidad.json", content: "{}" };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.ingresos && parsed.formulas) {
          return parsed;
        }
      }
    } catch (_) { /* ignore storage errors */ }
    return crearEstadoInicial();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) { /* ignore */ }
  }

  // -------------------------------------------------------------------------
  // Utilidades de formato, fechas y seguridad HTML
  // -------------------------------------------------------------------------

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtNum(val, decimals = 3) {
    const n = Number(val) || 0;
    return n.toFixed(decimals).replace(".", ",");
  }

  function fmtApplied(val) {
    const n = Number(val) || 0;
    if (Math.abs(n - Math.round(n)) < 0.0005) return String(Math.round(n));
    return n.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  }

  // Parse "DD/MM/YYYY HH:mm" -> Date
  function parseDGDate(str) {
    if (!str) return null;
    const m = String(str).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] || 0), Number(m[5] || 0));
  }

  function formatDGDate(d) {
    const pad = (x) => String(x).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function addHoursDG(str, hours) {
    const d = parseDGDate(str) || new Date();
    d.setHours(d.getHours() + Number(hours || 0));
    return formatDGDate(d);
  }

  function isoToDGDate(isoDate, timeStr = "17:20") {
    const [y, m, d] = String(isoDate).split("-");
    if (!y || !m || !d) return formatDGDate(new Date());
    return `${d}/${m}/${y} ${timeStr}`;
  }

  function calcularAplicar(rx, cDosis) {
    const dose = Number(cDosis) || 0;
    if (rx.calcModo === "fraccion" && rx.unidadDosis > 0) {
      return Number((dose / rx.unidadDosis).toFixed(3));
    }
    // En tabletas/cápsulas (como frame_125.jpg: 250mg de tableta 500mg -> 1.000 unidad)
    if (dose <= 0) return 0;
    const ratio = dose / (rx.unidadDosis || dose);
    return Number(Math.max(1, Math.round(ratio * 1000) / 1000 >= 1 ? Math.ceil(ratio) : 1).toFixed(3));
  }

  function calcularDisponible(rx) {
    const disp = (rx.despachada || 0) - (rx.aplicada || 0) - (rx.devInv || 0);
    return Math.max(0, Number(disp.toFixed(3)));
  }

  function playChime() {
    if (!document.getElementById("dt-sound-toggle")?.checked) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [659.25, 523.25];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.22);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.22);
        osc.stop(ctx.currentTime + i * 0.22 + 0.36);
      });
    } catch (_) { /* audio not allowed */ }
  }

  // Toast inferior verde (exacto al video!)
  let toastTimer = null;
  function showToast(text, tipo = "success") {
    const el = document.getElementById("dg-toast");
    const txt = document.getElementById("dg-toast-text");
    const icon = document.getElementById("dg-toast-icon");
    el.className = "dg-toast";
    if (tipo === "error") {
      el.classList.add("toast-error");
      icon.textContent = "!";
    } else if (tipo === "info") {
      el.classList.add("toast-info");
      icon.textContent = "i";
    } else {
      icon.textContent = "✓";
    }
    txt.textContent = text;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3800);
  }

  // Alerta modal "DG Web" (exacta a frame_475.jpg!)
  function showDGAlert(message, icon = "×") {
    document.getElementById("dg-alert-message").textContent = message;
    document.getElementById("dg-alert-icon").textContent = icon;
    document.getElementById("modal-dg-alert").classList.remove("hidden");
  }

  function openModal(id) {
    document.getElementById(id).classList.remove("hidden");
  }

  function closeModal(id) {
    document.getElementById(id).classList.add("hidden");
  }

  function getSelectedIngreso() {
    return state.ingresos.find((i) => i.id === state.ui.selectedIngresoId) || state.ingresos[0];
  }

  function getCounters() {
    const ing = getSelectedIngreso();
    const pApl = ing
      ? state.formulas.filter((f) => f.ingresoId === ing.id && f.estadoFormula === "Activa" && f.despachada > 0).length
      : 0;
    const pDesp = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada === 0).length;
    const enEspera = state.turnosDigiturno.filter((t) => t.estado === "En Espera").length;
    return { pAplicacion: pApl, pDespacho: pDesp, enEspera };
  }

  // -------------------------------------------------------------------------
  // Navegación & Auth (Login -> Información Asistencial -> App Shell)
  // -------------------------------------------------------------------------

  function renderCentrosList(filter = "") {
    const list = document.getElementById("centro-lista");
    const q = filter.trim().toLowerCase();
    const items = CENTROS_ATENCION.filter(
      (c) => `${c.codigo} ${c.nombre}`.toLowerCase().includes(q)
    );
    list.innerHTML = items
      .map(
        (c) => `
      <div class="centro-option ${c.codigo === state.session.centroCodigo ? "selected" : ""}" data-codigo="${c.codigo}">
        <span>${esc(c.codigo)} - ${esc(c.nombre)}</span>
      </div>`
      )
      .join("");
    list.querySelectorAll(".centro-option").forEach((opt) => {
      opt.onclick = () => {
        const found = CENTROS_ATENCION.find((x) => x.codigo === opt.dataset.codigo);
        if (found) {
          state.session.centroCodigo = found.codigo;
          state.session.centroNombre = found.nombre;
          renderCentrosList(filter);
        }
      };
    });
  }

  function enterApp(resetToRoleHome = false) {
    const policy = getRolePolicy();
    if (resetToRoleHome || !canAccessModule(state.ui.activeModule)) {
      state.ui.activeModule = policy.moduleDefault;
    }
    if (resetToRoleHome || !canAccessView(state.ui.activeView)) {
      state.ui.activeView = policy.homeView;
    }
    saveState();

    document.getElementById("screen-login").classList.add("hidden");
    document.getElementById("screen-asistencial").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");
    document.getElementById("sidebar-username").textContent = state.session.usuario || "SYAC2";
    document.getElementById("sidebar-userrole").textContent = policy.label;

    // Filtrar módulos disponibles según el rol activo
    const modSelect = document.getElementById("sidebar-module-select");
    modSelect.innerHTML = policy.modules
      .map((m) => `<option value="${m}">${esc(MODULE_LABELS[m] || m)}</option>`)
      .join("");
    modSelect.value = state.ui.activeModule;

    updateFooterStatus();
    renderSidebar();
    navigate(state.ui.activeView);
  }

  function updateFooterStatus() {
    const policy = getRolePolicy();
    const turnoTxt = TURNOS_INFO[state.session.turnoActual] || state.session.turnoActual;
    const syncTxt = state.ui.sqlServerConnected
      ? "SQL Server conectado (DGW_Simulador)"
      : state.ui.apiAvailable
      ? "API FastAPI conectada (local)"
      : "Modo Local Simulado";
    document.getElementById("dg-footer-status").textContent =
      `DGEMPRES91 | Perfil: ${policy.label} | ${state.session.areaServicio} - ${state.session.centroCodigo} - ${state.session.centroNombre} | Turno ${turnoTxt} | ${syncTxt}`;
    const dashBadge = document.getElementById("dash-shift-badge");
    if (dashBadge) dashBadge.textContent = `Turno ${turnoTxt}`;
    const tvBadge = document.getElementById("tv-shift-clock");
    if (tvBadge) tvBadge.textContent = `Turno ${turnoTxt}`;
    const strip = document.getElementById("re-turno-actual-strip");
    if (strip) strip.textContent = `TURNO ACTUAL: ${turnoTxt}`;
    const bPill = document.getElementById("banner-turno-pill");
    if (bPill) bPill.textContent = `Turno ${turnoTxt}`;
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebar-nav");
    const policy = getRolePolicy();
    const modKey = canAccessModule(state.ui.activeModule) ? state.ui.activeModule : policy.moduleDefault;
    const q = (document.getElementById("sidebar-search").value || "").trim().toLowerCase();
    const counts = getCounters();

    const items = (SIDEBAR_MENUS[modKey] || SIDEBAR_MENUS.hc).filter((it) => {
      if (!it.label.toLowerCase().includes(q)) return false;
      if (it.action === "open-ingresos") return canDo("open-ingresos");
      if (it.muted) return state.session.rol === "Enfermería" || state.session.rol === "Médico";
      return canAccessView(it.nav || it.id);
    });

    nav.innerHTML = items
      .map((it) => {
        const isActive = state.ui.activeView === it.id;
        const badgeCount = it.badgeKey ? counts[it.badgeKey] : 0;
        const badgeHtml =
          badgeCount > 0
            ? `<span class="nav-badge ${it.badgeCls || ""}">${badgeCount}</span>`
            : "";
        return `
        <button class="sidebar-item ${isActive ? "active" : ""} ${it.muted ? "muted" : ""}" data-side-id="${it.id}">
          <span class="sidebar-item-icon">${svgIcon(it.icon, 15)}</span>
          <span>${esc(it.label)}</span>
          ${badgeHtml}
        </button>`;
      })
      .join("");

    nav.querySelectorAll(".sidebar-item").forEach((btn) => {
      btn.onclick = () => {
        const def = (SIDEBAR_MENUS[modKey] || SIDEBAR_MENUS.hc).find(
          (x) => x.id === btn.dataset.sideId
        );
        if (!def) return;
        if (def.action === "open-ingresos") {
          openIngresosModal();
        } else if (def.muted) {
          showToast(`Módulo "${def.label}" referenciado de DGW.`, "info");
        } else {
          navigate(def.nav || def.id);
        }
      };
    });
  }

  function navigate(viewId) {
    if (!canAccessView(viewId)) {
      const policy = getRolePolicy();
      const label = VIEW_LABELS[viewId] || viewId;
      showDGAlert(`Acceso restringido: el perfil "${policy.label}" no tiene permisos para abrir "${label}".`);
      if (state.ui.activeView !== viewId && canAccessView(state.ui.activeView)) {
        return;
      }
      viewId = policy.homeView;
    }

    state.ui.activeView = viewId;
    saveState();
    document.querySelectorAll(".dg-view").forEach((v) => v.classList.add("hidden"));
    const target = document.getElementById(`view-${viewId}`);
    if (target) target.classList.remove("hidden");
    renderSidebar();
    updateFooterStatus();

    if (viewId === "dashboard") renderDashboard();
    if (viewId === "enfermeria") renderEnfermeria();
    if (viewId === "historia") renderHistoriaView();
    if (viewId === "farmacia") renderFarmaciaView();
    if (viewId === "digiturno-registro") renderDigiturnoRegistro();
    if (viewId === "digiturno-llamado") renderDigiturnoLlamado();
    if (viewId === "tablero-turnos") renderTableroTurnos();
    if (viewId === "syac-modulos") renderSyacModulos("operativos");
    if (viewId === "syac-procesos") renderSyacProcesos("urgencias");
  }

  // -------------------------------------------------------------------------
  // VISTA 1: DASHBOARD / PROCESOS (frame_042.jpg)
  // -------------------------------------------------------------------------

  function renderDashboard() {
    const cards = [
      { title: "Registro de Enfermería", badge: "HC", cls: "", nav: "enfermeria" },
      { title: "Despacho Farmacia", badge: "FA", cls: "card-blue", nav: "farmacia" },
      { title: "Registro Digiturno", badge: "DT", cls: "card-amber", nav: "digiturno-registro" },
      { title: "Llamado Digiturno", badge: "LD", cls: "card-blue", nav: "digiturno-llamado" },
      { title: "Tablero Entrega Turno", badge: "TE", cls: "", nav: "tablero-turnos" },
      { title: "Historia / Formulación", badge: "RX", cls: "card-blue", nav: "historia" },
      { title: "Módulos SYAC", badge: "MD", cls: "", nav: "syac-modulos" },
      { title: "Procesos SYAC", badge: "PR", cls: "card-amber", nav: "syac-procesos" },
    ].filter((c) => canAccessView(c.nav));

    const grid = document.getElementById("dash-process-cards");
    grid.innerHTML = cards
      .map(
        (c) => `
      <div class="dash-proc-card ${c.cls}" data-go="${c.nav}">
        <span class="dash-proc-title">${esc(c.title)}</span>
        <span class="dash-proc-badge">${c.badge}</span>
      </div>`
      )
      .join("");
    grid.querySelectorAll(".dash-proc-card").forEach((el) => {
      el.onclick = () => navigate(el.dataset.go);
    });

    // Ajustar encabezado y botones rápidos según rol
    const policy = getRolePolicy();
    document.getElementById("dash-title").textContent = `${policy.label} — Procesos Habilitados`;
    const addBtn = document.getElementById("btn-dash-add-shortcut");
    addBtn.classList.toggle("hidden", !canAccessView("historia"));

    document.querySelectorAll(".flow-pill").forEach((pill) => {
      const allowed = canAccessView(pill.dataset.nav);
      pill.classList.toggle("flow-pill-locked", !allowed);
      pill.disabled = !allowed;
      pill.title = allowed ? "" : `Restringido para ${policy.label}`;
    });

    const totalActivas = state.formulas.filter((f) => f.estadoFormula === "Activa").length;
    const pDesp = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada === 0).length;
    const pApl = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada > 0).length;
    const enEspera = state.turnosDigiturno.filter((t) => t.estado === "En Espera").length;
    const dosisApl = state.formulas.reduce(
      (acc, f) => acc + f.controles.filter((c) => c.respuesta === "Se Realizo").length,
      0
    );
    const devPend = state.devoluciones.filter((d) => d.estado === "Pendiente Farmacia").length;

    document.getElementById("dash-kpi-grid").innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">Fórmulas Activas</div>
        <div class="kpi-value">${totalActivas}</div>
        <div class="kpi-sub">${pApl} en P.Aplicación</div>
      </div>
      <div class="kpi-card kpi-amber">
        <div class="kpi-label">Pend. Despacho</div>
        <div class="kpi-value">${pDesp}</div>
        <div class="kpi-sub">Cola Farmacia</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-label">Dosis Aplicadas</div>
        <div class="kpi-value">${dosisApl}</div>
        <div class="kpi-sub">Se Realizo</div>
      </div>
      <div class="kpi-card kpi-red">
        <div class="kpi-label">Turnos en Espera</div>
        <div class="kpi-value">${enEspera}</div>
        <div class="kpi-sub">Digiturno activo</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Devoluciones D.Enf</div>
        <div class="kpi-value">${devPend}</div>
        <div class="kpi-sub">Por confirmar D.Inv</div>
      </div>
      <div class="kpi-card kpi-green">
        <div class="kpi-label">Ingresos Abiertos</div>
        <div class="kpi-value">${state.ingresos.length}</div>
        <div class="kpi-sub">${state.session.areaServicio}</div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // VISTA 2: REGISTRO DE ENFERMERÍA (RÉPLICA EXACTA DEL VIDEO)
  // -------------------------------------------------------------------------

  function renderEnfermeria() {
    const ing = getSelectedIngreso();
    if (!ing) return;

    // Tabs superiores
    document.querySelectorAll(".re-tab").forEach((b) =>
      b.classList.toggle("active", b.dataset.reTab === state.ui.activeReTab)
    );
    document.querySelectorAll(".re-panel").forEach((p) => p.classList.add("hidden"));
    const panel = document.getElementById(`re-panel-${state.ui.activeReTab}`);
    if (panel) panel.classList.remove("hidden");

    // Mostrar selector completo en Info General (como frame_100.jpg) y banner en Planilla (frame_125.jpg)
    const showSelector = state.ui.activeReTab === "info-general";
    document.getElementById("re-patient-selector").classList.toggle("hidden", !showSelector);
    document.getElementById("re-patient-banner").classList.toggle("hidden", showSelector);

    // Poblar selector
    document.getElementById("re-input-doc").value = ing.documento;
    document.getElementById("re-input-nombre").value = ing.nombreCompleto;
    document.getElementById("re-input-ingreso").value = ing.numero;
    document.getElementById("re-input-cama").value = ing.cama || "";
    document.getElementById("re-input-fecha-ingreso").value = ing.fechaIngreso;
    document.getElementById("re-input-area-cod").value = ing.areaCodigo;
    document.getElementById("re-input-area-nombre").value = ing.areaNombre;
    document.getElementById("re-input-fecha").value = "2024-09-16";
    document.getElementById("re-select-turno").value = String(state.session.turnoActual);

    // Poblar banner
    document.getElementById("banner-paciente-texto").innerHTML =
      `<strong>Paciente:</strong> ${esc(ing.documento)} - ${esc(ing.nombreCompleto)} - ${esc(ing.sexo)} - ${esc(ing.edad)}`;
    document.getElementById("banner-ingreso-texto").innerHTML =
      `<strong>Ingreso:</strong> ${esc(ing.numero)} - ${esc(ing.tipoIngreso)} - ${esc(ing.areaNombre)}`;

    // Visibilidad de botones según rol (ej. Médico es solo lectura en enfermería)
    document.getElementById("btn-re-tablero").classList.toggle("hidden", !canAccessView("tablero-turnos"));
    document.getElementById("btn-re-agregar").classList.toggle("hidden", !canAccessView("historia"));
    document.getElementById("btn-quick-new-rx").classList.toggle("hidden", !canAccessView("historia"));
    document.getElementById("btn-quick-digiturno").classList.toggle("hidden", !canDo("emitir-turno"));
    document.querySelectorAll("[data-re-action]").forEach((btn) => {
      const a = btn.dataset.reAction;
      let allow = true;
      if (a === "new-rx") allow = canAccessView("historia");
      if (a === "new-turn") allow = canDo("emitir-turno");
      if (a === "go-pharmacy") allow = canAccessView("farmacia");
      if (a === "export-fhir") allow = canDo("export-fhir");
      btn.classList.toggle("hidden", !allow);
    });

    if (state.ui.activeReTab === "info-general") renderInfoGeneral(ing);
    if (state.ui.activeReTab === "medicamentos") renderPlanillaMedicamentos(ing);
    if (state.ui.activeReTab === "liquidos") renderLiquidosTab(ing);
    if (state.ui.activeReTab === "signos") renderSignosTab(ing);
    if (state.ui.activeReTab === "notas") renderNotasTab(ing);
    if (state.ui.activeReTab === "peso-talla") renderAntropometriaTab(ing);
    if (state.ui.activeReTab === "suministros") renderSuministrosTab(ing);
  }

  function renderInfoGeneral(ing) {
    document.getElementById("info-patient-kv").innerHTML = `
      <dt>Tipo doc.:</dt><dd>${esc(ing.tipoDoc)}</dd>
      <dt>Núm. Doc.:</dt><dd>${esc(ing.documento)}</dd>
      <dt>1.º nombre:</dt><dd>${esc(ing.nombre1)}</dd>
      <dt>2.º nombre:</dt><dd>${esc(ing.nombre2 || "—")}</dd>
      <dt>1.º apellido:</dt><dd>${esc(ing.apellido1)}</dd>
      <dt>2.º apellido:</dt><dd>${esc(ing.apellido2 || "—")}</dd>
      <dt>Edad:</dt><dd>${esc(ing.edad)}</dd>
      <dt>Sexo:</dt><dd>${esc(ing.sexo)}</dd>
      <dt>Estado civil:</dt><dd>${esc(ing.estadoCivil)}</dd>
    `;
    document.getElementById("info-admission-kv").innerHTML = `
      <dt>Número:</dt><dd>${esc(ing.numero)}</dd>
      <dt>Tipo:</dt><dd>${esc(ing.tipoIngreso)}</dd>
      <dt>Fecha:</dt><dd>${esc(ing.fechaIngreso.split(" ")[0])}</dd>
      <dt>EPS:</dt><dd>${esc(ing.eps || "—")}</dd>
      <dt>Cama:</dt><dd>${esc(ing.cama || "Ambulatorio")}</dd>
    `;

    // Alertas
    const wAlertas = document.getElementById("widget-alertas");
    if (ing.alertas && ing.alertas.length) {
      wAlertas.innerHTML =
        `<div style="color:#B42E28;font-weight:700;font-size:11px;margin-bottom:4px;">Medicamentos ContraIndicados</div>` +
        ing.alertas.map((a) => `<div class="alert-red-banner"><span>▲</span><span>${esc(a)}</span></div>`).join("");
      document.getElementById("pager-alertas").textContent = `Página 1 de 1 (${ing.alertas.length} items)`;
    } else {
      wAlertas.innerHTML = `<p class="dg-muted-note" style="text-align:center;margin-top:24px;">Sin alertas activas</p>`;
      document.getElementById("pager-alertas").textContent = "Página 1 de 1 (0 items)";
    }

    // Signos vitales
    const wSignos = document.getElementById("widget-signos");
    if (ing.signos.length) {
      wSignos.innerHTML = `<table class="dg-data-grid"><thead><tr><th>Tipo</th><th>Fecha</th><th>Valor</th></tr></thead><tbody>${ing.signos
        .map((s) => `<tr><td>${esc(s.tipo)}</td><td>${esc(s.fecha)}</td><td><strong>${esc(s.valor)}</strong></td></tr>`)
        .join("")}</tbody></table>`;
    } else {
      wSignos.innerHTML = `<p class="dg-muted-note">Sin datos</p>`;
    }
    document.getElementById("pager-signos").textContent = `Página 1 de 1 (${ing.signos.length} items)`;

    // Líquidos
    const wLiq = document.getElementById("widget-liquidos");
    if (ing.liquidos.length) {
      wLiq.innerHTML = `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Tipo</th><th>Nombre</th><th>mL</th></tr></thead><tbody>${ing.liquidos
        .map((l) => `<tr><td>${esc(l.fecha)}</td><td>${esc(l.tipo)}</td><td>${esc(l.nombre)}</td><td>${l.cantidad}</td></tr>`)
        .join("")}</tbody></table>`;
    } else {
      wLiq.innerHTML = `<p class="dg-muted-note" style="text-align:center;margin-top:34px;">Sin datos</p>`;
    }

    // Información Medicamentos
    const rxList = state.formulas.filter((f) => f.ingresoId === ing.id);
    const wMed = document.getElementById("widget-medicamentos");
    wMed.innerHTML = rxList.length
      ? `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Nombre</th><th>Cant.</th><th></th></tr></thead><tbody>${rxList
          .map(
            (r) => `<tr><td>${esc(r.fechaFormula.split(" ")[0])}</td><td>${esc(r.medNombre)}</td><td>${r.solicitada}</td><td><span class="dg-pill ${r.despachada > 0 ? "dg-pill-blue" : "dg-pill-amber"}">${r.despachada > 0 ? "✓" : "PD"}</span></td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin medicamentos formulados</p>`;

    // Subtabs histórico
    document.getElementById("info-subpanel-historico-enf").innerHTML = ing.notas.length
      ? ing.notas.map((n) => `<div style="border-bottom:1px solid #eee;padding:6px 0;"><strong>${esc(n.fecha)}</strong> · Turno ${n.turno} · ${esc(n.autor)}<br/>${esc(n.texto)}</div>`).join("")
      : `<p class="dg-muted-note">Sin registros históricos de enfermería.</p>`;
    document.getElementById("info-subpanel-historico-folios").innerHTML = rxList
      .map((r) => `<div style="border-bottom:1px solid #eee;padding:6px 0;"><strong>Folio ${esc(r.folio)}</strong> · ${esc(r.fechaFormula)} · ${esc(r.medNombre)} (${esc(r.estadoFormula)})</div>`)
      .join("") || `<p class="dg-muted-note">Sin folios.</p>`;
  }

  // -------------------------------------------------------------------------
  // SUBTABS DE PLANILLA DE MEDICAMENTOS
  // -------------------------------------------------------------------------

  function renderPlanillaMedicamentos(ing) {
    document.querySelectorAll("[data-med-subtab]").forEach((b) =>
      b.classList.toggle("active", b.dataset.medSubtab === state.ui.activeMedSubtab)
    );
    document.querySelectorAll(".med-subpanel").forEach((p) => p.classList.add("hidden"));
    const sub = document.getElementById(`med-subpanel-${state.ui.activeMedSubtab}`);
    if (sub) sub.classList.remove("hidden");

    if (state.ui.activeMedSubtab === "formulas-activas") renderFormulasActivas(ing);
    if (state.ui.activeMedSubtab === "solicitud-insumos") renderSolicitudInsumos(ing);
    if (state.ui.activeMedSubtab === "devolucion") renderDevolucionesTab(ing);
    if (state.ui.activeMedSubtab === "historico") renderHistoricoFormulas(ing);
    if (state.ui.activeMedSubtab === "trazabilidad") renderTrazabilidadCompleta(ing);
  }

  function renderFormulasActivas(ing) {
    const ingFormulas = state.formulas.filter((f) => f.ingresoId === ing.id && f.estadoFormula === "Activa");
    const countApl = ingFormulas.filter((f) => f.despachada > 0).length;
    const countDesp = ingFormulas.filter((f) => f.despachada === 0).length;

    document.getElementById("badge-p-aplicacion").textContent = String(countApl);
    document.getElementById("badge-p-despacho").textContent = String(countDesp);

    const modo = state.ui.buscarFormulas;
    document.querySelectorAll('input[name="buscar-formulas"]').forEach((r) => {
      r.checked = r.value === modo;
    });
    document.getElementById("filtro-aplicado-texto").textContent =
      modo === "aplicacion" ? "Pendiente Aplicación" : "Pendiente Despacho";

    // Dropdown medicamentos del paciente
    const medSel = document.getElementById("filter-med-select");
    const prevVal = medSel.value;
    const uniqueMeds = [...new Map(ingFormulas.map((f) => [f.medCodigo, f.medNombre])).entries()];
    medSel.innerHTML =
      `<option value="">Seleccionar...</option>` +
      uniqueMeds.map(([c, n]) => `<option value="${esc(c)}">${esc(c)} - ${esc(n)}</option>`).join("");
    medSel.value = uniqueMeds.some(([c]) => c === prevVal) ? prevVal : "";

    document.getElementById("global-fecha-aplicacion").value = state.ui.globalFechaApl || "16/09/2024 13:00";

    // Filtrado
    const filterMed = medSel.value;
    const filterFechaIso = document.getElementById("filter-med-fecha").value;
    const filterFechaDG = filterFechaIso ? isoToDGDate(filterFechaIso).split(" ")[0] : "";

    let list = ingFormulas.filter((f) =>
      modo === "aplicacion" ? f.despachada > 0 : f.despachada === 0
    );
    if (filterMed) list = list.filter((f) => f.medCodigo === filterMed);
    if (filterFechaDG) list = list.filter((f) => f.fechaFormula.startsWith(filterFechaDG));

    list.sort((a, b) => {
      const da = parseDGDate(a.proxAplicacion)?.getTime() || 0;
      const db = parseDGDate(b.proxAplicacion)?.getTime() || 0;
      return state.ui.sortProxAsc ? da - db : db - da;
    });
    document.getElementById("sort-arrow-prox").textContent = state.ui.sortProxAsc ? "↑" : "↓";

    const tbody = document.getElementById("tbody-formulas-activas");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:#666;">No hay fórmulas en <strong>${
        modo === "aplicacion" ? "Pendiente Aplicación" : "Pendiente Despacho"
      }</strong> para este paciente. ${
        modo === "despacho"
          ? 'Puedes emitir una nueva orden en <em>Historia Clínica</em>.'
          : 'Revisa la pestaña <em>P.Despacho</em> para despachar desde Farmacia.'
      }</td></tr>`;
      document.getElementById("formulas-footer-info").textContent = "Página 1 de 1 (0 items)";
      return;
    }

    tbody.innerHTML = list
      .map((rx) => {
        const disponible = calcularDisponible(rx);
        const appliedCount = rx.aplicada || 0;
        const isComplete = rx.despachada > 0 && disponible <= 0.0005;
        const hasControls = rx.controles.length > 0;
        const cAplicarInit = calcularAplicar(rx, rx.dosis);

        // Icono exacto del video: « azul antes de aplicar, ! rojo después de aplicar parcial, ✓ verde si completa
        let statusIcon = `<span class="fm-icon-unapplied" title="Pendiente primera aplicación">«</span>`;
        if (isComplete) {
          statusIcon = `<span class="fm-icon-done" title="Dosis completada">✓</span>`;
        } else if (hasControls || appliedCount > 0) {
          statusIcon = `<span class="fm-icon-partial" title="Parcialmente aplicado — próxima dosis programada">!</span>`;
        }

        const canDispatch = canDo("despachar");
        const despHtml = rx.despacho
          ? `<div class="desp-cell">
              <div><strong>Sum:</strong></div>
              <div>${esc(rx.despacho.suministro)}</div>
              <div><strong>Lote:</strong> ${esc(rx.despacho.lote)}</div>
              <div>Cantidad: ${fmtNum(rx.despacho.cantidad)}</div>
              <div>C.Aplicada: ${fmtNum(rx.aplicada)}</div>
              <div>C.Devuelta: ${fmtNum(rx.devInv)}</div>
              ${rx.despacho.turnoCodigo ? `<span class="med-sub-tag tag-turno">Turno ${esc(rx.despacho.turnoCodigo)}</span>` : ""}
            </div>`
          : `<div class="desp-pending-box">
              <span>Pendiente Despacho</span>
              ${
                canDispatch
                  ? `<button class="dg-btn-green dg-btn-compact" data-act="despachar" data-rx="${rx.id}">Despachar</button>`
                  : `<span class="med-sub-tag">Solo Farmacia</span>`
              }
            </div>`;

        const canApply = canDo("aplicar-med");
        const aplHtml =
          rx.despachada > 0
            ? canApply
              ? `<div class="apl-grid" data-row-rx="${rx.id}">
                  <div class="apl-inputs-row">
                    <div class="apl-mini-field">
                      <label>Fec. Aplicación Medicamento</label>
                      <input type="text" class="row-fec-apl" value="${esc(rx.proxAplicacion)}" />
                    </div>
                    <div class="apl-mini-field">
                      <label>C. Dosis</label>
                      <input type="number" step="0.5" min="0" class="row-c-dosis" value="${rx.dosis.toFixed(2)}" />
                    </div>
                    <div class="apl-mini-field">
                      <label>C. Aplicar</label>
                      <input type="text" class="row-c-aplicar apl-calc" value="${cAplicarInit.toFixed(3)}" readonly />
                    </div>
                  </div>
                  <div class="apl-buttons-grid">
                    <button class="dg-btn-editar-ctrl" data-act="editar-ctrl" data-rx="${rx.id}">Editar Control</button>
                    <button class="dg-btn-action-green" data-act="aplicar" data-resp="Se Realizo" data-rx="${rx.id}">Se Realizo</button>
                    <button class="dg-btn-action-blue" data-act="aplicar" data-resp="No Se Realizo" data-rx="${rx.id}">No Se Realizo</button>
                    <button class="dg-btn-action-red" data-act="aplicar" data-resp="Rechazo" data-rx="${rx.id}">Rechazo</button>
                  </div>
                </div>`
              : `<div class="apl-disabled-note">
                  <strong>Solo lectura (${esc(getRolePolicy().label)})</strong><br/>Solo Enfermería registra aplicaciones.
                </div>`
            : `<div class="apl-disabled-note">
                Esperando despacho de Farmacia<br/>(asignación de Lote y N° Suministro)
              </div>`;

        return `
        <tr>
          <td class="med-name-cell">
            <div>${esc(rx.medCodigo)} -<br/>${esc(rx.medNombre)}</div>
            <span class="med-sub-tag">${esc(rx.cum)}</span>
            ${rx.origen === "api" ? `<span class="med-sub-tag" style="background:#E2F4EA;color:#11963D;">API</span>` : ""}
          </td>
          <td>
            <div class="fm-header-line">
              <span class="fm-status-bold">Estado Formula: ${esc(rx.estadoFormula)} - Fecha Vencimiento: ${esc(rx.fechaVencimiento)}</span>
              ${statusIcon}
              <button class="btn-doc-controles" data-act="ver-controles" data-rx="${rx.id}" title="Listado Controles Medicamento (${rx.controles.length})">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>
              </button>
            </div>
            <div class="fm-detail-line"><strong>Formulado:</strong> ${esc(rx.formuladoPor)} - <strong>Folio:</strong> ${esc(rx.folio)}</div>
            <div class="fm-detail-line"><strong>Area Servicio:</strong> ${esc(rx.areaServicio)}</div>
            <div class="fm-detail-line">Dosis: ${fmtNum(rx.dosis, 2)} ${esc(rx.unidadMedida)}, Via: ${esc(rx.via)}, Frecuencia ${rx.frecuenciaHoras} Hora(s), Durante ${rx.duracionHoras} Hora(s).</div>
            <div class="fm-detail-line"><strong>Unidad Dosis :</strong> ${rx.unidadDosis} - ${esc(rx.unidadMedida)}</div>
            <div class="fm-counters-grid">
              <div class="fm-counter">
                <span class="fm-counter-label">Solicitada</span>
                <span class="fm-counter-val">${fmtNum(rx.solicitada)}</span>
              </div>
              <div class="fm-counter">
                <span class="fm-counter-label">Despachada</span>
                <span class="fm-frac">${rx.despachada}/${rx.solicitada}</span>
              </div>
              <div class="fm-counter">
                <span class="fm-counter-label">Aplicada</span>
                <span class="dg-applied-pill ${isComplete ? "pill-complete" : ""}">${fmtApplied(rx.aplicada)}/${rx.despachada || rx.solicitada}</span>
              </div>
              <div class="fm-counter">
                <span class="fm-counter-label">Disponible</span>
                <span class="fm-counter-val">${fmtNum(disponible)}</span>
              </div>
              <div class="fm-counter">
                <span class="fm-counter-label">D.Enf</span>
                <span class="fm-counter-val">${fmtNum(rx.devEnf)}</span>
              </div>
              <div class="fm-counter">
                <span class="fm-counter-label">D.Inv</span>
                <span class="fm-counter-val">${fmtNum(rx.devInv)}</span>
              </div>
              ${
                canDo("finalizar-formula")
                  ? `<button class="btn-finalizar-formula" data-act="finalizar" data-rx="${rx.id}">${svgIcon("refresh", 13)} Finalizar Formula</button>`
                  : `<span class="dg-pill dg-pill-gray" style="margin-left:auto;">Solo lectura</span>`
              }
            </div>
            <div class="fm-indicaciones-box">
              <strong style="font-size:10.5px;">Indicaciones Medicas:</strong>
              <select class="fm-indicaciones-select">
                <option>${esc(rx.indicaciones || ".")}</option>
                <option>CIE-10: ${esc(rx.cie10 || "N/A")}</option>
              </select>
            </div>
          </td>
          <td class="prox-cell">
            <strong>Fecha Formula:</strong>
            <span>${esc(rx.fechaFormula)}</span>
            <strong>Prox Aplicación:</strong>
            <span>${esc(rx.proxAplicacion)}</span>
          </td>
          <td>${despHtml}</td>
          <td>${aplHtml}</td>
        </tr>`;
      })
      .join("");

    document.getElementById("formulas-footer-info").textContent = `Página 1 de 1 (${list.length} items)`;

    // Listeners por fila
    tbody.querySelectorAll(".row-c-dosis").forEach((inp) => {
      inp.oninput = () => {
        const rxId = inp.closest("[data-row-rx]").dataset.rowRx;
        const rx = state.formulas.find((f) => f.id === rxId);
        if (!rx) return;
        const val = calcularAplicar(rx, inp.value);
        inp.closest(".apl-inputs-row").querySelector(".row-c-aplicar").value = val.toFixed(3);
      };
    });

    tbody.querySelectorAll("[data-act]").forEach((btn) => {
      btn.onclick = () => {
        const rxId = btn.dataset.rx;
        const act = btn.dataset.act;
        if (act === "despachar") {
          openDespachoModal(rxId);
        } else if (act === "ver-controles") {
          openListadoControlesModal(rxId);
        } else if (act === "editar-ctrl") {
          const wrap = btn.closest("[data-row-rx]");
          const fecha = wrap.querySelector(".row-fec-apl").value;
          const dosis = Number(wrap.querySelector(".row-c-dosis").value) || 0;
          openControlMedModal(rxId, null, fecha, dosis);
        } else if (act === "aplicar") {
          const wrap = btn.closest("[data-row-rx]");
          const fecha = wrap.querySelector(".row-fec-apl").value;
          const dosis = Number(wrap.querySelector(".row-c-dosis").value) || 0;
          registrarControlMedicamento(rxId, btn.dataset.resp, fecha, dosis, "", "");
        } else if (act === "finalizar") {
          finalizarFormula(rxId);
        }
      };
    });
  }

  // Lógica central de aplicación con la validación exacta del video (frame_475.jpg)!
  function registrarControlMedicamento(rxId, respuesta, fechaStr, cDosis, dosisNota, observacion, editCtrlId = null) {
    if (!canDo("aplicar-med")) {
      showDGAlert(`El perfil "${getRolePolicy().label}" no tiene permisos para registrar o modificar controles de administración.`);
      return false;
    }
    const rx = state.formulas.find((f) => f.id === rxId);
    if (!rx) return false;

    const dtApl = parseDGDate(fechaStr);
    const dtForm = parseDGDate(rx.fechaFormula);
    if (!dtApl) {
      showDGAlert("Formato de fecha inválido. Use DD/MM/YYYY HH:mm.");
      return false;
    }
    if (dtForm && dtApl.getTime() <= dtForm.getTime()) {
      // Mensaje EXACTO visto en frame_475.jpg!
      showDGAlert("La fecha y hora del registro debe ser mayor a la fecha y hora de la formulación del Medicamento");
      return false;
    }

    const cantidad = calcularAplicar(rx, cDosis);
    if (respuesta === "Se Realizo" && !editCtrlId) {
      const disp = calcularDisponible(rx);
      if (cantidad > disp + 0.001) {
        showDGAlert(
          `La cantidad a aplicar (${cantidad.toFixed(3)}) supera la cantidad disponible despachada (${disp.toFixed(3)}).`
        );
        return false;
      }
    }

    if (editCtrlId) {
      const prev = rx.controles.find((c) => c.id === editCtrlId);
      if (!prev) return false;
      if (prev.respuesta === "Se Realizo") {
        rx.aplicada = Math.max(0, Number((rx.aplicada - prev.cantidad).toFixed(3)));
      }
      prev.fecha = formatDGDate(dtApl);
      prev.cDosis = cDosis;
      prev.cantidad = cantidad;
      prev.respuesta = respuesta;
      prev.dosisNota = dosisNota;
      prev.observacion = observacion;
      prev.turno = state.session.turnoActual;
      if (respuesta === "Se Realizo") {
        rx.aplicada = Number((rx.aplicada + cantidad).toFixed(3));
      }
      showToast("Control de Medicamento Actualizado Correctamente");
    } else {
      const newCtrlId = "CTRL-" + Date.now();
      rx.controles.unshift({
        id: newCtrlId,
        fecha: formatDGDate(dtApl),
        lote: rx.despacho?.lote || "N/A",
        cDosis,
        cantidad,
        respuesta,
        dosisNota,
        observacion,
        responsable: state.session.usuario || "SYAC2 PRUEBAS",
        turno: state.session.turnoActual,
      });
      sqlSync("/dgw/api/controles", "POST", {
        id: newCtrlId,
        formula_id: rx.id,
        lote: rx.despacho?.lote || "N/A",
        fecha_aplicacion: formatDGDate(dtApl),
        c_dosis: cDosis,
        cantidad,
        respuesta,
        dosis_nota: dosisNota,
        observacion,
        responsable: state.session.usuario || "SYAC2 PRUEBAS",
        turno_jornada: state.session.turnoActual,
      });
      if (respuesta === "Se Realizo") {
        rx.aplicada = Number((rx.aplicada + cantidad).toFixed(3));
        rx.proxAplicacion = addHoursDG(formatDGDate(dtApl), rx.frecuenciaHoras || 8);
        showToast("Medicamento Aplicado Correctamente");
      } else if (respuesta === "No Se Realizo") {
        showToast("Registro guardado: No Se Realizó la aplicación", "info");
      } else {
        showToast("Registro guardado: Medicamento Rechazado por el paciente", "error");
      }
    }

    saveState();
    renderSidebar();
    renderEnfermeria();
    return true;
  }

  function finalizarFormula(rxId) {
    if (!canDo("finalizar-formula")) {
      showDGAlert(`El perfil "${getRolePolicy().label}" no tiene permisos para finalizar fórmulas.`);
      return;
    }
    const rx = state.formulas.find((f) => f.id === rxId);
    if (!rx) return;
    rx.estadoFormula = "Finalizada";
    rx.fechaFinalizacion = formatDGDate(new Date());
    sqlSync(`/dgw/api/formulas/${encodeURIComponent(rx.id)}/finalizar`, "POST");
    saveState();
    showToast(`Fórmula ${rx.medNombre} finalizada y enviada a Histórico Formulas.`);
    renderSidebar();
    renderEnfermeria();
  }

  // Modal Control de Medicamento (frame_300 & frame_350)
  function openControlMedModal(rxId, ctrlId = null, fechaOverride = null, dosisOverride = null) {
    if (!canDo("editar-control")) {
      showDGAlert(`El perfil "${getRolePolicy().label}" tiene acceso de solo lectura en controles de enfermería.`);
      return;
    }
    const rx = state.formulas.find((f) => f.id === rxId);
    if (!rx) return;
    editingControlCtx = { rxId, controlId: ctrlId };

    const existing = ctrlId ? rx.controles.find((c) => c.id === ctrlId) : null;
    const fecha = existing ? existing.fecha : fechaOverride || state.ui.globalFechaApl || rx.proxAplicacion;
    const dosis = existing ? existing.cDosis : dosisOverride ?? rx.dosis;

    document.getElementById("cm-fecha").value = fecha;
    document.getElementById("cm-dosis").value = Number(dosis).toFixed(2);
    document.getElementById("cm-aplicar").value = calcularAplicar(rx, dosis).toFixed(3);
    document.getElementById("cm-dosis-nota").value = existing?.dosisNota || "";
    document.getElementById("cm-observacion").value = existing?.observacion || "";

    const disp = calcularDisponible(rx);
    document.getElementById("cm-formula-summary").innerHTML = `
      <strong>Información Formula Medica:</strong><br/>
      <strong>Medicamento:</strong> ${esc(rx.medNombre)}<br/>
      <strong>Estado Formula:</strong> ${esc(rx.estadoFormula)}<br/>
      Formulado: ${esc(rx.formuladoPor)} - Folio: ${esc(rx.folio)}<br/>
      Fecha Vencimiento: ${esc(rx.fechaVencimiento)}<br/>
      Dosis: ${fmtNum(rx.dosis, 2)} ${esc(rx.unidadMedida)}, Vía: ${esc(rx.via)}, Frecuencia ${rx.frecuenciaHoras} Hora(s), Durante ${rx.duracionHoras} Hora(s).<br/>
      <strong>Solicitada:</strong> ${rx.solicitada} &nbsp; <strong>Despachada:</strong> ${rx.despachada} &nbsp; <strong>Aplicada:</strong> ${fmtApplied(rx.aplicada)} &nbsp; <strong>Disponible:</strong> ${fmtNum(disp)}
    `;
    openModal("modal-control-med");
  }

  // Modal Listado Controles Medicamento (frame_525 & frame_625)
  function openListadoControlesModal(rxId) {
    activeListadoRxId = rxId;
    document.getElementById("lc-filter-resp").value = "";
    renderListadoControlesTable();
    openModal("modal-listado-controles");
  }

  function renderListadoControlesTable() {
    const rx = state.formulas.find((f) => f.id === activeListadoRxId);
    if (!rx) return;
    const disp = calcularDisponible(rx);
    document.getElementById("lc-formula-summary").innerHTML = `
      <strong>Información Formula Medica:</strong><br/>
      <strong>Medicamento:</strong> ${esc(rx.medNombre)}<br/>
      <strong>Estado Formula:</strong> ${esc(rx.estadoFormula)} · Formulado: ${esc(rx.formuladoPor)} - Folio: ${esc(rx.folio)}<br/>
      Fecha Vencimiento: ${esc(rx.fechaVencimiento)} · Solic.: ${rx.solicitada} · Desp.: ${rx.despachada} · Aplicada: ${fmtApplied(rx.aplicada)} · Disponible: ${fmtNum(disp)}
    `;
    const filt = document.getElementById("lc-filter-resp").value;
    const rows = rx.controles.filter((c) => !filt || c.respuesta === filt);
    const tbody = document.getElementById("tbody-listado-controles");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:18px;color:#666;">Sin controles registrados.</td></tr>`;
    } else {
      tbody.innerHTML = rows
        .map(
          (c) => `
        <tr>
          <td><button class="dg-mini-btn" data-edit-ctrl="${c.id}" title="Modificar control" aria-label="Modificar control">${svgIcon("edit", 14)}</button></td>
          <td>${esc(c.fecha)}</td>
          <td>${esc(c.lote)}</td>
          <td style="text-align:right;">${fmtNum(c.cDosis, 3)}</td>
          <td style="text-align:right;">${fmtApplied(c.cantidad)}</td>
          <td><span class="dg-pill ${
            c.respuesta === "Se Realizo"
              ? "dg-pill-green"
              : c.respuesta === "Rechazo"
              ? "dg-pill-red"
              : "dg-pill-blue"
          }">${esc(c.respuesta)}</span></td>
          <td>${esc(c.dosisNota || "")}</td>
          <td>${esc(c.observacion || "")}</td>
          <td>${esc(c.responsable)}</td>
          <td>Turno ${c.turno || state.session.turnoActual}</td>
        </tr>`
        )
        .join("");
      tbody.querySelectorAll("[data-edit-ctrl]").forEach((b) => {
        b.onclick = () => {
          closeModal("modal-listado-controles");
          openControlMedModal(rx.id, b.dataset.editCtrl);
        };
      });
    }
    document.getElementById("lc-footer-count").textContent = `Página 1 de 1 (${rows.length} items)`;
  }

  // Modal Listado de Ingresos Abiertos (frame_075.jpg)
  function openIngresosModal() {
    if (!canDo("open-ingresos")) {
      showDGAlert(`Acceso restringido: el perfil "${getRolePolicy().label}" no tiene permisos para consultar el Listado de Ingresos Abiertos clínicos.`);
      return;
    }
    renderIngresosTable();
    openModal("modal-ingresos");
  }

  function renderIngresosTable() {
    const fDoc = document.getElementById("ing-filt-doc").value.trim().toLowerCase();
    const fPac = document.getElementById("ing-filt-pac").value.trim().toLowerCase();
    const fArea = document.getElementById("ing-filt-area").value.trim().toLowerCase();
    const fNum = document.getElementById("ing-filt-num").value.trim().toLowerCase();
    const fFec = document.getElementById("ing-filt-fec").value.trim().toLowerCase();
    const fCama = document.getElementById("ing-filt-cama").value.trim().toLowerCase();
    const fCen = document.getElementById("ing-filt-cen").value.trim().toLowerCase();

    const rows = state.ingresos.filter(
      (i) =>
        i.documento.toLowerCase().includes(fDoc) &&
        i.nombreCompleto.toLowerCase().includes(fPac) &&
        i.areaNombre.toLowerCase().includes(fArea) &&
        i.numero.toLowerCase().includes(fNum) &&
        i.fechaIngreso.toLowerCase().includes(fFec) &&
        (i.cama || "").toLowerCase().includes(fCama) &&
        i.centro.toLowerCase().includes(fCen)
    );

    const tbody = document.getElementById("tbody-ingresos-abiertos");
    tbody.innerHTML = rows
      .map(
        (i) => `
      <tr class="clickable" data-pick-ing="${i.id}">
        <td>${esc(i.documento)}</td>
        <td><strong>${esc(i.nombreCompleto)}</strong></td>
        <td>${esc(i.areaNombre)}</td>
        <td>${esc(i.numero)}</td>
        <td>${esc(i.fechaIngreso)}</td>
        <td><span class="dg-pill dg-pill-green">${esc(i.estado)}</span></td>
        <td>${esc(i.cama)}</td>
        <td>${esc(i.centro)}</td>
      </tr>`
      )
      .join("");
    document.getElementById("ingresos-count-text").textContent = `Página 1 de 1 (${rows.length} items)`;

    tbody.querySelectorAll("[data-pick-ing]").forEach((tr) => {
      tr.onclick = () => {
        state.ui.selectedIngresoId = tr.dataset.pickIng;
        saveState();
        closeModal("modal-ingresos");
        navigate("enfermeria");
        showToast("Paciente e ingreso cargados en Registro de Enfermería.", "info");
      };
    });
  }

  // Subtabs adicionales de Planilla de Medicamentos
  function renderSolicitudInsumos(ing) {
    const sel = document.getElementById("insumo-select");
    sel.innerHTML = CATALOGO_MEDICAMENTOS.map(
      (m) => `<option value="${m.codigo}">${esc(m.codigo)} - ${esc(m.nombre)}</option>`
    ).join("");
    const list = state.solicitudesInsumos.filter((s) => s.ingresoId === ing.id);
    document.getElementById("tabla-solicitudes-insumos").innerHTML = list.length
      ? `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Insumo</th><th>Cantidad</th><th>Prioridad</th><th>Estado</th></tr></thead><tbody>${list
          .map(
            (s) => `<tr><td>${esc(s.fecha)}</td><td>${esc(s.nombre)}</td><td>${s.cantidad}</td><td>${esc(s.prioridad)}</td><td><span class="dg-pill dg-pill-amber">${esc(s.estado)}</span></td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">No se han registrado solicitudes adicionales para este ingreso.</p>`;
  }

  function renderDevolucionesTab(ing) {
    const dispRx = state.formulas.filter(
      (f) => f.ingresoId === ing.id && f.despachada > 0 && calcularDisponible(f) > 0
    );
    const wrap = document.getElementById("lista-devoluciones-disponibles");
    wrap.innerHTML = dispRx.length
      ? dispRx
          .map((rx) => {
            const avail = calcularDisponible(rx);
            return `
          <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid #d5d8dc;padding:8px 10px;margin-bottom:6px;gap:10px;flex-wrap:wrap;">
            <div>
              <strong>${esc(rx.medNombre)}</strong> · Lote: <code>${esc(rx.despacho?.lote || "N/A")}</code><br/>
              <span style="color:#5C636B;font-size:11px;">Disponible para devolver: <strong>${fmtNum(avail)}</strong> · D.Enf: ${fmtNum(rx.devEnf)} · D.Inv: ${fmtNum(rx.devInv)}</span>
            </div>
            <div style="display:flex;gap:6px;align-items:center;">
              <input type="number" min="0.1" step="0.5" max="${avail}" value="${Math.min(1, avail)}" id="dev-qty-${rx.id}" style="width:74px;height:30px;" ${canDo("devolucion-crear") ? "" : "disabled"} />
              ${
                canDo("devolucion-crear")
                  ? `<button class="dg-btn-primary dg-btn-compact" data-do-dev="${rx.id}">Devolver a Farmacia</button>`
                  : `<span class="dg-pill dg-pill-gray">Solo Enfermería</span>`
              }
            </div>
          </div>`;
          })
          .join("")
      : `<p class="dg-muted-note">No hay medicamentos despachados con unidades disponibles para devolución.</p>`;

    wrap.querySelectorAll("[data-do-dev]").forEach((b) => {
      b.onclick = () => {
        const rx = state.formulas.find((f) => f.id === b.dataset.doDev);
        if (!rx) return;
        const qty = Number(document.getElementById(`dev-qty-${rx.id}`).value) || 0;
        const avail = calcularDisponible(rx);
        if (qty <= 0 || qty > avail) {
          showDGAlert(`Ingrese una cantidad válida entre 0 y ${avail.toFixed(3)}.`);
          return;
        }
        const devId = "DEV-" + Date.now();
        rx.devEnf = Number((rx.devEnf + qty).toFixed(3));
        state.devoluciones.unshift({
          id: devId,
          rxId: rx.id,
          ingresoId: rx.ingresoId,
          pacienteNombre: ing.nombreCompleto,
          medNombre: rx.medNombre,
          lote: rx.despacho?.lote || "N/A",
          cantidad: qty,
          fecha: formatDGDate(new Date()),
          estado: "Pendiente Farmacia",
          turno: state.session.turnoActual,
        });
        sqlSync("/dgw/api/devoluciones", "POST", {
          id: devId,
          formula_id: rx.id,
          lote: rx.despacho?.lote || "N/A",
          cantidad: qty,
          turno_jornada: state.session.turnoActual,
        });
        saveState();
        showToast(`Devolución de ${qty} unidad(es) enviada a Farmacia (D.Enf actualizado).`);
        renderDevolucionesTab(ing);
        renderSidebar();
      };
    });

    const hist = state.devoluciones.filter((d) => d.ingresoId === ing.id);
    document.getElementById("tabla-devoluciones-historial").innerHTML = hist.length
      ? `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Medicamento</th><th>Lote</th><th>Cantidad</th><th>Estado</th><th>Turno</th></tr></thead><tbody>${hist
          .map(
            (d) => `<tr><td>${esc(d.fecha)}</td><td>${esc(d.medNombre)}</td><td>${esc(d.lote)}</td><td>${fmtNum(d.cantidad)}</td><td><span class="dg-pill ${
              d.estado === "Recibida en Inventario" ? "dg-pill-green" : "dg-pill-amber"
            }">${esc(d.estado)}</span></td><td>Turno ${d.turno}</td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin devoluciones registradas.</p>`;
  }

  function renderHistoricoFormulas(ing) {
    const hist = state.formulas.filter((f) => f.ingresoId === ing.id && f.estadoFormula !== "Activa");
    document.getElementById("tabla-historico-formulas").innerHTML = hist.length
      ? `<table class="dg-data-grid"><thead><tr><th>Folio</th><th>Medicamento</th><th>Formulada</th><th>Estado</th><th>Desp.</th><th>Aplicada</th><th>D.Inv</th><th>Controles</th></tr></thead><tbody>${hist
          .map(
            (f) => `<tr><td>${esc(f.folio)}</td><td>${esc(f.medNombre)}</td><td>${esc(f.fechaFormula)}</td><td><span class="dg-pill ${
              f.estadoFormula === "Vencida" ? "dg-pill-red" : "dg-pill-gray"
            }">${esc(f.estadoFormula)}</span></td><td>${f.despachada}/${f.solicitada}</td><td>${fmtApplied(f.aplicada)}</td><td>${fmtNum(f.devInv)}</td><td><button class="dg-mini-btn" data-hist-ctrl="${f.id}">Ver (${f.controles.length})</button></td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">No hay fórmulas finalizadas o vencidas todavía. Puedes finalizar una desde <em>Formulas Activas</em>.</p>`;
    document.querySelectorAll("[data-hist-ctrl]").forEach((b) => {
      b.onclick = () => openListadoControlesModal(b.dataset.histCtrl);
    });
  }

  function renderTrazabilidadCompleta(ing) {
    const list = state.formulas.filter((f) => f.ingresoId === ing.id);
    const wrap = document.getElementById("contenedor-trazabilidad-timeline");
    if (!list.length) {
      wrap.innerHTML = `<p class="dg-muted-note">Sin fórmulas para trazar.</p>`;
      return;
    }
    wrap.innerHTML = list
      .map((rx) => {
        const linkedTurn = state.turnosDigiturno.find((t) => t.codigo === rx.despacho?.turnoCodigo);
        const devs = state.devoluciones.filter((d) => d.rxId === rx.id);
        return `
        <div class="trace-card">
          <div class="trace-card-head">
            <div><strong>${esc(rx.medCodigo)} — ${esc(rx.medNombre)}</strong> (Folio ${esc(rx.folio)})</div>
            <span class="dg-pill ${rx.estadoFormula === "Activa" ? "dg-pill-blue" : "dg-pill-gray"}">${esc(rx.estadoFormula)}</span>
          </div>
          <div class="trace-steps">
            <div class="trace-step done">
              <div class="trace-step-title">1. Formulación Médica</div>
              <div>${esc(rx.fechaFormula)}</div>
              <div>${esc(rx.formuladoPor)}</div>
              <div>CIE-10: ${esc(rx.cie10 || "N/A")} · Sol: ${rx.solicitada}</div>
            </div>
            <div class="trace-step ${linkedTurn ? "done" : rx.despacho ? "done" : "warn"}">
              <div class="trace-step-title">2. Turno Dispensación</div>
              ${
                linkedTurn
                  ? `<div><strong>${esc(linkedTurn.codigo)}</strong> · ${esc(linkedTurn.ventanilla)}</div><div>Estado: ${esc(linkedTurn.estado)}</div>`
                  : rx.despacho?.turnoCodigo
                  ? `<div>Turno: <strong>${esc(rx.despacho.turnoCodigo)}</strong></div>`
                  : `<div>Pendiente asignación Digiturno</div>`
              }
            </div>
            <div class="trace-step ${rx.despacho ? "done" : "warn"}">
              <div class="trace-step-title">3. Despacho Farmacia</div>
              ${
                rx.despacho
                  ? `<div>Sum: <strong>${esc(rx.despacho.suministro)}</strong></div><div>Lote: <strong>${esc(rx.despacho.lote)}</strong></div><div>${esc(rx.despacho.fecha)} · Desp: ${rx.despachada}</div>`
                  : `<div>Pendiente en cola <strong>P.Despacho</strong></div>`
              }
            </div>
            <div class="trace-step ${rx.controles.length ? "active" : rx.despacho ? "warn" : ""}">
              <div class="trace-step-title">4. Aplicación Enfermería</div>
              <div>Controles: <strong>${rx.controles.length}</strong> · Aplicada: ${fmtApplied(rx.aplicada)}/${rx.despachada || rx.solicitada}</div>
              ${
                rx.controles.length
                  ? `<div>Último: ${esc(rx.controles[0].respuesta)} (${esc(rx.controles[0].fecha)})</div>`
                  : `<div>Sin aplicaciones registradas aún</div>`
              }
            </div>
            <div class="trace-step ${devs.length || rx.estadoFormula !== "Activa" ? "done" : ""}">
              <div class="trace-step-title">5. Devolución / Cierre</div>
              <div>D.Enf: ${fmtNum(rx.devEnf)} · D.Inv: ${fmtNum(rx.devInv)}</div>
              <div>Disponible: ${fmtNum(calcularDisponible(rx))}</div>
            </div>
          </div>
        </div>`;
      })
      .join("");
  }

  // Otras pestañas de Registro de Enfermería
  function renderLiquidosTab(ing) {
    document.getElementById("tabla-liquidos").innerHTML = ing.liquidos.length
      ? `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Tipo</th><th>Solución</th><th>mL</th></tr></thead><tbody>${ing.liquidos
          .map((l) => `<tr><td>${esc(l.fecha)}</td><td>${esc(l.tipo)}</td><td>${esc(l.nombre)}</td><td>${l.cantidad}</td></tr>`)
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin registros de líquidos.</p>`;
  }

  function renderSignosTab(ing) {
    document.getElementById("tabla-signos-full").innerHTML = ing.signos.length
      ? `<table class="dg-data-grid"><thead><tr><th>Tipo</th><th>Fecha</th><th>Valor</th></tr></thead><tbody>${ing.signos
          .map((s) => `<tr><td>${esc(s.tipo)}</td><td>${esc(s.fecha)}</td><td><strong>${esc(s.valor)}</strong></td></tr>`)
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin signos registrados.</p>`;
  }

  function renderNotasTab(ing) {
    document.getElementById("lista-notas").innerHTML = ing.notas.length
      ? ing.notas
          .map(
            (n) => `<div style="border:1px solid #e0e3e6;background:#fafbfc;padding:8px 10px;margin-bottom:6px;">
              <strong>${esc(n.fecha)}</strong> · Turno ${n.turno} · ${esc(n.autor)}
              <div style="margin-top:4px;">${esc(n.texto)}</div>
            </div>`
          )
          .join("")
      : `<p class="dg-muted-note">Sin notas registradas.</p>`;
  }

  function renderAntropometriaTab(ing) {
    const p = ing.peso || 72;
    const t = ing.talla || 174;
    document.getElementById("ant-peso").value = p;
    document.getElementById("ant-talla").value = t;
    document.getElementById("ant-imc").value = (p / Math.pow(t / 100, 2)).toFixed(2);
  }

  function renderSuministrosTab(ing) {
    const desp = state.formulas.filter((f) => f.ingresoId === ing.id && f.despacho);
    document.getElementById("tabla-suministros-paciente").innerHTML = desp.length
      ? `<table class="dg-data-grid"><thead><tr><th>N° Suministro</th><th>Fecha</th><th>Medicamento</th><th>Lote</th><th>Cantidad</th><th>Turno</th></tr></thead><tbody>${desp
          .map(
            (f) => `<tr><td><strong>${esc(f.despacho.suministro)}</strong></td><td>${esc(f.despacho.fecha)}</td><td>${esc(f.medNombre)}</td><td>${esc(f.despacho.lote)}</td><td>${f.despacho.cantidad}</td><td>${esc(f.despacho.turnoCodigo || "—")}</td></tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin suministros despachados aún.</p>`;
  }

  // -------------------------------------------------------------------------
  // VISTA 3: HISTORIA CLÍNICA / FORMULACIÓN MÉDICA
  // -------------------------------------------------------------------------

  function renderHistoriaView() {
    const ingSel = document.getElementById("rx-ingreso-select");
    ingSel.innerHTML = state.ingresos
      .map((i) => `<option value="${i.id}">${esc(i.documento)} - ${esc(i.nombreCompleto)} (${esc(i.areaNombre)})</option>`)
      .join("");
    ingSel.value = state.ui.selectedIngresoId;

    const medSel = document.getElementById("rx-med-select");
    medSel.innerHTML = CATALOGO_MEDICAMENTOS.map(
      (m) => `<option value="${m.codigo}">${esc(m.codigo)} - ${esc(m.nombre)}</option>`
    ).join("");

    const tbody = state.formulas
      .slice(0, 12)
      .map((f) => {
        const ing = state.ingresos.find((i) => i.id === f.ingresoId);
        return `<tr>
          <td>${esc(f.folio)}</td>
          <td>${esc(f.fechaFormula)}</td>
          <td>${esc(ing?.nombreCompleto || "—")}</td>
          <td>${esc(f.medNombre)}</td>
          <td>${f.solicitada}</td>
          <td><span class="dg-pill ${f.despachada > 0 ? "dg-pill-blue" : "dg-pill-amber"}">${
          f.despachada > 0 ? "Despachada" : "P.Despacho"
        }</span></td>
        </tr>`;
      })
      .join("");
    document.getElementById("tabla-ordenes-emitidas").innerHTML = `<table class="dg-data-grid"><thead><tr><th>Folio</th><th>Fecha</th><th>Paciente</th><th>Medicamento</th><th>Cant.</th><th>Estado</th></tr></thead><tbody>${tbody}</tbody></table>`;
  }

  // -------------------------------------------------------------------------
  // VISTA 4: FARMACIA / DESPACHO POR LOTE Y DEVOLUCIONES
  // -------------------------------------------------------------------------

  function renderFarmaciaView() {
    const pend = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada === 0);
    document.getElementById("tabla-farmacia-pendientes").innerHTML = pend.length
      ? `<table class="dg-data-grid"><thead><tr><th>Folio</th><th>Fecha</th><th>Paciente</th><th>Área</th><th>Medicamento</th><th>Sol.</th><th>Acción</th></tr></thead><tbody>${pend
          .map((f) => {
            const ing = state.ingresos.find((i) => i.id === f.ingresoId);
            return `<tr>
              <td>${esc(f.folio)}</td>
              <td>${esc(f.fechaFormula)}</td>
              <td><strong>${esc(ing?.nombreCompleto || "—")}</strong></td>
              <td>${esc(f.areaServicio)}</td>
              <td>${esc(f.medNombre)}</td>
              <td>${f.solicitada}</td>
              <td><button class="dg-btn-green dg-btn-compact" data-farm-desp="${f.id}">Asignar Lote y Despachar</button></td>
            </tr>`;
          })
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">No hay fórmulas pendientes de despacho.</p>`;

    document.querySelectorAll("[data-farm-desp]").forEach((b) => {
      b.onclick = () => openDespachoModal(b.dataset.farmDesp);
    });

    const devPend = state.devoluciones.filter((d) => d.estado === "Pendiente Farmacia");
    document.getElementById("tabla-farmacia-devoluciones").innerHTML = devPend.length
      ? `<table class="dg-data-grid"><thead><tr><th>Fecha</th><th>Paciente</th><th>Medicamento</th><th>Lote</th><th>Cant.</th><th>Acción</th></tr></thead><tbody>${devPend
          .map(
            (d) => `<tr>
              <td>${esc(d.fecha)}</td>
              <td>${esc(d.pacienteNombre)}</td>
              <td>${esc(d.medNombre)}</td>
              <td>${esc(d.lote)}</td>
              <td>${fmtNum(d.cantidad)}</td>
              <td><button class="dg-btn-primary dg-btn-compact" data-confirm-dev="${d.id}">Confirmar en Inventario (D.Inv)</button></td>
            </tr>`
          )
          .join("")}</tbody></table>`
      : `<p class="dg-muted-note">Sin devoluciones pendientes por confirmar en inventario.</p>`;

    document.querySelectorAll("[data-confirm-dev]").forEach((b) => {
      b.onclick = () => {
        const dev = state.devoluciones.find((x) => x.id === b.dataset.confirmDev);
        if (!dev) return;
        const rx = state.formulas.find((f) => f.id === dev.rxId);
        if (rx) {
          rx.devEnf = Math.max(0, Number((rx.devEnf - dev.cantidad).toFixed(3)));
          rx.devInv = Number((rx.devInv + dev.cantidad).toFixed(3));
        }
        const lot = state.lotes.find((l) => l.lote === dev.lote);
        if (lot) lot.stock += dev.cantidad;
        dev.estado = "Recibida en Inventario";
        sqlSync(`/dgw/api/devoluciones/${encodeURIComponent(dev.id)}/confirmar`, "POST");
        saveState();
        showToast("Devolución recibida y sumada al stock del lote (D.Inv actualizado).");
        renderFarmaciaView();
      };
    });

    document.getElementById("tabla-farmacia-inventario").innerHTML = `<table class="dg-data-grid"><thead><tr><th>Bodega</th><th>Ámbito</th><th>Código</th><th>Medicamento</th><th>Lote</th><th>Vence</th><th>Stock</th><th>Estado</th></tr></thead><tbody>${state.lotes
      .map((l) => {
        const m = CATALOGO_MEDICAMENTOS.find((x) => x.codigo === l.medCodigo);
        const minStock = l.stockMinimo ?? 20;
        const statusCls = l.stock <= 0 ? "dg-pill-red" : l.stock < minStock ? "dg-pill-amber" : "dg-pill-green";
        const statusTxt = l.stock <= 0 ? "Agotado" : l.stock < minStock ? "Stock bajo" : "Disponible";
        const amb = l.tipoAtencion || "GENERAL";
        const ambCls = amb === "CENTRAL" ? "dg-pill-gray" : amb === "HOSPITALARIO" ? "dg-pill-blue" : amb === "AMBULATORIO" ? "dg-pill-green" : "dg-pill-amber";
        return `<tr>
          <td><strong>${esc(l.bodegaCodigo || "BOD-GEN")}</strong><br/><span style="font-size:11.5px;color:#3F4852;">${esc(l.bodegaNombre || "")}</span></td>
          <td><span class="dg-pill ${ambCls}">${esc(amb)}</span></td>
          <td>${esc(l.medCodigo)}</td>
          <td>${esc(m?.nombre || l.medCodigo)}</td>
          <td><strong>${esc(l.lote)}</strong></td>
          <td>${esc(l.vence)}</td>
          <td>${l.stock}</td>
          <td><span class="dg-pill ${statusCls}">${statusTxt}</span></td>
        </tr>`;
      })
      .join("")}</tbody></table>`;
  }

  function openDespachoModal(rxId) {
    if (!canDo("despachar")) {
      showDGAlert(`Acceso restringido: solo el perfil "Farmacia / Dispensación" puede despachar medicamentos y asignar lotes.`);
      return;
    }
    activeDespachoRxId = rxId;
    const rx = state.formulas.find((f) => f.id === rxId);
    if (!rx) return;
    const ing = state.ingresos.find((i) => i.id === rx.ingresoId);

    document.getElementById("desp-formula-info").innerHTML = `
      <strong>Paciente:</strong> ${esc(ing?.documento || "")} - ${esc(ing?.nombreCompleto || "")}<br/>
      <strong>Medicamento:</strong> ${esc(rx.medCodigo)} - ${esc(rx.medNombre)}<br/>
      <strong>Cantidad Solicitada:</strong> ${rx.solicitada} &nbsp;|&nbsp; <strong>Folio:</strong> ${esc(rx.folio)}
    `;

    // Orden FEFO (primero en vencer, primero en salir) priorizando bodegas dispensadoras con stock
    const lotes = state.lotes
      .filter((l) => l.medCodigo === rx.medCodigo && l.permiteDispensar !== false)
      .sort((a, b) => (a.vence || "").localeCompare(b.vence || ""));
    const lSel = document.getElementById("desp-lote-select");
    lSel.innerHTML = lotes.length
      ? lotes.map((l) => `<option value="${l.id}">[${esc(l.bodegaCodigo || "BOD")} · ${esc(l.tipoAtencion || "")}] Lote ${esc(l.lote)} (Vence: ${esc(l.vence)}) — Stock: ${l.stock}</option>`).join("")
      : `<option value="GEN">Lote GEN-${rx.folio} (Simulado) — Stock: 50</option>`;

    document.getElementById("desp-cantidad").value = rx.solicitada;
    document.getElementById("desp-cantidad").max = rx.solicitada;

    const dtOptions = state.turnosDigiturno.filter(
      (t) => (t.estado === "En Espera" || t.estado === "Llamado") && t.ingresoId === rx.ingresoId
    );
    const tSel = document.getElementById("desp-turno-select");
    tSel.innerHTML =
      `<option value="">— Sin turno asociado —</option>` +
      dtOptions.map((t) => `<option value="${t.id}">${esc(t.codigo)} (${esc(t.estado)} ${t.ventanilla ? "- " + esc(t.ventanilla) : ""})</option>`).join("");
    if (dtOptions[0]) tSel.value = dtOptions[0].id;

    state.counters.suministro = (state.counters.suministro || 4003425) + 1;
    document.getElementById("desp-num-suministro").value = String(state.counters.suministro).padStart(14, "0");

    openModal("modal-despacho");
  }

  // -------------------------------------------------------------------------
  // VISTA 5: REGISTRO DIGITURNO (KIOSKO DE TURNOS)
  // -------------------------------------------------------------------------

  function renderDigiturnoRegistro() {
    const sel = document.getElementById("dt-paciente-select");
    sel.innerHTML = state.ingresos
      .map((i) => {
        const pd = state.formulas.filter((f) => f.ingresoId === i.id && f.estadoFormula === "Activa" && f.despachada === 0).length;
        return `<option value="${i.id}">${esc(i.documento)} - ${esc(i.nombreCompleto)} (${pd} P.Despacho)</option>`;
      })
      .join("");
    sel.value = state.ui.selectedIngresoId;

    const waiting = state.turnosDigiturno.filter((t) => t.estado === "En Espera");
    document.getElementById("dt-waiting-count").textContent = String(waiting.length);
    document.getElementById("dt-waiting-mini").innerHTML = waiting.length
      ? waiting
          .slice(0, 6)
          .map(
            (t) => `<div class="dt-mini-row"><strong>${esc(t.codigo)}</strong><span>${esc(t.pacienteNombre)}</span><span>${Math.max(1, Math.round((Date.now() - t.emitidoTs) / 60000))} min</span></div>`
          )
          .join("")
      : `<p class="dg-muted-note">No hay pacientes en espera.</p>`;
  }

  function emitirTurno(ingresoId, cat, obs = "") {
    const ing = state.ingresos.find((i) => i.id === ingresoId) || getSelectedIngreso();
    state.counters.turnoSeq[cat] = (state.counters.turnoSeq[cat] || 0) + 1;
    const codigo = `${cat}-${String(state.counters.turnoSeq[cat]).padStart(3, "0")}`;
    const turno = {
      id: "DT-" + Date.now(),
      codigo,
      cat,
      ingresoId: ing.id,
      pacienteNombre: ing.nombreCompleto,
      documento: ing.documento,
      obs: obs || CATEGORIAS_TURNO[cat].nombre,
      emitidoTs: Date.now(),
      llamadoTs: null,
      finalizadoTs: null,
      estado: "En Espera",
      ventanilla: "",
      turnoEnf: state.session.turnoActual,
    };
    state.turnosDigiturno.push(turno);
    sqlSync("/dgw/api/turnos", "POST", {
      id: turno.id,
      codigo: turno.codigo,
      categoria: turno.cat,
      ingreso_id: turno.ingresoId,
      observacion: turno.obs,
      turno_jornada: turno.turnoEnf,
    });
    saveState();

    const codeEl = document.getElementById("ticket-code-display");
    if (codeEl) {
      codeEl.textContent = codigo;
      document.getElementById("ticket-cat-display").textContent = CATEGORIAS_TURNO[cat].nombre;
      document.getElementById("ticket-meta-display").innerHTML =
        `<strong>${esc(ing.nombreCompleto)}</strong><br/>Doc: ${esc(ing.documento)}<br/>${formatDGDate(new Date())} · ${esc(ing.areaNombre)}`;
    }
    showToast(`Turno Digiturno ${codigo} emitido correctamente.`);
    renderSidebar();
    return turno;
  }

  // -------------------------------------------------------------------------
  // VISTA 6: LLAMADO DIGITURNO (CONSOLA VENTANILLA FARMACIA)
  // -------------------------------------------------------------------------

  function renderDigiturnoLlamado() {
    const current = state.turnosDigiturno
      .filter((t) => t.estado === "Llamado")
      .sort((a, b) => (b.llamadoTs || 0) - (a.llamadoTs || 0))[0];

    const card = document.getElementById("dt-current-call-card");
    if (current) {
      const pdList = state.formulas.filter((f) => f.ingresoId === current.ingresoId && f.estadoFormula === "Activa" && f.despachada === 0);
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <span class="dg-pill dg-pill-blue">EN ATENCIÓN · ${esc(current.ventanilla)}</span>
            <div style="font-size:26px;font-weight:900;color:#0E4D6E;line-height:1.15;">${esc(current.codigo)}</div>
            <div style="font-size:12px;"><strong>${esc(current.pacienteNombre)}</strong> (${esc(current.documento)})</div>
            <div style="font-size:11px;color:#555;">Fórmulas P.Despacho: <strong>${pdList.length}</strong></div>
          </div>
          <div class="dg-btn-row">
            <button class="dg-mini-btn" id="btn-dt-rellamar">${svgIcon("volume", 14)} Rellamar</button>
            ${
              pdList.length && canDo("despachar")
                ? `<button class="dg-btn-green dg-btn-compact" id="btn-dt-despachar-ahora">${svgIcon("pill", 14)} Despachar (${pdList.length})</button>`
                : ""
            }
            <button class="dg-btn-primary dg-btn-compact" id="btn-dt-atendido">${svgIcon("check", 14)} Atendido</button>
            <button class="dg-btn-action-red" id="btn-dt-ausente">Ausente</button>
          </div>
        </div>`;
      document.getElementById("btn-dt-rellamar").onclick = () => {
        playChime();
        showToast(`Rellamando turno ${current.codigo} a ${current.ventanilla}`, "info");
      };
      if (pdList.length && canDo("despachar")) {
        document.getElementById("btn-dt-despachar-ahora").onclick = () => openDespachoModal(pdList[0].id);
      }
      document.getElementById("btn-dt-atendido").onclick = () => {
        current.estado = "Atendido";
        current.finalizadoTs = Date.now();
        sqlSync(`/dgw/api/turnos/${encodeURIComponent(current.id)}`, "PATCH", { estado: "Atendido", ventanilla: current.ventanilla });
        saveState();
        showToast(`Turno ${current.codigo} marcado como Atendido.`);
        renderDigiturnoLlamado();
        renderSidebar();
      };
      document.getElementById("btn-dt-ausente").onclick = () => {
        current.estado = "Ausente";
        current.finalizadoTs = Date.now();
        sqlSync(`/dgw/api/turnos/${encodeURIComponent(current.id)}`, "PATCH", { estado: "Ausente", ventanilla: current.ventanilla });
        saveState();
        showToast(`Turno ${current.codigo} marcado como Ausente.`, "error");
        renderDigiturnoLlamado();
        renderSidebar();
      };
    } else {
      card.innerHTML = `<div style="color:#5C636B;font-size:12px;">No hay ningún turno en atención en este momento. Pulsa <strong>Llamar Siguiente Turno</strong> para atender la fila.</div>`;
    }

    const sorted = [...state.turnosDigiturno].sort((a, b) => {
      const order = { Llamado: 0, "En Espera": 1, Atendido: 2, Ausente: 3 };
      if (order[a.estado] !== order[b.estado]) return order[a.estado] - order[b.estado];
      const pa = CATEGORIAS_TURNO[a.cat]?.prioridad || 9;
      const pb = CATEGORIAS_TURNO[b.cat]?.prioridad || 9;
      if (a.estado === "En Espera" && pa !== pb) return pa - pb;
      return a.emitidoTs - b.emitidoTs;
    });

    document.getElementById("tabla-digiturno-cola").innerHTML = `<table class="dg-data-grid"><thead><tr><th>Turno</th><th>Categoría</th><th>Paciente</th><th>Doc.</th><th>Espera</th><th>Estado</th><th>Ventanilla</th><th>Acción</th></tr></thead><tbody>${sorted
      .map((t) => {
        const mins = Math.max(0, Math.round(((t.llamadoTs || Date.now()) - t.emitidoTs) / 60000));
        const slaCls = mins >= 20 ? "dg-pill-red" : mins >= 10 ? "dg-pill-amber" : "dg-pill-green";
        const estCls =
          t.estado === "Llamado"
            ? "dg-pill-blue"
            : t.estado === "En Espera"
            ? "dg-pill-amber"
            : t.estado === "Atendido"
            ? "dg-pill-green"
            : "dg-pill-red";
        return `<tr>
          <td><strong>${esc(t.codigo)}</strong></td>
          <td>${esc(CATEGORIAS_TURNO[t.cat]?.nombre || t.cat)}</td>
          <td>${esc(t.pacienteNombre)}</td>
          <td>${esc(t.documento)}</td>
          <td><span class="dg-pill ${slaCls}">${mins} min</span></td>
          <td><span class="dg-pill ${estCls}">${esc(t.estado)}</span></td>
          <td>${esc(t.ventanilla || "—")}</td>
          <td>${
            t.estado === "En Espera"
              ? `<button class="dg-btn-primary dg-btn-compact" data-call-one="${t.id}">Llamar</button>`
              : canAccessView("enfermeria")
              ? `<button class="dg-mini-btn" data-open-pac="${t.ingresoId}">Ver Planilla</button>`
              : `<span class="dg-pill dg-pill-gray">Sin acceso HC</span>`
          }</td>
        </tr>`;
      })
      .join("")}</tbody></table>`;

    document.querySelectorAll("[data-call-one]").forEach((b) => {
      b.onclick = () => {
        const t = state.turnosDigiturno.find((x) => x.id === b.dataset.callOne);
        if (!t) return;
        t.estado = "Llamado";
        t.llamadoTs = Date.now();
        t.ventanilla = document.getElementById("dt-ventanilla-select").value;
        sqlSync(`/dgw/api/turnos/${encodeURIComponent(t.id)}`, "PATCH", { estado: "Llamado", ventanilla: t.ventanilla });
        saveState();
        playChime();
        showToast(`Llamando turno ${t.codigo} — ${t.ventanilla}`, "info");
        renderDigiturnoLlamado();
        renderSidebar();
      };
    });
    document.querySelectorAll("[data-open-pac]").forEach((b) => {
      b.onclick = () => {
        state.ui.selectedIngresoId = b.dataset.openPac;
        state.ui.activeReTab = "medicamentos";
        navigate("enfermeria");
      };
    });
  }

  // -------------------------------------------------------------------------
  // VISTA 7: TABLERO CONTROL DE ENTREGA TURNO & PANTALLA TV
  // -------------------------------------------------------------------------

  function renderTableroTurnos() {
    const calling = state.turnosDigiturno
      .filter((t) => t.estado === "Llamado")
      .sort((a, b) => (b.llamadoTs || 0) - (a.llamadoTs || 0))[0];
    const recent = state.turnosDigiturno
      .filter((t) => t.llamadoTs)
      .sort((a, b) => (b.llamadoTs || 0) - (a.llamadoTs || 0))
      .slice(0, 4);

    document.getElementById("tv-big-code").textContent = calling ? calling.codigo : "—";
    document.getElementById("tv-big-desk").textContent = calling ? calling.ventanilla : "Esperando llamado";
    document.getElementById("tv-big-patient").textContent = calling
      ? `${calling.pacienteNombre} · ${calling.obs}`
      : "Sala de espera Farmacia Central";

    document.getElementById("tv-recent-calls").innerHTML = recent.length
      ? recent
          .map((t) => `<div class="tv-recent-item"><span>${esc(t.codigo)}</span><span>${esc(t.ventanilla)}</span></div>`)
          .join("")
      : `<div style="color:#9EB8CA;font-size:11px;">Sin llamados recientes</div>`;

    document.getElementById("tv-waiting-summary").innerHTML = Object.keys(CATEGORIAS_TURNO)
      .map((cat) => {
        const cnt = state.turnosDigiturno.filter((t) => t.estado === "En Espera" && t.cat === cat).length;
        return `<span class="tv-chip">${cat}: ${cnt}</span>`;
      })
      .join("");

    // KPIs de oportunidad
    const calledArr = state.turnosDigiturno.filter((t) => t.llamadoTs);
    const avgWait = calledArr.length
      ? Math.round(calledArr.reduce((a, t) => a + (t.llamadoTs - t.emitidoTs) / 60000, 0) / calledArr.length)
      : 0;
    const pDesp = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada === 0).length;
    const pApl = state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada > 0).length;
    const totCtrl = state.formulas.reduce((a, f) => a + f.controles.length, 0);
    const totRech = state.formulas.reduce((a, f) => a + f.controles.filter((c) => c.respuesta === "Rechazo").length, 0);

    document.getElementById("tablero-kpis").innerHTML = `
      <div class="kpi-card"><div class="kpi-label">Espera Promedio Digiturno</div><div class="kpi-value">${avgWait} min</div><div class="kpi-sub">Meta SLA: &lt; 15 min</div></div>
      <div class="kpi-card kpi-amber"><div class="kpi-label">Pend. Despacho (Farmacia)</div><div class="kpi-value">${pDesp}</div><div class="kpi-sub">Cola P.Despacho</div></div>
      <div class="kpi-card"><div class="kpi-label">Pend. Aplicación (Enf.)</div><div class="kpi-value">${pApl}</div><div class="kpi-sub">Cola P.Aplicación</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">Controles Registrados</div><div class="kpi-value">${totCtrl}</div><div class="kpi-sub">${totRech} rechazo(s)</div></div>
    `;

    // Barras por turno
    const shiftStats = [1, 2, 3].map((s) => {
      const desp = state.formulas.filter((f) => f.despacho?.turnoEnf === s).length;
      const apl = state.formulas.reduce((a, f) => a + f.controles.filter((c) => c.turno === s).length, 0);
      const turns = state.turnosDigiturno.filter((t) => t.turnoEnf === s).length;
      return { s, total: desp + apl + turns, desp, apl, turns };
    });
    const maxTot = Math.max(1, ...shiftStats.map((x) => x.total));
    document.getElementById("tablero-barras-turnos").innerHTML = shiftStats
      .map(
        (x) => `
      <div class="shift-bar-row">
        <div class="shift-bar-head">
          <span>Turno ${TURNOS_INFO[x.s]}</span>
          <span>Desp: ${x.desp} · Apl: ${x.apl} · Digiturno: ${x.turns}</span>
        </div>
        <div class="shift-bar-track"><div class="shift-bar-fill" style="width:${Math.round((x.total / maxTot) * 100)}%"></div></div>
      </div>`
      )
      .join("");

    document.getElementById("ent-turno-sale").value = String(state.session.turnoActual);
    const nextShift = state.session.turnoActual === 3 ? 1 : state.session.turnoActual + 1;
    document.getElementById("ent-turno-entra").value = String(nextShift);

    document.getElementById("lista-entregas-turno").innerHTML = state.entregasTurno
      .map(
        (e) => `<div style="border-left:3px solid #189EE3;background:#f7f9fa;padding:7px 9px;margin-bottom:6px;font-size:11px;">
          <strong>${esc(e.fecha)}</strong> · Turno ${e.turnoSale} → Turno ${e.turnoEntra} · ${esc(e.responsable)}<br/>
          Pend. Despacho: ${e.pendDespachar} | Pend. Aplicación: ${e.pendAplicar}<br/>
          <span style="color:#4F565E;">${esc(e.obs)}</span>
        </div>`
      )
      .join("");
  }

  // -------------------------------------------------------------------------
  // VISTAS 8 & 9: MÓDULOS Y PROCESOS SYAC (desde los 2 HTML de referencia)
  // -------------------------------------------------------------------------

  function renderSyacModulos(tab) {
    document.querySelectorAll("[data-syac-mod]").forEach((b) =>
      b.classList.toggle("active", b.dataset.syacMod === tab)
    );
    const mods = SYAC_MODULOS[tab] || [];
    const grid = document.getElementById("syac-modulos-grid");
    grid.innerHTML = mods
      .map((m) => {
        const allowed =
          m.action === "open-ingresos"
            ? canDo("open-ingresos")
            : m.nav
            ? canAccessView(m.nav)
            : false;
        const badge = m.nav
          ? allowed
            ? `<span class="dg-pill dg-pill-blue" style="width:fit-content;">Abrir simulación →</span>`
            : `<span class="dg-pill dg-pill-gray" style="width:fit-content;">Restringido (${esc(getRolePolicy().label)})</span>`
          : "";
        return `
      <div class="syac-mod-card ${allowed ? "has-sim" : ""}" data-mod-nav="${m.nav || ""}" data-mod-act="${m.action || ""}">
        <span class="syac-mod-name">${esc(m.nombre)}</span>
        <span style="font-size:12.5px;color:#3F4852;">${esc(m.desc)}</span>
        ${badge}
      </div>`;
      })
      .join("");
    grid.querySelectorAll(".has-sim").forEach((c) => {
      c.onclick = () => {
        if (c.dataset.modAct === "open-ingresos") openIngresosModal();
        else if (c.dataset.modNav) navigate(c.dataset.modNav);
      };
    });
  }

  function renderSyacProcesos(procKey) {
    document.querySelectorAll("[data-syac-proc]").forEach((b) =>
      b.classList.toggle("active", b.dataset.syacProc === procKey)
    );
    const p = SYAC_PROCESOS[procKey];
    if (!p) return;
    const content = document.getElementById("syac-procesos-content");
    content.innerHTML = `
      <div class="dg-section-box">
        <h3 class="dg-box-title">FLUJO ASISTENCIAL: ${esc(p.titulo)}</h3>
        <div class="syac-timeline">
          ${p.pasos
            .map(
              (s) => `
            <div class="syac-step-card">
              <div class="syac-step-head">
                <span class="syac-step-num">${s.n}</span>
                <span class="syac-step-title">${esc(s.t)}</span>
              </div>
              <ul>${s.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ul>
              ${
                s.nav
                  ? (s.action === "open-ingresos" ? canDo("open-ingresos") : canAccessView(s.nav))
                    ? `<div class="syac-step-jump"><button class="dg-mini-btn dg-mini-btn-blue-outline" data-step-nav="${s.nav}" data-step-act="${s.action || ""}">Simular etapa →</button></div>`
                    : `<div class="syac-step-jump"><span class="dg-pill dg-pill-gray">Restringido para ${esc(getRolePolicy().label)}</span></div>`
                  : ""
              }
            </div>`
            )
            .join("")}
        </div>
        <div class="mt-10" style="background:#F0F8FC;border:1px solid #B6DCF0;padding:10px 12px;">
          <strong style="color:#0D5F8D;">Tableros de control (${esc(p.titulo)}):</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:11.5px;">${p.tableros.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        </div>
      </div>`;
    content.querySelectorAll("[data-step-nav]").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.stepAct === "open-ingresos") openIngresosModal();
        else navigate(b.dataset.stepNav);
      };
    });
  }

  // -------------------------------------------------------------------------
  // Exportación JSON / HL7 FHIR Bundle + Sincronización opcional con api.py
  // -------------------------------------------------------------------------

  function buildFhirBundle(ing) {
    const rxs = state.formulas.filter((f) => f.ingresoId === ing.id);
    const entries = [
      {
        fullUrl: `urn:uuid:patient-${ing.documento}`,
        resource: {
          resourceType: "Patient",
          id: ing.documento,
          identifier: [{ system: "documento", value: ing.documento }],
          name: [{ text: ing.nombreCompleto }],
          managingOrganization: { display: ing.eps },
        },
      },
      {
        fullUrl: `urn:uuid:${ing.id}`,
        resource: {
          resourceType: "Encounter",
          id: ing.id,
          status: "in-progress",
          subject: { reference: `Patient/${ing.documento}` },
          serviceProvider: { display: ing.centro },
        },
      },
    ];
    rxs.forEach((rx) => {
      entries.push({
        fullUrl: `urn:uuid:${rx.id}`,
        resource: {
          resourceType: "MedicationRequest",
          id: rx.id,
          status: rx.estadoFormula === "Activa" ? "active" : rx.estadoFormula === "Vencida" ? "stopped" : "completed",
          intent: "order",
          subject: { reference: `Patient/${ing.documento}` },
          medicationCodeableConcept: {
            coding: [{ system: "CUM", code: rx.cum, display: rx.medNombre }],
            text: rx.medNombre,
          },
          authoredOn: rx.fechaFormula,
          dispenseRequest: { quantity: { value: rx.solicitada } },
        },
      });
      if (rx.despacho) {
        entries.push({
          fullUrl: `urn:uuid:disp-${rx.id}`,
          resource: {
            resourceType: "MedicationDispense",
            id: `disp-${rx.id}`,
            status: rx.despachada >= rx.solicitada ? "completed" : "in-progress",
            subject: { reference: `Patient/${ing.documento}` },
            authorizingPrescription: [{ reference: `MedicationRequest/${rx.id}` }],
            quantity: { value: rx.despachada },
            whenHandedOver: rx.despacho.fecha,
            lotNumber: rx.despacho.lote,
          },
        });
      }
      rx.controles.forEach((c) => {
        entries.push({
          fullUrl: `urn:uuid:${c.id}`,
          resource: {
            resourceType: "MedicationAdministration",
            id: c.id,
            status: c.respuesta === "Se Realizo" ? "completed" : "not-done",
            subject: { reference: `Patient/${ing.documento}` },
            request: { reference: `MedicationRequest/${rx.id}` },
            effectiveDateTime: c.fecha,
            dosage: { dose: { value: c.cDosis, unit: rx.unidadMedida } },
            note: [{ text: `${c.respuesta}. ${c.observacion || ""}`.trim() }],
          },
        });
      });
    });
    return {
      resourceType: "Bundle",
      type: "collection",
      timestamp: new Date().toISOString(),
      total: entries.length,
      entry: entries,
    };
  }

  function showJsonModal(title, obj, filename) {
    const text = JSON.stringify(obj, null, 2);
    lastJsonExport = { name: filename, content: text };
    document.getElementById("modal-json-title").textContent = title;
    document.getElementById("modal-json-pre").textContent = text;
    openModal("modal-json");
  }

  // Sincronización opcional en segundo plano con SQL Server (/dgw/api/*)
  async function sqlSync(path, method = "POST", body = null) {
    if (!state.ui.sqlServerConnected || !location.protocol.startsWith("http")) return;
    try {
      const opts = { method, headers: { "Content-Type": "application/json" } };
      if (body) opts.body = JSON.stringify(body);
      const r = await fetch(path, opts);
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        console.warn("SQL Server sync error:", path, err.detail || r.status);
        showToast(`Aviso SQL Server: ${err.detail || r.status}`, "error");
      }
    } catch (e) {
      console.warn("SQL Server unreachable:", e);
    }
  }

  async function detectAndSyncApi(showFeedback = false) {
    if (!location.protocol.startsWith("http")) {
      state.ui.apiAvailable = false;
      state.ui.sqlServerConnected = false;
      updateFooterStatus();
      if (showFeedback) {
        showDGAlert("Para sincronizar con la API FastAPI / SQL Server, ejecute el servidor en http://localhost:8000/dgw/. En modo archivo local se usa simulación con localStorage.");
      }
      return;
    }

    // 1) Detectar si el backend tiene Microsoft SQL Server activo
    try {
      const ssResp = await fetch("/dgw/api/status", { cache: "no-store" });
      if (ssResp.ok) {
        const ss = await ssResp.json();
        if (ss.backend === "sqlserver" && ss.connected) {
          state.ui.sqlServerConnected = true;
          const stResp = await fetch("/dgw/api/estado", { cache: "no-store" });
          if (stResp.ok) {
            const snap = await stResp.json();
            if (snap.ingresos && snap.ingresos.length) {
              state.ingresos = snap.ingresos;
              state.lotes = snap.lotes || state.lotes;
              state.formulas = snap.formulas || [];
              state.devoluciones = snap.devoluciones || [];
              state.turnosDigiturno = snap.turnosDigiturno || [];
              state.entregasTurno = snap.entregasTurno || [];
              if (!state.ingresos.some((i) => i.id === state.ui.selectedIngresoId)) {
                state.ui.selectedIngresoId = state.ingresos[0].id;
              }
              saveState();
              renderSidebar();
              if (state.ui.activeView === "enfermeria") renderEnfermeria();
              if (state.ui.activeView === "farmacia") renderFarmaciaView();
              if (state.ui.activeView === "digiturno-llamado") renderDigiturnoLlamado();
              if (state.ui.activeView === "tablero-turnos") renderTableroTurnos();
              if (state.ui.activeView === "dashboard") renderDashboard();
            }
          }
          updateFooterStatus();
          if (showFeedback) {
            showToast(`SQL Server (${ss.database}) sincronizado — último seq CDC: ${ss.ultimo_seq}.`);
          }
          return;
        }
      }
    } catch (_) { /* continuar con detección de /simulador/* SQLite */ }

    state.ui.sqlServerConnected = false;
    try {
      const resp = await fetch("/simulador/pacientes", {
        headers: { "X-API-Key": API_KEY },
        cache: "no-store",
      });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const data = await resp.json();
      state.ui.apiAvailable = true;
      updateFooterStatus();

      if (!showFeedback) return;

      let imported = 0;
      for (const doc of data.documentos || []) {
        const hResp = await fetch(`/simulador/pacientes/${encodeURIComponent(doc)}/historial/simple`, {
          headers: { "X-API-Key": API_KEY },
          cache: "no-store",
        });
        if (!hResp.ok) continue;
        const h = await hResp.json();
        const ingId = `ING-API-${doc}`;
        if (!state.ingresos.some((i) => i.id === ingId)) {
          state.ingresos.push({
            id: ingId,
            numero: `API-${doc}`,
            documento: doc,
            tipoDoc: "Cédula de ciudadanía",
            nombre1: "PACIENTE",
            nombre2: "SIMULADOR",
            apellido1: doc,
            apellido2: "",
            nombreCompleto: `PACIENTE SIMULADOR ${doc}`,
            edad: "N/D",
            sexo: "N/D",
            estadoCivil: "N/D",
            eps: h.paciente?.eps_id || "EPS API",
            areaCodigo: "001",
            areaNombre: "CONSULTA EXTERNA",
            tipoIngreso: "Sincronizado API",
            cama: "",
            fechaIngreso: formatDGDate(new Date()),
            estado: "Registrado",
            centro: state.session.centroNombre,
            alertas: [],
            signos: [],
            liquidos: [],
            notas: [],
            peso: 70,
            talla: 170,
            origen: "api",
          });
        }
        (h.formulas || []).forEach((f) => {
          const acta = (h.actas || []).find((a) => a.formula_codigo === f.codigo);
          (f.medicamentos || []).forEach((m, idx) => {
            const rxId = `API-${f.codigo}-${idx}`;
            if (state.formulas.some((x) => x.id === rxId)) return;
            const entreg = acta?.medicamentos_entregados?.[idx]?.cantidad_entregada || 0;
            state.formulas.push({
              id: rxId,
              ingresoId: ingId,
              medCodigo: m.cum || "API-MED",
              medNombre: `${m.nombre} ${m.concentracion} ${m.forma}`.toUpperCase(),
              cum: m.cum || "N/A",
              estadoFormula: f.estado === "vencida" ? "Vencida" : "Activa",
              fechaFormula: isoToDGDate(f.fecha, "08:00"),
              fechaVencimiento: isoToDGDate(f.fecha_vencimiento, "18:00"),
              proxAplicacion: isoToDGDate(f.fecha, "08:30"),
              formuladoPor: "API SIMULADOR",
              folio: f.codigo,
              areaServicio: "CONSULTA EXTERNA",
              cie10: f.diagnostico_codigo || "",
              dosis: 1,
              unidadMedida: "UNIDAD",
              via: m.via || "Oral",
              frecuenciaHoras: 8,
              duracionHoras: 72,
              unidadDosis: 1,
              calcModo: "unidad",
              solicitada: m.cantidad || 1,
              despachada: acta ? entreg || m.cantidad : 0,
              aplicada: 0,
              devEnf: 0,
              devInv: 0,
              indicaciones: `${m.dosis}, ${m.frecuencia}, ${m.duracion}`,
              despacho: acta
                ? {
                    suministro: acta.codigo,
                    lote: `L-${acta.numero}`,
                    cantidad: entreg || m.cantidad,
                    fecha: isoToDGDate(acta.fecha, "12:00"),
                    responsable: acta.drogueria_nombre,
                    turnoCodigo: "",
                    turnoEnf: state.session.turnoActual,
                  }
                : null,
              controles: [],
              origen: "api",
            });
            imported++;
          });
        });
      }
      saveState();
      renderSidebar();
      if (state.ui.activeView === "enfermeria") renderEnfermeria();
      if (state.ui.activeView === "dashboard") renderDashboard();
      if (state.ui.activeView === "farmacia") renderFarmaciaView();
      showToast(`Sincronización API exitosa: ${(data.documentos || []).length} paciente(s), ${imported} fórmula(s) nueva(s) importada(s).`);
    } catch (err) {
      state.ui.apiAvailable = false;
      updateFooterStatus();
      if (showFeedback) {
        showToast("No se pudo conectar con /simulador/* (continúa en modo local).", "info");
      }
    }
  }

  // -------------------------------------------------------------------------
  // Enlace de eventos globales
  // -------------------------------------------------------------------------

  function bindEvents() {
    // Login
    document.getElementById("form-login").onsubmit = (e) => {
      e.preventDefault();
      state.session.usuario = document.getElementById("login-usuario").value.trim() || "SYAC2";
      state.session.rol = document.getElementById("login-rol").value;
      document.getElementById("screen-login").classList.add("hidden");
      document.getElementById("screen-asistencial").classList.remove("hidden");
      renderCentrosList();
    };
    document.getElementById("link-recuperar").onclick = (e) => {
      e.preventDefault();
      showDGAlert("En modo simulación educativa no se requiere contraseña real. Pulse Ingresar con cualquier usuario.", "i");
    };

    // Información asistencial
    document.getElementById("centro-buscar").oninput = (e) => renderCentrosList(e.target.value);
    document.getElementById("form-asistencial").onsubmit = (e) => {
      e.preventDefault();
      const radio = document.querySelector('input[name="area-servicio"]:checked');
      state.session.areaServicio = radio ? radio.value : "Urgencias";
      state.session.authenticated = true;
      saveState();
      enterApp(true);
      detectAndSyncApi(false);
    };

    // Sidebar controls
    document.getElementById("btn-toggle-sidebar").onclick = () =>
      document.getElementById("app-shell").classList.toggle("sidebar-collapsed");
    document.querySelectorAll(".btn-open-sidebar-inline").forEach((b) => {
      b.onclick = () => document.getElementById("app-shell").classList.toggle("sidebar-collapsed");
    });
    document.getElementById("btn-logout").onclick = () => {
      state.session.authenticated = false;
      saveState();
      document.getElementById("app-shell").classList.add("hidden");
      document.getElementById("screen-login").classList.remove("hidden");
    };
    document.getElementById("sidebar-module-select").onchange = (e) => {
      if (!canAccessModule(e.target.value)) {
        showDGAlert(`El perfil "${getRolePolicy().label}" no tiene acceso a ese módulo.`);
        e.target.value = state.ui.activeModule;
        return;
      }
      state.ui.activeModule = e.target.value;
      saveState();
      renderSidebar();
    };
    document.getElementById("sidebar-search").oninput = renderSidebar;

    // Dashboard actions
    document.getElementById("btn-dash-sync").onclick = () => detectAndSyncApi(true);
    document.getElementById("btn-dash-reset").onclick = () => {
      const prevSession = { ...state.session };
      state = crearEstadoInicial();
      state.session = prevSession;
      saveState();
      showToast("Datos de demostración restablecidos correctamente.");
      enterApp(true);
    };
    document.getElementById("btn-dash-add-shortcut").onclick = () => navigate("historia");
    document.querySelectorAll(".flow-pill").forEach((p) => {
      p.onclick = () => navigate(p.dataset.nav);
    });

    // Global data-nav buttons
    document.querySelectorAll("[data-nav]").forEach((el) => {
      el.onclick = () => navigate(el.dataset.nav);
    });

    // Registro de Enfermería topbar
    document.getElementById("btn-re-tablero").onclick = () => navigate("tablero-turnos");
    document.getElementById("btn-re-agregar").onclick = () => navigate("historia");
    document.getElementById("btn-re-vent").onclick = () =>
      showToast("Parámetros ventilatorios estables (SpO2 98%, FR 16 rpm, sim).", "info");
    document.getElementById("btn-re-24h").onclick = () => {
      state.ui.activeReTab = "medicamentos";
      state.ui.activeMedSubtab = "trazabilidad";
      renderEnfermeria();
    };
    document.getElementById("btn-re-menu").onclick = (e) => {
      e.stopPropagation();
      document.getElementById("dropdown-menu-re").classList.toggle("hidden");
    };
    document.addEventListener("click", () => {
      document.getElementById("dropdown-menu-re")?.classList.add("hidden");
    });
    document.querySelectorAll("[data-re-action]").forEach((btn) => {
      btn.onclick = () => {
        const a = btn.dataset.reAction;
        if (a === "sync-api") detectAndSyncApi(true);
        if (a === "new-rx") navigate("historia");
        if (a === "new-turn") {
          emitirTurno(getSelectedIngreso().id, "U", "Turno generado desde Registro de Enfermería");
          navigate("digiturno-llamado");
        }
        if (a === "go-pharmacy") navigate("farmacia");
        if (a === "export-fhir") showJsonModal("Bundle HL7 FHIR — Trazabilidad", buildFhirBundle(getSelectedIngreso()), `fhir-${getSelectedIngreso().documento}.json`);
        if (a === "toggle-trace") {
          state.ui.activeReTab = "medicamentos";
          state.ui.activeMedSubtab = "trazabilidad";
          renderEnfermeria();
        }
        if (a === "reset-demo") {
          const prevSession = { ...state.session };
          state = crearEstadoInicial();
          state.session = prevSession;
          saveState();
          enterApp(true);
          showToast("Datos demo restablecidos.");
        }
      };
    });

    // RE Tabs
    document.querySelectorAll(".re-tab").forEach((t) => {
      t.onclick = () => {
        state.ui.activeReTab = t.dataset.reTab;
        saveState();
        renderEnfermeria();
      };
    });

    // Info general subtabs
    document.querySelectorAll("[data-info-subtab]").forEach((t) => {
      t.onclick = () => {
        document.querySelectorAll("[data-info-subtab]").forEach((x) => x.classList.toggle("active", x === t));
        document.getElementById("info-subpanel-paciente").classList.toggle("hidden", t.dataset.infoSubtab !== "paciente");
        document.getElementById("info-subpanel-historico-enf").classList.toggle("hidden", t.dataset.infoSubtab !== "historico-enf");
        document.getElementById("info-subpanel-historico-folios").classList.toggle("hidden", t.dataset.infoSubtab !== "historico-folios");
      };
    });

    // Patient selector controls
    ["btn-re-search-doc", "btn-re-search-doc-2", "btn-re-search-ingreso", "btn-banner-cambiar-paciente"].forEach((id) => {
      document.getElementById(id).onclick = openIngresosModal;
    });
    document.getElementById("btn-re-clear-doc").onclick = () => openIngresosModal();
    document.getElementById("btn-re-new-admission").onclick = () => {
      state.counters.ingreso++;
      const num = String(state.counters.ingreso);
      const doc = "91" + num.slice(-6);
      state.ingresos.push({
        id: `ING-${num}`,
        numero: num,
        documento: doc,
        tipoDoc: "Cédula de ciudadanía",
        nombre1: "PACIENTE",
        nombre2: "DEMO",
        apellido1: "SIMULADO",
        apellido2: num.slice(-2),
        nombreCompleto: `PACIENTE DEMO SIMULADO ${num.slice(-2)}`,
        edad: "34 Años / 2 Meses / 10 Días",
        sexo: "Femenino",
        estadoCivil: "Soltera",
        eps: "EPS Bienestar Total",
        areaCodigo: "002",
        areaNombre: "URGENCIAS",
        tipoIngreso: "Urgencias",
        cama: `OBS-${num.slice(-2)}`,
        fechaIngreso: formatDGDate(new Date()),
        estado: "Registrado",
        centro: state.session.centroNombre,
        alertas: [],
        signos: [],
        liquidos: [],
        notas: [],
        peso: 68,
        talla: 166,
        origen: "demo",
      });
      state.ui.selectedIngresoId = `ING-${num}`;
      saveState();
      renderEnfermeria();
      showToast(`Nuevo ingreso simulado #${num} creado.`);
    };
    document.getElementById("btn-re-cycle-area").onclick = () => {
      const ing = getSelectedIngreso();
      const idx = AREAS_SERVICIO.findIndex((a) => a.codigo === ing.areaCodigo);
      const next = AREAS_SERVICIO[(idx + 1) % AREAS_SERVICIO.length];
      ing.areaCodigo = next.codigo;
      ing.areaNombre = next.nombre;
      saveState();
      renderEnfermeria();
    };
    document.getElementById("re-select-turno").onchange = (e) => {
      state.session.turnoActual = Number(e.target.value);
      saveState();
      updateFooterStatus();
    };
    document.getElementById("btn-abrir-re").onclick = () => {
      state.ui.activeReTab = "medicamentos";
      state.ui.activeMedSubtab = "formulas-activas";
      renderEnfermeria();
    };

    // Planilla subtabs
    document.querySelectorAll("[data-med-subtab]").forEach((t) => {
      t.onclick = () => {
        state.ui.activeMedSubtab = t.dataset.medSubtab;
        saveState();
        renderPlanillaMedicamentos(getSelectedIngreso());
      };
    });

    // Toolbar Formulas Activas
    document.querySelectorAll('input[name="buscar-formulas"]').forEach((r) => {
      r.onchange = () => {
        state.ui.buscarFormulas = r.value;
        saveState();
        renderFormulasActivas(getSelectedIngreso());
      };
    });
    document.getElementById("filter-med-select").onchange = () => renderFormulasActivas(getSelectedIngreso());
    document.getElementById("filter-med-fecha").onchange = () => renderFormulasActivas(getSelectedIngreso());
    document.getElementById("btn-clear-med-fecha").onclick = () => {
      document.getElementById("filter-med-fecha").value = "";
      renderFormulasActivas(getSelectedIngreso());
    };
    document.getElementById("btn-consultar-formulas").onclick = () => {
      renderFormulasActivas(getSelectedIngreso());
      showToast("Consulta actualizada.", "info");
    };
    document.getElementById("btn-refrescar-formulas").onclick = () => {
      renderFormulasActivas(getSelectedIngreso());
      showToast("Listado de fórmulas actualizado.");
    };
    document.getElementById("global-fecha-aplicacion").onchange = (e) => {
      state.ui.globalFechaApl = e.target.value.trim();
      saveState();
      showToast("Fecha de Aplicación Medicamento Actualizada Correctamente");
    };
    document.getElementById("btn-clear-global-fecha").onclick = () => {
      const now = formatDGDate(new Date());
      state.ui.globalFechaApl = now;
      document.getElementById("global-fecha-aplicacion").value = now;
      saveState();
      showToast("Fecha de Aplicación Medicamento Actualizada Correctamente");
    };
    document.getElementById("th-sort-prox").onclick = () => {
      state.ui.sortProxAsc = !state.ui.sortProxAsc;
      renderFormulasActivas(getSelectedIngreso());
    };
    document.getElementById("btn-quick-new-rx").onclick = () => navigate("historia");
    document.getElementById("btn-quick-digiturno").onclick = () => {
      if (!canDo("emitir-turno")) {
        showDGAlert(`El perfil "${getRolePolicy().label}" no tiene permisos para emitir turnos Digiturno.`);
        return;
      }
      emitirTurno(getSelectedIngreso().id, "U", "Turno emitido desde Planilla de Medicamentos");
      navigate("digiturno-llamado");
    };
    document.getElementById("btn-export-formulas").onclick = () =>
      showJsonModal("Exportación Trazabilidad — HL7 FHIR Bundle", buildFhirBundle(getSelectedIngreso()), `trazabilidad-fhir-${getSelectedIngreso().documento}.json`);
    document.getElementById("btn-help-leyenda").onclick = () => openModal("modal-ayuda");
    document.getElementById("btn-trace-export-json").onclick = () => {
      const ing = getSelectedIngreso();
      showJsonModal("Trazabilidad Completa JSON", { ingreso: ing, formulas: state.formulas.filter((f) => f.ingresoId === ing.id), turnos: state.turnosDigiturno.filter((t) => t.ingresoId === ing.id) }, `trazabilidad-${ing.documento}.json`);
    };
    document.getElementById("btn-trace-export-fhir").onclick = () =>
      showJsonModal("Bundle HL7 FHIR", buildFhirBundle(getSelectedIngreso()), `fhir-${getSelectedIngreso().documento}.json`);

    // Solicitud de insumos
    document.getElementById("form-solicitud-insumo").onsubmit = (e) => {
      e.preventDefault();
      if (!canDo("solicitud-insumo")) {
        showDGAlert(`Solo el perfil "Enfermería" puede solicitar insumos desde esta planilla.`);
        return;
      }
      const ing = getSelectedIngreso();
      const med = CATALOGO_MEDICAMENTOS.find((m) => m.codigo === document.getElementById("insumo-select").value);
      const qty = Number(document.getElementById("insumo-cantidad").value) || 1;
      const prio = document.getElementById("insumo-prioridad").value;
      const obs = document.getElementById("insumo-obs").value.trim();
      state.solicitudesInsumos.unshift({
        id: "SOL-" + Date.now(),
        ingresoId: ing.id,
        fecha: formatDGDate(new Date()),
        nombre: med.nombre,
        cantidad: qty,
        prioridad: prio,
        estado: "Enviada a Farmacia",
      });
      state.counters.folio++;
      state.formulas.unshift({
        id: "RX-" + Date.now(),
        ingresoId: ing.id,
        medCodigo: med.codigo,
        medNombre: med.nombre,
        cum: med.cum,
        estadoFormula: "Activa",
        fechaFormula: formatDGDate(new Date()),
        fechaVencimiento: addHoursDG(formatDGDate(new Date()), 48),
        proxAplicacion: formatDGDate(new Date()),
        formuladoPor: state.session.usuario,
        folio: String(state.counters.folio),
        areaServicio: ing.areaNombre,
        cie10: "Solicitud de insumo",
        dosis: med.dosisDefecto,
        unidadMedida: med.unidadMedida,
        via: med.viaDefecto,
        frecuenciaHoras: 8,
        duracionHoras: 24,
        unidadDosis: med.unidadDosis,
        calcModo: med.calcModo,
        solicitada: qty,
        despachada: 0,
        aplicada: 0,
        devEnf: 0,
        devInv: 0,
        indicaciones: obs || "Solicitud de insumos desde Registro de Enfermería",
        despacho: null,
        controles: [],
        origen: "demo",
      });
      saveState();
      renderSolicitudInsumos(ing);
      renderSidebar();
      showToast("Solicitud enviada a Farmacia (cola P.Despacho).");
    };

    // Otros formularios clínicos RE
    document.getElementById("form-liquido").onsubmit = (e) => {
      e.preventDefault();
      const ing = getSelectedIngreso();
      ing.liquidos.unshift({
        fecha: formatDGDate(new Date()),
        tipo: document.getElementById("liq-tipo").value,
        nombre: document.getElementById("liq-nombre").value.trim(),
        cantidad: Number(document.getElementById("liq-cantidad").value) || 0,
      });
      saveState();
      document.getElementById("liq-nombre").value = "";
      renderLiquidosTab(ing);
      showToast("Líquido registrado correctamente.");
    };
    document.getElementById("form-signo").onsubmit = (e) => {
      e.preventDefault();
      const ing = getSelectedIngreso();
      ing.signos.unshift({
        tipo: document.getElementById("signo-tipo").value,
        fecha: formatDGDate(new Date()).split(" ")[0],
        min: "",
        max: "",
        valor: document.getElementById("signo-valor").value.trim(),
      });
      saveState();
      document.getElementById("signo-valor").value = "";
      renderSignosTab(ing);
      showToast("Signo vital registrado correctamente.");
    };
    document.getElementById("form-antropometria").onsubmit = (e) => {
      e.preventDefault();
      const ing = getSelectedIngreso();
      ing.peso = Number(document.getElementById("ant-peso").value) || 0;
      ing.talla = Number(document.getElementById("ant-talla").value) || 1;
      saveState();
      renderAntropometriaTab(ing);
      showToast("Peso y talla actualizados.");
    };
    document.getElementById("form-nota").onsubmit = (e) => {
      e.preventDefault();
      const ing = getSelectedIngreso();
      ing.notas.unshift({
        fecha: formatDGDate(new Date()),
        turno: state.session.turnoActual,
        autor: state.session.usuario,
        texto: document.getElementById("nota-texto").value.trim(),
      });
      document.getElementById("nota-texto").value = "";
      saveState();
      renderNotasTab(ing);
      showToast("Nota de enfermería guardada.");
    };
    document.querySelectorAll(".morse-chk").forEach((ch) => {
      ch.onchange = () => {
        const total = [...document.querySelectorAll(".morse-chk:checked")].reduce((a, x) => a + Number(x.value), 0);
        document.getElementById("morse-total").textContent = String(total);
        const niv = document.getElementById("morse-nivel");
        if (total >= 45) {
          niv.textContent = "Riesgo Alto";
          niv.className = "dg-pill dg-pill-red";
        } else if (total >= 25) {
          niv.textContent = "Riesgo Moderado";
          niv.className = "dg-pill dg-pill-amber";
        } else {
          niv.textContent = "Riesgo Bajo";
          niv.className = "dg-pill dg-pill-green";
        }
      };
    });

    // Historia Clínica — nueva fórmula
    document.getElementById("rx-med-select").onchange = (e) => {
      const m = CATALOGO_MEDICAMENTOS.find((x) => x.codigo === e.target.value);
      if (m) {
        document.getElementById("rx-dosis").value = m.dosisDefecto;
        document.getElementById("rx-via").value = m.viaDefecto;
      }
    };
    document.getElementById("form-nueva-formula").onsubmit = (e) => {
      e.preventDefault();
      if (!canDo("nueva-formula")) {
        showDGAlert(`Solo el perfil "Médico Prescriptor" puede emitir nuevas fórmulas médicas.`);
        return;
      }
      const ingId = document.getElementById("rx-ingreso-select").value;
      const ing = state.ingresos.find((i) => i.id === ingId);
      const med = CATALOGO_MEDICAMENTOS.find((m) => m.codigo === document.getElementById("rx-med-select").value);
      const nowStr = formatDGDate(new Date());
      state.counters.folio++;
      const newRxId = "RX-" + Date.now();
      const newRx = {
        id: newRxId,
        ingresoId: ing.id,
        medCodigo: med.codigo,
        medNombre: med.nombre,
        cum: med.cum,
        estadoFormula: "Activa",
        fechaFormula: nowStr,
        fechaVencimiento: addHoursDG(nowStr, Number(document.getElementById("rx-duracion").value) || 24),
        proxAplicacion: addHoursDG(nowStr, 0),
        formuladoPor: document.getElementById("rx-medico").value.trim(),
        folio: String(state.counters.folio),
        areaServicio: ing.areaNombre,
        cie10: document.getElementById("rx-cie10").value.trim(),
        dosis: Number(document.getElementById("rx-dosis").value) || med.dosisDefecto,
        unidadMedida: med.unidadMedida,
        via: document.getElementById("rx-via").value,
        frecuenciaHoras: Number(document.getElementById("rx-frecuencia").value) || 8,
        duracionHoras: Number(document.getElementById("rx-duracion").value) || 24,
        unidadDosis: med.unidadDosis,
        calcModo: med.calcModo,
        solicitada: Number(document.getElementById("rx-cantidad").value) || 1,
        despachada: 0,
        aplicada: 0,
        devEnf: 0,
        devInv: 0,
        indicaciones: document.getElementById("rx-indicaciones").value.trim() || ".",
        despacho: null,
        controles: [],
        origen: "demo",
      };
      state.formulas.unshift(newRx);
      sqlSync("/dgw/api/formulas", "POST", {
        id: newRx.id,
        ingreso_id: newRx.ingresoId,
        med_codigo: newRx.medCodigo,
        folio: newRx.folio,
        cie10: newRx.cie10,
        formulado_por: newRx.formuladoPor,
        dosis: newRx.dosis,
        via: newRx.via,
        frecuencia_horas: newRx.frecuenciaHoras,
        duracion_horas: newRx.duracionHoras,
        solicitada: newRx.solicitada,
        indicaciones: newRx.indicaciones,
      });
      state.ui.selectedIngresoId = ing.id;
      saveState();
      renderHistoriaView();
      renderSidebar();
      showToast(`Fórmula Folio ${state.counters.folio} emitida y enviada a Farmacia (P.Despacho).`);
    };

    // Modal Control de Medicamento
    document.getElementById("cm-dosis").oninput = () => {
      if (!editingControlCtx) return;
      const rx = state.formulas.find((f) => f.id === editingControlCtx.rxId);
      if (rx) {
        document.getElementById("cm-aplicar").value = calcularAplicar(
          rx,
          document.getElementById("cm-dosis").value
        ).toFixed(3);
      }
    };
    const submitCM = (resp) => {
      if (!editingControlCtx) return;
      const ok = registrarControlMedicamento(
        editingControlCtx.rxId,
        resp,
        document.getElementById("cm-fecha").value,
        Number(document.getElementById("cm-dosis").value) || 0,
        document.getElementById("cm-dosis-nota").value.trim(),
        document.getElementById("cm-observacion").value.trim(),
        editingControlCtx.controlId
      );
      if (ok) closeModal("modal-control-med");
    };
    document.getElementById("btn-cm-realizo").onclick = () => submitCM("Se Realizo");
    document.getElementById("btn-cm-no-realizo").onclick = () => submitCM("No Se Realizo");
    document.getElementById("btn-cm-rechazo").onclick = () => submitCM("Rechazo");

    // Modal Listado Controles
    document.getElementById("lc-filter-resp").onchange = renderListadoControlesTable;

    // Modal Ingresos Abiertos filters
    ["ing-filt-doc", "ing-filt-pac", "ing-filt-area", "ing-filt-num", "ing-filt-fec", "ing-filt-cama", "ing-filt-cen"].forEach((id) => {
      document.getElementById(id).oninput = renderIngresosTable;
    });

    // Modal Despacho confirm
    document.getElementById("form-despacho-confirmar").onsubmit = (e) => {
      e.preventDefault();
      const rx = state.formulas.find((f) => f.id === activeDespachoRxId);
      if (!rx) return;
      const lotId = document.getElementById("desp-lote-select").value;
      const lot = state.lotes.find((l) => l.id === lotId);
      const qty = Math.min(rx.solicitada, Number(document.getElementById("desp-cantidad").value) || rx.solicitada);
      const turnoId = document.getElementById("desp-turno-select").value;
      const turno = state.turnosDigiturno.find((t) => t.id === turnoId);

      if (lot) lot.stock = Math.max(0, lot.stock - qty);
      rx.despachada = qty;
      rx.despacho = {
        suministro: document.getElementById("desp-num-suministro").value,
        lote: lot ? lot.lote : `GEN-${rx.folio}`,
        cantidad: qty,
        fecha: formatDGDate(new Date()),
        responsable: state.session.usuario || "FARMACIA CENTRAL",
        turnoCodigo: turno ? turno.codigo : "",
        turnoEnf: state.session.turnoActual,
      };
      if (turno && turno.estado !== "Atendido") {
        turno.estado = "Atendido";
        turno.finalizadoTs = Date.now();
      }
      sqlSync("/dgw/api/despachos", "POST", {
        numero_suministro: rx.despacho.suministro,
        formula_id: rx.id,
        lote_id: lotId,
        turno_id: turno ? turno.id : null,
        cantidad: qty,
        responsable: rx.despacho.responsable,
        turno_jornada: state.session.turnoActual,
      });
      saveState();
      closeModal("modal-despacho");
      showToast(`Despacho confirmado (Sum. ${rx.despacho.suministro}, Lote ${rx.despacho.lote}). Enviado a P.Aplicación.`);
      renderSidebar();
      if (state.ui.activeView === "enfermeria") renderEnfermeria();
      if (state.ui.activeView === "farmacia") renderFarmaciaView();
      if (state.ui.activeView === "digiturno-llamado") renderDigiturnoLlamado();
    };

    // Digiturno Registro
    document.querySelectorAll(".dt-cat-card").forEach((c) => {
      c.onclick = () => {
        selectedDtCat = c.dataset.cat;
        document.querySelectorAll(".dt-cat-card").forEach((x) => x.classList.toggle("active", x === c));
      };
    });
    document.getElementById("form-digiturno").onsubmit = (e) => {
      e.preventDefault();
      emitirTurno(
        document.getElementById("dt-paciente-select").value,
        selectedDtCat,
        document.getElementById("dt-obs").value.trim()
      );
      document.getElementById("dt-obs").value = "";
      renderDigiturnoRegistro();
    };

    // Digiturno Llamado
    document.getElementById("btn-llamar-siguiente").onclick = () => {
      const espera = state.turnosDigiturno
        .filter((t) => t.estado === "En Espera")
        .sort((a, b) => {
          const pa = CATEGORIAS_TURNO[a.cat]?.prioridad || 9;
          const pb = CATEGORIAS_TURNO[b.cat]?.prioridad || 9;
          return pa !== pb ? pa - pb : a.emitidoTs - b.emitidoTs;
        });
      if (!espera.length) {
        showDGAlert("No hay turnos en espera en la fila de Digiturno.", "i");
        return;
      }
      const next = espera[0];
      next.estado = "Llamado";
      next.llamadoTs = Date.now();
      next.ventanilla = document.getElementById("dt-ventanilla-select").value;
      sqlSync(`/dgw/api/turnos/${encodeURIComponent(next.id)}`, "PATCH", { estado: "Llamado", ventanilla: next.ventanilla });
      saveState();
      playChime();
      showToast(`Llamando turno ${next.codigo} a ${next.ventanilla}`, "info");
      renderDigiturnoLlamado();
      renderSidebar();
    };
    document.getElementById("btn-dt-simular-llegada").onclick = () => {
      const ing = state.ingresos[Math.floor(Math.random() * state.ingresos.length)];
      const cats = ["U", "P", "F", "C", "D"];
      emitirTurno(ing.id, cats[Math.floor(Math.random() * cats.length)], "Llegada simulada a fila de dispensación");
      renderDigiturnoLlamado();
    };

    // Entrega de Turno
    document.getElementById("form-entrega-turno").onsubmit = (e) => {
      e.preventDefault();
      const sale = Number(document.getElementById("ent-turno-sale").value);
      const entra = Number(document.getElementById("ent-turno-entra").value);
      const obs = document.getElementById("ent-obs").value.trim() || "Entrega de turno sin novedades críticas.";
      const newEnt = {
        id: "ENT-" + Date.now(),
        fecha: formatDGDate(new Date()),
        turnoSale: sale,
        turnoEntra: entra,
        responsable: state.session.usuario,
        pendAplicar: state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada > 0).length,
        pendDespachar: state.formulas.filter((f) => f.estadoFormula === "Activa" && f.despachada === 0).length,
        obs,
      };
      state.entregasTurno.unshift(newEnt);
      sqlSync("/dgw/api/entregas-turno", "POST", {
        id: newEnt.id,
        turno_sale: sale,
        turno_entra: entra,
        responsable: newEnt.responsable,
        pend_aplicar: newEnt.pendAplicar,
        pend_despachar: newEnt.pendDespachar,
        observacion: obs,
      });
      state.session.turnoActual = entra;
      document.getElementById("ent-obs").value = "";
      saveState();
      updateFooterStatus();
      renderTableroTurnos();
      showToast(`Acta de entrega firmada. Turno activo cambiado a Turno ${TURNOS_INFO[entra]}.`);
    };

    // SYAC Módulos & Procesos tabs
    document.querySelectorAll("[data-syac-mod]").forEach((b) => {
      b.onclick = () => renderSyacModulos(b.dataset.syacMod);
    });
    document.querySelectorAll("[data-syac-proc]").forEach((b) => {
      b.onclick = () => renderSyacProcesos(b.dataset.syacProc);
    });

    // Cerrar modales
    document.querySelectorAll("[data-close-modal]").forEach((b) => {
      b.onclick = () => closeModal(b.dataset.closeModal);
    });
    document.getElementById("btn-dg-alert-ok").onclick = () => closeModal("modal-dg-alert");

    // Modal JSON copy/download
    document.getElementById("btn-copy-json").onclick = () => {
      navigator.clipboard?.writeText(lastJsonExport.content);
      showToast("JSON copiado al portapapeles.");
    };
    document.getElementById("btn-download-json").onclick = () => {
      const blob = new Blob([lastJsonExport.content], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = lastJsonExport.name;
      a.click();
      URL.revokeObjectURL(url);
    };
  }

  // -------------------------------------------------------------------------
  // Arranque
  // -------------------------------------------------------------------------

  bindEvents();
  if (state.session.authenticated) {
    enterApp();
    detectAndSyncApi(false);
  } else {
    renderCentrosList();
  }
})();
