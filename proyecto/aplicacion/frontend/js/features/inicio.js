/* Vista Inicio del paciente y modal detalle de medicamento */
import { state, HOME_MEDS, MED_FORM_SVG, ADH_HISTORY } from '../core/state.js';

export function renderHomeMedHearts() {
  const host = document.getElementById('home-med-hearts');
  if (!host) return;
  const total = HOME_MEDS.length;
  const taken = HOME_MEDS.filter(m => m.tomadaHoy).length;
  const pct = total ? Math.round((taken / total) * 100) : 0;
  host.innerHTML = `
    <svg class="pt-mini-ring" viewBox="0 0 28 28" width="22" height="22" role="img" aria-label="${taken} de ${total} tomas completadas">
      <circle class="pt-mini-ring-track" cx="14" cy="14" r="10.5" fill="none" stroke-width="3.4"/>
      <circle class="pt-mini-ring-fill" cx="14" cy="14" r="10.5" fill="none" stroke-width="3.4" pathLength="100" stroke-dasharray="${pct} 100" stroke-linecap="round" transform="rotate(-90 14 14)"/>
    </svg>
    <span class="pt-pills-label">${taken}/${total} tomas</span>
  `;
}

export function renderHomeMeds() {
  renderHomeMedHearts();
  const list = document.getElementById('home-meds-list');
  if (!list) return;
  const siguientes = HOME_MEDS.filter(m => !m.tomadaHoy);
  const allDone = !siguientes.length && HOME_MEDS.length > 0;
  const heroRig = document.querySelector('#view-inicio .pt-hero-mascot .philly-rig');
  if (heroRig) heroRig.dataset.phillyMood = allDone ? 'victory' : 'relaxed';
  if (document.getElementById('view-inicio')?.classList.contains('active')) {
    const fabRig = document.querySelector('#ai-fab .philly-rig');
    if (fabRig) fabRig.dataset.phillyMood = allDone ? 'victory' : 'relaxed';
  }
  if (!siguientes.length) {
    list.innerHTML = `
      <div class="pt-med-card done" style="justify-content:space-between;">
        <div>
          <div class="pt-med-name">Todas las tomas de hoy confirmadas</div>
          <div class="pt-med-pauta">Puedes revisar tu historial en Horario o Adherencia.</div>
        </div>
        <button type="button" class="btn btn-sm" onclick="navigate('horario')">Ver horario</button>
      </div>`;
    return;
  }
  list.innerHTML = siguientes.map(m => `
    <div class="pt-med-card">
      <button type="button" class="pt-med-main" onclick="openMedDetail('${m.id}')">
        <span class="pt-med-icon">${MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet}</span>
        <span class="pt-med-info">
          <span class="pt-med-name">${m.nombre} <span>${m.conc}</span></span>
          <span class="pt-med-pauta">${m.chips.join(' · ')}</span>
        </span>
      </button>
      <button type="button" class="pt-confirm-btn" onclick="toggleMedTaken('${m.id}')">Confirmar</button>
    </div>
  `).join('');
}

export function toggleMedTaken(id) {
  const m = HOME_MEDS.find(x => x.id === id);
  if (!m) return;
  m.tomadaHoy = !m.tomadaHoy;
  m.tomadasMes = m.tomadaHoy
    ? Math.min(m.totalMes, m.tomadasMes + 1)
    : Math.max(0, m.tomadasMes - 1);
  m.trazabilidad[2] = { label: 'Aplicado', sub: m.tomadaHoy ? 'Confirmado hoy' : 'Sin confirmar hoy', done: m.tomadaHoy };
  renderHomeMeds();
  const ring = document.querySelector('#home-med-hearts .pt-mini-ring');
  if (ring) {
    ring.classList.remove('just-updated');
    void ring.getBoundingClientRect();
    ring.classList.add('just-updated');
  }
  if (m.tomadaHoy) {
    document.querySelectorAll('#view-inicio .pt-hero-mascot .philly-rig, #ai-fab .philly-rig').forEach((rig) => {
      rig.classList.remove('is-celebrating');
      void rig.getBoundingClientRect();
      rig.classList.add('is-celebrating');
      clearTimeout(rig._phillyTimer);
      rig._phillyTimer = setTimeout(() => rig.classList.remove('is-celebrating'), 1200);
    });
  }
  window.renderHorario();
  if (window.renderAdherencia) window.renderAdherencia();
}

export function openMedDetail(id) {
  const m = HOME_MEDS.find(x => x.id === id);
  if (!m) return;
  state.activeMedId = id;

  const iconEl = document.getElementById('med-modal-icon');
  iconEl.className = `med-form-icon ${m.forma === 'capsule' ? 'capsule' : (m.forma === 'drops' ? 'drops' : '')}`;
  iconEl.innerHTML = MED_FORM_SVG[m.forma] || MED_FORM_SVG.tablet;

  document.getElementById('med-modal-title').textContent = `${m.nombre} ${m.conc}`;
  document.getElementById('med-modal-sub').textContent = `${m.formaLabel} · CUM ${m.cum} · ${m.estado}`;

  const pct = Math.min(100, Math.round((m.tomadasMes / m.totalMes) * 100));
  document.getElementById('med-modal-adh-text').textContent = `${m.tomadasMes}/${m.totalMes} tomadas`;
  document.getElementById('med-modal-adh-pct').textContent = `${pct}%`;
  document.getElementById('med-modal-adh-bar').style.width = `${pct}%`;

  document.getElementById('med-modal-dosis').textContent = m.frecuencia;
  document.getElementById('med-modal-horarios').textContent = m.chips.join(' · ');

  document.getElementById('med-modal-trace').innerHTML = m.trazabilidad.map(s => `
    <div class="trace-step ${s.done ? 'done' : ''}">
      <span class="trace-dot">${s.done ? '✓' : '·'}</span>
      <span class="trace-lbl">${s.label}</span>
      <span class="trace-sub">${s.sub}</span>
    </div>
  `).join('');

  const fb = document.getElementById('med-modal-feedback');
  fb.className = 'status-box';
  const btn = document.getElementById('med-modal-confirm-btn');
  btn.textContent = m.tomadaHoy ? 'Toma confirmada hoy ✓' : 'Confirmar toma';
  btn.disabled = m.tomadaHoy;

  document.getElementById('modal-med-detail').classList.add('open');
}

export function cerrarModalMed() {
  document.getElementById('modal-med-detail').classList.remove('open');
}

export function onMedBackdropClick(ev) {
  if (ev.target.id === 'modal-med-detail') cerrarModalMed();
}

export function confirmarTomaDesdeModal() {
  const m = HOME_MEDS.find(x => x.id === state.activeMedId);
  if (!m || m.tomadaHoy) return;
  m.tomadaHoy = true;
  m.tomadasMes = Math.min(m.totalMes, m.tomadasMes + 1);
  m.trazabilidad[2] = { label: 'Aplicado', sub: 'Confirmado hoy', done: true };

  ADH_HISTORY.unshift({
    when: `Hoy · ${new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}`,
    med: `${m.nombre} ${m.conc}`,
    status: 'Tomada',
    tone: 'pill-ok',
  });
  window.renderAdherencia();
  renderHomeMeds();
  openMedDetail(m.id);
  window.setStatus('med-modal-feedback', 'ok', `Toma de ${m.nombre} ${m.conc} confirmada y registrada en Adherencia.`);
}
