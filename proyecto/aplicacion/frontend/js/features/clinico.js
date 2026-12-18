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
  ADH_HISTORY,
  UNCERTAIN_DOSES,
  PERSONAL_SYMPTOMS,
  persistPersonalSymptoms,
} from '../core/state.js';
import { buildLabSummaryHtml } from '../components/lab-summary.js';
export function renderCitas() {
  document.getElementById('citas-list').innerHTML = CITAS_DATA.map((c, idx) => `
    <div class="list-row">
      <div class="date-col">${c.date}</div>
      <div class="list-row-body">
        <div class="list-row-title">
          ${c.title}
          ${c.personal
            ? '<span class="pill pill-neutral">Elaboración propia</span>'
            : '<span class="pill pill-ok">IPS Importado</span>'}
        </div>
        <div class="list-row-sub">${c.sub}</div>
      </div>
      <span class="pill ${c.tone}">${c.status}</span>
      ${c.personal ? `<button type="button" class="icon-btn" title="Eliminar cita" onclick="deletePersonalAppt(${idx})">×</button>` : ''}
    </div>
  `).join('');
}

export function renderTratamientos() {
  document.getElementById('rx-container').innerHTML = RX_DATA.map(rx => `
    <div class="rx-card">
      <div class="rx-head">
        <div>
          <div class="rx-code">${rx.code}</div>
          <div class="rx-doc">${rx.doc}</div>
          <div class="rx-sub">${rx.sub}</div>
        </div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <span class="pill pill-ok">IPS Importado</span>
          <span class="pill ${rx.tone}">${rx.status}</span>
        </div>
      </div>
      ${rx.meds.map(m => `
        <div class="rx-med-row">
          <div><div class="rx-val">${m.name}</div></div>
          <div><div class="rx-lbl">Frequency</div><div class="rx-val">${m.freq}</div></div>
          <div><div class="rx-lbl">Duration</div><div class="rx-val">${m.dur}</div></div>
          <div><div class="rx-lbl">Dispensing</div><div class="rx-val" style="color:var(--teal)">${m.disp}</div></div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

export function renderLabs() {
  const summaryEl = document.getElementById('labs-summary-container');
  if (summaryEl) {
    summaryEl.innerHTML = buildLabSummaryHtml('labs-main-panels');
  }
  document.getElementById('labs-list').innerHTML = LABS_DATA.map(l => `
    <div class="list-row doc-row" role="button" tabindex="0" onclick="openDocViewer(0)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDocViewer(0);}">
      <span class="qc-icon teal" style="width:36px;height:36px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/></svg>
      </span>
      <div class="list-row-body">
        <div class="list-row-title">${l.title}</div>
        <div class="list-row-sub">${l.sub}</div>
      </div>
      <span class="pill pill-info doc-type-pill">Laboratorio</span>
    </div>
  `).join('');
}

export function onLabFileSelected(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const note = document.getElementById('lab-upload-note');
  note.textContent = `Archivo original preservado: ${file.name} · Pendiente de revisión`;
  note.classList.remove('hidden');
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
              <img src="assets/img/mascot.png" alt="Philip" class="adh-philly-avatar" />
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
    const arcsHtml = segments.map(s => `
      <g class="adh-seg-group ${s.isSel ? 'selected' : ''} ${s.isDimmed ? 'dimmed' : ''}" data-rx-code="${s.rx.code}" onclick="selectSeguimientoRxArc('${s.rx.code}', event)" style="cursor:pointer;">
        <title>${s.rx.title || s.rx.code} (${s.rx.code}): ${s.pct}% (${s.taken}/${s.total})</title>
        <path class="adh-seg-fill" d="${s.fillPath}" style="stroke:${s.pal.color};" />
      </g>
    `).join('');

    ringHost.innerHTML = `
      <div class="adh-ring-stage ${segExpanded ? '' : 'is-pulsing'}" onclick="expandSeguimientoDashboard(event)" role="button" tabindex="0" aria-label="Adherencia global ${globalPct}%. Haga clic para ver sus estadísticas de adherencia" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();expandSeguimientoDashboard(event);}">
        <span class="adh-click-ripple" aria-hidden="true"></span>
        <svg id="adh-multi-svg" class="adh-multi-svg" data-rx-keys="${rxKeys}" viewBox="0 0 320 320" role="img" aria-label="Gráfica circular de adherencia ${globalPct}%">
          <circle class="adh-base-ring" cx="${cx}" cy="${cy}" r="${R}" />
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

  const filtersEl = document.getElementById('adh-history-filters');
  if (filtersEl) {
    const opts = [
      { label: 'Todas', val: '' },
      { label: 'Tomada', val: 'Tomada' },
      { label: 'Incertidumbre', val: 'Incertidumbre' },
      { label: 'No tomada', val: 'No tomada' },
    ];
    filtersEl.innerHTML = opts.map(o => `
      <button type="button" class="seg-zone-pill ${activeAdhHistoryFilter === o.val ? 'active' : ''}" onclick="setAdhHistoryFilter('${o.val}')">${o.label}</button>
    `).join('');
  }

  const listEl = document.getElementById('adh-list');
  if (!listEl) return;
  const items = ADH_HISTORY.filter(h => !activeAdhHistoryFilter || h.status === activeAdhHistoryFilter);
  if (!items.length) {
    listEl.innerHTML = '<div class="seg-sym-empty">No hay registros en esta categoría.</div>';
    return;
  }

  listEl.innerHTML = items.map(h => `
    <div class="list-row">
      <div class="list-row-body">
        <div class="list-row-title">${h.when}</div>
        <div class="list-row-sub">${h.med}</div>
      </div>
      <span class="pill ${h.tone}">${h.status}</span>
    </div>
  `).join('');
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

export function switchSeguimientoTab(tab) {
  const valid = ['adherencia', 'historial', 'sintomas'];
  const target = valid.includes(tab) ? tab : 'adherencia';
  valid.forEach(t => {
    document.getElementById(`stab-btn-${t}`)?.classList.toggle('active', target === t);
    document.getElementById(`stab-panel-${t}`)?.classList.toggle('hidden', target !== t);
  });
  if (target === 'sintomas') renderSeguimientoSintomas();
  if (target === 'adherencia' || target === 'historial') renderAdherencia();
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
      return `<button type="button" class="seg-zone-pill ${isAct ? 'active' : ''}" onclick="setSymptomZoneFilter('${val.replace(/'/g, "\\'")}')">${z}</button>`;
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
    listEl.innerHTML = '<div class="seg-sym-empty">No hay síntomas registrados para este filtro.</div>';
    return;
  }

  listEl.innerHTML = filtered.map(entry => {
    const iconUrl = entry.icon || 'assets/icons/svg/outline/body/body.svg';
    const tags = (entry.sintomas || []).map(s => `<span class="seg-sym-tag">${s}</span>`).join('');
    const medBadge = entry.medicamento
      ? `<span class="pill pill-warn">Asociado a: ${entry.medicamento}</span>`
      : '<span class="pill pill-neutral">Sin medicamento asociado</span>';
    const photoHtml = entry.fotoDataUrl
      ? `<div class="seg-sym-photo"><img src="${entry.fotoDataUrl}" alt="Evidencia en ${entry.zona}" /><span>${entry.fotoNombre || 'Evidencia fotográfica'}</span></div>`
      : (entry.fotoNombre ? `<div class="list-row-sub">Foto adjunta: ${entry.fotoNombre}</div>` : '');

    return `
      <article class="seg-sym-entry">
        <div class="seg-sym-icon">
          <span class="hi-icon" style="--hi-url: url('${iconUrl}')"></span>
        </div>
        <div class="seg-sym-body">
          <div class="seg-sym-top">
            <div class="seg-sym-meta">
              <span class="pill pill-info">${entry.zona}</span>
              <span class="list-row-sub">${entry.fecha} · ${entry.hora}</span>
            </div>
            <button type="button" class="seg-del-btn" title="Eliminar registro" aria-label="Eliminar registro" onclick="deleteSymptomEntry('${entry.id}')">×</button>
          </div>
          <div class="seg-sym-tags">${tags}</div>
          ${entry.detalle ? `<p class="seg-sym-desc">${entry.detalle}</p>` : ''}
          <div>${medBadge}</div>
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
      <span class="perfil-kv-val">${isBadge ? `<span class="pill pill-ok">${value}</span>` : value}</span>
    </div>
  `).join('');

  host.innerHTML = `
    <div class="card perfil-hero">
      <div class="perfil-hero-left">
        <span class="avatar perfil-hero-avatar">${p.avatar}</span>
        <div class="perfil-hero-meta">
          <div class="perfil-hero-title">
            <h2>${p.nombre}</h2>
            <span class="pill pill-ok">${eps.entidad}</span>
          </div>
          <div class="list-row-sub">${p.documento} · ${p.edad} · Grupo ${p.grupoSanguineo} · ${p.ciudad}</div>
        </div>
      </div>
      <button type="button" class="btn btn-teal btn-sm" onclick="exportGeneralInfo()">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Exportar PDF resumen
      </button>
    </div>

    <div class="perfil-grid">
      <div class="card">
        <div class="card-head">
          <h2>Información personal</h2>
          <span class="pill pill-neutral">Verificada</span>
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
      </div>

      <div class="card">
        <div class="card-head">
          <h2>EPS y cobertura</h2>
          <span class="pill pill-ok">${eps.estado}</span>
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
      </div>
    </div>

    <div class="card perfil-export-card">
      <div class="list-row" style="padding:0; border-bottom:none;">
        <div class="list-row-body">
          <div class="list-row-title">Resumen general en PDF</div>
          <div class="list-row-sub">Genera un documento PDF con tu información personal, afiliación EPS, prescripciones activas, citas, adherencia y síntomas.</div>
          <div id="perfil-export-note" class="field-hint hidden" style="color:var(--teal);margin-top:0.35rem;"></div>
        </div>
        <button type="button" class="btn btn-teal" onclick="exportGeneralInfo()">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          Exportar PDF
        </button>
      </div>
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
