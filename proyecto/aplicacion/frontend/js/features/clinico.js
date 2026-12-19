/* Vistas clínicas: Citas, Tratamientos, Laboratorios, Seguimiento y Exportación */
import {
  state,
  PATIENT_PROFILE,
  ROLE_CONFIG,
  HOME_MEDS,
  MED_FORM_SVG,
  CITAS_DATA,
  RX_DATA,
  DOCS_DATA,
  LABS_DATA,
  LAB_CATALOG,
  ADH_HISTORY,
  UNCERTAIN_DOSES,
  BODY_ZONE_CATALOG,
  PERSONAL_SYMPTOMS,
  persistPersonalSymptoms,
} from '../core/state.js';
import { buildLabSummaryHtml } from '../components/lab-summary.js';
let activeCitasFilter = 'todas';

const CITA_STATUS_META = {
  Scheduled: { label: 'Programada', key: 'scheduled', pill: 'cita-pill-scheduled', filter: 'programadas' },
  Attended: { label: 'Asistida', key: 'attended', pill: 'cita-pill-attended', filter: 'asistidas' },
  Missed: { label: 'No asistida', key: 'muted', pill: 'cita-pill-muted', filter: 'otras' },
  Cancelled: { label: 'Cancelada', key: 'muted', pill: 'cita-pill-muted', filter: 'otras' },
};

function parseCitaDate(dateStr) {
  const parts = String(dateStr || '').trim().split(/\s+/);
  return { day: parts[0] || '—', month: parts[1] || '' };
}

function parseCitaSub(subStr) {
  const parts = String(subStr || '').split('·').map(s => s.trim()).filter(Boolean);
  return {
    time: parts[0] || '',
    doctor: parts[1] || '',
    place: parts.slice(2).join(' · '),
  };
}

export function setCitasFilter(filter) {
  activeCitasFilter = filter || 'todas';
  renderCitas();
}

export function renderCitas() {
  const listEl = document.getElementById('citas-list');
  if (!listEl) return;

  const counts = { todas: CITAS_DATA.length, programadas: 0, asistidas: 0, otras: 0 };
  CITAS_DATA.forEach(c => {
    const meta = CITA_STATUS_META[c.status] || CITA_STATUS_META.Scheduled;
    counts[meta.filter] = (counts[meta.filter] || 0) + 1;
  });

  const heroSub = document.getElementById('citas-hero-sub');
  if (heroSub) {
    const parts = [];
    if (counts.programadas) parts.push(`${counts.programadas} ${counts.programadas === 1 ? 'programada' : 'programadas'}`);
    if (counts.asistidas) parts.push(`${counts.asistidas} ${counts.asistidas === 1 ? 'asistida' : 'asistidas'}`);
    if (counts.otras) parts.push(`${counts.otras} en historial`);
    heroSub.textContent = parts.length ? parts.join(' · ') : 'Sin citas registradas';
  }

  const spotlightEl = document.getElementById('citas-spotlight');
  if (spotlightEl) {
    const nextCita = CITAS_DATA.find(c => c.status === 'Scheduled') || CITAS_DATA[0];
    if (nextCita) {
      const { time, doctor, place } = parseCitaSub(nextCita.sub);
      const { day, month } = parseCitaDate(nextCita.date);
      spotlightEl.innerHTML = `
        <div class="cita-spotlight">
          <div class="cita-spotlight-date">
            <strong>${day}</strong>
            <span>${month}</span>
          </div>
          <div class="cita-spotlight-body">
            <div class="cita-spotlight-title">Próxima: ${nextCita.title}</div>
            <div class="cita-spotlight-meta">${[doctor, place].filter(Boolean).join(' · ') || nextCita.sub}</div>
          </div>
          <div class="cita-spotlight-time">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <span>${time || 'Por confirmar'}</span>
          </div>
        </div>`;
    } else {
      spotlightEl.innerHTML = '';
    }
  }

  const filtersEl = document.getElementById('citas-filters');
  if (filtersEl) {
    const defs = [
      ['todas', 'Todas', counts.todas],
      ['programadas', 'Programadas', counts.programadas],
      ['asistidas', 'Asistidas', counts.asistidas],
      ['otras', 'Otras', counts.otras],
    ];
    filtersEl.innerHTML = defs.map(([key, label, n]) => `
      <button type="button" class="clin-filter-pill ${activeCitasFilter === key ? 'active' : ''}" role="tab" aria-selected="${activeCitasFilter === key ? 'true' : 'false'}" onclick="setCitasFilter('${key}')">
        <span>${label}</span>
        <span class="clin-filter-count">${n}</span>
      </button>`).join('');
  }

  const items = CITAS_DATA.map((c, idx) => ({ c, idx })).filter(({ c }) => {
    if (activeCitasFilter === 'todas') return true;
    const meta = CITA_STATUS_META[c.status] || CITA_STATUS_META.Scheduled;
    return meta.filter === activeCitasFilter;
  });

  if (!items.length) {
    listEl.innerHTML = '<div class="clin-empty">No hay citas en este filtro.</div>';
    return;
  }

  listEl.innerHTML = items.map(({ c, idx }) => {
    const meta = CITA_STATUS_META[c.status] || { label: c.status, key: 'scheduled', pill: 'cita-pill-scheduled' };
    const { day, month } = parseCitaDate(c.date);
    const { time, doctor, place } = parseCitaSub(c.sub);
    const metaChips = [
      time ? `<span class="cita-meta-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>${time}</span>` : '',
      doctor ? `<span class="cita-meta-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${doctor}</span>` : '',
      place ? `<span class="cita-meta-item"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>${place}</span>` : '',
    ].filter(Boolean).join('');

    return `
      <article class="cita-card is-${meta.key}">
        <div class="cita-date-tile is-${meta.key}" aria-label="${day} ${month}">
          <span class="cita-date-day">${day}</span>
          <span class="cita-date-month">${month}</span>
        </div>
        <div class="cita-card-body">
          <div class="cita-card-head">
            <h2 class="cita-card-title">${c.title}</h2>
            <span class="cita-source-pill ${c.personal ? 'is-personal' : ''}">${c.personal ? 'Personal' : 'IPS Importado'}</span>
          </div>
          <div class="cita-meta-row">${metaChips || `<span class="cita-meta-item">${c.sub}</span>`}</div>
        </div>
        <div class="cita-card-side">
          <span class="cita-status-pill ${meta.pill}">${meta.label}</span>
          ${c.personal ? `<button type="button" class="cita-del-btn" title="Eliminar cita" aria-label="Eliminar cita" onclick="deletePersonalAppt(${idx})"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>` : ''}
        </div>
      </article>`;
  }).join('');
}

