/* Vistas clínicas: Citas, Tratamientos, Laboratorios y Adherencia */
import { CITAS_DATA, RX_DATA, LABS_DATA, ADH_HISTORY } from '../core/state.js';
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

export function renderAdherencia() {
  document.getElementById('adh-list').innerHTML = ADH_HISTORY.map(h => `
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
  ADH_HISTORY.unshift({
    when: `Hoy · ${hora}`,
    med: 'Metformina 850 mg',
    status: estado,
    tone: estado === 'No tomada' ? 'pill-warn' : 'pill-ok',
  });
  renderAdherencia();
}
