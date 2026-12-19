/* ==========================================================================
   Estado compartido y datos semilla (mock clínico en memoria)
   ========================================================================== */

export const state = {
  lang: 'es',
  currentRole: 'paciente',
  fuentesCache: [],
  selectedId: null,
  selectedDayKey: 'mar',
  activeMedId: null,
  activeHorarioTab: 'horario',
  calViewYear: 2026,
  calViewMonth: 4, // 0-indexed -> Mayo 2026
  calSelectedIso: '2026-05-18',
  aiListening: false,
  aiRecognition: null,
};

export const I18N = {
  es: {
    welcomeEyebrow: 'BIENVENIDO DE NUEVO',
    welcomeTitle: 'Welcome back',
    welcomeSub: 'Accede a tus medicamentos, citas y documentos clínicos de forma segura.',
    bullet1: 'Cifrado y trazabilidad de acceso',
    bullet2: 'Permisos revocables para cuidadores',
    bullet3: 'Datos clínicos con fuente y validación',
    signInHeading: 'Iniciar sesión',
    signInSub: 'Continúa a tu espacio protegido con Access.',
    emailLabel: 'Correo electrónico *',
    passLabel: 'Contraseña *',
    passHint: 'Mínimo 8 caracteres',
    rememberMe: 'Recordarme',
    forgotPass: '¿Olvidaste tu contraseña?',
    signInBtn: 'Iniciar sesión',
    newHere: '¿Nuevo en MedFiles?',
    createAccount: 'Crear cuenta',
    navHome: 'Inicio',
    navDocs: 'Documentos médicos',
    navAppts: 'Citas',
    navTreat: 'Tratamientos',
    navLabs: 'Laboratorios',
    navAdh: 'Adherencia',
    navFollow: 'Seguimiento',
    secIntegration: 'INTEGRACIÓN',
    navConn: 'Conexiones',
    navSettings: 'Configuración',
    accessSite: 'SITIO DE ACCESO',
    signOut: 'Cerrar sesión',
    viewLabel: 'VER',
    notifsTitle: 'Notificaciones',
    greeting: 'Buenos días, Valentina',
    greetingSub: 'Martes, 18 de mayo · Aquí tienes un resumen de tu salud para hoy.',
    quickAccess: 'ACCESO RÁPIDO',
    myHealthInfo: 'Mi información de salud',
  },
  en: {
    welcomeEyebrow: 'WELCOME BACK',
    welcomeTitle: 'Welcome back',
    welcomeSub: 'Access your medications, appointments, and clinical documents securely.',
    bullet1: 'Encrypted and traceable access',
    bullet2: 'Revocable permissions for caregivers',
    bullet3: 'Clinical data with verified source',
    signInHeading: 'Sign in',
    signInSub: 'Continue to your protected space with Access.',
    emailLabel: 'Email address *',
    passLabel: 'Password *',
    passHint: 'Minimum 8 characters',
    rememberMe: 'Remember me',
    forgotPass: 'Forgot password?',
    signInBtn: 'Sign in',
    newHere: 'New to MedFiles?',
    createAccount: 'Create Account',
    navHome: 'Home',
    navDocs: 'Medical documents',
    navAppts: 'Appointments',
    navTreat: 'Treatments',
    navLabs: 'Labs',
    navAdh: 'Adherence',
    navFollow: 'Follow up',
    secIntegration: 'INTEGRATION',
    navConn: 'Connections',
    navSettings: 'Settings',
    accessSite: 'ACCESS SITE',
    signOut: 'Sign out',
    viewLabel: 'VIEW',
    notifsTitle: 'Notifications',
    greeting: 'Good morning, Valentina',
    greetingSub: 'Tuesday, May 18 · Here is a summary of your health for today.',
    quickAccess: 'QUICK ACCESS',
    myHealthInfo: 'My health information',
  },
};

export const DOCS_DATA = [
  {
    id: 'doc-lab',
    title: 'Resultados Laboratorio',
    sub: '16 May 2026 · IPS Central',
    tipo: 'Laboratorio',
    tone: 'pill-info',
    doctor: 'Dra. Laura Cárdenas · IPS Central · 16 May 2026',
  },
  {
    id: 'doc-rx',
    title: 'Fórmula médica',
    sub: '18 May 2026 · IPS Norte',
    tipo: 'Fórmula',
    tone: 'pill-ok',
    doctor: 'Dra. Laura Cárdenas · IPS Norte · 18 May 2026',
  },
  {
    id: 'doc-resumen',
    title: 'Resumen de atención',
    sub: '04 May 2026 · Clínica Central',
    tipo: 'Resumen',
    tone: 'pill-neutral',
    doctor: 'Dr. Andrés Mejía · Clínica Central · 04 May 2026',
  },
  {
    id: 'doc-imagen',
    title: 'Imagen diagnóstica',
    sub: '28 Abr 2026 · Centro Imagen DX',
    tipo: 'Imagen',
    tone: 'pill-warn',
    doctor: 'Dra. Sofía Pineda · Centro Imagen DX · 28 Abr 2026',
  },
];

export const DOC_FOLDERS = [
  { name: 'Laboratorio', accent: '#0c6ca3', bg: 'rgba(12, 108, 163, 0.12)', ext: 'LAB', tone: 'pill-info' },
  { name: 'Fórmula', accent: '#0b448e', bg: 'rgba(11, 68, 142, 0.12)', ext: 'RX', tone: 'pill-ok' },
  { name: 'Resumen', accent: '#1d7ed6', bg: 'rgba(29, 126, 214, 0.12)', ext: 'PDF', tone: 'pill-neutral' },
  { name: 'Imagen', accent: '#5fb8e8', bg: 'rgba(95, 184, 232, 0.18)', ext: 'IMG', tone: 'pill-warn' },
];