const RX_STATUS_ES = {
  Active: { label: 'Activa', cls: 'is-active' },
  Reported: { label: 'Reportada', cls: 'is-reported' },
};

const RX_DISP_ES = {
  Completed: { label: 'Dispensado', cls: 'is-done' },
  Pending: { label: 'Pendiente', cls: 'is-pending' },
};

function translateRxValue(val) {
  return String(val || '')
    .replace(/Every\s+(\d+)\s+hours?/i, 'Cada $1 horas')
    .replace(/(\d+)\s+days?/i, '$1 días')
    .replace(/PRESCRIPTION\s+/i, '');
}

function getMedForm(med) {
  const fromHome = HOME_MEDS.find(h => h.id === med.medId);
  if (fromHome?.forma) return fromHome.forma;
  const n = String(med.name || '').toLowerCase();
  if (n.includes('vitamina') || n.includes('gotas')) return 'drops';
  if (n.includes('metformina')) return 'capsule';
  return 'tablet';
}

export function renderTratamientos() {
  const container = document.getElementById('rx-container');
  if (!container) return;

  const allMeds = RX_DATA.flatMap(rx => rx.meds || []);
  const dispensed = allMeds.filter(m => m.disp === 'Completed').length;
  const pending = allMeds.length - dispensed;

  const heroSub = document.getElementById('rx-hero-sub');
  if (heroSub) {
    heroSub.textContent = `${RX_DATA.length} prescripciones · ${allMeds.length} medicamentos importados de EPS/IPS`;
  }
  const heroPill = document.getElementById('rx-hero-pill');
  if (heroPill) {
    heroPill.textContent = pending
      ? `${dispensed} dispensados · ${pending} pendiente`
      : `${dispensed} dispensados`;
  }

  container.innerHTML = RX_DATA.map(rx => {
    const st = RX_STATUS_ES[rx.status] || { label: rx.status, cls: 'is-reported' };
    const codeClean = translateRxValue(rx.code);
    const subParts = String(rx.sub || '').split('·').map(s => s.trim()).filter(Boolean);

    return `
      <article class="rx-card">
        <div class="rx-head">
          <div class="rx-head-left">
            <span class="rx-doc-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>
            </span>
            <div>
              <div class="rx-head-top">
                <h2 class="rx-doc">${rx.doc}</h2>
                <span class="rx-code-chip">${codeClean}</span>
              </div>
              <div class="rx-sub">${subParts.join(' · ')}</div>
            </div>
          </div>
          <div class="rx-head-pills">
            <span class="cita-source-pill">IPS Importado</span>
            <span class="rx-status-pill ${st.cls}">${st.label}</span>
          </div>
        </div>
        <div class="rx-meds-body">
          ${rx.meds.map(m => {
            const form = getMedForm(m);
            const disp = RX_DISP_ES[m.disp] || { label: m.disp, cls: 'is-pending' };
            const hasProg = Number.isFinite(m.tomadasMes) && Number.isFinite(m.totalMes) && m.totalMes > 0;
            const progPct = hasProg ? Math.round((m.tomadasMes / m.totalMes) * 100) : 0;
            const interactive = Boolean(m.medId);
            const clickAttr = interactive
              ? `role="button" tabindex="0" onclick="abrirModalMed('${m.medId}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();abrirModalMed('${m.medId}');}"`
              : '';

            return `
              <div class="rx-med-row ${interactive ? 'is-interactive' : ''}" ${clickAttr}>
                <div class="rx-med-main">
                  <span class="rx-med-ico is-${form}" aria-hidden="true">${MED_FORM_SVG[form] || MED_FORM_SVG.tablet}</span>
                  <div class="rx-med-name-wrap">
                    <div class="rx-med-name">${m.name}</div>
                    ${hasProg ? `
                      <div class="rx-med-prog">
                        <div class="rx-med-prog-track"><span style="width:${progPct}%"></span></div>
                        <small>${m.tomadasMes} de ${m.totalMes} tomas este mes</small>
                      </div>` : `<div class="rx-med-hint">${interactive ? 'Ver pauta e indicaciones' : 'Prescripción registrada'}</div>`}
                  </div>
                </div>
                <div class="rx-meta-cell">
                  <div class="rx-lbl">Frecuencia</div>
                  <div class="rx-val">${translateRxValue(m.freq)}</div>
                </div>
                <div class="rx-meta-cell">
                  <div class="rx-lbl">Duración</div>
                  <div class="rx-val">${translateRxValue(m.dur)}</div>
                </div>
                <div class="rx-disp-cell">
                  <div class="rx-lbl">Dispensación</div>
                  <span class="rx-disp-pill ${disp.cls}">${disp.label}</span>
                </div>
                ${interactive ? `<span class="rx-chevron" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg></span>` : '<span class="rx-chevron-spacer"></span>'}
              </div>`;
          }).join('')}
        </div>
      </article>`;
  }).join('');
}

let activeLabId = LAB_CATALOG[0]?.id || '';
let activeLabDateIso = LAB_CATALOG[0]?.results?.[0]?.iso || '';
let lastManualLabUpload = null;

function getLatestImportedLab() {
  let latest = null;
  LAB_CATALOG.forEach(lab => {
    (lab.results || []).forEach(r => {
      if (!latest || r.iso > latest.iso) {
        latest = { iso: r.iso, dateLabel: r.dateLabel, source: 'Importado IPS' };
      }
    });
  });
  return latest;
}

function updateLabsHeroDate() {
  const heroSub = document.getElementById('labs-hero-sub');
  if (!heroSub) return;
  if (lastManualLabUpload) {
    heroSub.textContent = `Último documento: ${lastManualLabUpload.dateLabel} · Subido manualmente`;
    return;
  }
  const latest = getLatestImportedLab();
  heroSub.textContent = latest
    ? `Último documento: ${latest.dateLabel} · ${latest.source}`
    : 'Sin documentos registrados';
}

function renderLabModalContent() {
  const lab = LAB_CATALOG.find(item => item.id === activeLabId) || LAB_CATALOG[0];
  if (!lab) return;
  const result = lab.results.find(r => r.iso === activeLabDateIso) || lab.results[0];
  if (!result) return;
  activeLabId = lab.id;
  activeLabDateIso = result.iso;

  const titleEl = document.getElementById('lab-modal-title');
  if (titleEl) titleEl.textContent = lab.title;
  const badgeEl = document.getElementById('lab-modal-badge');
  if (badgeEl) badgeEl.textContent = result.badge || 'IPS Importado';
  const subEl = document.getElementById('lab-modal-sub');
  if (subEl) subEl.textContent = `${result.doctor} · ${result.ips}`;

  const datePillsEl = document.getElementById('lab-modal-date-pills');
  if (datePillsEl) {
    datePillsEl.innerHTML = lab.results.map(r => {
      const isAct = r.iso === result.iso;
      return `<button type="button" class="lab-date-pill ${isAct ? 'active' : ''}" role="tab" aria-selected="${isAct ? 'true' : 'false'}" onclick="selectLabDate('${r.iso}')">${r.dateLabel}</button>`;
    }).join('');
  }

  const bodyEl = document.getElementById('lab-modal-body');
  if (bodyEl) {
    bodyEl.innerHTML = buildLabSummaryHtml('lab-modal-panels', {
      panels: result.panels,
      hideVitals: true,
    });
    bodyEl.scrollTop = 0;
  }
}

