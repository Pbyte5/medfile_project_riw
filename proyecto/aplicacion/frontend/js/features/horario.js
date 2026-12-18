/* Vista Horario / Calendario mensual de citas */
import { state, CITAS_DATA, WEEK_DAYS, HOME_MEDS, MED_FORM_SVG, MONTHS_ES, MONTHS_SHORT_ES } from '../core/state.js';
export function switchHorarioTab(tab) {
  const prevTab = state.activeHorarioTab;
  state.activeHorarioTab = tab === 'calendario' ? 'calendario' : 'horario';
  const btnH = document.getElementById('htab-btn-horario');
  const btnC = document.getElementById('htab-btn-calendario');
  const panH = document.getElementById('htab-panel-horario');
  const panC = document.getElementById('htab-panel-calendario');
  const hint = document.getElementById('horario-month-hint');

  if (btnH) btnH.classList.toggle('active', state.activeHorarioTab === 'horario');
  if (btnC) btnC.classList.toggle('active', state.activeHorarioTab === 'calendario');
  if (panH) panH.classList.toggle('hidden', state.activeHorarioTab !== 'horario');
  if (panC) panC.classList.toggle('hidden', state.activeHorarioTab !== 'calendario');
  if (hint) hint.classList.toggle('hidden', state.activeHorarioTab === 'calendario');

  const activePanel = state.activeHorarioTab === 'calendario' ? panC : panH;
  if (activePanel && prevTab !== state.activeHorarioTab) {
    activePanel.classList.remove('htab-enter-left', 'htab-enter-right');
    void activePanel.offsetWidth;
    activePanel.classList.add(state.activeHorarioTab === 'calendario' ? 'htab-enter-right' : 'htab-enter-left');
  }

  if (state.activeHorarioTab === 'calendario') {
    renderMonthlyCalendar();
  } else {
    requestAnimationFrame(updateHorarioIndicator);
  }
}

export function changeCalendarMonth(delta) {
  state.calViewMonth += delta;
  if (state.calViewMonth < 0) {
    state.calViewMonth = 11;
    state.calViewYear -= 1;
  } else if (state.calViewMonth > 11) {
    state.calViewMonth = 0;
    state.calViewYear += 1;
  }
  renderMonthlyCalendar();
}

export function toIsoDate(y, m, d) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function selectCalendarDay(iso) {
  state.calSelectedIso = iso;
  const [y, m] = iso.split('-').map(Number);
  if (y && m) {
    state.calViewYear = y;
    state.calViewMonth = m - 1;
  }
  const statusEl = document.getElementById('cal-assign-status');
  if (statusEl) statusEl.className = 'status-box';
  renderMonthlyCalendar();
}

export function renderMonthlyCalendar() {
  const lbl = document.getElementById('cal-month-label');
  const grid = document.getElementById('cal-month-grid');
  if (!grid) return;
  if (lbl) lbl.textContent = `${MONTHS_ES[state.calViewMonth]} ${state.calViewYear}`;

  const firstDay = new Date(state.calViewYear, state.calViewMonth, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Lunes = 0
  const daysInMonth = new Date(state.calViewYear, state.calViewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(state.calViewYear, state.calViewMonth, 0).getDate();

  const apptsByIso = {};
  CITAS_DATA.forEach(c => {
    if (!c.iso) return;
    if (!apptsByIso[c.iso]) apptsByIso[c.iso] = [];
    apptsByIso[c.iso].push(c);
  });

  const cells = [];
  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const pm = state.calViewMonth === 0 ? 11 : state.calViewMonth - 1;
    const py = state.calViewMonth === 0 ? state.calViewYear - 1 : state.calViewYear;
    cells.push({ day: d, iso: toIsoDate(py, pm, d), other: true });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, iso: toIsoDate(state.calViewYear, state.calViewMonth, d), other: false });
  }
  while (cells.length % 7 !== 0) {
    const d = cells.length - (startOffset + daysInMonth) + 1;
    const nm = state.calViewMonth === 11 ? 0 : state.calViewMonth + 1;
    const ny = state.calViewMonth === 11 ? state.calViewYear + 1 : state.calViewYear;
    cells.push({ day: d, iso: toIsoDate(ny, nm, d), other: true });
  }

  grid.innerHTML = cells.map(c => {
    const appts = apptsByIso[c.iso] || [];
    const cls = [
      'cal-cell',
      c.other ? 'other-month' : '',
      appts.length ? 'has-appt' : '',
      c.iso === state.calSelectedIso ? 'selected' : '',
    ].filter(Boolean).join(' ');
    const dots = appts.slice(0, 3).map(a => {
      const dc = a.tone === 'pill-ok' ? 'ok' : (a.tone === 'pill-err' ? 'err' : '');
      return `<span class="cal-dot ${dc}"></span>`;
    }).join('');
    return `
      <button type="button" class="${cls}" onclick="selectCalendarDay('${c.iso}')">
        <span>${c.day}</span>
        <span class="cal-dots">${dots}</span>
      </button>`;
  }).join('');

  renderSelectedDayAppointments();
}

