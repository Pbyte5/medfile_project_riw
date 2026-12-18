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
    sel.innerHTML = '<option value="">No, sin relación con medicamento</option>' +
      HOME_MEDS.map(m => `<option value="${m.nombre} ${m.conc}">Sí, después de tomar ${m.nombre} ${m.conc}</option>`).join('');
    resetSymptomFlow();
    document.getElementById('modal-quick-symptom').classList.add('open');
  } else if (kind === 'doc') {
    document.getElementById('modal-quick-doc').classList.add('open');
  }
}

const SYMPTOM_BY_ZONE = {
  'Cabeza': ['Dolor de cabeza', 'Mareo / vértigo', 'Visión borrosa', 'Congestión facial', 'Dolor de oído'],
  'Cuello': ['Dolor de garganta', 'Rigidez en el cuello', 'Dificultad para tragar', 'Inflamación en cuello'],
  'Hombros': ['Dolor articular', 'Rigidez al mover el brazo', 'Punzada en hombro', 'Inflamación visible'],
  'Pecho': ['Presión en el pecho', 'Palpitaciones', 'Falta de aire / ahogo', 'Tos persistente', 'Ardor en el pecho'],
  'Espalda alta': ['Dolor muscular dorsal', 'Tensión o contractura', 'Ardor entre omóplatos'],
  'Brazos': ['Hormigueo o adormecimiento', 'Dolor muscular', 'Debilidad en brazo/mano', 'Erupción o enrojecimiento', 'Hinchazón'],
  'Abdomen': ['Dolor o cólico abdominal', 'Náuseas', 'Acidez / reflujo', 'Inflamación / gases', 'Diarrea'],
  'Zona lumbar': ['Dolor lumbar / espalda baja', 'Punzada al agacharse', 'Rigidez al levantarse'],
  'Cadera': ['Dolor en cadera o pelvis', 'Molestia al caminar', 'Presión pélvica'],
  'Glúteos / Cadera': ['Dolor en glúteo o ciática', 'Molestia al sentarse o caminar', 'Inflamación / hematoma'],
  'Piernas': ['Calambres', 'Dolor muscular', 'Hinchazón / retención', 'Hormigueo o pesadez', 'Enrojecimiento visible'],
  'Pies': ['Hinchazón en tobillos/pies', 'Hormigueo o ardor', 'Dolor al apoyar', 'Lesión o enrojecimiento'],
  'Piel / General': ['Fiebre o escalofríos', 'Fatiga / debilidad general', 'Sarpullido o brote en piel', 'Picazón (prurito)', 'Sudoración excesiva'],
};

let symSpeechRec = null;

function stopSymptomVoice() {
  if (symSpeechRec) {
    try { symSpeechRec.stop(); } catch (_) {}
    symSpeechRec = null;
  }
  const micBtn = document.getElementById('qs-mic-btn');
  if (micBtn) micBtn.classList.remove('listening');
}

function updateBodyImage() {
  const sex = document.getElementById('qs-sex')?.value || 'female';
  const side = document.getElementById('qs-side')?.value || 'Frente';
  const img = document.getElementById('qs-body-img');
  if (!img) return;
  const isBack = side === 'Espalda';
  const nextSrc = sex === 'male'
    ? (isBack ? 'assets/img/body-male-back-3d.png' : 'assets/img/body-male-3d.png')
    : (isBack ? 'assets/img/body-female-back-3d.png' : 'assets/img/body-female-3d.png');
  if (img.getAttribute('src') !== nextSrc) {
    img.classList.remove('swapping');
    void img.offsetWidth;
    img.src = nextSrc;
    img.classList.add('swapping');
  }
}

function setCollapseOpen(id, isOpen) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('open', isOpen);
  el.setAttribute('aria-hidden', String(!isOpen));
}

function resetSymptomFlow() {
  stopSymptomVoice();
  const desc = document.getElementById('qs-desc');
  const chosen = document.getElementById('qs-selected-symptom');
  const voiceStatus = document.getElementById('qs-voice-status');
  const sideInput = document.getElementById('qs-side');
  const sideTxt = document.getElementById('qs-side-txt');
  if (desc) desc.value = '';
  if (chosen) chosen.value = '';
  if (sideInput) sideInput.value = 'Frente';
  if (sideTxt) sideTxt.textContent = 'Frente';
  document.querySelectorAll('#modal-quick-symptom .body-hotspot[data-front]').forEach(btn => {
    btn.dataset.zone = btn.dataset.front;
    btn.title = btn.dataset.front;
    btn.setAttribute('aria-label', btn.dataset.front);
  });
  setBodyModel('female');
  if (voiceStatus) {
    voiceStatus.textContent = '';
    voiceStatus.classList.add('hidden');
  }
  clearSymptomPhoto();
  const fb = document.getElementById('qs-feedback');
  if (fb) fb.className = 'status-box';
  selectBodyZone('');
  goToSymptomStep(1);
}