export const CITAS_DATA = [
  { iso: '2026-05-18', date: '18 MAY', title: 'Medicina general', sub: '10:00 AM · Dra. Laura Cárdenas · IPS Norte', status: 'Scheduled', tone: 'pill-info' },
  { iso: '2026-05-22', date: '22 MAY', title: 'Cardiología', sub: '08:30 AM · Dr. Andrés Mejía · Clínica del Norte', status: 'Attended', tone: 'pill-ok' },
  { iso: '2026-05-29', date: '29 MAY', title: 'Nutrición', sub: '02:00 PM · Dra. Sofía Pineda · IPS Central', status: 'Scheduled', tone: 'pill-info' },
  { iso: '2026-06-02', date: '02 JUN', title: 'Laboratorio clínico', sub: '07:00 AM · Sede Principal · En ayunas', status: 'Missed', tone: 'pill-err' },
  { iso: '2026-06-06', date: '06 JUN', title: 'Dermatología', sub: '04:00 PM · Centro Médico 80', status: 'Cancelled', tone: 'pill-err' },
];

export const RX_DATA = [
  {
    code: 'PRESCRIPTION RX-2026-0021',
    title: 'Medicina general',
    doc: 'Dra. Laura Cárdenas',
    sub: 'Medicina general · 18 May 2026 · IPS Norte',
    status: 'Active',
    tone: 'pill-ok',
    meds: [
      { name: 'Atorvastatina 20 mg', freq: 'Every 24 hours', dur: '30 days', disp: 'Completed', tomadasMes: 24, totalMes: 30 },
      { name: 'Metformina 850 mg', freq: 'Every 12 hours', dur: '90 days', disp: 'Completed', medId: 'metformina' },
      { name: 'Losartán 50 mg', freq: 'Every 24 hours', dur: '30 days', disp: 'Pending', medId: 'losartan' },
    ],
  },
  {
    code: 'PRESCRIPTION RX-2026-0031',
    title: 'Endocrinología',
    doc: 'Dr. Felipe Arévalo',
    sub: 'Endocrinología · 02 May 2026 · IPS Central',
    status: 'Reported',
    tone: 'pill-info',
    meds: [
      { name: 'Vitamina D3 1000 UI', freq: 'Every 24 hours', dur: '60 days', disp: 'Completed', medId: 'vitd' },
    ],
  },
];

export const LABS_DATA = [
  { title: 'Hemograma completo', sub: '16 May 2026 · Valores en rango', badge: 'IPS Importado' },
  { title: 'Glucosa en ayunas', sub: '16 May 2026 · 92 mg/dL · En rango', badge: 'IPS Importado' },
  { title: 'Perfil lipídico', sub: '02 May 2026 · Colesterol total 178 mg/dL', badge: 'IPS Importado' },
];

export const ADH_HISTORY = [
  { when: 'Hoy · 12:30 PM', med: 'Vitamina D3 1000 UI', status: 'Tomada', tone: 'pill-ok' },
  { when: 'Hoy · 8:00 AM', med: 'Metformina 850 mg', status: 'Tomada', tone: 'pill-ok' },
  { when: 'Ayer · 8:00 PM', med: 'Metformina 850 mg', status: 'Tomada', tone: 'pill-ok' },
  { when: 'Ayer · 8:00 AM', med: 'Losartán 50 mg', status: 'Incertidumbre', tone: 'pill-warn' },
];

export const UNCERTAIN_DOSES = [
  { id: 'unc-1', medId: 'losartan', med: 'Losartán 50 mg', when: 'Hoy · 8:00 AM', note: 'Pasaron 3 h sin confirmar toma' },
  { id: 'unc-2', medId: 'metformina', med: 'Metformina 850 mg', when: 'Ayer · 8:00 PM', note: 'Registro pendiente del día anterior' },
];

export const PATIENT_PROFILE = {
  nombre: 'Valentina Rojas',
  avatar: 'VR',
  documento: 'C.C. 1.037.654.210',
  fechaNacimiento: '14 Mar 1992',
  edad: '34 años',
  grupoSanguineo: 'O+',
  telefono: '+57 310 458 9214',
  correo: 'valentina.rojas@correo.com',
  ciudad: 'Medellín, Antioquia',
  direccion: 'Calle 48 # 72-19, Apto 402',
  contactoEmergencia: 'Carlos Rojas (Hermano) · +57 312 774 1089',
  eps: {
    entidad: 'EPS SURA · Red Central',
    regimen: 'Contributivo · Cotizante',
    estado: 'Activo',
    ipsPrimaria: 'IPS Norte — Sede Poblado',
    numeroAfiliacion: 'AF-2026-884210',
    medicoCabecera: 'Dra. Laura Cárdenas · Medicina general',
    categoria: 'Plan Complementario · Categoría B',
    ultimaSincronizacion: 'Hoy · 08:15 AM',
  },
};

export const ROLE_CONFIG = {
  paciente: { name: 'Valentina Rojas', role: 'Paciente', avatar: 'VR' },
  medico: {
    name: 'Dra. Laura Cárdenas',
    role: 'Médico',
    avatar: 'LC',
    eyebrow: 'Panel clínico · Médico',
    title: 'Pacientes asignados',
    sub: 'Revisa historias compartidas, valida registros y consulta adherencia.',
    k1Lbl: 'PACIENTES ACTIVOS', k1Val: '18', k1Bar: '72%',
    k2Lbl: 'CITAS DE HOY', k2Val: '4', k2Bar: '36%',
  },
  qf: {
    name: 'Carlos Muñoz',
    role: 'QF',
    avatar: 'CM',
    eyebrow: 'Panel clínico · Químico Farmacéutico',
    title: 'Conciliaciones pendientes',
    sub: 'Revisa interacciones, alertas de seguridad y seguimiento farmacoterapéutico.',
    k1Lbl: 'POR CONCILIAR', k1Val: '7', k1Bar: '58%',
    k2Lbl: 'SEGUIMIENTOS', k2Val: '3', k2Bar: '28%',
  },
  farmacia: {
    name: 'Punto Norte',
    role: 'Farmacia',
    avatar: 'PN',
    eyebrow: 'Operación · Farmacia',
    title: 'Órdenes por preparar',
    sub: 'Confirma dispensación con trazabilidad y origen de la prescripción.',
    k1Lbl: 'ÓRDENES NUEVAS', k1Val: '12', k1Bar: '64%',
    k2Lbl: 'LISTAS PARA ENTREGA', k2Val: '5', k2Bar: '42%',
  },
  admin: {
    name: 'Admin TI',
    role: 'Administración',
    avatar: 'AT',
    eyebrow: 'Gobierno · Administración',
    title: 'Operación y auditoría',
    sub: 'Gestiona usuarios, roles, permisos, conexiones e integridad institucional.',
    k1Lbl: 'USUARIOS ACTIVOS', k1Val: '246', k1Bar: '82%',
    k2Lbl: 'ÓRDENES A REVISAR', k2Val: '9', k2Bar: '34%',
  },
};