export function openLabModal(labId, iso) {
  const lab = LAB_CATALOG.find(item => item.id === labId);
  if (!lab) return;
  activeLabId = lab.id;
  activeLabDateIso = (iso && lab.results?.some(r => r.iso === iso))
    ? iso
    : (lab.results?.[0]?.iso || '');
  renderLabModalContent();
  document.getElementById('modal-lab-viewer')?.classList.add('open');
}

export function selectLabCatalog(labId) {
  openLabModal(labId);
}

export function selectLabDate(iso) {
  const lab = LAB_CATALOG.find(item => item.id === activeLabId);
  if (!lab || !lab.results?.some(r => r.iso === iso)) return;
  activeLabDateIso = iso;
  renderLabModalContent();
}

export function renderLabs() {
  updateLabsHeroDate();

  const countPill = document.getElementById('labs-count-pill');
  if (countPill) countPill.textContent = `${LAB_CATALOG.length} categorías`;

  const pickerEl = document.getElementById('labs-picker-grid');
  if (pickerEl) {
    pickerEl.innerHTML = LAB_CATALOG.map(item => `
      <button type="button" class="lab-media-card" onclick="openLabModal('${item.id}')">
        <div class="lab-card-media">
          <img class="lab-card-img" src="${item.image}" alt="${item.title}" loading="lazy" />
        </div>
        <div class="lab-card-body">
          <div class="lab-card-head">
            <span class="lab-card-title">${item.title}</span>
            <span class="dbx-folder-badge">${item.results?.length || 0}</span>
          </div>
          <div class="lab-card-sub">${item.subtitle}</div>
        </div>
      </button>`).join('');
  }
}

export function onLabFileSelected(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const now = new Date();
  const dateLabel = now.toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
  lastManualLabUpload = { dateLabel, fileName: file.name };
  updateLabsHeroDate();
  const note = document.getElementById('lab-upload-note');
  if (note) {
    note.textContent = `Archivo original preservado: ${file.name} · Subido el ${dateLabel}`;
    note.classList.remove('hidden');
  }
}

let activeAdhHistoryFilter = '';

const MED_ADH_PALETTE = [
  { color: 'var(--adh-seg-1)', track: 'var(--adh-track-1)' },
  { color: 'var(--adh-seg-3)', track: 'var(--adh-track-3)' },
  { color: 'var(--adh-seg-2)', track: 'var(--adh-track-2)' },
  { color: 'var(--adh-seg-4)', track: 'var(--adh-track-4)' },
  { color: 'var(--adh-seg-5)', track: 'var(--adh-track-5)' },
];

let segExpanded = false;
let segSelectedRxCode = null;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  if (sweep <= 0.1) return '';
  if (sweep >= 359.9) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
  }
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

let adhAnimTimer = null;

function triggerAdhClickAnim(rxCode = null) {
  const stage = document.querySelector('#adh-ring-host .adh-ring-stage');
  if (!stage) return;
  stage.classList.remove('click-burst');
  stage.querySelectorAll('.adh-seg-group.just-clicked').forEach(g => g.classList.remove('just-clicked'));
  void stage.offsetWidth;
  stage.classList.add('click-burst');
  if (rxCode) {
    const targetGroup = stage.querySelector(`.adh-seg-group[data-rx-code="${rxCode}"]`);
    if (targetGroup) targetGroup.classList.add('just-clicked');
  }
  clearTimeout(adhAnimTimer);
  adhAnimTimer = setTimeout(() => {
    stage.classList.remove('click-burst');
    stage.querySelectorAll('.adh-seg-group.just-clicked').forEach(g => g.classList.remove('just-clicked'));
  }, 650);
}

function setSegCollapseState() {
  const treatsEl = document.getElementById('adh-treatments-collapse');
  const phillyEl = document.getElementById('adh-philly-collapse');
  if (treatsEl) {
    treatsEl.classList.toggle('open', segExpanded);
    treatsEl.setAttribute('aria-hidden', String(!segExpanded));
  }
  if (phillyEl) {
    phillyEl.classList.toggle('open', !segExpanded);
    phillyEl.setAttribute('aria-hidden', String(segExpanded));
  }
}

export function expandSeguimientoDashboard(ev) {
  if (ev) ev.stopPropagation();
  segExpanded = true;
  segSelectedRxCode = null;
  renderAdhDashboard();
  setSegCollapseState();
  triggerAdhClickAnim();
}

export function selectSeguimientoRxArc(rxCode, ev) {
  if (ev) ev.stopPropagation();
  segExpanded = true;
  segSelectedRxCode = segSelectedRxCode === rxCode ? null : rxCode;
  renderAdhDashboard();
  setSegCollapseState();
  triggerAdhClickAnim(rxCode);
}

export function collapseSeguimientoDashboard(resetTab = false) {
  const wasOpen = segExpanded || Boolean(segSelectedRxCode);
  segExpanded = false;
  segSelectedRxCode = null;
  if (resetTab) {
    switchSeguimientoTab('adherencia');
    return;
  }
  if (!wasOpen) return;
  renderAdhDashboard();
  setSegCollapseState();
}

function getRxAdherenceStats(rx) {
  const resolvedMeds = (rx.meds || []).map(rm => {
    const activeMed = HOME_MEDS.find(m =>
      (rm.medId && m.id === rm.medId) || rm.name.toLowerCase().includes(m.nombre.toLowerCase())
    );
    const taken = activeMed ? (activeMed.tomadasMes || 0) : (rm.tomadasMes ?? 24);
    const total = activeMed ? (activeMed.totalMes || 31) : (rm.totalMes ?? 30);
    return {
      name: rm.name,
      freq: rm.freq,
      dur: rm.dur,
      medId: activeMed ? activeMed.id : null,
      tomadaHoy: activeMed ? Boolean(activeMed.tomadaHoy) : true,
      taken,
      total,
      pct: total ? Math.min(100, Math.round((taken / total) * 100)) : 0,
    };
  });
  const taken = resolvedMeds.reduce((acc, m) => acc + m.taken, 0);
  const total = resolvedMeds.reduce((acc, m) => acc + m.total, 0);
  const pct = total ? Math.min(100, Math.round((taken / total) * 100)) : 0;
  return {
    resolvedMeds,
    taken,
    total,
    pct,
    medIds: resolvedMeds.map(m => m.medId).filter(Boolean),
  };
}

