/* Menú radial "+" y modales de acciones rápidas */
import { state, HOME_MEDS, DOCS_DATA, QF_FV_REPORTES } from '../core/state.js';
export function togglePlusMenu() {
  const menu = document.getElementById('radial-menu');
  const backdrop = document.getElementById('radial-backdrop');
  const btn = document.getElementById('pt-bnav-plus');
  if (!menu || !btn) return;
  const open = !menu.classList.contains('open');
  menu.classList.toggle('open', open);
  if (backdrop) backdrop.classList.toggle('open', open);
  btn.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}

export function closePlusMenu() {
  const menu = document.getElementById('radial-menu');
  const backdrop = document.getElementById('radial-backdrop');
  const btn = document.getElementById('pt-bnav-plus');
  if (menu) menu.classList.remove('open');
  if (backdrop) backdrop.classList.remove('open');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

export function selectPlusAction(kind) {
  closePlusMenu();
  if (kind === 'med') {
    openQuickMedModal();
  } else if (kind === 'appt' || kind === 'reminder') {
    const dateInput = document.getElementById('qa-date');
    if (dateInput && !dateInput.value) dateInput.value = state.calSelectedIso;
    document.getElementById('modal-quick-reminder').classList.add('open');
  } else if (kind === 'symptom') {
    const sel = document.getElementById('qs-med');
    sel.innerHTML = '<option value="">Ninguno / no relacionado con medicamento</option>' +
      HOME_MEDS.map(m => `<option value="${m.nombre} ${m.conc}">Después de tomar ${m.nombre} ${m.conc}</option>`).join('');
    document.getElementById('qs-photo-preview').classList.add('hidden');
    document.getElementById('qs-feedback').className = 'status-box';
    document.getElementById('modal-quick-symptom').classList.add('open');
  } else if (kind === 'doc') {
    document.getElementById('modal-quick-doc').classList.add('open');
  }
}

export function previewSymptomPhoto(input) {
  const box = document.getElementById('qs-photo-preview');
  const file = input.files && input.files[0];
  if (!file) {
    box.classList.add('hidden');
    return;
  }
  const url = URL.createObjectURL(file);
  box.innerHTML = `<img src="${url}" alt="Foto del síntoma" /><span class="field-hint">${file.name}</span>`;
  box.classList.remove('hidden');
}

export function saveQuickAppt(ev) {
  ev.preventDefault();
  const tipo = (document.getElementById('qa-type')?.value || '').trim();
  const iso = (document.getElementById('qa-date')?.value || '').trim();
  const hora = (document.getElementById('qa-time')?.value || '').trim();
  const doc = (document.getElementById('qa-doc')?.value || '').trim();
  if (!tipo || !iso || !hora || !doc) return;

  window.addManualAppt(iso, tipo, hora, doc);
  state.calSelectedIso = iso;
  const [y, m] = iso.split('-').map(Number);
  if (y && m) {
    state.calViewYear = y;
    state.calViewMonth = m - 1;
  }
  window.renderMonthlyCalendar();
  window.renderCitas();
  window.closeModalById('modal-quick-reminder');
  ev.target.reset();
  const timeInput = document.getElementById('qa-time');
  if (timeInput) timeInput.value = '10:00 AM';
  const dateInput = document.getElementById('qa-date');
  if (dateInput) dateInput.value = state.calSelectedIso;
  window.navigate('citas');
}

export function saveQuickSymptom(ev) {
  ev.preventDefault();
  const desc = document.getElementById('qs-desc').value.trim();
  const med = document.getElementById('qs-med').value;
  const photo = document.getElementById('qs-photo').files[0];
  if (!desc) return;
  QF_FV_REPORTES.unshift({
    titulo: `${desc}${med ? ` — ${med}` : ''}`,
    meta: `Valentina Rojas · Reportado hoy${photo ? ` · Foto adjunta: ${photo.name}` : ''}`,
    badge: 'Reportado por paciente',
    tone: 'pill-warn',
  });
  window.closeModalById('modal-quick-symptom');
  ev.target.reset();
  document.getElementById('qs-photo-preview').classList.add('hidden');
}

export function saveQuickDoc(ev) {
  ev.preventDefault();
  const title = document.getElementById('qd-title').value.trim();
  const type = document.getElementById('qd-type').value;
  const file = document.getElementById('qd-file').files[0];
  if (!title) return;
  const tipoMap = {
    'Resultados Laboratorio': { tipo: 'Laboratorio', tone: 'pill-info' },
    'Fórmula médica': { tipo: 'Fórmula', tone: 'pill-ok' },
    'Resumen de atención': { tipo: 'Resumen', tone: 'pill-neutral' },
    'Imagen diagnóstica': { tipo: 'Imagen', tone: 'pill-warn' },
  };
  const meta = tipoMap[type] || { tipo: 'Documento', tone: 'pill-info' };
  DOCS_DATA.unshift({
    id: `doc-custom-${Date.now()}`,
    title,
    sub: `Hoy · ${file ? file.name : 'Archivo adjunto'}`,
    tipo: meta.tipo,
    tone: meta.tone,
    doctor: `Carga personal · Hoy`,
  });
  window.renderDocs();
  window.closeModalById('modal-quick-doc');
  ev.target.reset();
  window.navigate('documentos');
}

export function openQuickMedModal() {
  document.getElementById('modal-quick-med').classList.add('open');
}

export function closeQuickMedModal() {
  document.getElementById('modal-quick-med').classList.remove('open');
}

export function saveQuickMed(ev) {
  ev.preventDefault();
  const nombre = document.getElementById('qm-name').value.trim();
  const conc = document.getElementById('qm-dose').value.trim();
  const hora = document.getElementById('qm-time').value.trim();
  const note = document.getElementById('qm-note').value;
  if (!nombre) return;
  HOME_MEDS.push({
    id: `custom-${Date.now()}`,
    nombre,
    conc,
    forma: 'capsule',
    formaLabel: 'Recordatorio personal',
    frecuencia: `1 toma · ${note}`,
    hora,
    chips: [hora, note],
    estado: 'Personal',
    estadoNota: 'Recordatorio personal',
    estadoTone: 'pill-info',
    botiquinQty: 'Activo',
    botiquinNote: note,
    tomadasMes: 0,
    totalMes: 30,
    tomadaHoy: false,
    cum: '—',
    trazabilidad: [
      { label: 'Registrado', sub: 'Por paciente', done: true },
      { label: 'Recordatorio', sub: hora, done: true },
      { label: 'Aplicado', sub: 'Sin confirmar hoy', done: false },
    ],
  });
  closeQuickMedModal();
  ev.target.reset();
  window.renderHomeMeds();
  window.renderHorario();
}
