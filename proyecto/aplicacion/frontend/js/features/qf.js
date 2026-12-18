/* Vistas de Químico Farmacéutico (QF) */
import { QF_TEMPLATES, QF_EXCEPCIONES, QF_CONCILIACION, QF_FV_REPORTES, QF_PACIENTES } from '../core/state.js';
export function renderQF() {
  const pend = QF_EXCEPCIONES.filter(e => !e.resuelta).length;
  const res = QF_EXCEPCIONES.length - pend;
  const pendEl = document.getElementById('qf-pend-count');
  const resEl = document.getElementById('qf-res-count');
  if (pendEl) pendEl.textContent = `${pend} pendiente${pend === 1 ? '' : 's'}`;
  if (resEl) resEl.textContent = `${res} resuelta${res === 1 ? '' : 's'}`;

  const excList = document.getElementById('qf-excepciones-list');
  if (excList) {
    excList.innerHTML = QF_EXCEPCIONES.map(e => `
      <div class="qf-card ${e.resuelta ? 'resolved' : ''}">
        <div class="qf-card-head">
          <div>
            <span class="pill ${e.resuelta ? 'pill-ok' : e.riesgoTone}">${e.resuelta ? 'Resuelta' : e.riesgo}</span>
            <span class="pill pill-neutral" style="margin-left:0.35rem;">${e.tipo}</span>
            <h2 class="qf-card-title">${e.titulo}</h2>
          </div>
          <span class="muted-cell">${e.paciente}</span>
        </div>
        <p class="qf-card-meta">${e.meta}</p>
        ${e.resuelta
          ? `<div class="qf-resolved-note">Acción registrada: "${e.accion}" · ${e.hora}</div>`
          : `<div class="qf-actions">${QF_TEMPLATES.map(t => `<button type="button" class="btn btn-sm" onclick="resolverExcepcion(${e.id}, '${t}')">${t}</button>`).join('')}</div>`
        }
      </div>
    `).join('');
  }

  const concBody = document.getElementById('qf-conciliacion-tbody');
  if (concBody) {
    concBody.innerHTML = QF_CONCILIACION.map(c => `
      <tr>
        <td><strong>${c.paciente}</strong></td>
        <td>${c.med}<div class="endpoint-sub">CUM ${c.cum}</div></td>
        <td>${c.sol}</td>
        <td>${c.desp}</td>
        <td>${c.apl}</td>
        <td>${c.dev}</td>
        <td><span class="pill ${c.tone}">${c.estado}</span></td>
      </tr>
    `).join('');
  }

  const fvList = document.getElementById('qf-fv-list');
  if (fvList) {
    fvList.innerHTML = QF_FV_REPORTES.map(r => `
      <div class="qf-card">
        <div class="qf-card-head">
          <h2 class="qf-card-title">${r.titulo}</h2>
          <span class="pill ${r.tone}">${r.badge}</span>
        </div>
        <p class="qf-card-meta" style="margin-bottom:0;">${r.meta}</p>
      </div>
    `).join('');
  }

  const pacList = document.getElementById('qf-pacientes-list');
  if (pacList) {
    pacList.innerHTML = QF_PACIENTES.map(p => `
      <div class="fu-card">
        <div class="fu-top"><strong>${p.nombre}</strong><span class="pill ${p.tone}">${p.badge}</span></div>
        <div class="fu-sub">${p.sub}</div>
      </div>
    `).join('');
  }
}

export function resolverExcepcion(id, plantilla) {
  const item = QF_EXCEPCIONES.find(e => e.id === id);
  if (!item) return;
  item.resuelta = true;
  item.accion = plantilla;
  item.hora = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  renderQF();
  window.renderSidebar();
  setActiveSidebar('qf-excepciones');
}