function renderAdhDashboard() {
  const board = document.getElementById('adh-dashboard-board');
  if (!board) return;

  if (!document.getElementById('adh-ring-host')) {
    board.innerHTML = `
      <div id="adh-ring-host" class="adh-ring-hero"></div>

      <div id="adh-philly-collapse" class="sym-collapse ${segExpanded ? '' : 'open'}" aria-hidden="${String(segExpanded)}">
        <div class="sym-collapse-inner">
          <div class="adh-philly-wrap">
            <button type="button" class="adh-philly-prompt" onclick="expandSeguimientoDashboard(event)" aria-label="Philip: Haga clic para ver sus estadísticas de adherencia">
              <span class="philly-rig adh-philly-avatar" data-philly-mood="cheer" aria-hidden="true">
                <span class="philly-ground"></span>
                <span class="philly-sparkles">
                  <span class="philly-sp philly-sp-1"></span>
                  <span class="philly-sp philly-sp-2"></span>
                  <span class="philly-sp philly-sp-3"></span>
                </span>
                <span class="philly-actor">
                  <img src="assets/img/philly/legs.png" alt="" class="philly-layer philly-legs" draggable="false" />
                  <span class="philly-torso">
                    <img src="assets/img/philly/wave-arm.png" alt="" class="philly-layer philly-wave-arm" draggable="false" />
                    <img src="assets/img/philly/side-arm.png" alt="" class="philly-layer philly-side-arm" draggable="false" />
                    <img src="assets/img/philly/body.png" alt="" class="philly-layer philly-body" draggable="false" />
                    <span class="philly-ticks">
                      <img src="assets/img/philly/tick-1.png" alt="" class="philly-layer philly-tick philly-tick-1" draggable="false" />
                      <img src="assets/img/philly/tick-2.png" alt="" class="philly-layer philly-tick philly-tick-2" draggable="false" />
                      <img src="assets/img/philly/tick-3.png" alt="" class="philly-layer philly-tick philly-tick-3" draggable="false" />
                    </span>
                  </span>
                </span>
              </span>
              <span class="adh-philly-bubble">
                <strong>Philip</strong>
                <span>Haga clic para ver sus estadísticas de adherencia</span>
              </span>
            </button>
          </div>
        </div>
      </div>

      <div id="adh-treatments-collapse" class="sym-collapse ${segExpanded ? 'open' : ''}" aria-hidden="${String(!segExpanded)}">
        <div class="sym-collapse-inner">
          <div id="adh-treatments-body" class="adh-expanded-wrap"></div>
        </div>
      </div>
    `;
  }

  const ringHost = document.getElementById('adh-ring-host');
  const treatsBody = document.getElementById('adh-treatments-body');
  if (!ringHost || !treatsBody) return;

  const rxEntries = RX_DATA.map((rx, idx) => ({
    rx,
    idx,
    pal: MED_ADH_PALETTE[idx % MED_ADH_PALETTE.length],
    stats: getRxAdherenceStats(rx),
  }));

  const totalTaken = rxEntries.reduce((acc, e) => acc + e.stats.taken, 0);
  const totalScheduled = rxEntries.reduce((acc, e) => acc + e.stats.total, 0);
  const globalPct = totalScheduled ? Math.round((totalTaken / totalScheduled) * 100) : 0;

  const cx = 160;
  const cy = 160;
  const R = 120;
  let cursor = 0;

  const rxIconSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>';
  const segments = [];
  const cards = [];

  rxEntries.forEach(({ rx, pal, stats }) => {
    const { taken, total, pct, resolvedMeds } = stats;
    const takenDeg = totalScheduled ? (taken / totalScheduled) * 360 : 0;
    const startAngle = cursor;
    const endAngle = startAngle + takenDeg;
    cursor = endAngle;

    const fillPath = describeArc(cx, cy, R, startAngle, endAngle);
    const isSel = segSelectedRxCode === rx.code;
    const isDimmed = Boolean(segSelectedRxCode) && !isSel;

    segments.push({
      rx,
      pal,
      taken,
      total,
      pct,
      fillPath,
      isSel,
      isDimmed,
    });

    if (!segSelectedRxCode || isSel) {
      const medsRowsHtml = resolvedMeds.map(rm => {
        const medAction = rm.medId
          ? (rm.tomadaHoy
            ? '<span class="adh-card-done">Al día hoy</span>'
            : `<button type="button" class="adh-card-btn" style="color:${pal.color};border-color:${pal.track};" onclick="toggleMedTaken('${rm.medId}')">Confirmar toma</button>`)
          : '<span class="pill pill-info">En curso</span>';
        return `
          <div class="adh-rx-med-row">
            <div class="adh-rx-med-info">
              <strong>${rm.name}</strong>
              <span>${rm.freq} · ${rm.taken}/${rm.total} dosis (${rm.pct}%)</span>
            </div>
            ${medAction}
          </div>
        `;
      }).join('');

      cards.push(`
        <div class="adh-treat-card ${isSel ? 'highlighted' : ''}" style="--card-idx:${cards.length};">
          <div class="adh-card-icon" style="color:${pal.color};background:${pal.track};">
            ${rxIconSvg}
          </div>
          <div class="adh-card-body">
            <div class="adh-card-top">
              <div>
                <div class="adh-card-name">${rx.title || rx.code}</div>
                <div class="adh-card-sub">${rx.doc} · ${rx.sub}</div>
              </div>
              <div class="adh-card-score">
                <strong>${pct}%</strong>
                <span>${taken} de ${total}</span>
              </div>
            </div>
            <div class="adh-bar-track" style="background:${pal.track};">
              <div class="adh-bar-fill" style="width:${pct}%;background:${pal.color};"></div>
            </div>
            <div class="adh-card-rxs">
              <span class="pill pill-info">${rx.code}</span>
              <span class="pill ${rx.tone || 'pill-ok'}">${rx.status}</span>
            </div>
            <div class="adh-rx-meds">${medsRowsHtml}</div>
            <div class="adh-card-foot">
              <span class="adh-card-legend-dot"><i style="background:${pal.color};"></i>${resolvedMeds.length} ${resolvedMeds.length === 1 ? 'medicamento prescrito' : 'medicamentos prescritos'}</span>
            </div>
          </div>
        </div>
      `);
    }
  });

  const rxKeys = RX_DATA.map(r => r.code).join(',');
  const existingSvg = document.getElementById('adh-multi-svg');
  if (!existingSvg || existingSvg.dataset.rxKeys !== rxKeys) {
    const arcsHtml = segments.map((s, idx) => `
      <g class="adh-seg-group ${s.isSel ? 'selected' : ''} ${s.isDimmed ? 'dimmed' : ''}" data-rx-code="${s.rx.code}" style="--seg-delay:${idx * 180}ms;cursor:pointer;" onclick="selectSeguimientoRxArc('${s.rx.code}', event)">
        <title>${s.rx.title || s.rx.code} (${s.rx.code}): ${s.pct}% (${s.taken}/${s.total})</title>
        <path class="adh-seg-fill" pathLength="100" d="${s.fillPath}" style="stroke:${s.pal.color};" />
      </g>
    `).join('');

    ringHost.innerHTML = `
      <div class="adh-ring-stage ${segExpanded ? '' : 'is-pulsing'}" onclick="expandSeguimientoDashboard(event)" role="button" tabindex="0" aria-label="Adherencia global ${globalPct}%. Haga clic para ver sus estadísticas de adherencia" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();expandSeguimientoDashboard(event);}">
        <span class="adh-click-ripple" aria-hidden="true"></span>
        <svg id="adh-multi-svg" class="adh-multi-svg" data-rx-keys="${rxKeys}" data-target-pct="${globalPct}" viewBox="0 0 320 320" role="img" aria-label="Gráfica circular de adherencia ${globalPct}%">
          <circle class="adh-base-ring" pathLength="100" cx="${cx}" cy="${cy}" r="${R}" />
          ${arcsHtml}
        </svg>
        <div class="adh-hero-center">
          <div class="adh-hero-pct">${globalPct}%</div>
          <div class="adh-hero-pill">
            <span>Adherencia global</span>
            <small>${totalTaken}/${totalScheduled} dosis</small>
          </div>
        </div>
      </div>
    `;
  } else {
    const stage = ringHost.querySelector('.adh-ring-stage');
    if (stage) {
      stage.classList.toggle('is-pulsing', !segExpanded);
      stage.setAttribute('aria-label', `Adherencia global ${globalPct}%. Haga clic para ver sus estadísticas de adherencia`);
    }
    const pctEl = ringHost.querySelector('.adh-hero-pct');
    if (pctEl) pctEl.textContent = `${globalPct}%`;
    const pillEl = ringHost.querySelector('.adh-hero-pill small');
    if (pillEl) pillEl.textContent = `${totalTaken}/${totalScheduled} dosis`;
    existingSvg.setAttribute('aria-label', `Gráfica circular de adherencia ${globalPct}%`);
    existingSvg.dataset.targetPct = String(globalPct);

    segments.forEach(s => {
      const grp = existingSvg.querySelector(`.adh-seg-group[data-rx-code="${s.rx.code}"]`);
      if (!grp) return;
      grp.classList.toggle('selected', s.isSel);
      grp.classList.toggle('dimmed', s.isDimmed);
      const titleEl = grp.querySelector('title');
      if (titleEl) titleEl.textContent = `${s.rx.title || s.rx.code} (${s.rx.code}): ${s.pct}% (${s.taken}/${s.total})`;
      const fillEl = grp.querySelector('.adh-seg-fill');
      if (fillEl) {
        fillEl.setAttribute('d', s.fillPath);
      }
    });
  }

  const selectedRx = segSelectedRxCode ? RX_DATA.find(r => r.code === segSelectedRxCode) : null;
  const overviewTitle = selectedRx
    ? `Tratamiento · ${selectedRx.title || selectedRx.code}`
    : 'Tratamientos por prescripción';
  const overviewRight = selectedRx
    ? `<button type="button" class="seg-clear-filter-btn" onclick="expandSeguimientoDashboard(event)">Ver todas (${RX_DATA.length})</button>`
    : `<span class="list-row-sub">${RX_DATA.length} prescripciones activas</span>`;

  treatsBody.innerHTML = `
    <div class="adh-overview-head">
      <h2>${overviewTitle}</h2>
      ${overviewRight}
    </div>
    <div class="adh-treat-cards">${cards.join('')}</div>

    <div class="card adh-uncertain-card" style="margin-top:1rem;">
      <div class="card-head">
        <div>
          <h2 style="margin:0;">Dosis sin confirmar · ¿Olvidaste registrar?</h2>
          <div class="list-row-sub">Indica si tomaste estas dosis o si no estás seguro.</div>
        </div>
        <span class="pill pill-warn" id="adh-uncertain-badge"></span>
      </div>
      <div id="adh-uncertain-list" class="adh-uncertain-list"></div>
    </div>
  `;

  setSegCollapseState();
  renderUncertainDoses();
}