export const TIPO_CONEXION_META = {
  mssql: {
    label: 'SQL Server',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
  },
  sqlite: {
    label: 'SQLite',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>',
  },
  fhir: {
    label: 'HL7 FHIR',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2c2 3 6 5 6 10a6 6 0 1 1-12 0c0-2.5 1.2-4.5 2.5-6 0 2 1.5 3 2.5 3 .5-2.5 1-5 1-7z"/></svg>',
  },
  api: {
    label: 'API REST',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  },
  csv: {
    label: 'Archivo CSV',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>',
  },
};

export const SIDEBAR_MENUS = {
  paciente: [
    { view: 'inicio', label: 'Inicio', svg: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 10v10h14V10"/>' },
    { view: 'horario', label: 'Horario / Calendario', svg: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>' },
    { view: 'documentos', label: 'Documentos médicos', svg: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>' },
    { view: 'citas', label: 'Citas', svg: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { view: 'tratamientos', label: 'Tratamientos', svg: '<path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/>' },
    { view: 'laboratorios', label: 'Laboratorios', svg: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>' },
    { view: 'seguimiento', label: 'Seguimiento', svg: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>' },
    { view: 'perfil', label: 'Mi perfil', svg: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' },
  ],
  qf: [
    { view: 'qf-excepciones', label: 'Bandeja de excepciones', badge: () => QF_EXCEPCIONES.filter(e => !e.resuelta).length, svg: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>' },
    { view: 'qf-conciliacion', label: 'Conciliación de entregas', svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
    { view: 'qf-fv', label: 'Farmacovigilancia y lotes', svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>' },
    { view: 'qf-pacientes', label: 'Perfil de pacientes', svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/>' },
  ],
  admin: [
    { view: 'rol-dashboard', label: 'Operación y auditoría', svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
    { view: 'conexiones', label: 'Conexiones', svg: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M8.5 7.5l7 7M15.5 7.5l-7 7"/>' },
  ],
  medico: [
    { view: 'rol-dashboard', label: 'Pacientes asignados', svg: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
    { view: 'citas', label: 'Citas', svg: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/>' },
    { view: 'tratamientos', label: 'Tratamientos', svg: '<path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/>' },
  ],
  farmacia: [
    { view: 'rol-dashboard', label: 'Órdenes por preparar', svg: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>' },
    { view: 'qf-conciliacion', label: 'Conciliación de entregas', svg: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>' },
  ],
};

export const QF_TEMPLATES = ['Separar tomas 2 h', 'Validar sustitución CUM', 'Marcar revisado', 'Remitir a médico'];

export const QF_EXCEPCIONES = [
  {
    id: 1,
    riesgo: 'Riesgo alto',
    riesgoTone: 'pill-err',
    tipo: 'Pendiente crítico sin entregar',
    paciente: 'Valentina Rojas',
    titulo: 'Losartán 50 mg · fórmula próxima a vencer',
    meta: 'CUM 1518011000733 · Sin entrega en BOD-AMB-01 (disponible en Almacén Central). Vence en 48 h.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 2,
    riesgo: 'Riesgo alto',
    riesgoTone: 'pill-err',
    tipo: 'Descuadre de conciliación',
    paciente: 'Andrés Gómez',
    titulo: 'Metformina 850 mg · diferencia de 12 unidades',
    meta: 'CUM 19942310-1 · Despachado: 60 · Aplicado: 42 · Devuelto: 6.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 3,
    riesgo: 'Riesgo medio',
    riesgoTone: 'pill-warn',
    tipo: 'Reporte de síntoma adverso',
    paciente: 'Camila Torres',
    titulo: 'Atorvastatina 20 mg · mialgia moderada',
    meta: 'CUM 20031122-4 · Lote ATO-409 · Reportado día 5 de tratamiento.',
    resuelta: false,
    accion: null,
    hora: null,
  },
  {
    id: 4,
    riesgo: 'Riesgo medio',
    riesgoTone: 'pill-warn',
    tipo: 'Horario simultáneo',
    paciente: 'Valentina Rojas',
    titulo: 'Metformina 850 mg + Losartán 50 mg (8:00 AM)',
    meta: 'Paciente reporta mareo leve tras toma conjunta en ayunas.',
    resuelta: false,
    accion: null,
    hora: null,
  },
];

export const QF_CONCILIACION = [
  { paciente: 'Valentina Rojas', med: 'Losartán 50 mg', cum: '1518011000733', sol: 30, desp: 0, apl: 0, dev: 0, estado: 'Sin entregar', tone: 'pill-err' },
  { paciente: 'Valentina Rojas', med: 'Metformina 850 mg', cum: '19942310-1', sol: 60, desp: 60, apl: 36, dev: 0, estado: 'En curso', tone: 'pill-ok' },
  { paciente: 'Andrés Gómez', med: 'Metformina 850 mg', cum: '19942310-1', sol: 60, desp: 60, apl: 42, dev: 6, estado: 'Descuadre (-12)', tone: 'pill-err' },
  { paciente: 'Camila Torres', med: 'Atorvastatina 20 mg', cum: '20031122-4', sol: 30, desp: 30, apl: 5, dev: 0, estado: 'Alerta FV', tone: 'pill-warn' },
  { paciente: 'Lucía Martínez', med: 'Vitamina D3 1000 UI', cum: '20098871-3', sol: 60, desp: 60, apl: 60, dev: 0, estado: 'Conciliado', tone: 'pill-ok' },
];

export const QF_FV_REPORTES = [
  {
    titulo: 'Mialgia moderada — Atorvastatina 20 mg',
    meta: 'Camila Torres · CUM 20031122-4 · Lote ATO-409 · Vence 2027-04-30',
    badge: 'Seguimiento activo',
    tone: 'pill-warn',
  },
  {
    titulo: 'Mareo leve matutino — Losartán 50 mg',
    meta: 'Valentina Rojas · CUM 1518011000733 · Lote LOS-908 · Vence 2027-08-15',
    badge: 'En evaluación',
    tone: 'pill-info',
  },
];

export const QF_PACIENTES = [
  { nombre: 'Valentina Rojas', sub: '3 prescripciones activas · Adherencia 92% · Próxima cita 18 May', badge: '1 pendiente crítico', tone: 'pill-warn' },
  { nombre: 'Andrés Gómez', sub: '2 prescripciones activas · Adherencia 78% · Conciliación abierta', badge: 'Descuadre -12', tone: 'pill-err' },
  { nombre: 'Camila Torres', sub: '1 prescripción activa · Reporte FV Lote ATO-409', badge: 'Farmacovigilancia', tone: 'pill-warn' },
  { nombre: 'Lucía Martínez', sub: '1 prescripción activa · Adherencia 100% · Sin alertas', badge: 'En rango', tone: 'pill-ok' },
];

export const MED_EXPLANATIONS = {
  losartan: 'El Losartán ayuda a controlar la presión arterial y proteger el corazón y los riñones. Se recomienda tomarlo a la misma hora cada día.',
  metformina: 'La Metformina ayuda a regular el azúcar en sangre. Suele tomarse con las comidas para evitar molestias estomacales.',
  vitamina: 'La Vitamina D3 contribuye a la salud ósea, muscular y del sistema inmune. Se absorbe mejor junto con una comida.',
  atorvastatina: 'La Atorvastatina ayuda a mantener niveles saludables de colesterol y reducir el riesgo cardiovascular.',
};

export const WEEK_DAYS = [
  { key: 'lun', name: 'Lun', num: 17, hasMeds: true },
  { key: 'mar', name: 'Mar', num: 18, hasMeds: true },
  { key: 'mie', name: 'Mié', num: 19, hasMeds: true },
  { key: 'jue', name: 'Jue', num: 20, hasMeds: true },
  { key: 'vie', name: 'Vie', num: 21, hasMeds: true },
  { key: 'sab', name: 'Sáb', num: 22, hasMeds: true },
  { key: 'dom', name: 'Dom', num: 23, hasMeds: false },
];

export const MED_FORM_SVG = {
  tablet: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><circle cx="12" cy="12" r="8"/><line x1="7" y1="17" x2="17" y2="7"/></svg>',
  capsule: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/></svg>',
  drops: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>',
};

export const HOME_MEDS = [
  {
    id: 'losartan',
    nombre: 'Losartán',
    conc: '50 mg',
    forma: 'tablet',
    formaLabel: 'Tableta oral',
    frecuencia: '1 tableta cada 24 horas',
    hora: '08:00',
    chips: ['8:00 AM', 'Con desayuno'],
    estado: 'Prescrito',
    estadoNota: 'Prescrito · pendiente de entrega',
    estadoTone: 'pill-info',
    botiquinQty: '30 pendientes',
    botiquinNote: 'Con desayuno',
    tomadasMes: 4,
    totalMes: 31,
    tomadaHoy: false,
    cum: '1518011000733',
    trazabilidad: [
      { label: 'Prescrito', sub: '18 May · Dra. Cárdenas', done: true },
      { label: 'Despachado', sub: 'Pendiente entrega', done: false },
      { label: 'Aplicado', sub: 'Sin confirmar hoy', done: false },
    ],
  },
  {
    id: 'metformina',
    nombre: 'Metformina',
    conc: '850 mg',
    forma: 'capsule',
    formaLabel: 'Tableta recubierta',
    frecuencia: '1 tableta cada 12 horas',
    hora: '10:30',
    chips: ['8:00 AM · 8:00 PM'],
    estado: 'Listo para reclamar',
    estadoNota: 'Listo para reclamar · Turno 10:30 AM',
    estadoTone: 'pill-ok',
    botiquinQty: '60 listas',
    botiquinNote: 'Turno 10:30 AM',
    tomadasMes: 12,
    totalMes: 31,
    tomadaHoy: false,
    cum: '19942310-1',
    trazabilidad: [
      { label: 'Prescrito', sub: '02 May · IPS Norte', done: true },
      { label: 'Despachado', sub: 'Listo para reclamar', done: true },
      { label: 'Aplicado', sub: 'Pendiente toma 8 PM', done: false },
    ],
  },
  {
    id: 'vitd',
    nombre: 'Vitamina D3',
    conc: '1000 UI',
    forma: 'drops',
    formaLabel: 'Cápsula blanda',
    frecuencia: '1 cápsula cada 24 horas',
    hora: '12:30',
    chips: ['12:30 PM', 'Con almuerzo'],
    estado: 'Entregado',
    estadoNota: 'Entregado',
    estadoTone: 'pill-ok',
    botiquinQty: '18 entregadas',
    botiquinNote: 'Con almuerzo',
    tomadasMes: 18,
    totalMes: 31,
    tomadaHoy: true,
    cum: '20098871-3',
    trazabilidad: [
      { label: 'Prescrito', sub: '02 May · Dr. Arévalo', done: true },
      { label: 'Despachado', sub: 'Entregado · Sede Norte', done: true },
      { label: 'Aplicado', sub: 'Confirmado hoy', done: true },
    ],
  },
];

export const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
export const MONTHS_SHORT_ES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

export const LAB_PANELS = [
  {
    name: 'TSH con Reflejo',
    open: false,
    items: [
      { name: 'TSH', range: 'Valor de referencia: 0.40 – 4.50 mUI/L', min: 0.4, max: 4.5, val: 2.14, pct: 48, warn: false },
    ],
  },
  {
    name: 'Perfil Lipídico',
    open: false,
    items: [
      { name: 'Colesterol total', range: 'Valor de referencia: 120 – 200 mg/dL', min: 120, max: 200, val: 178, pct: 72, warn: false },
      { name: 'LDL', range: 'Valor de referencia: 50 – 130 mg/dL', min: 50, max: 130, val: 104, pct: 68, warn: false },
      { name: 'HDL', range: 'Valor de referencia: 40 – 80 mg/dL', min: 40, max: 80, val: 54, pct: 35, warn: false },
    ],
  },
  {
    name: 'Panel Metabólico Completo',
    open: true,
    items: [
      { name: 'Sodio', range: 'Valor de referencia: 136 – 145 mmol/L', min: 136, max: 145, val: 140, pct: 45, warn: false },
      { name: 'Potasio', range: 'Valor de referencia: 3.4 – 5.1 mmol/L', min: 3.4, max: 5.1, val: 5.1, pct: 92, warn: true },
      { name: 'Cloruro', range: 'Valor de referencia: 98 – 107 mmol/L', min: 98, max: 107, val: 102, pct: 46, warn: false },
      { name: 'Dióxido de carbono', range: 'Valor de referencia: 22 – 31 mmol/L', min: 22, max: 31, val: 26, pct: 44, warn: false },
      { name: 'BUN', range: 'Valor de referencia: 6 – 23 mg/dL', min: 6, max: 23, val: 18, pct: 70, warn: false },
      { name: 'Creatinina', range: 'Valor de referencia: 0.50 – 1.20 mg/dL', min: 0.5, max: 1.2, val: 1.4, pct: 94, warn: true },
      { name: 'Albúmina', range: 'Valor de referencia: 3.5 – 5.2 g/dL', min: 3.5, max: 5.2, val: 4.5, pct: 59, warn: false },
      { name: 'Proteína total', range: 'Valor de referencia: 6.4 – 8.3 g/dL', min: 6.4, max: 8.3, val: 8.2, pct: 90, warn: true },
      { name: 'Calcio', range: 'Valor de referencia: 8.6 – 10.2 mg/dL', min: 8.6, max: 10.2, val: 9.7, pct: 69, warn: false },
    ],
  },
];

export const LAB_CATALOG = [
  {
    id: 'metabolico',
    title: 'Panel Metabólico',
    subtitle: 'Electrolitos, función renal y proteínas',
    tone: 'blue',
    image: 'assets/img/lab-metabolico.jpg',
    icon: 'assets/icons/svg/outline-24px/diagnostics/biopsy.svg',
    results: [
      {
        iso: '2026-05-16',
        dateLabel: '16 May 2026',
        doctor: 'Dra. Laura Cárdenas',
        ips: 'IPS Central',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Panel Metabólico Completo',
            open: true,
            items: [
              { name: 'Sodio', range: 'Valor de referencia: 136 – 145 mmol/L', min: 136, max: 145, val: 140, pct: 45, warn: false },
              { name: 'Potasio', range: 'Valor de referencia: 3.4 – 5.1 mmol/L', min: 3.4, max: 5.1, val: 5.1, pct: 92, warn: true },
              { name: 'Cloruro', range: 'Valor de referencia: 98 – 107 mmol/L', min: 98, max: 107, val: 102, pct: 46, warn: false },
              { name: 'Dióxido de carbono', range: 'Valor de referencia: 22 – 31 mmol/L', min: 22, max: 31, val: 26, pct: 44, warn: false },
              { name: 'BUN', range: 'Valor de referencia: 6 – 23 mg/dL', min: 6, max: 23, val: 18, pct: 70, warn: false },
              { name: 'Creatinina', range: 'Valor de referencia: 0.50 – 1.20 mg/dL', min: 0.5, max: 1.2, val: 1.4, pct: 94, warn: true },
              { name: 'Albúmina', range: 'Valor de referencia: 3.5 – 5.2 g/dL', min: 3.5, max: 5.2, val: 4.5, pct: 59, warn: false },
              { name: 'Proteína total', range: 'Valor de referencia: 6.4 – 8.3 g/dL', min: 6.4, max: 8.3, val: 8.2, pct: 90, warn: true },
              { name: 'Calcio', range: 'Valor de referencia: 8.6 – 10.2 mg/dL', min: 8.6, max: 10.2, val: 9.7, pct: 69, warn: false },
            ],
          },
        ],
      },
      {
        iso: '2026-03-04',
        dateLabel: '04 Mar 2026',
        doctor: 'Dra. Laura Cárdenas',
        ips: 'IPS Central',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Panel Metabólico Completo',
            open: true,
            items: [
              { name: 'Sodio', range: 'Valor de referencia: 136 – 145 mmol/L', min: 136, max: 145, val: 139, pct: 39, warn: false },
              { name: 'Potasio', range: 'Valor de referencia: 3.4 – 5.1 mmol/L', min: 3.4, max: 5.1, val: 4.4, pct: 58, warn: false },
              { name: 'Cloruro', range: 'Valor de referencia: 98 – 107 mmol/L', min: 98, max: 107, val: 101, pct: 37, warn: false },
              { name: 'Dióxido de carbono', range: 'Valor de referencia: 22 – 31 mmol/L', min: 22, max: 31, val: 25, pct: 38, warn: false },
              { name: 'BUN', range: 'Valor de referencia: 6 – 23 mg/dL', min: 6, max: 23, val: 16, pct: 58, warn: false },
              { name: 'Creatinina', range: 'Valor de referencia: 0.50 – 1.20 mg/dL', min: 0.5, max: 1.2, val: 1.26, pct: 91, warn: true },
              { name: 'Albúmina', range: 'Valor de referencia: 3.5 – 5.2 g/dL', min: 3.5, max: 5.2, val: 4.3, pct: 48, warn: false },
              { name: 'Proteína total', range: 'Valor de referencia: 6.4 – 8.3 g/dL', min: 6.4, max: 8.3, val: 7.4, pct: 52, warn: false },
              { name: 'Calcio', range: 'Valor de referencia: 8.6 – 10.2 mg/dL', min: 8.6, max: 10.2, val: 9.4, pct: 50, warn: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'hemograma',
    title: 'Hemograma completo',
    subtitle: 'Serie roja, leucocitos y plaquetas',
    tone: 'teal',
    image: 'assets/img/lab-hemograma.jpg',
    icon: 'assets/icons/svg/outline-24px/blood/blood-bag.svg',
    results: [
      {
        iso: '2026-05-16',
        dateLabel: '16 May 2026',
        doctor: 'Dra. Laura Cárdenas',
        ips: 'IPS Central',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Cuadro Hemático',
            open: true,
            items: [
              { name: 'Hemoglobina', range: 'Valor de referencia: 12.0 – 15.5 g/dL', min: 12.0, max: 15.5, val: 13.6, pct: 47, warn: false },
              { name: 'Hematocrito', range: 'Valor de referencia: 36 – 46 %', min: 36, max: 46, val: 40.8, pct: 49, warn: false },
              { name: 'Leucocitos', range: 'Valor de referencia: 4.5 – 11.0 mil/µL', min: 4.5, max: 11.0, val: 6.8, pct: 39, warn: false },
              { name: 'Plaquetas', range: 'Valor de referencia: 150 – 450 mil/µL', min: 150, max: 450, val: 268, pct: 42, warn: false },
              { name: 'VCM', range: 'Valor de referencia: 80 – 100 fL', min: 80, max: 100, val: 89, pct: 46, warn: false },
              { name: 'Eritrocitos', range: 'Valor de referencia: 4.0 – 5.2 M/µL', min: 4.0, max: 5.2, val: 4.55, pct: 47, warn: false },
            ],
          },
        ],
      },
      {
        iso: '2026-02-10',
        dateLabel: '10 Feb 2026',
        doctor: 'Dr. Camilo Vélez',
        ips: 'IPS Norte',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Cuadro Hemático',
            open: true,
            items: [
              { name: 'Hemoglobina', range: 'Valor de referencia: 12.0 – 15.5 g/dL', min: 12.0, max: 15.5, val: 11.7, pct: 8, warn: true },
              { name: 'Hematocrito', range: 'Valor de referencia: 36 – 46 %', min: 36, max: 46, val: 36.4, pct: 18, warn: false },
              { name: 'Leucocitos', range: 'Valor de referencia: 4.5 – 11.0 mil/µL', min: 4.5, max: 11.0, val: 7.4, pct: 46, warn: false },
              { name: 'Plaquetas', range: 'Valor de referencia: 150 – 450 mil/µL', min: 150, max: 450, val: 245, pct: 36, warn: false },
              { name: 'VCM', range: 'Valor de referencia: 80 – 100 fL', min: 80, max: 100, val: 85, pct: 31, warn: false },
              { name: 'Eritrocitos', range: 'Valor de referencia: 4.0 – 5.2 M/µL', min: 4.0, max: 5.2, val: 4.2, pct: 25, warn: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'lipidico',
    title: 'Perfil Lipídico',
    subtitle: 'Colesterol, fracciones LDL/HDL y triglicéridos',
    tone: 'navy',
    image: 'assets/img/lab-lipidico.jpg',
    icon: 'assets/icons/svg/outline-24px/symbols/heartbeat.svg',
    results: [
      {
        iso: '2026-05-02',
        dateLabel: '02 May 2026',
        doctor: 'Dr. Andrés Mejía',
        ips: 'Clínica del Norte',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Perfil Lipídico',
            open: true,
            items: [
              { name: 'Colesterol total', range: 'Valor de referencia: 120 – 200 mg/dL', min: 120, max: 200, val: 178, pct: 68, warn: false },
              { name: 'LDL', range: 'Valor de referencia: 50 – 130 mg/dL', min: 50, max: 130, val: 104, pct: 63, warn: false },
              { name: 'HDL', range: 'Valor de referencia: 40 – 80 mg/dL', min: 40, max: 80, val: 54, pct: 38, warn: false },
              { name: 'Triglicéridos', range: 'Valor de referencia: 40 – 150 mg/dL', min: 40, max: 150, val: 128, pct: 72, warn: false },
            ],
          },
        ],
      },
      {
        iso: '2026-01-18',
        dateLabel: '18 Ene 2026',
        doctor: 'Dr. Andrés Mejía',
        ips: 'Clínica del Norte',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Perfil Lipídico',
            open: true,
            items: [
              { name: 'Colesterol total', range: 'Valor de referencia: 120 – 200 mg/dL', min: 120, max: 200, val: 214, pct: 93, warn: true },
              { name: 'LDL', range: 'Valor de referencia: 50 – 130 mg/dL', min: 50, max: 130, val: 139, pct: 92, warn: true },
              { name: 'HDL', range: 'Valor de referencia: 40 – 80 mg/dL', min: 40, max: 80, val: 48, pct: 27, warn: false },
              { name: 'Triglicéridos', range: 'Valor de referencia: 40 – 150 mg/dL', min: 40, max: 150, val: 142, pct: 80, warn: false },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'otros',
    title: 'Otros laboratorios',
    subtitle: 'Tiroides, vitaminas y estudios complementarios',
    tone: 'sky',
    image: 'assets/img/lab-otros.jpg',
    icon: 'assets/icons/svg/outline-24px/diagnostics/biopsy.svg',
    results: [
      {
        iso: '2026-05-16',
        dateLabel: '16 May 2026',
        doctor: 'Dra. Sofía Pineda',
        ips: 'IPS Norte',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Función Tiroidea',
            open: true,
            items: [
              { name: 'TSH', range: 'Valor de referencia: 0.40 – 4.50 mUI/L', min: 0.4, max: 4.5, val: 2.14, pct: 45, warn: false },
              { name: 'T4 libre', range: 'Valor de referencia: 0.80 – 1.80 ng/dL', min: 0.8, max: 1.8, val: 1.24, pct: 46, warn: false },
            ],
          },
          {
            name: 'Vitaminas y Control Metabólico',
            open: true,
            items: [
              { name: 'Vitamina D (25-OH)', range: 'Valor de referencia: 30 – 100 ng/mL', min: 30, max: 100, val: 38.4, pct: 32, warn: false },
              { name: 'HbA1c', range: 'Valor de referencia: 4.0 – 5.6 %', min: 4.0, max: 5.6, val: 5.4, pct: 74, warn: false },
              { name: 'Ferritina', range: 'Valor de referencia: 15 – 150 ng/mL', min: 15, max: 150, val: 62, pct: 44, warn: false },
            ],
          },
        ],
      },
      {
        iso: '2025-11-22',
        dateLabel: '22 Nov 2025',
        doctor: 'Dra. Sofía Pineda',
        ips: 'IPS Norte',
        badge: 'IPS Importado',
        panels: [
          {
            name: 'Función Tiroidea',
            open: true,
            items: [
              { name: 'TSH', range: 'Valor de referencia: 0.40 – 4.50 mUI/L', min: 0.4, max: 4.5, val: 4.82, pct: 92, warn: true },
              { name: 'T4 libre', range: 'Valor de referencia: 0.80 – 1.80 ng/dL', min: 0.8, max: 1.8, val: 1.02, pct: 29, warn: false },
            ],
          },
          {
            name: 'Vitaminas y Control Metabólico',
            open: true,
            items: [
              { name: 'Vitamina D (25-OH)', range: 'Valor de referencia: 30 – 100 ng/mL', min: 30, max: 100, val: 24.5, pct: 8, warn: true },
              { name: 'Ferritina', range: 'Valor de referencia: 15 – 150 ng/mL', min: 15, max: 150, val: 48, pct: 34, warn: false },
            ],
          },
        ],
      },
    ],
  },
];

export const BODY_ZONE_CATALOG = {
  'Cabeza': {
    icon: 'assets/icons/svg/outline/body/head.svg',
    desc: 'Molestias craneales, visión, oído o congestión facial.',
    symptoms: [
      { label: 'Dolor de cabeza', icon: 'assets/icons/svg/outline/conditions/headache.svg' },
      { label: 'Mareo / vértigo', icon: 'assets/icons/svg/outline/body/neurology.svg' },
      { label: 'Visión borrosa', icon: 'assets/icons/svg/outline/conditions/low-vision.svg' },
      { label: 'Congestión facial', icon: 'assets/icons/svg/outline/conditions/loss-smell.svg' },
      { label: 'Dolor de oído', icon: 'assets/icons/svg/outline/body/ear.svg' },
    ],
  },
  'Cuello': {
    icon: 'assets/icons/svg/outline/body/thyroid.svg',
    desc: 'Garganta, ganglios, tiroides y rigidez cervical.',
    symptoms: [
      { label: 'Dolor de garganta', icon: 'assets/icons/svg/outline/conditions/dry-mouth.svg' },
      { label: 'Rigidez en el cuello', icon: 'assets/icons/svg/outline/conditions/back-pain.svg' },
      { label: 'Dificultad para tragar', icon: 'assets/icons/svg/outline/body/mouth.svg' },
      { label: 'Inflamación en cuello', icon: 'assets/icons/svg/outline/body/lymph-nodes.svg' },
    ],
  },
  'Hombros': {
    icon: 'assets/icons/svg/outline/body/joints.svg',
    desc: 'Articulación del hombro, movilidad o tensión superior.',
    symptoms: [
      { label: 'Dolor articular', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Rigidez al mover el brazo', icon: 'assets/icons/svg/outline/body/joints.svg' },
      { label: 'Hormigueo en hombro', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Inflamación visible', icon: 'assets/icons/svg/outline/body/tissue.svg' },
    ],
  },
  'Pecho': {
    icon: 'assets/icons/svg/outline/body/lungs.svg',
    desc: 'Síntomas torácicos, respiratorios o cardiovasculares.',
    symptoms: [
      { label: 'Presión en el pecho', icon: 'assets/icons/svg/outline/body/heart-organ.svg' },
      { label: 'Palpitaciones', icon: 'assets/icons/svg/outline/body/heart-organ.svg' },
      { label: 'Falta de aire / ahogo', icon: 'assets/icons/svg/outline/body/lungs.svg' },
      { label: 'Tos persistente', icon: 'assets/icons/svg/outline/conditions/coughing-alt.svg' },
      { label: 'Ardor en el pecho', icon: 'assets/icons/svg/outline/conditions/burn.svg' },
    ],
  },
  'Espalda alta': {
    icon: 'assets/icons/svg/outline/body/spine.svg',
    desc: 'Zona dorsal, omóplatos y musculatura superior.',
    symptoms: [
      { label: 'Dolor muscular dorsal', icon: 'assets/icons/svg/outline/conditions/back-pain.svg' },
      { label: 'Tensión o contractura', icon: 'assets/icons/svg/outline/body/spine.svg' },
      { label: 'Ardor entre omóplatos', icon: 'assets/icons/svg/outline/conditions/burn.svg' },
    ],
  },
  'Brazos': {
    icon: 'assets/icons/svg/outline/body/arm.svg',
    desc: 'Extremidades superiores, codos y antebrazos.',
    symptoms: [
      { label: 'Hormigueo o adormecimiento', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Dolor muscular', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Debilidad en brazo / mano', icon: 'assets/icons/svg/outline/body/arm.svg' },
      { label: 'Erupción o enrojecimiento', icon: 'assets/icons/svg/outline/conditions/allergies.svg' },
      { label: 'Hinchazón', icon: 'assets/icons/svg/outline/body/tissue.svg' },
    ],
  },
  'Manos': {
    icon: 'assets/icons/svg/outline/body/arm.svg',
    desc: 'Muñecas, palmas y dedos.',
    symptoms: [
      { label: 'Hormigueo o adormecimiento', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Dolor en dedos o muñeca', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Hinchazón o rigidez', icon: 'assets/icons/svg/outline/body/tissue.svg' },
      { label: 'Temblor o debilidad al agarrar', icon: 'assets/icons/svg/outline/body/arm.svg' },
      { label: 'Resequedad o erupción', icon: 'assets/icons/svg/outline/conditions/allergies.svg' },
    ],
  },
  'Abdomen': {
    icon: 'assets/icons/svg/outline/body/stomach.svg',
    desc: 'Malestar digestivo, náuseas, reflujo o dolor abdominal.',
    symptoms: [
      { label: 'Dolor o cólico abdominal', icon: 'assets/icons/svg/outline/conditions/intestinal-pain.svg' },
      { label: 'Náuseas', icon: 'assets/icons/svg/outline/conditions/nausea.svg' },
      { label: 'Acidez / reflujo', icon: 'assets/icons/svg/outline/conditions/burn.svg' },
      { label: 'Inflamación / gases', icon: 'assets/icons/svg/outline/body/intestine.svg' },
      { label: 'Diarrea', icon: 'assets/icons/svg/outline/conditions/diarrhea.svg' },
    ],
  },
  'Zona lumbar': {
    icon: 'assets/icons/svg/outline/conditions/back-pain.svg',
    desc: 'Espalda baja, región lumbar y postura.',
    symptoms: [
      { label: 'Dolor lumbar / espalda baja', icon: 'assets/icons/svg/outline/conditions/back-pain.svg' },
      { label: 'Punzada al agacharse', icon: 'assets/icons/svg/outline/body/spine.svg' },
      { label: 'Rigidez al levantarse', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
    ],
  },
  'Cadera': {
    icon: 'assets/icons/svg/outline/body/joints.svg',
    desc: 'Cadera, pelvis y movilidad al caminar.',
    symptoms: [
      { label: 'Dolor en cadera o pelvis', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Molestia al caminar', icon: 'assets/icons/svg/outline/body/joints.svg' },
      { label: 'Presión pélvica', icon: 'assets/icons/svg/outline/body/bladder.svg' },
    ],
  },
  'Glúteos / Cadera': {
    icon: 'assets/icons/svg/outline/body/joints.svg',
    desc: 'Región glútea, cadera posterior y nervio ciático.',
    symptoms: [
      { label: 'Dolor en glúteo o ciática', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Molestia al sentarse o caminar', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Inflamación / hematoma', icon: 'assets/icons/svg/outline/body/tissue.svg' },
    ],
  },
  'Piernas': {
    icon: 'assets/icons/svg/outline/body/leg.svg',
    desc: 'Muslos, rodillas, pantorrillas y circulación.',
    symptoms: [
      { label: 'Calambres', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Dolor muscular', icon: 'assets/icons/svg/outline/body/leg.svg' },
      { label: 'Hinchazón / retención', icon: 'assets/icons/svg/outline/body/tissue.svg' },
      { label: 'Hormigueo o pesadez', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Enrojecimiento / várices', icon: 'assets/icons/svg/outline/conditions/varicose-vein.svg' },
    ],
  },
  'Pies': {
    icon: 'assets/icons/svg/outline/body/foot.svg',
    desc: 'Tobillos, talones, plantas y dedos del pie.',
    symptoms: [
      { label: 'Hinchazón en tobillos / pies', icon: 'assets/icons/svg/outline/body/foot.svg' },
      { label: 'Hormigueo o ardor plantar', icon: 'assets/icons/svg/outline/body/nerve.svg' },
      { label: 'Dolor al apoyar', icon: 'assets/icons/svg/outline/conditions/pain.svg' },
      { label: 'Lesión o enrojecimiento', icon: 'assets/icons/svg/outline/conditions/allergies.svg' },
    ],
  },
  'Piel / General': {
    icon: 'assets/icons/svg/outline/body/body.svg',
    desc: 'Síntomas sistémicos, fiebre, fatiga o reacciones cutáneas.',
    symptoms: [
      { label: 'Fiebre o escalofríos', icon: 'assets/icons/svg/outline/conditions/chills-fever.svg' },
      { label: 'Fatiga / debilidad general', icon: 'assets/icons/svg/outline/conditions/chills.svg' },
      { label: 'Sarpullido o brote en piel', icon: 'assets/icons/svg/outline/conditions/allergies.svg' },
      { label: 'Picazón (prurito)', icon: 'assets/icons/svg/outline/conditions/allergies.svg' },
      { label: 'Sudoración excesiva', icon: 'assets/icons/svg/outline/conditions/sweating.svg' },
    ],
  },
};

const SYMPTOMS_STORAGE_KEY = 'medfiles_personal_symptoms_v1';

const DEFAULT_PERSONAL_SYMPTOMS = [
  {
    id: 'sym-1',
    fecha: '18 May 2026',
    hora: '08:40 AM',
    zona: 'Abdomen',
    sintomas: ['Náuseas', 'Acidez / reflujo'],
    detalle: 'Molestia gástrica leve 30 minutos después del desayuno.',
    medicamento: 'Metformina 850 mg',
    icon: 'assets/icons/svg/outline/conditions/nausea.svg',
    fotoDataUrl: '',
    fotoNombre: '',
  },
  {
    id: 'sym-2',
    fecha: '15 May 2026',
    hora: '07:15 PM',
    zona: 'Cabeza',
    sintomas: ['Mareo / vértigo'],
    detalle: 'Sensación breve de inestabilidad al levantarse rápido.',
    medicamento: 'Losartán 50 mg',
    icon: 'assets/icons/svg/outline/body/neurology.svg',
    fotoDataUrl: '',
    fotoNombre: '',
  },
  {
    id: 'sym-3',
    fecha: '11 May 2026',
    hora: '09:20 PM',
    zona: 'Piernas',
    sintomas: ['Calambres', 'Hormigueo o pesadez'],
    detalle: 'Calambre nocturno en pantorrilla derecha sin inflamación visible.',
    medicamento: 'Atorvastatina 20 mg',
    icon: 'assets/icons/svg/outline/conditions/pain.svg',
    fotoDataUrl: '',
    fotoNombre: '',
  },
  {
    id: 'sym-4',
    fecha: '06 May 2026',
    hora: '03:10 PM',
    zona: 'Piel / General',
    sintomas: ['Fatiga / debilidad general'],
    detalle: 'Cansancio moderado en la tarde; hidratación reforzada.',
    medicamento: '',
    icon: 'assets/icons/svg/outline/conditions/chills.svg',
    fotoDataUrl: '',
    fotoNombre: '',
  },
];

function loadPersonalSymptoms() {
  try {
    const raw = localStorage.getItem(SYMPTOMS_STORAGE_KEY) || localStorage.getItem('medfiles_epicrisis_symptoms_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (_) {}
  return DEFAULT_PERSONAL_SYMPTOMS.map(item => ({ ...item }));
}

export const PERSONAL_SYMPTOMS = loadPersonalSymptoms();

export function persistPersonalSymptoms() {
  try {
    localStorage.setItem(SYMPTOMS_STORAGE_KEY, JSON.stringify(PERSONAL_SYMPTOMS));
  } catch (_) {}
}

