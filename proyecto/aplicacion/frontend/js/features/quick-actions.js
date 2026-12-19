/* Menú radial "+" y modales de acciones rápidas */
import {
  state,
  HOME_MEDS,
  RX_DATA,
  DOCS_DATA,
  DOC_FOLDERS,
  QF_FV_REPORTES,
  BODY_ZONE_CATALOG,
  PERSONAL_SYMPTOMS,
  persistPersonalSymptoms,
} from '../core/state.js';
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

export function selectPlusAction(kind, preselectedFolder) {
  closePlusMenu();
  if (kind === 'appt' || kind === 'reminder') {
    const dateInput = document.getElementById('qa-date');
    if (dateInput && !dateInput.value) dateInput.value = state.calSelectedIso;
    document.getElementById('modal-quick-reminder').classList.add('open');
  } else if (kind === 'symptom') {
    const medHost = document.getElementById('qs-med-list');
    const rxMedNames = [...new Set([
      ...RX_DATA.flatMap(rx => rx.meds.map(m => m.name)),
      ...HOME_MEDS.map(m => `${m.nombre} ${m.conc}`.trim()),
    ])];
    if (medHost) {
      medHost.innerHTML =
        `<button type="button" class="sym-med-chip active" data-med="" aria-pressed="true" onclick="toggleSymptomMed(this, true)">Ninguno</button>` +
        rxMedNames.map(name =>
          `<button type="button" class="sym-med-chip" data-med="${name}" aria-pressed="false" onclick="toggleSymptomMed(this, false)">${name}</button>`
        ).join('');
    }
    resetSymptomFlow();
    document.getElementById('modal-quick-symptom').classList.add('open');
  } else if (kind === 'doc') {
    const qdType = document.getElementById('qd-type');
    if (qdType) {
      const folderNames = DOC_FOLDERS.length ? DOC_FOLDERS.map(f => f.name) : ['Documento'];
      qdType.innerHTML = folderNames.map(n => `<option value="${n}">${n}</option>`).join('');
      if (preselectedFolder && folderNames.includes(preselectedFolder)) {
        qdType.value = preselectedFolder;
      }
    }
    document.getElementById('modal-quick-doc').classList.add('open');
  }
}

let symSpeechRec = null;
let pendingPhotoDataUrl = '';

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
  pendingPhotoDataUrl = '';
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
  const cfg = BODY_ZONE_CATALOG[next] || BODY_ZONE_CATALOG['Piel / General'];
  symWrap.innerHTML = cfg.symptoms.map(item =>
    `<button type="button" class="sym-qual-chip" data-sym="${item.label}" onclick="chooseZoneSymptom(this, false)">${item.label}</button>`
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
  rec.lang = state.lang === 'en' ? 'en-US' : 'es-CO';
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
    pendingPhotoDataUrl = '';
    box.classList.add('hidden');
    return;
  }
  const url = URL.createObjectURL(file);
  const reader = new FileReader();
  reader.onload = () => {
    pendingPhotoDataUrl = typeof reader.result === 'string' ? reader.result : '';
  };
  reader.readAsDataURL(file);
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
  pendingPhotoDataUrl = '';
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

export function toggleSymptomMed(btn, isNone) {
  const host = document.getElementById('qs-med-list');
  if (!host) return;
  const noneBtn = host.querySelector('.sym-med-chip[data-med=""]');
  if (isNone) {
    host.querySelectorAll('.sym-med-chip').forEach(c => {
      const active = c === noneBtn;
      c.classList.toggle('active', active);
      c.setAttribute('aria-pressed', String(active));
    });
    return;
  }
  const willActivate = !btn.classList.contains('active');
  btn.classList.toggle('active', willActivate);
  btn.setAttribute('aria-pressed', String(willActivate));
  const anySelected = host.querySelectorAll('.sym-med-chip.active:not([data-med=""])').length > 0;
  if (noneBtn) {
    noneBtn.classList.toggle('active', !anySelected);
    noneBtn.setAttribute('aria-pressed', String(!anySelected));
  }
}

export function saveQuickSymptom(ev) {
  ev.preventDefault();
  const zone = (document.getElementById('qs-body-part')?.value || '').trim() || 'Piel / General';
  const chosen = (document.getElementById('qs-selected-symptom')?.value || '').trim();
  const otherTxt = (document.getElementById('qs-desc')?.value || '').trim();
  const symptomTxt = chosen === '__otro__' ? otherTxt : chosen;
  const selectedMeds = [...document.querySelectorAll('#qs-med-list .sym-med-chip.active:not([data-med=""])')]
    .map(btn => btn.dataset.med)
    .filter(Boolean);
  const med = selectedMeds.join(', ');
  const photo = document.getElementById('qs-photo').files[0];
  if (!symptomTxt) return;

  const cfg = BODY_ZONE_CATALOG[zone] || BODY_ZONE_CATALOG['Piel / General'];
  const firstSelected = cfg.symptoms.find(s => s.label === symptomTxt);
  const icon = firstSelected ? firstSelected.icon : cfg.icon;
  const now = new Date();

  PERSONAL_SYMPTOMS.unshift({
    id: `sym-${Date.now()}`,
    fecha: now.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }),
    hora: now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    zona: zone,
    sintomas: [symptomTxt],
    detalle: chosen === '__otro__' ? otherTxt : `Autoreporte registrado en ${zone.toLowerCase()}.`,
    medicamento: med,
    medicamentos: selectedMeds,
    icon,
    fotoDataUrl: pendingPhotoDataUrl || '',
    fotoNombre: photo ? photo.name : '',
  });
  persistPersonalSymptoms();
  if (window.renderSeguimientoSintomas) window.renderSeguimientoSintomas();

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
  const folder = DOC_FOLDERS.find(f => f.name === type);
  const meta = folder
    ? { tipo: folder.name, tone: folder.tone || 'pill-info' }
    : { tipo: type || 'Documento', tone: 'pill-info' };
  DOCS_DATA.unshift({
    id: `doc-custom-${Date.now()}`,
    title,
    sub: `Hoy · ${file ? file.name : 'Archivo adjunto'}`,
    tipo: meta.tipo,
    tone: meta.tone,
    doctor: `Carga personal · Hoy`,
  });
  window.renderDocs();
  if (window.refreshOpenDocFolderModal) window.refreshOpenDocFolderModal();
  window.closeModalById('modal-quick-doc');
  ev.target.reset();
  window.navigate('documentos');
}