function renderUncertainDoses() {
  const listEl = document.getElementById('adh-uncertain-list');
  const badgeEl = document.getElementById('adh-uncertain-badge');
  if (!listEl) return;

  const selectedRx = segSelectedRxCode ? RX_DATA.find(r => r.code === segSelectedRxCode) : null;
  const allowedMedIds = selectedRx ? getRxAdherenceStats(selectedRx).medIds : null;
  const visible = allowedMedIds
    ? UNCERTAIN_DOSES.filter(u => allowedMedIds.includes(u.medId))
    : UNCERTAIN_DOSES;

  if (badgeEl) {
    const n = visible.length;
    badgeEl.textContent = n ? `${n} por aclarar` : 'Al día';
    badgeEl.className = `pill ${n ? 'pill-warn' : 'pill-ok'}`;
  }

  if (!visible.length) {
    listEl.innerHTML = '<div class="seg-sym-empty">Todo al día: no tienes dosis con incertidumbre pendiente por confirmar.</div>';
    return;
  }

  listEl.innerHTML = visible.map(item => `
    <div class="adh-uncertain-row">
      <div class="adh-uncertain-info">
        <div class="adh-uncertain-title">${item.med} <span class="pill pill-neutral" style="margin-left:0.35rem;">${item.when}</span></div>
        <div class="list-row-sub">${item.note} · ¿Te la tomaste o no estás seguro?</div>
      </div>
      <div class="adh-uncertain-actions">
        <button type="button" class="btn btn-teal btn-sm" onclick="resolveUncertainDose('${item.id}', 'Tomada')">Sí, la tomé</button>
        <button type="button" class="btn btn-sm" onclick="resolveUncertainDose('${item.id}', 'No tomada')">No la tomé</button>
        <button type="button" class="btn btn-sm adh-unsure-btn" onclick="resolveUncertainDose('${item.id}', 'Incertidumbre')">No sé</button>
      </div>
    </div>
  `).join('');
}

