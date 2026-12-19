/* ==========================================================================
   Componente compartido: Resumen clínico de laboratorio (vitales + paneles)
   ========================================================================== */

import { LAB_PANELS } from '../core/state.js';

export function filterDocLabResults(scopeId, query) {
  const q = (query || '').trim().toLowerCase();
  document.querySelectorAll(`#${scopeId} .doc-lab-card`).forEach((card) => {
    const match = !q || (card.dataset.labName || '').includes(q);
    card.style.display = match ? '' : 'none';
  });
}

export function buildLabSummaryHtml(scopeId, options = {}) {
  const panels = Array.isArray(options.panels) && options.panels.length ? options.panels : LAB_PANELS;
  const hideVitals = Boolean(options.hideVitals);
  const vitals = options.vitals || [
    { lbl: 'Pulso', val: '72', unit: 'bpm', path: 'M0,18 C14,14 24,10 38,14 C50,18 62,12 78,10 L100,12', color: '#0c6ca3' },
    { lbl: 'Presión arterial', val: '116', unit: '/75 mmHg', path: 'M0,16 C18,16 32,8 48,14 C64,19 80,7 100,14', color: '#0b448e' },
    { lbl: 'Glucosa', val: '80', unit: 'mg/dL', path: 'M0,14 C22,12 40,17 58,10 C76,12 88,16 100,13', color: '#5fb8e8' },
    { lbl: 'Saturación O₂', val: '98', unit: '%', path: 'M0,17 C24,16 44,12 66,9 C80,7 90,6 100,6', color: '#092242' },
  ];
  const vitalsHtml = hideVitals
    ? ''
    : `
    <div class="doc-vitals-grid">
      ${vitals
        .map(
          (v) => `
        <div class="doc-vital-card">
          <span class="doc-vital-head">${v.lbl}</span>
          <span class="doc-vital-val">${v.val} <small>${v.unit}</small></span>
          <svg class="doc-spark" viewBox="0 0 100 24" preserveAspectRatio="none">
            <path d="${v.path}" fill="none" stroke="${v.color}" stroke-width="2" stroke-linecap="round" />
          </svg>
        </div>`
        )
        .join('')}
    </div>`;

  return `
    ${vitalsHtml}
    <div class="lab-summary-tools">
      <div class="search-wrap" style="width:100%;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input class="search-input" style="width:100%;" type="text" placeholder="Buscar parámetro de laboratorio..." oninput="filterDocLabResults('${scopeId}', this.value)" />
      </div>
    </div>
    <div id="${scopeId}">
      ${panels
        .map(
          (p) => `
        <details class="doc-panel" ${p.open ? 'open' : ''}>
          <summary><span>${p.name} (${p.items.length})</span></summary>
          <div class="doc-lab-grid">
            ${p.items
              .map((it) => {
                const clampedPct = Math.max(8, Math.min(92, it.pct));
                const refLabel = String(it.range || '').replace(/Rango normal/i, 'Valor de referencia');
                return `
              <div class="doc-lab-card ${it.warn ? 'is-out' : ''}" data-lab-name="${it.name.toLowerCase()}">
                <div class="doc-lab-top">
                  <span class="doc-lab-name">${it.name}</span>
                </div>
                <div class="doc-lab-range">${refLabel}</div>
                <div class="doc-bar-wrap">
                  <div class="doc-bar-track">
                    <span class="doc-bar-pin ${it.warn ? 'warn' : ''}" style="left:${clampedPct}%;">${it.val}</span>
                    <div class="doc-bar-safe ${it.warn ? 'warn' : ''}" style="left:12%;width:76%;"></div>
                    <span class="doc-bar-dot ${it.warn ? 'warn' : ''}" style="left:${clampedPct}%;"></span>
                  </div>
                  <div class="doc-bar-labels"><span>${it.min}</span><span>${it.max}</span></div>
                </div>
              </div>`;
              })
              .join('')}
          </div>
        </details>`
        )
        .join('')}
    </div>`;
}
