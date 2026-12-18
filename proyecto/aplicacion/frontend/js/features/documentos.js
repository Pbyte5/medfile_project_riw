/* Vista Documentos médicos y visor clínico modal */
import { DOCS_DATA } from '../core/state.js';
import { buildLabSummaryHtml } from '../components/lab-summary.js';
let activeDocTag = '';

function buildDocTagMenu() {
  const wrap = document.getElementById('doc-filter-options');
  if (!wrap) return;
  const counts = new Map();
  DOCS_DATA.forEach(d => {
    const tag = d.tipo || 'Documento';
    counts.set(tag, { count: (counts.get(tag)?.count || 0) + 1, tone: d.tone || 'pill-neutral' });
  });

  const allActive = !activeDocTag;
  const itemsHtml = [`
    <button type="button" class="doc-filter-opt ${allActive ? 'active' : ''}" onclick="setDocTagFilter('')">
      <span>Todas las etiquetas</span>
      <span class="doc-filter-count">${DOCS_DATA.length}</span>
    </button>
  `];

  counts.forEach((info, tag) => {
    const isAct = activeDocTag === tag;
    itemsHtml.push(`
      <button type="button" class="doc-filter-opt ${isAct ? 'active' : ''}" onclick="setDocTagFilter('${tag.replace(/'/g, "\\'")}')">
        <span class="pill ${info.tone} doc-type-pill">${tag}</span>
        <span class="doc-filter-count">${info.count}</span>
      </button>
    `);
  });
  wrap.innerHTML = itemsHtml.join('');
}

export function toggleDocTagMenu(ev) {
  if (ev) ev.stopPropagation();
  const pop = document.getElementById('doc-filter-popover');
  const btn = document.getElementById('doc-filter-btn');
  if (!pop) return;
  const wasOpen = pop.classList.contains('open');
  window.closePopovers();
  if (!wasOpen) {
    buildDocTagMenu();
    pop.classList.add('open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
}

export function setDocTagFilter(tag) {
  activeDocTag = tag || '';
  const btn = document.getElementById('doc-filter-btn');
  const lbl = document.getElementById('doc-filter-label');
  if (btn) btn.classList.toggle('active', Boolean(activeDocTag));
  if (lbl) {
    lbl.textContent = activeDocTag;
    lbl.classList.toggle('hidden', !activeDocTag);
  }
  window.closePopovers();
  renderDocs();
}

export function clearDocFilters() {
  const inp = document.getElementById('doc-search');
  if (inp) inp.value = '';
  setDocTagFilter('');
}

export function renderDocs() {
  const q = (document.getElementById('doc-search')?.value || '').trim().toLowerCase();
  const list = document.getElementById('docs-list');
  if (!list) return;
  const items = DOCS_DATA
    .map((d, idx) => ({ d, idx }))
    .filter(({ d }) => {
      const tag = d.tipo || 'Documento';
      if (activeDocTag && tag !== activeDocTag) return false;
      return !q || d.title.toLowerCase().includes(q) || d.sub.toLowerCase().includes(q) || tag.toLowerCase().includes(q);
    });

  if (!items.length) {
    list.innerHTML = `
      <div class="doc-empty-state">
        <span>No hay documentos que coincidan con el filtro.</span>
        <button type="button" class="btn btn-sm" onclick="clearDocFilters()">Limpiar filtro</button>
      </div>`;
    return;
  }

  list.innerHTML = items.map(({ d, idx }) => `
    <div class="list-row doc-row" role="button" tabindex="0" onclick="openDocViewer(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDocViewer(${idx});}">
      <span class="qc-icon blue" style="width:36px;height:36px">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/></svg>
      </span>
      <div class="list-row-body">
        <div class="list-row-title">${d.title}</div>
        <div class="list-row-sub">${d.sub}</div>
      </div>
      <span class="pill ${d.tone} doc-type-pill">${d.tipo || 'Documento'}</span>
      <div class="row-actions">
        <button type="button" class="icon-btn" title="Descargar" aria-label="Descargar ${d.title}" onclick="event.stopPropagation(); downloadDoc(${idx})">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

export function downloadDoc(idx) {
  const d = DOCS_DATA[idx];
  if (!d) return;
  const blob = new Blob([`${d.title}\n${d.doctor || d.sub}\nTipo: ${d.tipo || 'Documento'}\n`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${d.title.toLowerCase().replace(/\s+/g, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export function openDocViewer(idx) {
  const d = DOCS_DATA[idx];
  if (!d) return;
  document.getElementById('doc-viewer-title').textContent = d.title;
  const pill = document.getElementById('doc-viewer-pill');
  pill.className = `pill ${d.tone} doc-type-pill`;
  pill.textContent = d.tipo || 'Documento';
  document.getElementById('doc-viewer-sub').textContent = d.doctor || d.sub;
  document.getElementById('doc-viewer-dl-btn').onclick = () => downloadDoc(idx);

  const body = document.getElementById('doc-viewer-body');
  if (d.tipo === 'Laboratorio') {
    body.innerHTML = buildLabSummaryHtml('doc-viewer-panels');
  } else if (d.tipo === 'Fórmula') {
    body.innerHTML = `
      <div class="doc-panel">
        <div style="padding:1rem;">
          <div class="rx-med-row"><div><strong>Atorvastatina 20 mg</strong><div class="rx-lbl">Tableta · Oral</div></div><div><div class="rx-lbl">Frecuencia</div><div class="rx-val">Cada 24 horas</div></div><div><div class="rx-lbl">Duración</div><div class="rx-val">30 días</div></div><div><div class="rx-lbl">Estado</div><div class="rx-val" style="color:var(--ok-text)">Dispensada</div></div></div>
          <div class="rx-med-row"><div><strong>Metformina 850 mg</strong><div class="rx-lbl">Tableta · Oral</div></div><div><div class="rx-lbl">Frecuencia</div><div class="rx-val">Cada 12 horas</div></div><div><div class="rx-lbl">Duración</div><div class="rx-val">90 días</div></div><div><div class="rx-lbl">Estado</div><div class="rx-val" style="color:var(--ok-text)">Dispensada</div></div></div>
        </div>
      </div>`;
  } else {
    body.innerHTML = `
      <div class="med-detail-box">
        <div class="rx-lbl" style="margin-bottom:0.35rem;">Resumen clínico</div>
        <div style="font-size:0.9rem;color:var(--text);line-height:1.55;">
          Registro institucional de solo lectura sincronizado con MedFiles (${d.sub}). Paciente estable, adherencia en seguimiento y controles vigentes sin hallazgos agudos.
        </div>
      </div>`;
  }
  document.getElementById('modal-doc-viewer').classList.add('open');
}