export function resolveUncertainDose(id, status) {
  const idx = UNCERTAIN_DOSES.findIndex(u => u.id === id);
  if (idx === -1) return;
  const item = UNCERTAIN_DOSES[idx];
  UNCERTAIN_DOSES.splice(idx, 1);

  if (status === 'Tomada' && item.medId) {
    const med = HOME_MEDS.find(m => m.id === item.medId);
    if (med) {
      med.tomadasMes = Math.min(med.totalMes || 31, (med.tomadasMes || 0) + 1);
      if (item.when.startsWith('Hoy')) med.tomadaHoy = true;
    }
  }

  const tone = status === 'Tomada' ? 'pill-ok' : (status === 'Incertidumbre' ? 'pill-warn' : 'pill-err');
  ADH_HISTORY.unshift({
    when: item.when,
    med: item.med,
    status,
    tone,
  });

  renderAdherencia();
  if (window.renderHomeMeds) window.renderHomeMeds();
}

export function setAdhHistoryFilter(status) {
  activeAdhHistoryFilter = status || '';
  renderAdherencia();
}

export function renderAdherencia() {
  renderAdhDashboard();
  renderUncertainDoses();

  const totalTaken = ADH_HISTORY.filter(h => h.status === 'Tomada').length;
  const totalUnc = ADH_HISTORY.filter(h => h.status === 'Incertidumbre').length;
  const totalMissed = ADH_HISTORY.filter(h => h.status === 'No tomada').length;

  const filtersEl = document.getElementById('adh-history-filters');
  if (filtersEl) {
    const opts = [
      { label: 'Todas', val: '', n: ADH_HISTORY.length },
      { label: 'Tomada', val: 'Tomada', n: totalTaken },
      { label: 'Incertidumbre', val: 'Incertidumbre', n: totalUnc },
      { label: 'No tomada', val: 'No tomada', n: totalMissed },
    ];
    filtersEl.innerHTML = opts.map(o => `
      <button type="button" class="seg-zone-pill ${activeAdhHistoryFilter === o.val ? 'active' : ''}" onclick="setAdhHistoryFilter('${o.val}')">
        <span>${o.label}</span>
        <span class="seg-pill-count">${o.n}</span>
      </button>
    `).join('');
  }

  const listEl = document.getElementById('adh-list');
  if (!listEl) return;
  const items = ADH_HISTORY.filter(h => !activeAdhHistoryFilter || h.status === activeAdhHistoryFilter);
  if (!items.length) {
    listEl.innerHTML = `
      <div class="seg-sym-empty">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="9" y1="12" x2="15" y2="12"/></svg>
        <span>No hay registros en esta categoría.</span>
      </div>`;
    return;
  }

  listEl.innerHTML = items.map(h => {
    const isTaken = h.status === 'Tomada';
    const isUnc = h.status === 'Incertidumbre';
    const stateCls = isTaken ? 'is-taken' : (isUnc ? 'is-unc' : 'is-missed');
    const icoSvg = isTaken
      ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
      : (isUnc
        ? '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
        : '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="7" y1="12" x2="17" y2="12"/></svg>');
    const pillCls = isTaken ? 'hist-pill-taken' : 'hist-pill-muted';
    return `
      <article class="hist-item ${stateCls}">
        <span class="hist-item-ico ${stateCls}" aria-hidden="true">${icoSvg}</span>
        <div class="hist-item-body">
          <div class="hist-item-med">${h.med}</div>
          <div class="hist-item-when">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
            <span>${h.when}</span>
          </div>
        </div>
        <span class="hist-status-pill ${pillCls}">${h.status}</span>
      </article>`;
  }).join('');
}

export function registrarToma(estado) {
  const hora = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  const tone = estado === 'Tomada' ? 'pill-ok' : (estado === 'Incertidumbre' ? 'pill-warn' : 'pill-err');
  if (estado === 'Tomada') {
    const met = HOME_MEDS.find(m => m.id === 'metformina');
    if (met) {
      met.tomadasMes = Math.min(met.totalMes || 31, (met.tomadasMes || 0) + 1);
      met.tomadaHoy = true;
    }
  }
  ADH_HISTORY.unshift({
    when: `Hoy · ${hora}`,
    med: 'Metformina 850 mg',
    status: estado,
    tone,
  });
  renderAdherencia();
  if (window.renderHomeMeds) window.renderHomeMeds();
}

let activeSymptomZoneFilter = '';
let adhIntroTimer = null;
let adhCountRaf = null;

export function playSeguimientoChartIntro() {
  const stage = document.querySelector('#adh-ring-host .adh-ring-stage');
  const svg = document.getElementById('adh-multi-svg');
  const pctEl = document.querySelector('#adh-ring-host .adh-hero-pct');
  if (!stage || !svg) return;

  if (adhIntroTimer) {
    clearTimeout(adhIntroTimer);
    adhIntroTimer = null;
  }
  if (adhCountRaf) {
    cancelAnimationFrame(adhCountRaf);
    adhCountRaf = null;
  }

  const targetPct = Math.max(0, Math.min(100, Number(svg.dataset.targetPct || 0)));
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) {
    if (pctEl) pctEl.textContent = `${targetPct}%`;
    return;
  }

  stage.classList.remove('is-entering');
  void stage.offsetWidth;
  stage.classList.add('is-entering');

  const segCount = svg.querySelectorAll('.adh-seg-group').length;
  const durationMs = 1550 + Math.max(0, segCount - 1) * 180;

  if (pctEl) {
    const countDuration = 1400;
    const start = performance.now();
    pctEl.textContent = '0%';
    const step = (now) => {
      const t = Math.min(1, (now - start) / countDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      pctEl.textContent = `${Math.round(targetPct * eased)}%`;
      if (t < 1) {
        adhCountRaf = requestAnimationFrame(step);
      } else {
        pctEl.textContent = `${targetPct}%`;
        adhCountRaf = null;
      }
    };
    adhCountRaf = requestAnimationFrame(step);
  }

  adhIntroTimer = setTimeout(() => {
    stage.classList.remove('is-entering');
    adhIntroTimer = null;
  }, durationMs + 120);
}

export function switchSeguimientoTab(tab) {
  const valid = ['adherencia', 'historial', 'sintomas'];
  const target = valid.includes(tab) ? tab : 'adherencia';
  valid.forEach(t => {
    document.getElementById(`stab-btn-${t}`)?.classList.toggle('active', target === t);
    document.getElementById(`stab-panel-${t}`)?.classList.toggle('hidden', target !== t);
  });
  if (target === 'sintomas') renderSeguimientoSintomas();
  if (target === 'adherencia' || target === 'historial') renderAdherencia();
  if (target === 'adherencia') playSeguimientoChartIntro();
  if (window.setPhillyMood) {
    const mood = target === 'sintomas' ? 'empathy' : (target === 'historial' ? 'reading' : 'cheer');
    window.setPhillyMood(mood);
  }
}

export function setSymptomZoneFilter(zone) {
  activeSymptomZoneFilter = zone || '';
  renderSeguimientoSintomas();
}