export function setBodyModel(sex) {
  const isMale = sex === 'male';
  const sexInput = document.getElementById('qs-sex');
  const sw = document.getElementById('qs-sex-switch');
  if (sexInput) sexInput.value = isMale ? 'male' : 'female';
  if (sw) {
    sw.classList.toggle('is-male', isMale);
    sw.setAttribute('aria-checked', String(isMale));
    sw.querySelectorAll('[data-sex-lbl]').forEach(opt => {
      opt.classList.toggle('active', opt.dataset.sexLbl === (isMale ? 'male' : 'female'));
    });
  }
  updateBodyImage();
}

export function toggleBodyModel() {
  const curr = document.getElementById('qs-sex')?.value || 'female';
  setBodyModel(curr === 'male' ? 'female' : 'male');
}

export function toggleBodySide() {
  const sideInput = document.getElementById('qs-side');
  const sideTxt = document.getElementById('qs-side-txt');
  const next = sideInput && sideInput.value === 'Espalda' ? 'Frente' : 'Espalda';
  if (sideInput) sideInput.value = next;
  if (sideTxt) sideTxt.textContent = next;
  document.querySelectorAll('#modal-quick-symptom .body-hotspot[data-front]').forEach(btn => {
    const z = next === 'Espalda' ? btn.dataset.back : btn.dataset.front;
    btn.dataset.zone = z;
    btn.title = z;
    btn.setAttribute('aria-label', z);
  });
  updateBodyImage();
  selectBodyZone('');
}

export function selectBodyZone(zone) {
  const step1 = document.getElementById('qs-step-1');
  const input = document.getElementById('qs-body-part');
  const label = document.getElementById('qs-zone-label');
  const badge = document.getElementById('qs-zone-badge');
  const panelTitle = document.getElementById('qs-zone-panel-title');
  const symWrap = document.getElementById('qs-zone-symptoms');
  const chosen = document.getElementById('qs-selected-symptom');
  const desc = document.getElementById('qs-desc');
  const nextBtn = document.getElementById('qs-next-btn');

  const current = input ? input.value : '';
  const next = zone && zone === current ? '' : (zone || '');
  if (input) input.value = next;
  if (chosen) chosen.value = '';
  if (desc) desc.value = '';
  if (nextBtn) nextBtn.disabled = true;
  setCollapseOpen('qs-other-collapse', false);
  stopSymptomVoice();

  if (label) {
    label.textContent = next ? `Zona: ${next}` : 'Toca una zona del cuerpo para elegir tu síntoma';
    label.classList.toggle('selected', Boolean(next));
  }
  if (badge) {
    badge.textContent = next || 'Sin zona';
    badge.classList.toggle('active', Boolean(next));
  }
  document.querySelectorAll('#modal-quick-symptom .body-hotspot, #modal-quick-symptom .sym-general-pill').forEach(el => {
    el.classList.toggle('active', Boolean(next) && el.dataset.zone === next);
  });

  if (step1) step1.classList.toggle('has-zone', Boolean(next));
  setCollapseOpen('qs-zone-collapse', Boolean(next));

  if (!next || !symWrap) return;

  if (panelTitle) panelTitle.textContent = next;
  const list = SYMPTOM_BY_ZONE[next] || SYMPTOM_BY_ZONE['Piel / General'];
  symWrap.innerHTML = list.map(s =>
    `<button type="button" class="sym-qual-chip" data-sym="${s}" onclick="chooseZoneSymptom(this, false)">${s}</button>`
  ).join('') +
    `<button type="button" class="sym-qual-chip sym-qual-other" data-sym="__otro__" onclick="chooseZoneSymptom(this, true)">+ Otro (escribir o hablar)</button>`;
}

export function chooseZoneSymptom(btn, isOther) {
  const symWrap = document.getElementById('qs-zone-symptoms');
  const chosen = document.getElementById('qs-selected-symptom');
  const desc = document.getElementById('qs-desc');
  const nextBtn = document.getElementById('qs-next-btn');

  if (symWrap) {
    symWrap.querySelectorAll('.sym-qual-chip').forEach(c => c.classList.toggle('active', c === btn));
  }

  if (isOther) {
    setCollapseOpen('qs-other-collapse', true);
    if (chosen) chosen.value = '__otro__';
    if (nextBtn) nextBtn.disabled = !(desc && desc.value.trim());
    if (desc) setTimeout(() => desc.focus(), 140);
  } else {
    stopSymptomVoice();
    setCollapseOpen('qs-other-collapse', false);
    if (chosen) chosen.value = btn.dataset.sym || '';
    if (nextBtn) nextBtn.disabled = !(chosen && chosen.value);
  }
}