export function renderSelectedDayAppointments() {
  const titleEl = document.getElementById('cal-selected-date-title');
  const listEl = document.getElementById('cal-day-citas');
  if (!listEl) return;

  const [y, m, d] = state.calSelectedIso.split('-').map(Number);
  if (titleEl && y && m && d) {
    titleEl.textContent = `${d} de ${MONTHS_ES[m - 1].toLowerCase()} de ${y}`;
  }

  const dayCitas = CITAS_DATA
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => c.iso === state.calSelectedIso);

  if (!dayCitas.length) {
    listEl.innerHTML = '<div class="list-row-sub" style="padding:0.4rem 0;">No hay citas registradas para este día. Usa el formulario abajo para asignar una.</div>';
    return;
  }

  listEl.innerHTML = dayCitas.map(({ c, idx }) => `
    <div class="list-row">
      <div class="list-row-body">
        <div class="list-row-title">${c.title} ${c.personal ? '<span class="pill pill-neutral">Elaboración propia</span>' : ''}</div>
        <div class="list-row-sub">${c.sub}</div>
      </div>
      <span class="pill ${c.tone}">${c.status}</span>
      ${c.personal ? `<button type="button" class="icon-btn" title="Eliminar cita" onclick="deletePersonalAppt(${idx})">×</button>` : ''}
    </div>
  `).join('');
}

export function addManualAppt(iso, tipo, hora, doc) {
  const [, m, d] = iso.split('-').map(Number);
  const dateBadge = `${String(d).padStart(2, '0')} ${MONTHS_SHORT_ES[(m || 1) - 1]}`;
  CITAS_DATA.unshift({
    iso,
    date: dateBadge,
    title: tipo,
    sub: `${hora} · ${doc}`,
    status: 'Agendada',
    tone: 'pill-info',
    personal: true,
  });
  return dateBadge;
}

export function assignCalendarAppt(ev) {
  ev.preventDefault();
  const tipo = (document.getElementById('cal-appt-type')?.value || '').trim();
  const hora = (document.getElementById('cal-appt-time')?.value || '').trim();
  const doc = (document.getElementById('cal-appt-doc')?.value || '').trim();
  if (!tipo || !hora || !doc) return;

  const dateBadge = addManualAppt(state.calSelectedIso, tipo, hora, doc);
  ev.target.reset();
  const timeInput = document.getElementById('cal-appt-time');
  if (timeInput) timeInput.value = '10:00 AM';

  renderMonthlyCalendar();
  window.renderCitas();
  window.setStatus('cal-assign-status', 'ok', `Cita (${tipo} · elaboración propia) asignada para el ${dateBadge} a las ${hora}.`);
}

export function deletePersonalAppt(idx) {
  if (idx < 0 || idx >= CITAS_DATA.length) return;
  CITAS_DATA.splice(idx, 1);
  renderMonthlyCalendar();
  window.renderCitas();
}

export function updateHorarioIndicator() {
  const strip = document.getElementById('week-strip-horario');
  if (!strip) return;
  const indicator = strip.querySelector('.pt-cal-indicator');
  const activeBtn = strip.querySelector('.pt-cal-day.active');
  if (!indicator || !activeBtn) return;
  indicator.style.width = `${activeBtn.offsetWidth}px`;
  indicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
}

export function selectHorarioDay(dayKey) {
  state.selectedDayKey = dayKey;
  const strip = document.getElementById('week-strip-horario');
  if (strip) {
    strip.querySelectorAll('.pt-cal-day').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dayKey === dayKey);
    });
    updateHorarioIndicator();
  }
  renderHorarioTimeline(true);
}

export function renderHorario() {
  switchHorarioTab(state.activeHorarioTab);
  const strip = document.getElementById('week-strip-horario');
  if (strip) {
    if (!strip.querySelector('.pt-cal-indicator')) {
      strip.innerHTML = `<div class="pt-cal-indicator" aria-hidden="true"></div>` + WEEK_DAYS.map(d => `
        <button type="button" class="pt-cal-day ${d.key === state.selectedDayKey ? 'active' : ''}" data-day-key="${d.key}" onclick="selectHorarioDay('${d.key}')">
          <span class="num">${d.num}</span>
          <span class="lbl">${d.name}</span>
        </button>
      `).join('');
    } else {
      strip.querySelectorAll('.pt-cal-day').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.dayKey === state.selectedDayKey);
      });
    }
    requestAnimationFrame(updateHorarioIndicator);
  }
  renderHorarioTimeline(false);
}

export function renderHorarioTimeline(animate) {
  const tl = document.getElementById('timeline-container');
  if (!tl) return;
  const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const medCardHtml = (m) => `
    <div class="pt-med-card ${m.tomadaHoy ? 'done' : ''}">
      <button type="button" class="pt-med-main" onclick="openMedDetail('${m.id}')">
        <span class="pt-med-icon">${MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet}</span>
        <span class="pt-med-info">
          <span class="pt-med-name">${m.nombre} <span>${m.conc}</span></span>
          <span class="pt-med-pauta">${m.estadoNota || m.chips.join(' · ')}</span>
        </span>
      </button>
      <button type="button" class="pt-check ${m.tomadaHoy ? 'checked' : ''}" onclick="toggleMedTaken('${m.id}')" aria-label="Marcar toma">
        ${checkSvg}
      </button>
    </div>`;

  const slots = [
    { hour: '08:00', med: HOME_MEDS[0] },
    { hour: '09:00', now: true },
    { hour: '10:30', med: HOME_MEDS[1] },
    { hour: '12:30', med: HOME_MEDS[2] },
    { hour: '20:00', empty: true },
  ];

  tl.innerHTML = slots.map(s => {
    if (s.now) {
      return `
        <div class="tl-now">
          <span class="tl-now-label">09:30</span>
          <div class="tl-now-line"></div>
        </div>`;
    }
    if (s.empty) {
      return `<div class="tl-row"><span class="tl-hour">${s.hour}</span><div class="tl-empty"></div></div>`;
    }
    return `<div class="tl-row"><span class="tl-hour">${s.hour}</span>${medCardHtml(s.med)}</div>`;
  }).join('');

  if (animate) {
    tl.classList.remove('tl-animate');
    void tl.offsetWidth;
    tl.classList.add('tl-animate');
  }
}