export function deleteSymptomEntry(id) {
  const idx = PERSONAL_SYMPTOMS.findIndex(item => item.id === id);
  if (idx === -1) return;
  PERSONAL_SYMPTOMS.splice(idx, 1);
  persistPersonalSymptoms();
  renderSeguimientoSintomas();
}

export function renderSeguimientoSintomas() {
  const listEl = document.getElementById('seg-sym-list');
  const filtersEl = document.getElementById('seg-sym-zone-filters');
  if (!listEl) return;

  if (filtersEl) {
    const zones = ['Todas', ...new Set(PERSONAL_SYMPTOMS.map(s => s.zona).filter(Boolean))];
    filtersEl.innerHTML = zones.map(z => {
      const val = z === 'Todas' ? '' : z;
      const isAct = activeSymptomZoneFilter === val;
      return `<button type="button" class="seg-zone-pill ${isAct ? 'active' : ''}" onclick="setSymptomZoneFilter('${val.replace(/'/g, "\\'")}')"><span>${z}</span></button>`;
    }).join('');
  }

  const q = (document.getElementById('seg-sym-search')?.value || '').trim().toLowerCase();
  const filtered = PERSONAL_SYMPTOMS.filter(entry => {
    if (activeSymptomZoneFilter && entry.zona !== activeSymptomZoneFilter) return false;
    if (!q) return true;
    return [entry.zona, ...(entry.sintomas || []), entry.detalle, entry.medicamento, entry.fecha]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  if (!filtered.length) {
    listEl.innerHTML = `
      <div class="seg-sym-empty">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <span>No hay síntomas registrados para este filtro.</span>
        <button type="button" class="btn btn-sm" onclick="selectPlusAction('symptom')">Registrar síntoma</button>
      </div>`;
    return;
  }

  listEl.innerHTML = filtered.map(entry => {
    const tags = (entry.sintomas || []).map(s => `<span class="seg-sym-tag">${s}</span>`).join('');
    const medsList = Array.isArray(entry.medicamentos) && entry.medicamentos.length
      ? entry.medicamentos
      : (entry.medicamento ? String(entry.medicamento).split(',').map(m => m.trim()).filter(Boolean) : []);
    const medBadge = medsList.length
      ? `<span class="seg-med-label">Síntoma después de tomar:</span>` +
        medsList.map(m => `<span class="seg-med-chip is-linked"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 20.5L3.5 13.5a4.95 4.95 0 1 1 7-7l7 7a4.95 4.95 0 0 1-7 7z"/><line x1="8.5" y1="8.5" x2="15.5" y2="15.5"/></svg><span>${m}</span></span>`).join('')
      : '<span class="seg-med-chip is-none">Sin medicamento asociado</span>';
    const photoHtml = entry.fotoDataUrl
      ? `<div class="seg-sym-photo"><img src="${entry.fotoDataUrl}" alt="Evidencia en ${entry.zona}" /><span>${entry.fotoNombre || 'Evidencia fotográfica'}</span></div>`
      : (entry.fotoNombre ? `<div class="list-row-sub">Foto adjunta: ${entry.fotoNombre}</div>` : '');

    return `
      <article class="seg-sym-entry">
        <div class="seg-sym-body">
          <div class="seg-sym-top">
            <div class="seg-sym-meta">
              <span class="seg-zone-badge">${entry.zona}</span>
              <span class="seg-sym-time">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>
                <span>${entry.fecha} · ${entry.hora}</span>
              </span>
            </div>
            <button type="button" class="seg-del-btn" title="Eliminar registro" aria-label="Eliminar registro" onclick="deleteSymptomEntry('${entry.id}')">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <div class="seg-sym-tags">${tags}</div>
          ${entry.detalle ? `<p class="seg-sym-desc">${entry.detalle}</p>` : ''}
          <div class="seg-sym-tags">${medBadge}</div>
          ${photoHtml}
        </div>
      </article>
    `;
  }).join('');
}

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderPerfil() {
  const host = document.getElementById('perfil-content');
  if (!host) return;
  const p = PATIENT_PROFILE;
  const eps = p.eps || {};

  const renderRows = (rows) => rows.map(([label, value, isBadge]) => `
    <div class="perfil-kv-row">
      <span class="perfil-kv-lbl">${label}</span>
      <span class="perfil-kv-val">${isBadge ? `<span class="perfil-state-pill">${value}</span>` : value}</span>
    </div>
  `).join('');

  host.innerHTML = `
    <div class="clin-hero">
      <div class="clin-hero-top">
        <div class="clin-hero-brand">
          <span class="avatar perfil-hero-avatar">${p.avatar}</span>
          <div>
            <div class="perfil-hero-title">
              <h1 class="clin-hero-title">${p.nombre}</h1>
              <span class="clin-hero-pill">${eps.entidad}</span>
            </div>
            <div class="clin-hero-sub">${p.documento} · ${p.edad} · Grupo ${p.grupoSanguineo} · ${p.ciudad}</div>
          </div>
        </div>
        <button type="button" class="cfg-hero-link" onclick="exportGeneralInfo()">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Exportar PDF</span>
        </button>
      </div>
    </div>

    <div id="perfil-export-note" class="perfil-export-note hidden"></div>

    <div class="perfil-grid">
      <article class="perfil-card">
        <div class="perfil-card-head">
          <div class="perfil-head-left">
            <span class="perfil-head-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </span>
            <h2>Información personal</h2>
          </div>
          <span class="perfil-tag-pill">Verificada</span>
        </div>
        <div class="perfil-kv-list">
          ${renderRows([
            ['Nombre completo', p.nombre],
            ['Documento', p.documento],
            ['Nacimiento / Edad', `${p.fechaNacimiento} (${p.edad})`],
            ['Grupo sanguíneo', p.grupoSanguineo],
            ['Teléfono', p.telefono],
            ['Correo electrónico', p.correo],
            ['Dirección', `${p.direccion} · ${p.ciudad}`],
            ['Contacto de emergencia', p.contactoEmergencia],
          ])}
        </div>
      </article>

      <article class="perfil-card">
        <div class="perfil-card-head">
          <div class="perfil-head-left">
            <span class="perfil-head-ico is-teal" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </span>
            <h2>EPS y cobertura</h2>
          </div>
          <span class="perfil-state-pill">${eps.estado}</span>
        </div>
        <div class="perfil-kv-list">
          ${renderRows([
            ['EPS / Aseguradora', eps.entidad],
            ['Régimen', eps.regimen],
            ['Estado de afiliación', eps.estado, true],
            ['IPS primaria', eps.ipsPrimaria],
            ['N.° de afiliación', eps.numeroAfiliacion],
            ['Médico tratante', eps.medicoCabecera],
            ['Plan / Categoría', eps.categoria],
            ['Última sincronización', eps.ultimaSincronizacion],
          ])}
        </div>
      </article>
    </div>
  `;
}

export function exportGeneralInfo() {
  const p = PATIENT_PROFILE;
  const eps = p.eps || {};
  const generatedAt = new Date().toLocaleString('es-CO');

  const rxItemsHtml = RX_DATA.map(rx => {
    const st = getRxAdherenceStats(rx);
    return `<li><strong>${escapeHtml(rx.code)}</strong> — ${escapeHtml(rx.doc)} (${escapeHtml(rx.status)} · Adherencia ${st.pct}%): ${rx.meds.map(m => escapeHtml(m.name)).join(', ')}</li>`;
  }).join('');

  const citasHtml = CITAS_DATA.map(c =>
    `<li><strong>${escapeHtml(c.date)}</strong> · ${escapeHtml(c.title)} (${escapeHtml(c.status)}) — ${escapeHtml(c.sub)}</li>`
  ).join('');

  const adhHtml = ADH_HISTORY.map(a =>
    `<li>${escapeHtml(a.when)} · ${escapeHtml(a.med)}: <strong>${escapeHtml(a.status)}</strong></li>`
  ).join('');

  const symHtml = PERSONAL_SYMPTOMS.map(s =>
    `<li>${escapeHtml(s.fecha)} ${escapeHtml(s.hora)} [${escapeHtml(s.zona)}] ${(s.sintomas || []).map(escapeHtml).join(', ')}${s.medicamento ? ` · Post: ${escapeHtml(s.medicamento)}` : ''}${s.detalle ? ` — ${escapeHtml(s.detalle)}` : ''}</li>`
  ).join('') || '<li>Sin síntomas registrados.</li>';

  const docsHtml = [
    ...DOCS_DATA.map(d => `<li>${escapeHtml(d.title)} (${escapeHtml(d.tipo)}) — ${escapeHtml(d.sub)}</li>`),
    ...LABS_DATA.map(l => `<li>Laboratorio: ${escapeHtml(l.title)} — ${escapeHtml(l.sub)}</li>`),
  ].join('');

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>MedFiles — Resumen General (${escapeHtml(p.nombre)})</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body { font-family: 'IBM Plex Sans', Arial, sans-serif; color: #071A3D; margin: 0; font-size: 12px; line-height: 1.45; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0b448e; padding-bottom: 10px; margin-bottom: 16px; }
    h1 { margin: 0; font-size: 20px; color: #0b448e; }
    .sub { color: #475569; font-size: 11px; margin-top: 3px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
    .box { border: 1px solid #cbd5e1; border-radius: 10px; padding: 11px 13px; break-inside: avoid; }
    h2 { margin: 0 0 8px; font-size: 13px; color: #0b448e; text-transform: uppercase; letter-spacing: 0.04em; }
    .kv { display: flex; justify-content: space-between; gap: 10px; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
    .kv:last-child { border-bottom: none; }
    .kv span { color: #64748b; }
    .kv strong { text-align: right; }
    ul { margin: 0; padding-left: 18px; }
    li { margin-bottom: 4px; }
    .sec { margin-bottom: 12px; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>MedFiles · Resumen General de Salud</h1>
      <div class="sub">Paciente: ${escapeHtml(p.nombre)} · ${escapeHtml(p.documento)} · ${escapeHtml(eps.entidad)}</div>
    </div>
    <div class="sub">Generado: ${escapeHtml(generatedAt)}</div>
  </header>

  <div class="grid">
    <section class="box">
      <h2>Información personal</h2>
      <div class="kv"><span>Nombre</span><strong>${escapeHtml(p.nombre)}</strong></div>
      <div class="kv"><span>Documento</span><strong>${escapeHtml(p.documento)}</strong></div>
      <div class="kv"><span>Nacimiento / Edad</span><strong>${escapeHtml(p.fechaNacimiento)} (${escapeHtml(p.edad)})</strong></div>
      <div class="kv"><span>Grupo sanguíneo</span><strong>${escapeHtml(p.grupoSanguineo)}</strong></div>
      <div class="kv"><span>Teléfono</span><strong>${escapeHtml(p.telefono)}</strong></div>
      <div class="kv"><span>Correo</span><strong>${escapeHtml(p.correo)}</strong></div>
      <div class="kv"><span>Dirección</span><strong>${escapeHtml(p.direccion)} · ${escapeHtml(p.ciudad)}</strong></div>
      <div class="kv"><span>Emergencia</span><strong>${escapeHtml(p.contactoEmergencia)}</strong></div>
    </section>

    <section class="box">
      <h2>EPS y cobertura</h2>
      <div class="kv"><span>EPS</span><strong>${escapeHtml(eps.entidad)}</strong></div>
      <div class="kv"><span>Régimen</span><strong>${escapeHtml(eps.regimen)}</strong></div>
      <div class="kv"><span>Estado</span><strong>${escapeHtml(eps.estado)}</strong></div>
      <div class="kv"><span>IPS primaria</span><strong>${escapeHtml(eps.ipsPrimaria)}</strong></div>
      <div class="kv"><span>Afiliación</span><strong>${escapeHtml(eps.numeroAfiliacion)}</strong></div>
      <div class="kv"><span>Médico tratante</span><strong>${escapeHtml(eps.medicoCabecera)}</strong></div>
      <div class="kv"><span>Plan</span><strong>${escapeHtml(eps.categoria)}</strong></div>
    </section>
  </div>

  <section class="box sec">
    <h2>Prescripciones y adherencia</h2>
    <ul>${rxItemsHtml}</ul>
  </section>

  <section class="box sec">
    <h2>Citas médicas</h2>
    <ul>${citasHtml}</ul>
  </section>

  <section class="box sec">
    <h2>Historial reciente de adherencia</h2>
    <ul>${adhHtml}</ul>
  </section>

  <section class="box sec">
    <h2>Síntomas registrados</h2>
    <ul>${symHtml}</ul>
  </section>

  <section class="box sec">
    <h2>Documentos y laboratorios</h2>
    <ul>${docsHtml}</ul>
  </section>
</body>
</html>`;

  const oldFrame = document.getElementById('medfiles-pdf-frame');
  if (oldFrame) oldFrame.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'medfiles-pdf-frame';
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } catch (_) {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MedFiles_Resumen_General_${p.nombre.toLowerCase().replace(/\s+/g, '_')}.html`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, 150);

  const note = document.getElementById('perfil-export-note');
  if (note) {
    note.textContent = 'Vista PDF de resumen general lista para guardar o imprimir.';
    note.classList.remove('hidden');
    setTimeout(() => note.classList.add('hidden'), 3200);
  }
}