export function syncOtherSymptomText() {
  const chosen = document.getElementById('qs-selected-symptom');
  const desc = document.getElementById('qs-desc');
  const nextBtn = document.getElementById('qs-next-btn');
  if (chosen && chosen.value === '__otro__' && nextBtn) {
    nextBtn.disabled = !(desc && desc.value.trim());
  }
}

export function toggleSymptomVoice() {
  const micBtn = document.getElementById('qs-mic-btn');
  const status = document.getElementById('qs-voice-status');
  const desc = document.getElementById('qs-desc');
  if (symSpeechRec) {
    stopSymptomVoice();
    if (status) { status.textContent = ''; status.classList.add('hidden'); }
    return;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (status) {
      status.textContent = 'Tu navegador no soporta dictado por voz; escribe tu síntoma arriba.';
      status.classList.remove('hidden');
    }
    return;
  }
  const rec = new SR();
  rec.lang = 'es-CO';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  symSpeechRec = rec;
  if (micBtn) micBtn.classList.add('listening');
  if (status) {
    status.textContent = 'Escuchando... habla sobre tu síntoma.';
    status.classList.remove('hidden');
  }
  rec.onresult = (event) => {
    let txt = '';
    for (let i = 0; i < event.results.length; i++) {
      txt += event.results[i][0].transcript;
    }
    if (desc) {
      desc.value = txt.trim();
      syncOtherSymptomText();
    }
  };
  rec.onerror = () => {
    stopSymptomVoice();
    if (status) {
      status.textContent = 'No se pudo acceder al micrófono; puedes escribir tu síntoma.';
      status.classList.remove('hidden');
    }
  };
  rec.onend = () => {
    stopSymptomVoice();
    if (status && status.textContent.startsWith('Escuchando')) {
      status.textContent = '';
      status.classList.add('hidden');
    }
  };
  rec.start();
}

export function goToSymptomStep(step) {
  const step1 = document.getElementById('qs-step-1');
  const step2 = document.getElementById('qs-step-2');
  const title = document.getElementById('quick-sym-title');
  const sub = document.getElementById('qs-modal-sub');
  const zone = (document.getElementById('qs-body-part')?.value || '').trim();
  const chosen = (document.getElementById('qs-selected-symptom')?.value || '').trim();
  const desc = (document.getElementById('qs-desc')?.value || '').trim();
  const finalSym = chosen === '__otro__' ? desc : chosen;

  if (step === 2) {
    if (!zone || !finalSym) return;
    stopSymptomVoice();
    const sumZone = document.getElementById('qs-summary-zone');
    const sumSym = document.getElementById('qs-summary-symptom');
    if (sumZone) sumZone.textContent = zone;
    if (sumSym) sumSym.textContent = finalSym;
    if (step1) step1.classList.add('hidden');
    if (step2) step2.classList.remove('hidden');
    if (title) title.textContent = 'Detalles del síntoma';
    if (sub) sub.textContent = 'Indica si se asoció a un medicamento y adjunta foto si es visible.';
  } else {
    if (step2) step2.classList.add('hidden');
    if (step1) step1.classList.remove('hidden');
    if (title) title.textContent = '¿Dónde sientes el síntoma?';
    if (sub) sub.textContent = 'Toca una zona en el cuerpo para ver los síntomas asociados.';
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
  box.innerHTML = `
    <img src="${url}" alt="Foto del síntoma" />
    <span class="field-hint">${file.name}</span>
    <button type="button" class="btn btn-sm" onclick="clearSymptomPhoto()">Quitar</button>
  `;
  box.classList.remove('hidden');
}

export function clearSymptomPhoto() {
  const input = document.getElementById('qs-photo');
  const box = document.getElementById('qs-photo-preview');
  if (input) input.value = '';
  if (box) {
    box.innerHTML = '';
    box.classList.add('hidden');
  }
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
  const zone = (document.getElementById('qs-body-part')?.value || '').trim();
  const chosen = (document.getElementById('qs-selected-symptom')?.value || '').trim();
  const otherTxt = (document.getElementById('qs-desc')?.value || '').trim();
  const symptomTxt = chosen === '__otro__' ? otherTxt : chosen;
  const med = document.getElementById('qs-med').value;
  const photo = document.getElementById('qs-photo').files[0];
  if (!symptomTxt) return;
  QF_FV_REPORTES.unshift({
    titulo: `${zone ? `[${zone}] ` : ''}${symptomTxt}${med ? ` — ${med}` : ''}`,
    meta: `Valentina Rojas · Reportado hoy${photo ? ` · Foto adjunta: ${photo.name}` : ''}`,
    badge: 'Reportado por paciente',
    tone: 'pill-warn',
  });
  window.closeModalById('modal-quick-symptom');
  ev.target.reset();
  resetSymptomFlow();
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
